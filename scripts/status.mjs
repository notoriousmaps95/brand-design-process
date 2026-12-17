// Shows where a brand is in the eight-step process: which step outputs exist,
// which client gates are signed off, and what to do next.
// Usage: npm run status -- <brand-slug>
import fs from 'node:fs';
import path from 'node:path';
import { root, brandDir, readJson } from './lib.mjs';

const slug = process.argv[2];
const dir = brandDir(slug);
const has = (rel) => fs.existsSync(path.join(dir, rel));
const read = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '');

// Split a markdown file into { "1": body, "2": body, ... } by "## N." headings.
function sections(text) {
  const out = {};
  let key = null;
  for (const line of text.split('\n')) {
    const m = line.match(/^## (\d+)\./);
    if (m) { key = m[1]; out[key] = ''; continue; }
    if (key) out[key] += line + '\n';
  }
  return out;
}
const norm = (s = '') => s.replace(/\s+/g, ' ').trim();

const design = read(path.join(dir, 'DESIGN.md'));
const mine = sections(design);
const tmpl = sections(read(path.join(root, 'templates', 'DESIGN.md')));
const filled = (n) => Boolean(mine[n]) && norm(mine[n]) !== norm(tmpl[n]);

// Gate rows look like: | G1 Strategy and name | 2 | approved | 2026-12-17 | Name | Notes |
const gates = {};
for (const line of design.split('\n')) {
  const m = line.match(/^\|\s*(G\d)\b[^|]*\|[^|]*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|/);
  if (m) gates[m[1]] = { status: m[2].toLowerCase(), date: m[3], who: m[4] };
}

const dirHasFiles = (rel, ext) => has(rel) && fs.readdirSync(path.join(dir, rel)).some((f) => f.endsWith(ext));
// The build is current when every colour hex in tokens/color.json appears in build/tokens.css.
function buildCurrent() {
  if (!has('build/tokens.css') || !has('tokens/color.json')) return false;
  const css = read(path.join(dir, 'build', 'tokens.css')).toLowerCase();
  const hexes = [...read(path.join(dir, 'tokens', 'color.json')).matchAll(/"hex":\s*"(#[0-9a-fA-F]{6})"/g)].map((m) => m[1].toLowerCase());
  return hexes.length > 0 && hexes.every((h) => css.includes(h));
}
const brand = has('brand.json') ? readJson(path.join(dir, 'brand.json')) : {};
const template = readJson(path.join(root, 'brands', '_template', 'brand.json'));
const seedsChanged = JSON.stringify(brand.colors) !== JSON.stringify(template.colors);

const items = [
  { id: '1', label: 'Brief and discovery (DESIGN.md section 1)', done: filled('1') },
  { id: '2', label: 'Strategy, name, personality and voice (DESIGN.md sections 2 to 4)', done: filled('2') && filled('3') && filled('4') },
  { gate: 'G1', label: 'Client signs off strategy and name' },
  { id: '3', label: 'Colour (brand.json seeds, tokens/color.json, contrast check)', done: seedsChanged && has('tokens/color.json') },
  { id: '4', label: 'Typography (tokens/typography.json)', done: has('tokens/typography.json') },
  { id: '5a', label: 'Logo ideas and concepts (LOGO-RATIONALE.md, logo-concepts.html)', done: has('logo-concepts.html') },
  { gate: 'G2', label: 'Client picks a logo direction' },
  { id: '5b', label: 'Logo refinements and final files (assets/logo/final/*.svg)', done: dirHasFiles('assets/logo/final', '.svg') },
  { gate: 'G3', label: 'Client approves the refined logo' },
  { id: '6', label: 'Tokens build (build/tokens.css matches current colour tokens)', done: buildCurrent() },
  { id: '7', label: 'Figma library (link in DESIGN.md)', done: /figma\.com\/(design|file)\//.test(design) },
  { id: '8', label: 'Brand book and applications (brand-book.html and PDF in build/)', done: has('brand-book.html') && dirHasFiles('build', '.pdf') },
  { gate: 'G4', label: 'Client accepts final handover' },
];

console.log(`\n${brand.name || slug}  (brands/${slug})\n`);
let next = null;
let blockedBy = null;
const ahead = [];
for (const item of items) {
  if (item.gate) {
    const g = gates[item.gate];
    const ok = g?.status === 'approved';
    const state = !g ? 'no row in DESIGN.md section 0' : ok ? `approved ${g.date} by ${g.who}` : g.status || 'pending';
    console.log(`${ok ? '✓' : '○'}  GATE ${item.gate}  ${item.label}: ${state}`);
    if (!ok && !next) { next = `Get client sign-off for ${item.gate}: ${item.label.toLowerCase()}.`; blockedBy = item.gate; }
    continue;
  }
  console.log(`${item.done ? '✓' : '○'}  ${item.id.padEnd(3)}  ${item.label}`);
  if (item.done && blockedBy) ahead.push(item.id);
  if (!item.done && !next) next = `Step ${item.id}: ${item.label}.`;
}
console.log(`\nNext: ${next || 'All steps done and all gates approved.'}`);
if (ahead.length) console.log(`Warning: step ${ahead.join(', ')} has output, but gate ${blockedBy} is not approved yet. Treat that work as draft.`);
console.log('');
