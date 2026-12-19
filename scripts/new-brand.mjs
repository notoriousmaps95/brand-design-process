// Copies brands/_template and the process templates into brands/<slug>.
// Usage:
//   npm run new-brand -- <slug> [Brand name]                         new brand from a blank page
//   npm run new-brand -- <slug> [Brand name] --existing <website>     existing brand: audit track
import fs from 'node:fs';
import path from 'node:path';
import { root, readJson, writeJson } from './lib.mjs';

const args = process.argv.slice(2);
const ei = args.indexOf('--existing');
const website = ei > -1 ? args[ei + 1] : null;
if (ei > -1) args.splice(ei, 2);
const slug = args[0];
if (!slug || !/^[a-z0-9-]+$/.test(slug) || (ei > -1 && !/^https?:\/\//.test(website || ''))) {
  console.error('Usage: npm run new-brand -- <brand-slug> [Brand name] [--existing https://their-site.com]   (slug: lowercase letters, digits, hyphens)');
  process.exit(1);
}
const dest = path.join(root, 'brands', slug);
if (fs.existsSync(dest)) {
  console.error(`brands/${slug} already exists.`);
  process.exit(1);
}
fs.cpSync(path.join(root, 'brands', '_template'), dest, { recursive: true });
const name = args.slice(1).join(' ').trim();
const files = website ? ['DESIGN.md', 'BRIEF.md', 'LOGO-RATIONALE.md', 'AUDIT.md', 'ROLLOUT.md'] : ['DESIGN.md', 'BRIEF.md', 'LOGO-RATIONALE.md'];
for (const file of files) {
  let text = fs.readFileSync(path.join(root, 'templates', file), 'utf8');
  if (name) text = text.replaceAll('<Brand name>', name);
  if (website) text = text.replaceAll('<website>', website);
  if (website && file === 'DESIGN.md') text = text.replace(/\| G1 Strategy and name \| 2 \| pending \| \| \| \|\n/, '| GA Audit and change level | A2 | pending | | | |\n');
  fs.writeFileSync(path.join(dest, file), text);
}
const brand = readJson(path.join(dest, 'brand.json'));
brand.slug = slug;
if (name) brand.name = name;
if (website) {
  brand.track = 'existing';
  brand.website = website;
  // Filled at step A2: keep, fix or replace for each part of the brand, and the change level.
  brand.scope = { level: 'undecided', logo: 'undecided', colour: 'undecided', type: 'undecided', voice: 'undecided', layout: 'undecided' };
  brand.migration = { colors: {}, fonts: {} };
}
writeJson(path.join(dest, 'brand.json'), brand);
console.log(website
  ? `Created brands/${slug} on the existing-brand track. Next: npm run audit -- ${slug}`
  : `Created brands/${slug}. Start with BRIEF.md, then DESIGN.md. Run npm run status -- ${slug} to see the next step.`);
