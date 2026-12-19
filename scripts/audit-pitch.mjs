// Builds a prospect-facing audit pitch (HTML and PDF) for an existing brand, in the agency's
// house style, from the audit data, the before and after screenshots and a short copy file.
// Usage: npm run pitch -- <brand-slug> [--capture]
//   --capture  opens the live site again and saves annotated evidence screenshots
//              (failing contrast boxed in red, a minority font boxed) to audit/evidence-*.jpg
// Inputs:  agency/agency.json, brands/<slug>/pitch.json (copy: start from templates/pitch.json),
//          audit/audit.json, before-after/*.jpg
// Output:  brands/<slug>/pitch.html (self-contained) and build/<slug>-pitch.pdf
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { root, brandDir, readJson } from './lib.mjs';

const slug = process.argv[2];
const dir = brandDir(slug);
const capture = process.argv.includes('--capture');
const agency = readJson(path.join(root, 'agency', 'agency.json'));
const pitchPath = path.join(dir, 'pitch.json');
if (!fs.existsSync(pitchPath)) {
  console.error(`No pitch.json in brands/${slug}. Copy templates/pitch.json there and write the copy first.`);
  process.exit(1);
}
const pitch = readJson(pitchPath);
const audit = readJson(path.join(dir, 'audit', 'audit.json'));
const a = audit.analysis;

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

// ---------- Evidence capture: box the problem on the live page ----------
async function captureEvidence(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  for (const ev of pitch.evidence || []) {
    await page.goto(ev.url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2000);
    for (const label of [/^(reject|decline|deny)( all)?$/i, /^(close|no thanks|not now|×|✕|x)$/i]) {
      const btn = page.getByRole('button', { name: label }).first();
      if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 1500 }).catch(() => {});
    }
    await page.keyboard.press('Escape').catch(() => {});
    // Let lazy sections render.
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); } window.scrollTo(0, 0); });
    await page.evaluate(() => window.scrollTo(0, 0));
    const box = await page.evaluate(({ kind, family, max, contains, padTop, padBottom }) => {
      // Sticky headers and chat bubbles would cover the evidence.
      for (const el of document.querySelectorAll('body *')) { const pos = getComputedStyle(el).position; if (pos === 'fixed' || pos === 'sticky') el.style.setProperty('visibility', 'hidden', 'important'); }
      const toRgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 4).map(Number);
      const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const ratio = (f, b) => { const [x, y] = [lum(f), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
      const bgOf = (el) => { for (let n = el; n; n = n.parentElement) { const c = toRgb(getComputedStyle(n).backgroundColor); if (c.length && (c[3] ?? 1) >= 0.5 && getComputedStyle(n).backgroundImage === 'none') return c; if (getComputedStyle(n).backgroundImage !== 'none') return null; } return [255, 255, 255]; };
      const hits = [];
      for (const el of document.body.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
        if (!own) continue;
        if (contains && !own.toLowerCase().includes(contains.toLowerCase())) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        let match = false;
        if (kind === 'contrast') {
          const bg = bgOf(el); if (!bg) continue;
          const size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
          match = ratio(toRgb(cs.color), bg) < (large ? 3 : 4.5);
        } else if (kind === 'font') {
          match = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim() === family;
        }
        if (match) {
          // Box the clickable parent for buttons, so the whole button is outlined.
          let t;
          if (kind === 'contrast' && el.closest('a, button') && el.closest('a, button').getBoundingClientRect().height < 80) t = el.closest('a, button').getBoundingClientRect();
          else { const range = document.createRange(); range.selectNodeContents(el); t = range.getBoundingClientRect(); }
          if (t.width > 0) hits.push({ x: t.left + scrollX, y: t.top + scrollY, w: t.width, h: t.height });
        }
      }
      // Keep the first cluster of hits that fits in one screen.
      hits.sort((p, q) => p.y - q.y || p.x - q.x);
      if (!hits.length) return null;
      const first = hits[0];
      const chosen = hits.filter((h) => h.y - first.y < 560).slice(0, max);
      chosen.forEach((h, i) => {
        const d = document.createElement('div');
        d.style.cssText = `position:absolute;left:${h.x - 6}px;top:${h.y - 6}px;width:${h.w + 12}px;height:${h.h + 12}px;border:4px solid #d32f2f;border-radius:8px;z-index:2147483647;pointer-events:none;box-sizing:border-box`;
        if (i === 0) {
          const n = document.createElement('span');
          n.textContent = '1';
          n.style.cssText = 'position:absolute;left:-16px;top:-16px;width:28px;height:28px;border-radius:50%;background:#d32f2f;color:#fff;font:700 15px/28px system-ui;text-align:center';
          d.append(n);
        }
        document.body.append(d);
      });
      const top = Math.max(0, Math.min(...chosen.map((h) => h.y)) - padTop);
      const bottom = Math.max(...chosen.map((h) => h.y + h.h)) + padBottom;
      return { y: top, height: Math.min(bottom - top, 760), count: chosen.length };
    }, { kind: ev.kind, family: ev.family, max: ev.max || 6, contains: ev.contains, padTop: ev.padTop ?? 120, padBottom: ev.padBottom ?? 120 });
    if (!box) { console.warn(`Evidence ${ev.id}: nothing matched on ${ev.url}`); continue; }
    const file = path.join(dir, 'audit', `evidence-${ev.id}.jpg`);
    await page.screenshot({ path: file, type: 'jpeg', quality: 80, fullPage: true, clip: { x: 0, y: box.y, width: 1280, height: box.height } });
    console.log(`Evidence ${ev.id}: boxed ${box.count} on ${ev.url}`);
  }
  await ctx.close();
}

// ---------- Rendering ----------
const esc = (s = '') => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Copy may use **bold** and `code`; everything else is escaped.
const md = (s = '') => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
const dataUri = (rel) => {
  const p = path.join(dir, rel);
  if (!fs.existsSync(p)) return null;
  const ext = path.extname(p).slice(1).replace('jpg', 'jpeg').replace('svg', 'svg+xml');
  return `data:image/${ext};base64,${fs.readFileSync(p).toString('base64')}`;
};
// Pixel size of a JPEG or PNG, so crops can be set in source pixels and scale with the page.
function imageSize(rel) {
  const b = fs.readFileSync(path.join(dir, rel));
  if (b[0] === 0x89) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  let i = 2;
  while (i < b.length) {
    const marker = b[i + 1], len = b.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    i += 2 + len;
  }
  return null;
}
// A crop window [top, top + height] in source pixels, as CSS that works at any printed width.
function cropped(rel, top, height) {
  const src = dataUri(rel);
  if (!src) return `<p class="missing">Image not available: ${esc(rel)}</p>`;
  if (!height) return `<div class="shot"><img src="${src}" alt=""></div>`;
  const { w, h } = imageSize(rel);
  const ht = Math.min(height, h - top);
  const pos = h - ht > 0 ? (top / (h - ht)) * 100 : 0;
  return `<div class="shot" style="aspect-ratio:${w}/${ht}"><img src="${src}" style="width:100%;height:100%;object-fit:cover;object-position:50% ${pos.toFixed(2)}%" alt=""></div>`;
}
const auditDate = new Date(audit.auditedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const P = agency.palette;
const mark = agency.logo && fs.existsSync(path.join(root, 'agency', agency.logo))
  ? `<img class="mark" src="data:image/${path.extname(agency.logo).slice(1).replace('svg', 'svg+xml')};base64,${fs.readFileSync(path.join(root, 'agency', agency.logo)).toString('base64')}" alt="">`
  : `<svg class="mark" viewBox="0 0 64 40" aria-hidden="true"><path d="M2 38V4l14 20L30 4l0 34M34 38V4l14 20L62 4v34" fill="none" stroke="${P.red}" stroke-width="5" stroke-linejoin="miter"/></svg>`;
const lockup = `${mark}<span class="wm">${esc(agency.wordmark[0])} <em>${esc(agency.wordmark[1])}</em></span>`;
const tag = { crit: ['t-crit', 'Fix now'], high: ['t-high', 'High'], med: ['t-med', 'Medium'], good: ['t-good', 'Strength'] };

function figure(f) {
  if (!f) return '';
  if (f.type === 'image') {
    return `<figure>${cropped(f.src, f.cropTop || 0, f.cropHeight)}${f.caption ? `<figcaption>${md(f.caption)}</figcaption>` : ''}</figure>`;
  }
  if (f.type === 'buttons') {
    return `<figure class="btnfix">${f.items.map((b) => `<div><small>${esc(b.label)}</small><span class="btn" style="background:${b.bg};color:${b.fg}">${esc(b.text)}</span><small>${esc(b.note || '')}</small></div>`).join('')}${f.caption ? `<figcaption>${md(f.caption)}</figcaption>` : ''}</figure>`;
  }
  if (f.type === 'swatches') {
    return `<figure class="sw">${f.groups.map((g) => `<div><small>${esc(g.label)}</small><div class="row">${g.hex.map((h) => `<span><i style="background:${h}"></i>${h}</span>`).join('')}</div></div>`).join('')}${f.caption ? `<figcaption>${md(f.caption)}</figcaption>` : ''}</figure>`;
  }
  if (f.type === 'logo') {
    const src = dataUri(f.src);
    return `<figure class="logo"><div class="on-light"><img src="${src}" alt=""><small>On white, as on the site</small></div><div class="on-dark"><img src="${src}" alt=""><small>The same file on a dark section</small></div>${f.caption ? `<figcaption>${md(f.caption)}</figcaption>` : ''}</figure>`;
  }
  if (f.type === 'sizes') {
    const max = Math.max(...a.typography.sizes);
    return `<figure class="sizes">${a.typography.sizes.map((s) => `<span style="font-size:${Math.min(s, 44) * 0.6 + 6}px">${s}</span>`).join('')}${f.caption ? `<figcaption>${md(f.caption)}</figcaption>` : ''}</figure>`;
  }
  return '';
}

function render() {
  const stats = (pitch.stats || []).map((s) => `<div><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join('');
  const findings = pitch.findings.map((f, i) => {
    const n = String(i + 1).padStart(2, '0');
    const [cls, label] = tag[f.severity] || tag.med;
    return `<article class="finding" id="f${n}"><header><span class="num">${n}</span><h3>${md(f.title)}</h3><span class="tag ${cls}">${label}</span></header>
      <p>${md(f.body)}</p>
      <div class="evid"><span class="micro">What we saw</span>${(Array.isArray(f.evidence) ? f.evidence : [f.evidence]).map((e) => `<p>${md(e)}</p>`).join('')}</div>
      ${figure(f.figure)}
      <div class="fix"><p><b>Fix.</b> ${md(f.fix)}</p></div></article>`;
  }).join('');
  const index = pitch.findings.map((f, i) => { const n = String(i + 1).padStart(2, '0'); const [cls, label] = tag[f.severity] || tag.med; return `<li><a href="#f${n}"><span class="num">${n}</span>${md(f.title)}</a><span class="tag ${cls}">${label}</span></li>`; }).join('');
  const keep = pitch.keep.map((r) => `<tr><td><b>${esc(r.element)}</b></td><td>${md(r.today)}</td><td><span class="dec d-${r.decision}">${esc(r.decision)}</span></td><td>${md(r.plan)}</td></tr>`).join('');
  const levels = pitch.levels.map((l) => `<div class="level${l.recommended ? ' rec' : ''}">${l.recommended ? '<span class="micro red">Our recommendation</span>' : '<span class="micro">&nbsp;</span>'}<h4>${esc(l.name)}</h4><p>${md(l.text)}</p></div>`).join('');
  const ba = pitch.beforeAfter.map((b) => {
    return `<div class="ba"${b.sideBySide ? ' style="grid-template-columns:1fr 1fr"' : ''}><figure><span class="micro">Before, live site</span>${cropped(b.before, b.cropTop, b.cropHeight)}</figure><figure><span class="micro red">After, same page with the fixes</span>${cropped(b.after, b.cropTop, b.cropHeight)}</figure></div>${b.caption ? `<p class="cap">${md(b.caption)}</p>` : ''}`;
  }).join('');
  const plan = pitch.plan.map((p) => `<tr><td><b>${esc(p.when)}</b></td><td>${md(p.what)}</td><td>${md(p.result)}</td></tr>`).join('');
  const needs = pitch.needs.map((n) => `<li>${md(n)}</li>`).join('');
  const method = pitch.method.map((m) => `<li>${md(m)}</li>`).join('');
  const unverified = pitch.notVerified.map((m) => `<li>${md(m)}</li>`).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(pitch.prospect)}: brand and website audit · ${esc(agency.name)}</title>
<style>
:root{--ink:${P.ink};--ink-2:${P.ink2};--ink-3:${P.ink3};--line:${P.line};--line-2:${P.line2};--wash:${P.wash};--red:${P.red};--red-dark:${P.redDark};--red-tint:${P.redTint};--red-line:${P.redLine};--green:${P.green};--black:${P.black};
--sans:ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif}
*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:14.5px/1.55 var(--sans);color:var(--ink);background:#fff}
.wrap{max-width:860px;margin:0 auto;padding:0 40px}
.mast{background:var(--black) radial-gradient(ellipse 70% 90% at 85% 0%,rgba(211,47,47,.38),transparent 70%);color:#fff;padding:36px 0 30px}
.brandbar{display:flex;align-items:center;gap:10px;margin-bottom:34px}.mark{width:34px;height:22px}.wm{font-weight:800;letter-spacing:.18em;font-size:13px}.wm em{font-style:normal;color:var(--red)}
.brandbar .doc{margin-left:auto;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#d1d5db}
.kicker{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#d1d5db;margin:0 0 10px}
.mast h1{font-size:40px;line-height:1.08;letter-spacing:-.02em;margin:0 0 14px;font-weight:800}.mast h1 em{font-style:normal;color:#ff6b6b}
.mast .sub{font-size:17px;color:#e5e7eb;max-width:640px;margin:0 0 24px}
.facts{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #374151;padding-top:14px;gap:12px}.facts div{font-size:12px;color:#d1d5db}.facts b{display:block;color:#fff;font-size:13px}
section{padding:34px 0 8px}
.eyebrow{display:flex;align-items:center;gap:12px;color:var(--red);font-size:11px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;margin:0 0 10px}.eyebrow:before{content:"";width:44px;height:2px;background:var(--red)}
h2{font-size:26px;line-height:1.15;letter-spacing:-.015em;margin:0 0 14px}
.lead{font-size:16px;max-width:720px}
.micro{display:block;font-size:10.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-2);margin-bottom:6px}.micro.red{color:var(--red)}
.stats{display:grid;grid-template-columns:repeat(5,1fr);border:1px solid var(--line);margin:20px 0}.stats div{padding:14px;border-right:1px solid var(--line)}.stats div:last-child{border:0}.stats b{display:block;font-size:26px;letter-spacing:-.02em}.stats span{font-size:12px;color:var(--ink-2)}
.note{padding:14px 16px;margin:10px 0;border:1px solid var(--line)}.note.red{background:var(--red-tint);border-color:var(--red-line)}.note.green{border-color:var(--green)}.note .micro{color:var(--red)}.note.green .micro{color:var(--green)}.note p{margin:0}
.index{list-style:none;padding:0;margin:16px 0 0;border-top:1px solid var(--line);break-inside:avoid}.index li{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding:9px 0}.index a{color:var(--ink);text-decoration:none}.index .num{color:var(--red);font-weight:800;margin-right:12px}
.tag{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:3px 8px;white-space:nowrap}.t-crit{background:var(--red);color:#fff}.t-high{background:var(--red-tint);color:var(--red-dark);border:1px solid var(--red-line)}.t-med{background:var(--wash);color:var(--ink-2);border:1px solid var(--line)}.t-good{border:1px solid var(--green);color:var(--green)}
.finding{border:1px solid var(--line);padding:18px 22px;margin:0 0 14px;break-inside:avoid}.finding>figure .shot{max-height:330px}.finding header{display:flex;align-items:baseline;gap:12px}.finding .num{color:var(--red);font-weight:800;font-size:20px}.finding h3{font-size:18px;margin:0;flex:1;letter-spacing:-.01em}
.evid{background:var(--wash);border-left:3px solid var(--line-2);padding:10px 14px;margin:10px 0}.evid p{margin:0 0 4px;font-size:13.5px}
.fix{border-left:3px solid var(--red);padding:2px 14px;margin-top:12px}.fix p{margin:0}
figure{margin:12px 0;break-inside:avoid}figcaption,.cap{font-size:12px;color:var(--ink-2);margin-top:6px}
.shot{overflow:hidden;border:1px solid var(--line)}.shot img{display:block;width:100%}
.btnfix{display:flex;gap:28px;flex-wrap:wrap;align-items:flex-start}.btnfix>div{display:flex;flex-direction:column;gap:6px}.btnfix figcaption{flex-basis:100%}
.btn{display:inline-block;padding:11px 26px;font-weight:700;letter-spacing:.06em;font-size:14px}
.sw>div{margin-bottom:8px}.sw .row{display:flex;gap:14px;flex-wrap:wrap}.sw span{font:12px ui-monospace,monospace;display:flex;align-items:center;gap:6px}.sw i{width:26px;height:26px;border:1px solid rgba(0,0,0,.12);display:inline-block}
.logo{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid var(--line)}.logo>div{padding:18px;display:flex;flex-direction:column;align-items:center;gap:8px}.logo img{height:64px}.on-dark{background:#111}.on-dark small{color:#9ca3af}.logo figcaption{grid-column:1/-1;padding:0 12px 10px}
.sizes{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;border:1px solid var(--line);padding:12px 14px}.sizes span{font-weight:700;color:var(--ink)}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13.5px}th{text-align:left;font-size:10.5px;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-2);border-bottom:2px solid var(--ink);padding:8px}td{border-bottom:1px solid var(--line);padding:10px 8px;vertical-align:top}tr{break-inside:avoid}
.dec{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;padding:3px 8px;border:1px solid var(--line)}.d-keep{border-color:var(--green);color:var(--green)}.d-fix{background:var(--red-tint);border-color:var(--red-line);color:var(--red-dark)}.d-replace{background:var(--red);color:#fff;border-color:var(--red)}
.levels{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:14px 0}.level{border:1px solid var(--line);padding:14px}.level.rec{border:2px solid var(--red)}.level h4{margin:0 0 6px;font-size:16px}.level p{margin:0;font-size:13px;color:var(--ink-2)}
.ba{display:grid;grid-template-columns:1fr;gap:10px;break-inside:avoid;margin-bottom:6px}.ba figure{margin:0}
.two{display:grid;grid-template-columns:1fr 1fr;gap:24px}.two ul{padding-left:18px;margin:0}.two li{margin-bottom:6px}
.cta{background:var(--black) radial-gradient(ellipse 60% 100% at 100% 0%,rgba(211,47,47,.35),transparent 70%);color:#fff;padding:26px 28px;margin:20px 0;break-inside:avoid}.cta h3{margin:0 0 6px;font-size:22px}.cta p{margin:0;color:#e5e7eb}.cta b{color:#fff}
.method ul{padding-left:18px}.method li{margin-bottom:5px;font-size:13.5px}
footer{background:var(--black);color:#9ca3af;padding:28px 0;margin-top:30px;font-size:12px}footer .brandbar{margin:0 0 10px}footer p{margin:2px 0}
code{font:12px ui-monospace,monospace;background:var(--wash);padding:1px 4px}
@page{size:A4;margin:14mm 0}@page:first{margin-top:0}
@media print{body{font-size:12.5px}.wrap{padding:0 14mm}.mast{padding-top:30px;padding-bottom:24px}.mast h1{font-size:34px}.brandbar{margin-bottom:24px}section{padding-top:24px}.lead{font-size:14px}.stats b{font-size:22px}.note{padding:10px 14px}section.pb{break-before:page}h2,.eyebrow{break-after:avoid}}
</style></head><body>
<div class="mast"><div class="wrap">
  <div class="brandbar">${lockup}<span class="doc">${esc(pitch.docType || 'Brand and website audit')}</span></div>
  <p class="kicker">${esc(pitch.kicker)}</p>
  <h1>${md(pitch.h1).replace(/\[(.+?)\]/g, '<em>$1</em>')}</h1>
  <p class="sub">${md(pitch.sub)}</p>
  <div class="facts"><div><b>${auditDate}</b>Audit date</div><div><b>${esc(new URL(audit.site).hostname)}</b>${audit.pages.length} pages audited</div><div><b>${esc(pitch.prospect)}</b>Prepared for</div><div><b>${esc(agency.name)}</b>Prepared by</div></div>
</div></div>
<main class="wrap">
<section><p class="eyebrow">Summary</p><h2>${md(pitch.summaryTitle)}</h2><p class="lead">${md(pitch.lead)}</p>
  <div class="stats">${stats}</div>
  <div class="note red"><span class="micro">The one thing that cannot wait</span><p>${md(pitch.urgent)}</p></div>
  <div class="note green"><span class="micro">The fastest win</span><p>${md(pitch.quickWin)}</p></div>
  <div style="break-inside:avoid;margin-top:18px"><span class="micro">At a glance</span><ul class="index">${index}</ul></div>
</section>
<section><p class="eyebrow">Findings</p><h2>${md(pitch.findingsTitle)}</h2>${findings}</section>
<section class="pb"><p class="eyebrow">What we would keep</p><h2>${md(pitch.keepTitle)}</h2><p class="lead">${md(pitch.keepLead)}</p>
  <table><tr><th>Element</th><th>Today</th><th>Decision</th><th>What we would do</th></tr>${keep}</table>
  <span class="micro" style="margin-top:20px">How far to go</span><div class="levels">${levels}</div><p>${md(pitch.levelWhy)}</p>
</section>
<section><p class="eyebrow">Before and after</p><h2>${md(pitch.baTitle)}</h2><p class="lead">${md(pitch.baLead)}</p>${ba}</section>
<section class="pb"><p class="eyebrow">Plan</p><h2>${md(pitch.planTitle)}</h2>
  <table><tr><th>When</th><th>What ships</th><th>How you will know</th></tr>${plan}</table>
  <div class="two"><div><span class="micro">What we need from you</span><ul>${needs}</ul></div><div><span class="micro">What you get</span><ul>${pitch.deliverables.map((d) => `<li>${md(d)}</li>`).join('')}</ul></div></div>
  <div class="cta"><h3>${md(pitch.cta.title)}</h3><p>${md(pitch.cta.text)} <b>${esc(agency.email)}</b> · ${esc(agency.phone)}</p></div>
</section>
<section class="method"><p class="eyebrow">Method</p><h2>How we checked</h2><ul>${method}</ul><span class="micro" style="margin-top:14px">What we could not verify</span><ul>${unverified}</ul></section>
</main>
<footer><div class="wrap"><div class="brandbar">${lockup}</div><p>${esc(agency.address)} · ${esc(agency.phone)} · ${esc(agency.email)}</p><p>Prepared for ${esc(pitch.prospect)}. Observed on ${auditDate}; websites change, so re-check any finding older than 30 days.</p></div></footer>
</body></html>`;
}

const browser = await chromium.launch();
try {
  if (capture) await captureEvidence(browser);
  const html = render();
  // House style: no em or en dashes in client copy.
  const dashes = html.replace(/<style>[\s\S]*?<\/style>/, '').match(/[\u2013\u2014]/g);
  if (dashes) console.warn(`Warning: ${dashes.length} em or en dashes in the copy. Replace them with commas, colons or "to".`);
  const out = path.join(dir, 'pitch.html');
  fs.writeFileSync(out, html);
  const pdf = path.join(dir, 'build', `${slug}-pitch.pdf`);
  fs.mkdirSync(path.dirname(pdf), { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1000, height: 1400 } });
  await page.goto('file://' + out, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(dir, 'build', `${slug}-pitch-cover.jpg`), type: 'jpeg', quality: 80 });
  await page.emulateMedia({ media: 'print' });
  await page.pdf({ path: pdf, format: 'A4', printBackground: true, preferCSSPageSize: true });
  console.log(`Wrote brands/${slug}/pitch.html and build/${slug}-pitch.pdf`);
} finally {
  await browser.close();
}
