// Turns raw per-page audit data into clusters, inconsistencies and a proposed brand.json.
import Color from 'colorjs.io';

const sum = (objs) => objs.reduce((acc, o) => { for (const [k, v] of Object.entries(o || {})) acc[k] = (acc[k] || 0) + v; return acc; }, {});
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
const pct = (n, d) => (d ? Math.round((n / d) * 1000) / 10 : 0);
const contrast = (fg, bg) => new Color(bg).contrast(new Color(fg), 'WCAG21');
const SYSTEM_FONTS = /^(arial|helvetica|helvetica neue|times|times new roman|georgia|verdana|tahoma|system-ui|-apple-system|blinkmacsystemfont|segoe ui|roboto|sans-serif|serif|monospace|courier new)$/i;
const ICON_FONTS = /icon|awesome|material symbols|glyph/i;
// "Brandon Grotesque Bold" and "Brandon Grotesque Regular" are one family loaded as two.
const WEIGHT_WORDS = /[\s-]+(thin|hairline|extra ?light|ultra ?light|light|book|regular|normal|roman|medium|semi ?bold|demi ?bold|bold|extra ?bold|ultra ?bold|black|heavy|italic|oblique|\d{3})$/i;
const superFamily = (name) => { let n = name, prev; do { prev = n; n = n.replace(WEIGHT_WORDS, ''); } while (n !== prev); return n.trim() || name; };

function casing(t) {
  const letters = t.replace(/[^A-Za-z ]/g, '').trim();
  if (letters.length < 2) return null;
  if (letters === letters.toUpperCase()) return 'UPPER CASE';
  const words = letters.split(/\s+/).filter((w) => w.length > 3);
  if (words.length > 1 && words.every((w) => w[0] === w[0].toUpperCase())) return 'Title Case';
  if (letters[0] === letters[0].toLowerCase()) return 'lower case';
  return 'Sentence case';
}

export function analyse(pages, logos) {
  const issues = [];
  const add = (area, severity, text, detail = null) => issues.push({ area, severity, text, detail });

  // ---------- Colour ----------
  const colors = {};
  for (const p of pages) for (const [hex, roles] of Object.entries(p.colors)) {
    colors[hex] ??= { text: 0, background: 0, border: 0, fill: 0 };
    for (const r of Object.keys(roles)) colors[hex][r] += roles[r];
  }
  const weight = (r) => r.text / 20 + r.background + r.border * 2 + r.fill * 4; // rough "how visible" score
  const list = Object.entries(colors).map(([hex, roles]) => {
    const c = new Color(hex).to('oklch');
    return { hex, roles, score: weight(roles), l: c.coords[0], c: c.coords[1] || 0, h: c.coords[2] || 0 };
  }).sort((a, b) => b.score - a.score);
  const totalScore = list.reduce((a, b) => a + b.score, 0);
  const clusters = [];
  for (const col of list) {
    const hit = clusters.find((cl) => new Color(cl.hex).deltaE(new Color(col.hex), 'OK') < 0.03);
    if (hit) { hit.members.push(col); hit.score += col.score; }
    else clusters.push({ hex: col.hex, l: col.l, c: col.c, h: col.h, members: [col], score: col.score });
  }
  for (const cl of clusters) {
    cl.share = pct(cl.score, totalScore);
    cl.neutral = cl.c < 0.02;
    cl.roles = cl.members.reduce((acc, m) => { for (const [k, v] of Object.entries(m.roles)) acc[k] = (acc[k] || 0) + v; return acc; }, {});
  }
  clusters.sort((a, b) => b.score - a.score);
  const significant = clusters.filter((cl) => cl.share >= 0.3);
  for (const cl of significant) {
    const real = cl.members.filter((m) => m.score / cl.score >= 0.02);
    if (real.length > 1) add('colour', 'medium', `${real.length} near-identical shades: ${real.map((m) => m.hex).join(', ')}. Keep them apart only if the difference is intentional; otherwise merge into one.`, { cluster: cl.hex });
  }
  const chromatic = significant.filter((cl) => !cl.neutral);
  if (chromatic.length > 6) add('colour', 'medium', `${chromatic.length} distinct brand-looking colours in use. A tight palette usually has 3 to 5.`);
  const greys = significant.filter((cl) => cl.neutral && cl.l > 0.12 && cl.l < 0.97);
  if (greys.length > 5) add('colour', 'low', `${greys.length} different greys in use. Most systems need 3 or 4 steps.`);

  // Contrast on real text/background pairs.
  const pairs = {};
  for (const p of pages) for (const pr of p.pairs) {
    const key = `${pr.fg}|${pr.bg}|${pr.large}`;
    pairs[key] ??= { ...pr, chars: 0, pages: [] };
    pairs[key].chars += pr.chars;
    if (!pairs[key].pages.includes(p.name)) pairs[key].pages.push(p.name);
  }
  const pairList = Object.values(pairs).map((pr) => {
    const ratio = contrast(pr.fg, pr.bg);
    const need = pr.large ? 3 : 4.5;
    return { ...pr, ratio: Math.round(ratio * 100) / 100, need, pass: ratio >= need };
  }).sort((a, b) => b.chars - a.chars);
  const textChars = pairList.reduce((a, b) => a + b.chars, 0);
  const failing = pairList.filter((pr) => !pr.pass && pr.chars >= 8);
  if (failing.length) {
    const failChars = failing.reduce((a, b) => a + b.chars, 0);
    add('accessibility', 'high', `${failing.length} text colour pairs fail WCAG AA contrast, covering ${pct(failChars, textChars)}% of the text checked.`, { pairs: failing.slice(0, 12).map((f) => `${f.fg} on ${f.bg} (${f.ratio}:1, needs ${f.need}:1) "${f.sample}"`) });
  }

  // ---------- Typography ----------
  const fonts = {};
  for (const p of pages) for (const [fam, f] of Object.entries(p.fonts)) {
    fonts[fam] ??= { chars: 0, elements: 0, weights: {}, sizes: {}, tags: {}, stack: f.stack };
    const t = fonts[fam];
    t.chars += f.chars; t.elements += f.elements;
    t.weights = sum([t.weights, f.weights]); t.sizes = sum([t.sizes, f.sizes]); t.tags = sum([t.tags, f.tags]);
  }
  const fontChars = Object.values(fonts).reduce((a, b) => a + b.chars, 0);
  const fontList = Object.entries(fonts).map(([family, f]) => ({ family, ...f, share: pct(f.chars, fontChars), system: SYSTEM_FONTS.test(family), icon: ICON_FONTS.test(family) }))
    .sort((a, b) => b.chars - a.chars);
  const textFonts = fontList.filter((f) => !f.icon);
  const groups = {};
  for (const f of textFonts) (groups[superFamily(f.family)] ??= []).push(f);
  for (const [fam, members] of Object.entries(groups)) {
    const used = members.filter((m) => m.chars > 20);
    if (used.length > 1) add('typography', 'medium', `${fam} is loaded as ${used.length} separate font families, one per weight (${used.map((m) => m.family).join(', ')}). It should be one family with weights, so bold and regular switch cleanly and fallbacks behave.`);
  }
  const families = Object.entries(groups).map(([family, members]) => ({ family, members: members.map((m) => m.family), chars: members.reduce((a, m) => a + m.chars, 0), share: Math.round(members.reduce((a, m) => a + m.share, 0) * 10) / 10, system: members.every((m) => m.system) })).sort((a, b) => b.chars - a.chars);
  const realFonts = families.filter((f) => f.share >= 1);
  if (realFonts.length > 3) add('typography', 'medium', `${realFonts.length} font families carry real text: ${realFonts.map((f) => f.family).join(', ')}. Two, or three at most, is the norm.`);
  const stray = families.filter((f) => f.share < 1 && f.chars > 20);
  if (stray.length) add('typography', 'low', `Stray fonts used in a few places only: ${stray.map((f) => `${f.family} (${f.share}%)`).join(', ')}.`);
  const sys = realFonts.filter((f) => f.system);
  if (sys.length) add('typography', 'low', `System or fallback fonts carry text: ${sys.map((f) => f.family).join(', ')}. Check whether a brand font failed to load or was never set.`);
  // @font-face weights that contradict the file's own name (a "Bold" file declared as 450) break bold text.
  const NAMED = { thin: 100, light: 300, book: 400, regular: 400, medium: 500, semibold: 600, bold: 700, black: 900, heavy: 900 };
  const faces = new Map();
  for (const p of pages) for (const f of p.fontFaces || []) faces.set(`${f.family}|${f.weight}|${f.style}`, f);
  const wrong = [...faces.values()].filter((f) => {
    const word = Object.keys(NAMED).find((w) => new RegExp(`\\b${w}\\b`, 'i').test(f.family.replace(/semi ?bold/i, 'semibold')));
    return word && /^\d+$/.test(f.weight) && Math.abs(NAMED[word] - Number(f.weight)) >= 200;
  });
  if (wrong.length) add('typography', 'medium', `${wrong.length} font files declare the wrong weight: ${wrong.slice(0, 5).map((f) => `"${f.family}" as ${f.weight}`).join(', ')}. Browsers then fake bold or pick the wrong file.`);
  const sizes = sum(pages.map((p) => p.fontSizes));
  const sizeTotal = total(sizes);
  const usedSizes = Object.entries(sizes).filter(([, n]) => n / sizeTotal >= 0.003).map(([s]) => Number(s)).sort((a, b) => a - b);
  if (usedSizes.length > 9) add('typography', 'medium', `${usedSizes.length} different text sizes in use (${usedSizes.join(', ')} px). A type scale usually needs 6 to 8.`);
  const weights = sum(textFonts.map((f) => f.weights));
  const usedWeights = Object.entries(weights).filter(([, n]) => n >= 3).map(([w]) => Number(w)).sort();
  if (usedWeights.length > 4) add('typography', 'low', `${usedWeights.length} font weights in use (${usedWeights.join(', ')}).`);
  const lineHeights = sum(pages.map((p) => p.lineHeights));

  // ---------- Spacing and shape ----------
  const spacing = sum(pages.map((p) => p.spacing));
  const spTotal = total(spacing);
  const onGrid = (base) => Object.entries(spacing).reduce((a, [v, n]) => a + (Number(v) % base === 0 ? n : 0), 0) / spTotal;
  const base = onGrid(8) >= 0.8 ? 8 : 4;
  const offGrid = Object.entries(spacing).filter(([v, n]) => Number(v) % base !== 0 && n / spTotal >= 0.005).map(([v]) => Number(v)).sort((a, b) => a - b);
  const spacingValues = Object.entries(spacing).filter(([, n]) => n / spTotal >= 0.005).length;
  if (onGrid(base) < 0.85) add('spacing', 'low', `Only ${Math.round(onGrid(base) * 100)}% of spacing values sit on a ${base} px grid. Off-grid values: ${offGrid.slice(0, 14).join(', ')} px.`);
  if (spacingValues > 14) add('spacing', 'low', `${spacingValues} distinct spacing values in regular use. A spacing scale usually has 8 to 10 steps.`);
  const radii = sum(pages.map((p) => p.radii));
  const usedRadii = Object.entries(radii).filter(([, n]) => n >= 3).map(([r]) => r);
  if (usedRadii.length > 3) add('shape', 'low', `${usedRadii.length} different corner radii (${usedRadii.join(', ')}). Pick one or two.`);

  // ---------- Buttons and casing ----------
  const buttons = pages.flatMap((p) => p.buttons.map((b) => ({ ...b, page: p.name })));
  const btnStyles = {};
  for (const b of buttons) {
    const key = [b.background, b.color, b.radius, b.font, b.transform].join('|');
    btnStyles[key] ??= { ...b, count: 0 };
    btnStyles[key].count++;
  }
  const buttonStyles = Object.values(btnStyles).sort((a, b) => b.count - a.count);
  const filled = buttonStyles.filter((b) => b.background && b.background !== 'image');
  if (filled.length > 3) add('components', 'medium', `${filled.length} different button styles (colour, corner, font or casing). Most brands need a primary, a secondary and a text link.`);
  const caseOf = (list) => list.reduce((acc, t) => { const c = casing(t); if (c) acc[c] = (acc[c] || 0) + 1; return acc; }, {});
  const btnTexts = pages.flatMap((p) => p.copy.buttons);
  const btnCase = caseOf(btnTexts);
  // Buttons styled with text-transform look upper case whatever the source text says.
  if (Object.keys(btnCase).length > 1 && !buttons.every((b) => b.transform === 'uppercase')) add('voice', 'low', `Buttons mix casing styles: ${Object.entries(btnCase).map(([k, v]) => `${k} ${v}`).join(', ')}.`);
  const headCase = caseOf(pages.flatMap((p) => [...p.copy.h1, ...p.copy.h2]));
  if (Object.keys(headCase).filter((k) => headCase[k] > 1).length > 1) add('voice', 'low', `Headings mix casing styles: ${Object.entries(headCase).map(([k, v]) => `${k} ${v}`).join(', ')}.`);

  // ---------- Logos ----------
  const brandLogos = logos.filter((l) => ['img', 'svg'].includes(l.kind));
  const headerLogos = brandLogos.filter((l) => l.where === 'header');
  if (!brandLogos.some((l) => l.format === 'svg')) add('logo', 'medium', 'The logo is only served as a raster image (no SVG). It will blur on large screens and print. We need the master vector file from the client.');
  const headerFiles = new Set(headerLogos.map((l) => l.file || l.src));
  if (headerFiles.size > 2) add('logo', 'low', `${headerFiles.size} different logo files appear in the header across pages.`);
  const icons = logos.filter((l) => l.kind === 'icon');
  if (!icons.length) add('logo', 'medium', 'No favicon declared.');
  if (!icons.some((l) => /apple-touch-icon/.test(String(l.rel)))) add('logo', 'low', 'No Apple touch icon, so saved-to-home-screen shortcuts use a screenshot.');
  if (!logos.some((l) => l.kind === 'og-image')) add('logo', 'low', 'No social share image (og:image), so links shared on social show no brand image.');

  // ---------- Voice statistics (the qualitative read is written by hand in AUDIT.md) ----------
  const paras = pages.flatMap((p) => p.copy.paragraphs);
  const sentences = paras.flatMap((t) => t.split(/(?<=[.!?])\s+/)).filter((s) => s.split(' ').length > 2);
  const words = paras.join(' ').toLowerCase().match(/[a-z']+/g) || [];
  const count = (re) => words.filter((w) => re.test(w)).length;
  const voice = {
    paragraphsSampled: paras.length,
    avgWordsPerSentence: sentences.length ? Math.round((words.length / sentences.length) * 10) / 10 : 0,
    exclamations: paras.join(' ').split('!').length - 1,
    we: count(/^(we|our|us|we're|we've)$/), you: count(/^(you|your|you're|yours)$/),
    buttonCasing: btnCase, headingCasing: headCase,
  };
  if (voice.avgWordsPerSentence > 24) add('voice', 'low', `Long sentences: ${voice.avgWordsPerSentence} words on average in body copy.`);

  // ---------- Proposed brand.json (read from the site, to codify after gate GA) ----------
  const chroma = clusters.filter((cl) => !cl.neutral && cl.share >= 0.3);
  // Neutral seed: the neutral that carries the most text (usually the body text colour).
  const neutrals = clusters.filter((cl) => cl.neutral && cl.l < 0.95).sort((a, b) => (b.roles.text || 0) - (a.roles.text || 0));
  const proposedColors = {};
  ['primary', 'secondary', 'accent'].forEach((role, i) => { if (chroma[i]) proposedColors[role] = chroma[i].hex; });
  const neutralPick = neutrals[0] || clusters.find((cl) => cl.neutral);
  if (neutralPick) proposedColors.neutral = neutralPick.hex;
  const byTag = (tags) => textFonts.map((f) => ({ f, n: tags.reduce((a, t) => a + (f.tags[t] || 0), 0) })).sort((a, b) => b.n - a.n)[0]?.f;
  const display = byTag(['h1', 'h2', 'h3']) || textFonts[0];
  const body = byTag(['p', 'li', 'span']) || textFonts[0];
  const fontEntry = (f) => f && { family: superFamily(f.family), loadedAs: groups[superFamily(f.family)]?.map((m) => m.family), fallback: f.stack.split(',').slice(1).join(',').trim() || 'sans-serif', licence: 'unknown: check with the client' };
  const migration = { colors: {}, fonts: {} };
  for (const cl of clusters) for (const m of cl.members) migration.colors[m.hex] = cl.hex;
  for (const f of textFonts) migration.fonts[f.family] = superFamily(f.family) === superFamily(body?.family || '') ? 'body' : superFamily(f.family) === superFamily(display?.family || '') ? 'display' : 'body';
  const proposed = {
    note: 'Read from the live site by npm run audit. Copy what the client keeps into brand.json after gate GA. Colour roles are guesses by usage: check them.',
    colors: proposedColors,
    fonts: { display: fontEntry(display), body: fontEntry(body) },
    observedTextPairs: Object.values(pairList.reduce((acc, p) => { const k = p.fg + p.bg; acc[k] ??= { fg: p.fg, bg: p.bg, ratio: p.ratio, pass: true, chars: 0 }; acc[k].chars += p.chars; acc[k].pass &&= p.pass; return acc; }, {})).filter((p) => p.chars >= 30).sort((a, b) => b.chars - a.chars).slice(0, 15),
    migration,
  };

  const order = { high: 0, medium: 1, low: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);
  return {
    issues,
    colour: { clusters: clusters.slice(0, 40).map(({ members, ...rest }) => ({ ...rest, members: members.map((m) => ({ hex: m.hex, roles: m.roles })) })), distinctColours: list.length },
    contrast: { pairs: pairList.slice(0, 60), failing: failing.length, textChars },
    typography: { families: fontList, groups: families, sizes: usedSizes, sizeUse: sizes, weights: usedWeights, lineHeights },
    spacing: { base, onGrid: Math.round(onGrid(base) * 100), values: spacing, offGrid, radii },
    buttons: buttonStyles.slice(0, 16),
    voice,
    customProps: Object.assign({}, ...pages.map((p) => p.customProps)),
    proposed,
  };
}
