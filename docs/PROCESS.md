# Brand design language process

Eight steps, each with an output that lives in `brands/<slug>/`. Claude runs the steps; a designer reviews at the marked gates.

| # | Step | Output | Tools |
|---|---|---|---|
| 1 | Brief and discovery | `DESIGN.md` sections 1 to 2 | Claude, client interview, competitor scan |
| 2 | Strategy, personality, voice | `DESIGN.md` sections 3 to 4 | Claude, brand-voice skills |
| | **Gate: client signs off strategy** | | |
| 3 | Colour | `brand.json` seeds, `tokens/color.json` | `npm run palette`, `npm run check` (Color.js) |
| 4 | Typography | `tokens/typography.json` | `npm run type-scale` (utopia-core), OFL fonts |
| 5 | Logo and marks | `LOGO-RATIONALE.md` first, then `assets/logo/*.svg` (light and reversed), `logo-concepts.html` | Brand ideas, then 8+ concepts drawn as SVG or from image models via VTracer, SVGO, designer |
| | **Gate: client picks a direction** | | |
| 6 | Tokens build | `build/tokens.css`, `tokens.js`, `tokens.flat.json` | `npm run build` (Style Dictionary) |
| 7 | Figma library | Variables, styles, guideline pages | Figma connector |
| 8 | Brand book and applications | HTML brand book, PDF, mockups | HTML from tokens, Playwright to PDF, Satori for templates |

## Running a new brand

```bash
npm install
npm run new-brand -- my-brand        # copies the template
# edit brands/my-brand/brand.json and DESIGN.md
npm run palette -- my-brand
npm run type-scale -- my-brand
npm run check -- my-brand            # fails if any listed text/background pair is under 4.5:1
npm run build -- my-brand
```

## Logo pipeline

Start with `templates/LOGO-RATIONALE.md`: list the brand ideas, then draw at least two concepts per idea, each with the thought that links the shape to the idea. Never present a mark without its thought.


```bash
pip install vtracer
vtracer --input concept.png --output concept.svg --colormode color
npx svgo concept.svg -o assets/logo/concept.min.svg
```

Raw AI output is a concept, never the final mark. A designer redraws or refines it, and the change is recorded in `DESIGN.md` section 7.

## Rules
- Logo SVGs must use the current token hex values. Re-run palette before drawing marks, and re-check marks after any palette change.
- Figma library: create Primitives, semantic Color and Spacing variable collections (with WEB code syntax) and text styles from the tokens, then import the final logo SVGs as one Logo component set with colours bound to variables.
- Tokens follow the W3C Design Tokens Format 2025.10. Colours are stored in OKLCH with a hex fallback.
- Every font, image model and asset source gets its licence recorded.
- Don't ship raw outputs of models trained on non-commercial data (for example OmniSVG) to clients.
