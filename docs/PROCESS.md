# Brand design language process

Eight steps, each with an output that lives in `brands/<slug>/`. Claude runs the steps; the client signs off at four gates, recorded in `DESIGN.md` section 0.

The Claude skill in `.claude/skills/brand-design-process/SKILL.md` runs this process step by step, including what to send the client at each gate. Run `npm run status -- <slug>` at any time to see which steps are done, which gates are approved, and what comes next.

| # | Step | Output | Tools |
|---|---|---|---|
| 1 | Brief and discovery | `BRIEF.md`, `DESIGN.md` section 1 | Claude, client questionnaire, competitor scan |
| 2 | Strategy, name, personality, voice | `DESIGN.md` sections 2 to 4 | Claude, brand-voice skills, name and trademark checks |
| | **Gate G1: client signs off strategy and name** | | |
| 3 | Colour | `brand.json` seeds, `tokens/color.json` | `npm run palette`, `npm run check` (Color.js) |
| 4 | Typography | `tokens/typography.json` | `npm run type-scale` (utopia-core), OFL fonts |
| 5a | Logo ideas and concepts | `LOGO-RATIONALE.md` first, then `assets/logo/*.svg` (light and reversed), `logo-concepts.html` | Brand ideas, then 8+ concepts drawn as SVG or from image models via VTracer, SVGO, designer |
| | **Gate G2: client picks a logo direction** | | |
| 5b | Logo refinements and final files | `assets/logo/final/*.svg` | Refinements page, `scripts/outline_text.py`, SVGO |
| | **Gate G3: client approves the refined logo** | | |
| 6 | Tokens build | `build/tokens.css`, `tokens.js`, `tokens.flat.json` | `npm run build` (Style Dictionary) |
| 7 | Figma library | Variables, styles, guideline pages | Figma connector |
| 8 | Brand book and applications | `brand-book.html`, `build/<slug>-brand-book.pdf`, mockups | HTML from tokens, `npm run pdf` (Playwright), Satori for templates |
| | **Gate G4: client accepts final handover** | | |

## Running a new brand

```bash
npm install
npm run new-brand -- my-brand "My Brand"   # copies the templates
npm run status -- my-brand           # shows the next step and gate
# fill BRIEF.md, DESIGN.md and brand.json
npm run palette -- my-brand
npm run type-scale -- my-brand
npm run check -- my-brand            # fails if any listed text/background pair is under 4.5:1
npm run build -- my-brand
npm run pdf -- my-brand              # brand-book.html to PDF (needs Playwright)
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
- Only the client approves a gate. Record who approved, when and what they chose in `DESIGN.md` section 0 and the decisions log.
- Check proposed names hard before presenting them: exact-name web search in and outside the category, domain and handles, and the trademark register for the client's country. A web check is not legal clearance.
- Logo SVGs must use the current token hex values. Re-run palette before drawing marks, and re-check marks after any palette change.
- Figma library: create Primitives, semantic Color and Spacing variable collections (with WEB code syntax) and text styles from the tokens, then import the final logo SVGs as one Logo component set with colours bound to variables.
- Tokens follow the W3C Design Tokens Format 2025.10. Colours are stored in OKLCH with a hex fallback.
- Every font, image model and asset source gets its licence recorded.
- Don't ship raw outputs of models trained on non-commercial data (for example OmniSVG) to clients.
