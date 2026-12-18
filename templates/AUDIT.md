# AUDIT.md: <Brand name>

The existing-brand track starts here instead of at a blank-page brief. We read what the brand already is, decide with the client how much to change, and only then design.

- **Live site:** <website>
- **Audit data:** `audit/report.html` (show this to the client), `audit/audit.json`, `audit/screens/`, `audit/logos/`
- **Run:** `npm run audit -- <slug>` (re-run after the client ships changes, to measure progress)

## 1. What we found
Fill this from `audit/report.html` plus your own read of the site. Facts first, opinions in section 2.

- **Colour:** the real palette in use, near-duplicate shades, how many greys.
- **Typography:** families, which carry headings and body, licence if known, number of sizes and weights.
- **Logo:** which files the site serves (SVG or raster only?), versions in use, favicon and social image, quality problems.
- **Spacing and shape:** grid, corner radii, button styles.
- **Voice:** how the brand sounds. Quote three real lines. Who it talks to, sentence length, we/you balance, casing habits, words it repeats.
- **Accessibility:** contrast failures, with the worst pairs.
- **Beyond the site (ask the client):** packaging, signage, social, menus, stores. What else carries the brand, and does it match the site?

## 2. Keep, fix or replace
Judge every element by two things: **what customers already recognise** (equity) and **whether it works** (quality, consistency, accessibility). Equity evidence can be: years in use, on packaging or signage, in reviews or social posts, client says customers mention it.

| Element | Today | Equity (recognised?) | Works? | Decision | What we'll do |
|---|---|---|---|---|---|
| Logo | | | | keep / fix / replace | |
| Colour palette | | | | | |
| Typography | | | | | |
| Voice | | | | | |
| Layout, spacing, buttons | | | | | |
| Imagery | | | | | |

Rules of thumb:
- **Keep** when it is recognised and works. Codify it exactly as it is.
- **Fix** when it is recognised but inconsistent, inaccessible or poorly made. Keep the idea, clean up the execution (merge near-duplicate shades, darken a colour that fails contrast, redraw a raster logo as a vector).
- **Replace** when it is not recognised, or it works against the strategy. This element goes through the full new-brand step.

## 3. Change level
The client chooses how far the change goes. Recommend one, with the reason.

| Level | What changes | Typical decisions | Risk |
|---|---|---|---|
| **Tidy up** | Nothing customers would notice. Consolidate, fix accessibility, document. | Mostly keep, some fix | Lowest. No relaunch needed. |
| **Refresh** | Same brand, sharper. Customers notice it looks better, not different. | Keep the logo idea; fix or replace type, colour roles, voice rules | Medium. Announce lightly. |
| **Full rebrand** | New identity. | Replace most elements | Highest. Loses equity; needs a launch plan. Switch to the new-brand track from step 2, with this audit as the brief. |

- **Recommended level:**
- **Why:**

## 4. Gaps to fill
List only the parts that need work, and which process step handles each. Everything else is codified as is.

| Gap | Process step |
|---|---|
| | e.g. 3 Colour (fix contrast), 4 Typography (type scale), 5b Logo clean-up, 2 Voice rules |

## Gate GA. Audit and change level
Gate pack: `audit/report.html` (or its PDF), sections 1 to 4 of this file. The client approves the keep, fix or replace table and one change level, or asks for changes. Record it in `DESIGN.md` section 0 and set `scope` in `brand.json`.
