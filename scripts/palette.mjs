// Generates 11-step OKLCH ramps (50..950) from each seed colour in brand.json
// and writes them as W3C DTCG 2025.10 colour tokens to tokens/color.json.
import path from 'node:path';
import Color from 'colorjs.io';
import { brandDir, readJson, writeJson } from './lib.mjs';

const dir = brandDir(process.argv[2]);
const brand = readJson(path.join(dir, 'brand.json'));

// Target lightness per step; chroma tapers towards the light and dark ends.
const steps = {
  50: 0.97, 100: 0.93, 200: 0.87, 300: 0.79, 400: 0.70,
  500: 0.61, 600: 0.52, 700: 0.44, 800: 0.36, 900: 0.28, 950: 0.21,
};
const chromaScale = (l) => Math.max(0.15, 1 - Math.abs(l - 0.58) * 1.9);

const tokens = { color: { $type: 'color' } };
for (const [name, seed] of Object.entries(brand.colors)) {
  const base = new Color(seed).to('oklch');
  const [, c, h] = base.coords;
  const ramp = { $description: `Ramp generated from seed ${seed}` };
  for (const [step, l] of Object.entries(steps)) {
    const col = new Color('oklch', [l, (c || 0) * chromaScale(l), h || 0]).toGamut({ space: 'srgb' });
    const srgb = col.to('srgb');
    ramp[step] = {
      $value: {
        colorSpace: 'oklch',
        components: col.coords.map((v) => Number((v || 0).toFixed(4))),
        hex: srgb.toString({ format: 'hex', collapse: false }),
      },
    };
  }
  ramp.seed = { $value: { colorSpace: 'srgb', components: new Color(seed).to('srgb').coords.map((v) => Number(v.toFixed(4))), hex: seed.toLowerCase() } };
  tokens.color[name] = ramp;
}
writeJson(path.join(dir, 'tokens', 'color.json'), tokens);
console.log(`Wrote ${Object.keys(brand.colors).length} ramps to ${path.relative(process.cwd(), path.join(dir, 'tokens', 'color.json'))}`);
