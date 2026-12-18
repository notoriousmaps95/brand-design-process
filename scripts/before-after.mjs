// Before and after view for an existing brand: loads the live site, takes "before"
// screenshots, then repaints the same page in the browser with the codified brand
// (colour migration map, brand fonts, type scale) and takes "after" screenshots.
// Nothing on the live site changes; this only previews the rollout.
// Also writes build/migration.md, the find-and-replace map for whoever edits the site.
// Usage: npm run before-after -- <brand-slug> [url ...]   (defaults to brand.json "website")
// Needs: brand.json "migration", tokens/color.json and tokens/typography.json (run palette and type-scale first).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { brandDir, readJson } from './lib.mjs';

const slug = process.argv[2];
const dir = brandDir(slug);
const brand = readJson(path.join(dir, 'brand.json'));
const urls = process.argv.slice(3).filter((a) => /^https?:\/\//.test(a));
if (!urls.length && brand.website) urls.push(brand.website);
if (!urls.length || !brand.migration) {
  console.error('Needs brand.json "website" (or a URL argument) and a "migration" map. See templates/AUDIT.md and docs/PROCESS.md.');
  process.exit(1);
}
const colorTokens = readJson(path.join(dir, 'tokens', 'color.json'));
const typeTokens = fs.existsSync(path.join(dir, 'tokens', 'typography.json')) ? readJson(path.join(dir, 'tokens', 'typography.json')) : null;

// A migration target is a hex, a token reference like "color.blue.700",
// or { text, background, border } with one of those per role.
const resolve = (ref) => {
  if (!ref) return null;
  if (ref.startsWith('#')) return ref.toLowerCase();
  const hex = ref.split('.').reduce((o, k) => o?.[k], colorTokens)?.$value?.hex;
  if (!hex) throw new Error(`Token ${ref} not found in tokens/color.json. Run npm run palette -- ${slug}.`);
  return hex;
};
const colorMap = {};
for (const [from, to] of Object.entries(brand.migration.colors || {})) {
  const roles = typeof to === 'string' ? { text: to, background: to, border: to } : to;
  colorMap[from.toLowerCase()] = Object.fromEntries(Object.entries(roles).map(([role, ref]) => [role, { ref, hex: resolve(ref) }]));
}
// "textOn": text that sits on this old background colour gets this new colour (fixes contrast per pair).
const textOn = Object.fromEntries(Object.entries(brand.migration.textOn || {}).map(([bg, ref]) => [bg.toLowerCase(), { ref, hex: resolve(ref) }]));
const fontRoles = brand.migration.fonts || {};
const fonts = brand.fonts;
const scale = typeTokens ? Object.values(typeTokens.font.size).filter((s) => s.$value).map((s) => s.$value.value).sort((a, b) => a - b) : [];

// @font-face rules for the brand fonts, from brand.json fonts.<role>.files { weight: url }.
const faceCss = Object.values(fonts).flatMap((f) => Object.entries(f.files || {}).map(([w, url]) => `@font-face{font-family:"${f.family}";font-weight:${w};font-style:normal;src:url("${url}");font-display:block}`));
const googleFonts = Object.values(fonts).filter((f) => f.google).map((f) => `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.family)}:wght@300..800&display=block`);

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const out = path.join(dir, 'before-after');
fs.mkdirSync(out, { recursive: true });

// Runs in the page: repaint every element with the migrated colours, fonts and type scale.
function repaint({ colorMap, textOn, fontRoles, fonts, scale, faceCss, googleFonts }) {
  const style = document.createElement('style');
  style.textContent = faceCss.join('\n');
  document.head.append(style);
  for (const href of googleFonts) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l); }
  const toHex = (c) => {
    const m = c && c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const [r, g, b, a = '1'] = m[1].split(/[ ,/]+/).filter(Boolean);
    if (Number(a) < 0.5) return null;
    return '#' + [r, g, b].map((v) => Math.round(Number(v)).toString(16).padStart(2, '0')).join('');
  };
  const changes = { color: 0, font: 0, size: 0 };
  const bgOf = new Map();
  const effectiveBg = (el) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      if (bgOf.has(n)) return bgOf.get(n);
      const hex = toHex(getComputedStyle(n).backgroundColor);
      if (hex) { bgOf.set(n, hex); return hex; }
    }
    return '#ffffff';
  };
  // Read everything first, then write, so one change doesn't alter what the next element reads.
  const plan = [];
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    const p = { el, set: {} };
    // Only count a mapping as a change when the colour actually moves.
    const pick = (hex, role) => { const to = colorMap[hex]?.[role]?.hex; return to && to !== hex ? to : null; };
    const fg = toHex(cs.color), bg = toHex(cs.backgroundColor), bd = toHex(cs.borderTopColor);
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const on = hasText ? textOn[effectiveBg(el)] : null;
    if (on && on.hex !== fg) { p.set.color = on.hex; changes.color++; }
    else if (pick(fg, 'text')) { p.set.color = pick(fg, 'text'); changes.color++; }
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') { const fl = toHex(cs.fill); if (pick(fl, 'text')) p.set.fill = pick(fl, 'text'); }
    if (pick(bg, 'background')) { p.set['background-color'] = pick(bg, 'background'); changes.color++; }
    if (pick(bd, 'border') && parseFloat(cs.borderTopWidth) > 0) p.set['border-color'] = pick(bd, 'border');
    const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    const role = fontRoles[fam];
    if (role && fonts[role]) {
      const f = fonts[role];
      p.set['font-family'] = `"${f.family}", ${f.fallback}`;
      if (f.weight) p.set['font-weight'] = String(f.weight);
      else if (/bold/i.test(fam)) p.set['font-weight'] = '700';
      else if (/medium/i.test(fam)) p.set['font-weight'] = '500';
      changes.font++;
    }
    const size = parseFloat(cs.fontSize);
    if (scale.length && size > 0 && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
      const nearest = scale.reduce((a, b) => (Math.abs(b - size) < Math.abs(a - size) ? b : a));
      if (Math.abs(nearest - size) > 0.5) { p.set['font-size'] = `${nearest}px`; changes.size++; }
    }
    if (Object.keys(p.set).length) plan.push(p);
  }
  for (const { el, set } of plan) for (const [k, v] of Object.entries(set)) el.style.setProperty(k, v, 'important');
  return changes;
}

async function settle(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 100)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(500);
}
async function dismiss(page) {
  for (const label of [/^(reject|decline|deny)( all)?$/i, /^(close|no thanks|not now|×|✕|x)$/i]) {
    const btn = page.getByRole('button', { name: label }).first();
    if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 1500 }).catch(() => {});
  }
  await page.keyboard.press('Escape').catch(() => {});
}

const shots = [];
const browser = await chromium.launch();
try {
  for (const [i, url] of urls.entries()) {
    for (const vp of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844, isMobile: true }]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1, isMobile: !!vp.isMobile, hasTouch: !!vp.isMobile });
      const page = await ctx.newPage();
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(2000);
      await dismiss(page);
      await settle(page);
      const clip = { x: 0, y: 0, width: vp.width, height: Math.min(vp.name === 'desktop' ? 2400 : 2000, await page.evaluate(() => document.body.scrollHeight)) };
      const tag = `${i}-${vp.name}`;
      await page.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, `before-${tag}.jpg`), clip, fullPage: true });
      const changes = await page.evaluate(repaint, { colorMap, textOn, fontRoles, fonts, scale, faceCss, googleFonts });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(800);
      await page.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, `after-${tag}.jpg`), clip, fullPage: true });
      shots.push({ url, vp: vp.name, tag, changes });
      console.log(`${url} ${vp.name}: ${changes.color} colour, ${changes.font} font and ${changes.size} size changes`);
      await ctx.close();
    }
  }

  // The page the client sees.
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const onRows = Object.entries(textOn).map(([bg, t]) => `<tr><td>Text on <i style="background:${bg}"></i>${bg}</td><td>text: <i style="background:${t.hex}"></i>${t.hex} <small>${esc(t.ref)}</small></td></tr>`).join('');
  const rows = onRows + Object.entries(colorMap).map(([from, roles]) => `<tr><td><i style="background:${from}"></i>${from}</td><td>${Object.entries(roles).map(([r, t]) => `${r}: <i style="background:${t.hex}"></i>${t.hex} <small>${esc(t.ref)}</small>`).join('<br>')}</td></tr>`).join('');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(brand.name)}: before and after</title>
<style>body{margin:0;font:15px/1.5 system-ui,sans-serif;color:#16181d;background:#fafaf9}main{max-width:1400px;margin:0 auto;padding:40px 32px 80px}h1{font-size:34px;margin:0 0 8px}h2{margin:48px 0 12px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:20px}.pair.mobile{grid-template-columns:repeat(2,minmax(0,390px));justify-content:start}figure{margin:0}img{width:100%;border:1px solid #e3e5e8;border-radius:6px;display:block}figcaption{font-weight:600;margin-bottom:6px}
p{color:#5d6470;max-width:820px}table{border-collapse:collapse;background:#fff}td{border-bottom:1px solid #e3e5e8;padding:6px 12px;font-size:13px;vertical-align:top}td i{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid rgba(0,0,0,.15);vertical-align:-2px;margin-right:6px}small{color:#5d6470}</style></head>
<body><main><small>${esc(brand.name)} · before and after · ${new Date().toISOString().slice(0, 10)}</small>
<h1>The same site, with the codified brand applied</h1>
<p>Left is the live site today. Right is the same page repainted in the browser with the agreed colours, fonts and type scale. It is a preview of the rollout, not a redesign: layout, images and copy are unchanged, and nothing on the live site was touched.</p>
${shots.map((s) => `<h2>${esc(new URL(s.url).pathname)} · ${s.vp}</h2><p>${s.changes.color} colour, ${s.changes.font} font and ${s.changes.size} text size changes.</p>
<div class="pair ${s.vp}"><figure><figcaption>Before</figcaption><img src="before-after/before-${s.tag}.jpg" alt=""></figure><figure><figcaption>After</figcaption><img src="before-after/after-${s.tag}.jpg" alt=""></figure></div>`).join('')}
<h2>Colour changes</h2><table>${rows}</table>
</main></body></html>`;
  fs.writeFileSync(path.join(dir, 'before-after.html'), html);

  // Find-and-replace map for the site's developer.
  const md = [`# Migration map: ${brand.name}`, '', `Generated by \`npm run before-after -- ${slug}\` from \`brand.json\` "migration". Use it in phase 2 and 3 of \`ROLLOUT.md\`.`, '',
    '## Colours', '', '| Old value on the site | Used as | New value | Token | CSS variable |', '|---|---|---|---|---|',
    ...Object.entries(colorMap).flatMap(([from, roles]) => (new Set(Object.values(roles).map((t) => t.ref)).size === 1 ? [['any use', roles.text]] : Object.entries(roles)).map(([role, t]) => `| \`${from}\` | ${role} | \`${t.hex}\` | ${t.ref.startsWith('#') ? 'literal' : `\`${t.ref}\``} | ${t.ref.startsWith('#') ? '' : `\`var(--${t.ref.replace(/\./g, '-')})\``} |`)),
    ...(Object.keys(textOn).length ? ['', '## Text on these backgrounds', '', '| Background on the site | Text becomes | Token |', '|---|---|---|', ...Object.entries(textOn).map(([bg, t]) => `| \`${bg}\` | \`${t.hex}\` | \`${t.ref}\` |`)] : []),
    '', '## Fonts', '', '| Old font-family on the site | New role | New family and weight |', '|---|---|---|',
    ...Object.entries(fontRoles).map(([from, role]) => `| \`${from}\` | ${role} | ${fonts[role].family}${fonts[role].weight ? ` ${fonts[role].weight}` : /bold/i.test(from) ? ' 700' : /medium/i.test(from) ? ' 500' : ' 400'} |`),
    '', '## Type scale', '', `Snap every text size to the nearest step: ${scale.map((s) => `${s}px`).join(', ')}. Fluid \`clamp()\` values are in \`build/tokens.css\`.`, ''];
  fs.mkdirSync(path.join(dir, 'build'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'build', 'migration.md'), md.join('\n'));

  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  await page.goto('file://' + path.join(dir, 'before-after.html'), { waitUntil: 'load' });
  await page.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, 'before-after.jpg'), fullPage: true });
  console.log(`Wrote brands/${slug}/before-after.html, before-after/*.jpg and build/migration.md`);
} finally {
  await browser.close();
}
