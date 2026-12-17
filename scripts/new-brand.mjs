// Copies brands/_template and the DESIGN, BRIEF and LOGO-RATIONALE templates into brands/<slug>.
// Usage: npm run new-brand -- <slug> [Brand name]
import fs from 'node:fs';
import path from 'node:path';
import { root, readJson, writeJson } from './lib.mjs';

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Usage: npm run new-brand -- <brand-slug> [Brand name]   (slug: lowercase letters, digits, hyphens)');
  process.exit(1);
}
const dest = path.join(root, 'brands', slug);
if (fs.existsSync(dest)) {
  console.error(`brands/${slug} already exists.`);
  process.exit(1);
}
fs.cpSync(path.join(root, 'brands', '_template'), dest, { recursive: true });
const name = process.argv.slice(3).join(' ').trim();
for (const file of ['DESIGN.md', 'BRIEF.md', 'LOGO-RATIONALE.md']) {
  let text = fs.readFileSync(path.join(root, 'templates', file), 'utf8');
  if (name) text = text.replace('<Brand name>', name);
  fs.writeFileSync(path.join(dest, file), text);
}
const brand = readJson(path.join(dest, 'brand.json'));
brand.slug = slug;
if (name) brand.name = name;
writeJson(path.join(dest, 'brand.json'), brand);
console.log(`Created brands/${slug}. Start with BRIEF.md, then DESIGN.md. Run npm run status -- ${slug} to see the next step.`);
