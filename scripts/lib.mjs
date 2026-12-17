import fs from 'node:fs';
import path from 'node:path';

export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

export function brandDir(slug) {
  if (!slug) {
    console.error('Usage: npm run <script> -- <brand-slug>');
    process.exit(1);
  }
  const dir = path.join(root, 'brands', slug);
  if (!fs.existsSync(dir)) {
    console.error(`No brand folder at brands/${slug}. Run: npm run new-brand -- ${slug}`);
    process.exit(1);
  }
  return dir;
}

export const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const writeJson = (p, data) => {
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2) + '\n');
};
