# Brand design language process

Eight steps, each with an output that lives in `brands/<slug>/`. Existing brands with a live website start with an audit instead (see Existing-brand track below). Claude runs the steps; the client signs off at four gates, recorded in `DESIGN.md` section 0.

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

## Existing-brand track

When the client already has a brand and a website, the first two steps become an audit instead of a blank-page brief. Steps 3 to 8 are reused, but only for the parts that need work.

| # | Step | Output | Tools |
|---|---|---|---|
| A1 | Audit the live site | `audit/report.html`, `audit/audit.json`, screenshots, logo files; `AUDIT.md` section 1 | `npm run audit` (Playwright crawls 6 key pages: colours, fonts, sizes, spacing, radii, buttons, logos, copy, contrast) |
| A2 | Keep, fix or replace, and change level | `AUDIT.md` sections 2 to 4, `brand.json` `scope` | Judge each element on equity (do customers recognise it?) and whether it works |
| | **Gate GA: client signs off the audit and the change level** (tidy up, refresh or full rebrand) | | |
| 3, 4 | Codify colour and type | Kept colours as seeds, fixes for contrast, type scale | `npm run palette`, `type-scale`, `check` (pairs may use literal hex such as `#ffffff`) |
| 5 | Logo: skipped if kept, clean-up (5b) if fixed, full 5a to G3 if replaced | `assets/logo/final/` | As the new-brand track |
| 6 to 8 | Tokens, Figma library, brand book | Same as the new-brand track | |
| 9 | Before and after, rollout plan | `before-after.html`, `build/migration.md`, `ROLLOUT.md` | `npm run before-after` repaints the live pages with the new tokens in the browser |
| | **Gate G4: client accepts final handover** | | |

A **full rebrand** switches to the new-brand track from step 2, with the audit as the brief. `npm run status` follows `brand.json` `track` and `scope`, so it only lists the steps this brand needs.

```bash
npm run new-brand -- acme "Acme Coffee" --existing https://acme.example   # adds AUDIT.md and ROLLOUT.md
npm run audit -- acme                    # crawl, analyse, write audit/report.html
npm run audit -- acme --reanalyse        # rebuild the report from audit.json without crawling
# fill AUDIT.md, set brand.json scope, get gate GA
# copy kept colours and fonts from audit/proposed-brand.json into brand.json, then palette, type-scale, check, build
# fill brand.json "migration": old site hex -> token (or {text, background, border}), "textOn", fonts -> role
npm run before-after -- acme https://acme.example/ https://acme.example/products/x
# optional, for a prospect: copy templates/pitch.json to brands/acme/pitch.json, write the copy, then
npm run pitch -- acme --capture          # pitch.html and build/acme-pitch.pdf in the agency's house style
```

**Prospect pitch.** The same audit doubles as a sales document. `npm run pitch` builds an A4 audit pitch (summary, numbered findings with boxed screenshots of the live site, keep, fix or replace, before and after, a three-week plan and a call to action) in the agency's house style from `agency/agency.json`. Copy rules: strengths first, exact observed values, no em or en dashes, no sales-impact claims without analytics.

Worked example: `brands/blue-tokai/` (a process test on a real site, not a client).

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
