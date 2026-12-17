// Compiles brands/<slug>/tokens/*.json (DTCG) into CSS variables, JS and flat JSON.
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { brandDir } from './lib.mjs';

const dir = brandDir(process.argv[2]);

// DTCG 2025.10 colour objects -> hex for CSS/JS output.
StyleDictionary.registerTransform({
  name: 'brand/color-object',
  type: 'value',
  transitive: true,
  filter: (t) => (t.$type ?? t.type) === 'color' && typeof (t.$value ?? t.value) === 'object',
  transform: (t) => (t.$value ?? t.value).hex,
});
// DTCG dimension objects -> CSS lengths; use the fluid clamp() when present.
StyleDictionary.registerTransform({
  name: 'brand/dimension-object',
  type: 'value',
  transitive: true,
  filter: (t) => (t.$type ?? t.type) === 'dimension',
  transform: (t) => {
    const fluid = t.$extensions?.['studio.brand.fluid'];
    if (fluid) return fluid;
    const v = t.$value ?? t.value;
    return typeof v === 'object' ? `${v.value}${v.unit}` : v;
  },
});
// fontFamily arrays -> CSS font stacks.
StyleDictionary.registerTransform({
  name: 'brand/font-family',
  type: 'value',
  filter: (t) => (t.$type ?? t.type) === 'fontFamily',
  transform: (t) => (t.$value ?? t.value).map((f) => (/\s/.test(f) && !f.includes('-') ? `"${f}"` : f)).join(', '),
});

const transforms = ['name/kebab', 'brand/color-object', 'brand/dimension-object', 'brand/font-family'];
const sd = new StyleDictionary({
  source: [path.join(dir, 'tokens', '*.json')],
  usesDtcg: true,
  log: { verbosity: 'default' },
  platforms: {
    css: { transforms, buildPath: path.join(dir, 'build') + '/', files: [{ destination: 'tokens.css', format: 'css/variables' }] },
    js: { transforms: ['name/camel', ...transforms.slice(1)], buildPath: path.join(dir, 'build') + '/', files: [{ destination: 'tokens.js', format: 'javascript/es6' }] },
    json: { transforms, buildPath: path.join(dir, 'build') + '/', files: [{ destination: 'tokens.flat.json', format: 'json/flat' }] },
  },
});
await sd.buildAllPlatforms();
