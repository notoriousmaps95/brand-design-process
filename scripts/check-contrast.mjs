// Checks the text/background pairs listed in brand.json against WCAG 2 (4.5:1) and reports APCA Lc.
import path from 'node:path';
import Color from 'colorjs.io';
import { brandDir, readJson } from './lib.mjs';

const dir = brandDir(process.argv[2]);
const brand = readJson(path.join(dir, 'brand.json'));
const tokens = readJson(path.join(dir, 'tokens', 'color.json'));
// A pair entry is a token reference (color.blue.700) or a literal hex (#ffffff), handy for colours kept from an existing site.
const get = (ref) => (ref.startsWith('#') ? ref : ref.split('.').reduce((o, k) => o?.[k], tokens)?.$value?.hex);

let failed = 0;
for (const [fgRef, bgRef] of brand.contrastPairs) {
  const fg = get(fgRef), bg = get(bgRef);
  if (!fg || !bg) { console.log(`?  ${fgRef} on ${bgRef}: token not found`); failed++; continue; }
  const wcag = new Color(bg).contrast(new Color(fg), 'WCAG21');
  const apca = Math.abs(new Color(bg).contrast(new Color(fg), 'APCA'));
  const ok = wcag >= 4.5;
  if (!ok) failed++;
  console.log(`${ok ? 'ok' : 'FAIL'}  ${fgRef} on ${bgRef}: WCAG ${wcag.toFixed(2)}:1, APCA Lc ${apca.toFixed(0)}`);
}
process.exit(failed ? 1 : 0);
