// Builds a fluid type scale with utopia-core and writes DTCG tokens to tokens/typography.json.
// Each size stores its max value as the token and the fluid clamp() in $extensions.
import path from 'node:path';
import { calculateTypeScale } from 'utopia-core';
import { brandDir, readJson, writeJson } from './lib.mjs';

const dir = brandDir(process.argv[2]);
const brand = readJson(path.join(dir, 'brand.json'));
const scale = calculateTypeScale(brand.typeScale);

const sizes = { $type: 'dimension' };
for (const s of scale) {
  const key = s.step >= 0 ? `step-${s.step}` : `step-minus-${Math.abs(s.step)}`;
  sizes[key] = {
    $value: { value: Number(s.maxFontSize.toFixed(2)), unit: 'px' },
    $extensions: { 'studio.brand.fluid': s.clamp, 'studio.brand.min': Number(s.minFontSize.toFixed(2)) },
  };
}
const family = (f) => ({ $value: [f.family, ...f.fallback.split(',').map((x) => x.trim())] });
const tokens = {
  font: {
    family: { $type: 'fontFamily', display: family(brand.fonts.display), body: family(brand.fonts.body) },
    size: sizes,
    weight: { $type: 'fontWeight', regular: { $value: 400 }, medium: { $value: 500 }, bold: { $value: 700 } },
    lineHeight: { $type: 'number', tight: { $value: 1.1 }, snug: { $value: 1.3 }, normal: { $value: 1.55 } },
  },
};
writeJson(path.join(dir, 'tokens', 'typography.json'), tokens);
console.log(`Wrote ${scale.length} type steps to tokens/typography.json`);
