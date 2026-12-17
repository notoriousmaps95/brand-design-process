// Prints a brand HTML page (by default brand-book.html) to PDF with Playwright's Chromium.
// The page sets its own @page size, so the PDF follows the HTML layout.
// Usage: npm run pdf -- <brand-slug> [page.html]
// Output: brands/<slug>/build/<slug>-<page>.pdf
// Needs Playwright with Chromium: npm i -D playwright && npx playwright install chromium
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { brandDir } from './lib.mjs';

const slug = process.argv[2];
const dir = brandDir(slug);
const page = process.argv[3] || 'brand-book.html';
const src = path.join(dir, page);
if (!fs.existsSync(src)) {
  console.error(`No ${page} in brands/${slug}.`);
  process.exit(1);
}

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const out = path.join(dir, 'build', `${slug}-${path.basename(page, '.html')}.pdf`);
fs.mkdirSync(path.dirname(out), { recursive: true });
const browser = await chromium.launch();
try {
  const tab = await browser.newPage();
  await tab.goto(pathToFileURL(src).href, { waitUntil: 'networkidle' });
  await tab.evaluate(() => document.fonts.ready);
  await tab.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
} finally {
  await browser.close();
}
console.log(`Wrote ${path.relative(process.cwd(), out)}`);
