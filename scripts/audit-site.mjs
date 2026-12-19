// Audits a live website for an existing brand: colours, fonts, type sizes, spacing,
// logo files, buttons and copy, across the home page and a few key pages.
// Usage: npm run audit -- <brand-slug> [url] [--pages 6]
//        npm run audit -- <brand-slug> --reanalyse    rebuild the analysis and report from audit.json, no crawl
//   url defaults to brand.json "website".
// Output in brands/<slug>/audit/:
//   audit.json      raw data per page plus the analysis (inconsistencies, clusters, contrast)
//   report.html, report.jpg   the visual audit to show the client (screenshots, swatches, type, logos, issues)
//   proposed-brand.json   colours, fonts and contrast pairs read from the site, to codify after gate GA
//   screens/*.jpg   desktop and mobile screenshots, logos/* downloaded logo and icon files
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { brandDir, readJson, writeJson, root } from './lib.mjs';
import { analyse } from './audit/analyse.mjs';
import { renderReport } from './audit/report.mjs';

const args = process.argv.slice(2);
const slug = args[0];
const dir = brandDir(slug);
const brand = readJson(path.join(dir, 'brand.json'));
const flag = (name, def) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : def; };
const url = args.find((a, i) => i > 0 && /^https?:\/\//.test(a)) || brand.website;
const reanalyse = args.includes('--reanalyse');
const maxPages = Number(flag('--pages', 6));
if (!url && !reanalyse) {
  console.error('Give the site URL: npm run audit -- <slug> https://example.com (or set "website" in brand.json).');
  process.exit(1);
}

async function writeOutputs(audit, browser) {
  audit.analysis = analyse(audit.pages, audit.logos);
  writeJson(path.join(out, 'audit.json'), audit);
  writeJson(path.join(out, 'proposed-brand.json'), audit.analysis.proposed);
  fs.writeFileSync(path.join(out, 'report.html'), renderReport(audit, brand));
  const rep = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await rep.goto('file://' + path.join(out, 'report.html'), { waitUntil: 'networkidle' });
  await rep.evaluate(() => document.fonts.ready);
  await rep.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, 'report.jpg'), fullPage: true });
  console.log(`\nWrote brands/${slug}/audit/: audit.json, report.html, report.jpg, proposed-brand.json (${audit.pages.length} pages, ${audit.logos.filter((l) => l.file).length} logo files).`);
  console.log(`${audit.analysis.issues.length} inconsistencies found:`);
  for (const issue of audit.analysis.issues) console.log(`  [${issue.area}] ${issue.text}`);
}

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const out = path.join(dir, 'audit');
fs.mkdirSync(path.join(out, 'screens'), { recursive: true });
fs.mkdirSync(path.join(out, 'logos'), { recursive: true });
const extractSrc = fs.readFileSync(path.join(root, 'scripts', 'audit', 'extract.js'), 'utf8');

// Pages worth auditing, in order of preference, matched against the site's own links.
const KEY_PAGES = [/about|story|our-/i, /shop|collections?\/(all|coffee)|products?$/i, /products?\/[^/]+$/i, /contact|visit|stores|cafes?/i, /blog|journal|learn|brew/i, /subscri|gift|wholesale/i];

async function settle(page) {
  // Scroll through the page so lazy-loaded sections render, then return to the top.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
}

async function dismissPopups(page) {
  // Close cookie banners and newsletter pop-ups with the least-consent option, so they don't skew the audit.
  for (const label of [/^(reject|decline|deny)( all)?$/i, /^(close|no thanks|not now|×|✕|x)$/i]) {
    const btn = page.getByRole('button', { name: label }).first();
    if (await btn.isVisible().catch(() => false)) await btn.click({ timeout: 1500 }).catch(() => {});
  }
  await page.keyboard.press('Escape').catch(() => {});
}

const browser = await chromium.launch();
if (args.includes('--reanalyse')) {
  const audit = readJson(path.join(out, 'audit.json'));
  await writeOutputs(audit, browser);
  await browser.close();
  process.exit(0);
}
const pages = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const queue = [url];
  const done = new Set();
  while (queue.length && pages.length < maxPages) {
    const target = queue.shift();
    if (done.has(target)) continue;
    done.add(target);
    try {
      await page.goto(target, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
      await dismissPopups(page);
      await settle(page);
      await page.evaluate(() => document.fonts.ready);
      const data = await page.evaluate(`(${extractSrc})()`);
      const name = pages.length === 0 ? 'home' : new URL(data.url).pathname.split('/').filter(Boolean).slice(-1)[0] || `page-${pages.length}`;
      data.name = name.replace(/[^a-z0-9-]/gi, '-').slice(0, 40);
      await page.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, 'screens', `${data.name}-desktop.jpg`) });
      data.screens = { desktop: `screens/${data.name}-desktop.jpg` };
      pages.push(data);
      console.log(`Audited ${data.url}`);
      if (pages.length === 1) {
        // Pick the key pages from the home page's own links.
        const links = data.internalLinks.filter((l) => l !== data.url && l.replace(/\/$/, '') !== new URL(url).origin);
        for (const re of KEY_PAGES) {
          const hit = links.find((l) => re.test(new URL(l).pathname) && !queue.includes(l));
          if (hit) queue.push(hit);
        }
      }
    } catch (err) {
      console.warn(`Skipped ${target}: ${err.message.split('\n')[0]}`);
    }
  }
  if (!pages.length) throw new Error(`Could not load ${url}.`);

  // Mobile screenshot of the home page.
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const mp = await mobile.newPage();
  await mp.goto(pages[0].url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await mp.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await mp.waitForTimeout(2500);
  await dismissPopups(mp);
  await mp.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, 'screens', 'home-mobile.jpg') });
  pages[0].screens.mobile = 'screens/home-mobile.jpg';

  // Full-page home screenshot (capped) for the before/after record.
  await page.goto(pages[0].url, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  await dismissPopups(page);
  await settle(page);
  await page.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, 'screens', 'home-full.jpg'), fullPage: true, clip: { x: 0, y: 0, width: 1440, height: 5000 } }).catch(async () => {
    await page.screenshot({ type: 'jpeg', quality: 72, path: path.join(out, 'screens', 'home-full.jpg'), fullPage: true });
  });
  pages[0].screens.full = 'screens/home-full.jpg';

  // Download logo and icon files so the client's real assets sit next to the audit.
  let n = 0;
  const logos = [];
  const seenLogo = new Set();
  const dl = await ctx.newPage();
  for (const p of pages) {
    for (const logo of p.logos) {
      const key = logo.kind === 'svg' ? logo.src.replace(/\s+/g, ' ').slice(0, 500) : logo.src;
      if (seenLogo.has(key)) continue;
      seenLogo.add(key);
      n++;
      const entry = { ...logo, page: p.name };
      if (logo.kind === 'svg') {
        const file = `logos/inline-${n}.svg`;
        let svg = logo.src;
        if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
        fs.writeFileSync(path.join(out, file), svg);
        entry.file = file; entry.format = 'svg'; delete entry.src;
      } else {
        try {
          // Fetch through the browser, so it uses the same network route and headers as the page.
          const res = await dl.goto(logo.src, { timeout: 20000 });
          if (res && res.ok()) {
            const type = res.headers()['content-type'] || '';
            if (/svg/.test(type)) {
              const file = `logos/${logo.kind}-${n}.svg`;
              fs.writeFileSync(path.join(out, file), await res.body());
              entry.file = file; entry.format = 'svg';
            } else {
              // CDNs send whatever the browser accepts (JPEG XL, AVIF, WebP). Re-encode as PNG so any tool can open it.
              const png = await dl.evaluate(async () => {
                const img = document.querySelector('img');
                if (!img) return null;
                await img.decode().catch(() => {});
                const c = document.createElement('canvas');
                c.width = img.naturalWidth; c.height = img.naturalHeight;
                c.getContext('2d').drawImage(img, 0, 0);
                return { data: c.toDataURL('image/png').split(',')[1], width: img.naturalWidth, height: img.naturalHeight };
              });
              if (png) {
                const file = `logos/${logo.kind}-${n}.png`;
                fs.writeFileSync(path.join(out, file), Buffer.from(png.data, 'base64'));
                entry.file = file; entry.format = 'png'; entry.servedAs = type.replace('image/', ''); entry.natural = `${png.width}x${png.height}`;
              } else entry.error = 'could not decode image';
            }
          } else entry.error = `HTTP ${res ? res.status() : 'no response'}`;
        } catch (err) { entry.error = err.message.split('\n')[0]; }
      }
      logos.push(entry);
    }
  }

  await writeOutputs({ site: new URL(url).origin, auditedAt: new Date().toISOString(), pages, logos }, browser);
} finally {
  await browser.close();
}
