// Copies brands/_template into brands/<slug>.
import fs from 'node:fs';
import path from 'node:path';
import { root, readJson, writeJson } from './lib.mjs';

const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
  console.error('Usage: npm run new-brand -- <brand-slug>   (lowercase letters, digits, hyphens)');
  process.exit(1);
}
const dest = path.join(root, 'brands', slug);
if (fs.existsSync(dest)) {
  console.error(`brands/${slug} already exists.`);
  process.exit(1);
}
fs.cpSync(path.join(root, 'brands', '_template'), dest, { recursive: true });
fs.copyFileSync(path.join(root, 'templates', 'DESIGN.md'), path.join(dest, 'DESIGN.md'));
const brand = readJson(path.join(dest, 'brand.json'));
brand.slug = slug;
writeJson(path.join(dest, 'brand.json'), brand);
console.log(`Created brands/${slug}. Fill in DESIGN.md and brand.json, then run palette, type-scale and build.`);
