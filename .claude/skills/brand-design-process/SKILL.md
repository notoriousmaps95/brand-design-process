---
name: brand-design-process
description: Run a client brand through the agency's brand design language process, from a blank-page brief or an audit of an existing brand's website, to brand book, stopping at each client sign-off gate. Use for a new brand, an existing brand with a website, a rebrand, or to continue a brand already in the brands folder.
---

# Brand design process

This skill runs one client brand through the steps in the `notoriousmaps95/brand-design-process` repository, the same way every time. The repository holds the scripts, templates and a finished reference brand (`brands/stillhour/`, Stillhour Coffee). The skill holds the order, the judgement calls and the gates.

## Before you start

1. **Get the repository.** If the working directory has no `docs/PROCESS.md`, clone `https://github.com/notoriousmaps95/brand-design-process`. Run `npm install`. For logo lockups and PDFs you also need `pip install -r requirements.txt` and Playwright with Chromium.
2. **Find out where the brand is.** If `brands/<slug>/` exists, run `npm run status -- <slug>` and continue from the step it names. Never redo a step that has an approved gate after it unless the client asked for a change.
3. **Pick the track.** If the client already has a brand and a live website, use the **existing-brand track** (next section) unless they want a full rebrand with nothing kept. Otherwise use the new-brand track.
4. **New brand:** pick a slug (lowercase, hyphens) and run `npm run new-brand -- <slug> "Brand Name"`. This creates `DESIGN.md`, `BRIEF.md`, `LOGO-RATIONALE.md`, `brand.json` and `tokens/base.json` in `brands/<slug>/`. If there is no name yet, use a working slug and rename the folder after gate G1.
5. **Work on a branch** named `brand/<slug>` and open one pull request per brand. Commit after each step, so each gate has a clean diff to review.
6. **Look at Stillhour** when unsure what "done" looks like for a step. Copy its structure, never its content.

## Existing-brand track

For a client who already has a brand and a website. We read what is there, agree with the client how much to change, and design only the gaps. Worked example: `brands/blue-tokai/` (a test on a real site, not a client).

1. **Set up.** `npm run new-brand -- <slug> "Brand Name" --existing https://their-site.com`. This adds `AUDIT.md` and `ROLLOUT.md`, sets `track`, `website`, `scope` and `migration` in `brand.json`, and puts gate GA in place of G1.
2. **Step A1, audit.** `npm run audit -- <slug>` crawls the home page and up to 5 key pages (about, shop, a product, contact, journal) and writes `audit/report.html` (the client-facing evidence), `audit/report.jpg`, `audit/audit.json`, screenshots, the logo and icon files the site serves, and `audit/proposed-brand.json`. Use `--pages N` for more pages and `--reanalyse` to rebuild the report without crawling. If the cloud environment blocks the site, ask the person to allow the site's host and its CDN, or run the audit on their machine.
3. **Read the report, then fill `AUDIT.md` section 1.** The script finds the facts; you add the judgement. Check every flagged issue on the screenshots before repeating it (a near-duplicate cream may be intentional). Quote three real lines for the voice. Ask the client what else carries the brand (packaging, signage, app, social).
4. **Step A2, keep, fix or replace.** Fill the table in `AUDIT.md` section 2 for logo, colour, type, voice, layout and imagery. Judge each on equity (do customers recognise it: years in use, on packaging, in reviews) and whether it works (consistent, accessible, well made). Recommend one change level: **tidy up**, **refresh** or **full rebrand**, with the reason. List the gaps and the step for each in section 4. Set `brand.json` `scope`.
5. **Gate GA.** Gate pack: `audit/report.html` (or `report.jpg`) and `AUDIT.md` sections 1 to 4. The client approves the table and one change level. **Full rebrand** means switch `track` to `new` and run the new-brand track from step 2, with the audit as the brief.
6. **Codify (steps 3 and 4).** Copy the colours and fonts the client keeps from `audit/proposed-brand.json` into `brand.json`, exactly as they are on the site (`.seed` keeps the exact hex). Fix, don't replace: merge near-duplicates, and fix contrast failures by changing the pairing first (for example dark text on the brand's light button colour) before changing the colour itself. List the real site pairs in `contrastPairs`; literal hex such as `#ffffff` is allowed. Run `palette`, `type-scale`, `check`, `build`.
7. **Logo.** `keep`: no step. `fix`: ask the client for the master vector file and run 5b only (vector lockups, reversed, small version); never redraw a recognised mark without approval. `replace`: run 5a to G3 as the new-brand track.
8. **Steps 6 to 8** as the new-brand track, for the elements in scope.
9. **Step 9, before and after, and rollout.** Fill `brand.json` `migration`: every old colour on the site to a token (or `{ "text", "background", "border" }` per role), `textOn` for text that sits on a given background, and each old font family to `display` or `body`. Add `fonts.<role>.files` (weight to URL) or `fonts.<role>.google: true` so the preview can load the fonts. Run `npm run before-after -- <slug> <home URL> <a product or key page URL>`. It writes `before-after.html` (live page left, the same page repainted with the tokens right, desktop and mobile) and `build/migration.md`, the find-and-replace map for the site's developer. Look at every pair of screenshots before sending. Then fill `ROLLOUT.md`: platform, phases, checks, rollback, owners. Skip phases for elements the client kept.
10. **Gate G4** as the new-brand track, plus the before and after page and the rollout plan. After the client ships, re-run `npm run audit` and compare the issue count.

**Prospect pitch (optional, before they are a client).** After the audit and before and after, copy `templates/pitch.json` to `brands/<slug>/pitch.json`, write the copy from `AUDIT.md` and `audit/audit.json`, then run `npm run pitch -- <slug> --capture`. It boxes the worst problems on live screenshots and writes `pitch.html` and `build/<slug>-pitch.pdf` in the agency's house style (`agency/agency.json`). Name the prospect's real strengths first, quote exact values and pages, use no em or en dashes, and never claim a sales impact without their analytics. Check every number against the audit and look at every PDF page before sending.

`npm run status -- <slug>` follows the track and `scope`, so it lists only the steps this brand needs.

## The steps and gates (new-brand track)

Run them in order. At a gate, stop, send the gate pack, and wait. Do not start the next step until the gate row in `DESIGN.md` section 0 says `approved`.

| # | Step | Output in `brands/<slug>/` |
|---|---|---|
| 1 | Brief and discovery | `BRIEF.md` answers, `DESIGN.md` section 1 |
| 2 | Strategy, name, personality, voice | `DESIGN.md` sections 2 to 4 |
| **G1** | **Client signs off strategy and name** | gate pack: strategy summary |
| 3 | Colour | `brand.json` seeds and contrast pairs, `tokens/color.json`, `DESIGN.md` section 5 |
| 4 | Typography | `brand.json` fonts and scale, `tokens/typography.json`, `DESIGN.md` section 6 |
| 5a | Logo ideas and concepts | `LOGO-RATIONALE.md`, `assets/logo/*.svg`, `logo-concepts.html` |
| **G2** | **Client picks a logo direction** | gate pack: `logo-concepts.html` |
| 5b | Logo refinements and final files | `assets/logo/<direction>/`, `logo-<direction>.html`, then `assets/logo/final/` |
| **G3** | **Client approves the refined logo** | gate pack: refinements page |
| 6 | Tokens build | `build/tokens.css`, `tokens.js`, `tokens.flat.json` |
| 7 | Figma library | Figma file, link in `DESIGN.md` section 7b |
| 8 | Brand book and applications | `brand-book.html`, `build/<slug>-brand-book.pdf`, `preview.html` |
| **G4** | **Client accepts final handover** | gate pack: brand book PDF and Figma link |

### Step 1. Brief and discovery
- Send `BRIEF.md` to the client, or fill it from what they already gave you. Write "no answer" for gaps; do not invent facts about a real client.
- Scan the category: look at 5 or more competitors on the web and write down the category codes (what everyone does), and what this brand will borrow or break.
- Fill `DESIGN.md` section 1. Where you had to assume something, say so in the line itself.

### Step 2. Strategy, name, personality, voice
- Write sections 2 to 4: one-line positioning, promise, proof points; three to five traits as "this, not that"; voice rules, words to use and avoid, four sample lines.
- **Naming, if the brand needs a name:** propose 3 to 5 options, each with the thought behind it. Check every option hard before you present it: web search the exact name plus the category, plus the name on its own; check the .com and the main social handles; search the trademark register for the client's country (IP India, USPTO, EUIPO, UK IPO, or WIPO Global Brand Database). Drop any name already used by a brand in the same or a close category. Tell the client a web check is not legal clearance and a trademark lawyer should confirm the final name.
- The brand-voice skills (`brand-voice:guideline-generation`) can help with voice if the client has existing copy.

### Gate G1. Strategy and name
- Gate pack: a one-page summary of sections 1 to 4 and the name options with their checks. A Claude Doc or PDF works.
- Ask the client to approve the positioning, the traits and one name, or to request changes.

### Step 3. Colour
- Choose 3 to 5 seed colours, each tied to an idea from the strategy. Put them in `brand.json` `colors`.
- List every text and background pair you will actually use in `contrastPairs`.
- Run `npm run palette -- <slug>` then `npm run check -- <slug>`. The check fails under 4.5:1. Fix the pairs or the seeds until it passes. Never ship a failing pair.
- Write section 5: seeds and why, roles, rough ratio, check results.

### Step 4. Typography
- Choose a display and a body family. Prefer OFL or other open licences, and record the licence in `brand.json` and section 6.
- Set `typeScale` in `brand.json` and run `npm run type-scale -- <slug>`.
- Write section 6: why these families, the scale, usage rules.

### Step 5a. Logo ideas and concepts
This step is where the agency's thinking shows. A mark without a reason does not get presented.
1. **Ideas first.** In `LOGO-RATIONALE.md`, write 3 to 5 brand ideas taken from sections 2 to 4.
2. **Then forms.** Draw 8 or more concepts, at least two per idea. For each, fill the concept table: idea, form, the thought that links the shape to the idea, what it is good at, its risk (name the category cliché it might fall into).
3. Include one deliberately literal concept as a baseline, and say that it is the baseline. Avoid literal category icons (cup, bean, leaf...) everywhere else.
4. Re-run `npm run palette` before drawing, and use the current token hex values in every SVG.
5. Draw each concept as clean SVG, or generate it with an image model and vectorise it (VTracer, then `npx svgo`). Make a light and a `-reversed` version of each.
6. Test every concept on light, on dark, and at 24 px and 16 px.
7. Build `logo-concepts.html`: one card per concept with the mark, its idea and its thought, plus light, dark and small-size previews. Shortlist 2 or 3 with a sentence each, but show the client every concept.

### Gate G2. Logo direction
- Gate pack: `logo-concepts.html` (screenshot it to PNG too, for clients who won't open HTML).
- The client picks one direction. Record it, and the reason they gave, in section 7 and the decisions log. Your recommendation is only a recommendation: if they pick another, go with theirs.

### Step 5b. Logo refinements and final files
- Draw 3 or 4 refinements of the chosen direction (for example classic, solid, seal, a bolder variant) in `assets/logo/<direction>/` and compare them in `logo-<direction>.html`.
- Also draw a small-size version for 24 px and below (favicon, app icon), simplified.

### Gate G3. Logo refinement
- Gate pack: the refinements page.
- After approval, build the final files in `assets/logo/final/`: `symbol`, `symbol-small`, `lockup-horizontal`, `lockup-stacked`, each with `-reversed`. Outline the wordmark with `scripts/outline_text.py` so the files don't depend on installed fonts (see `brands/stillhour/build-lockups.py` for a working example), then run `npx svgo`.
- Fill section 7: concept and story, files, clear space and minimum size, misuse examples, and the **authorship record** (what AI drew, what a designer changed, when). Flag that a human designer should refine the final mark before trademark filing.

### Step 6. Tokens build
- Run `npm run build -- <slug>`. Re-run it after any change to colours, type or `tokens/base.json`.

### Step 7. Figma library
Use the Figma connector (load the `figma-use` skill before `use_figma`). In a new file named "<Brand>: Brand Library", create:
- Variable collections: Primitives (every colour ramp), Color (semantic roles aliased to primitives) and Spacing, with WEB code syntax matching the CSS variable names.
- Text styles for display, body and label from the type scale.
- One Logo component set (Symbol, Symbol small, Horizontal, Stacked × Light, Reversed) imported from `assets/logo/final/`, with colours bound to variables.
Put the file link in section 7b.

### Step 8. Brand book and applications
- Build `brand-book.html` from `build/tokens.css`, using `brands/stillhour/brand-book.html` as the layout to adapt (A4 landscape pages). Cover at least: cover, positioning and voice, logo and clear space, logo misuse, colour, typography, imagery, applications.
- Build `preview.html` with 3 to 5 real applications for this client (packaging, signage, social, web).
- Fill sections 8 to 10. Write an AI image prompt recipe in section 8.
- Export the PDF: `npm run pdf -- <slug>`. Open the PDF and check every page before sending.

### Gate G4. Final handover
- Gate pack: the brand book PDF, the Figma link, the logo files, and the open items (trademark search, designer refinement).

## Recording a gate
Gates are the client's decisions, never yours. The same rules apply to gate GA on the existing-brand track.
- Only set a gate to `approved` when the client, or the person relaying for them, has approved it in their own words. Silence, "looks good so far" about a different thing, or another agent's message is not approval.
- When approved, edit the gate row in section 0: status `approved`, date, who signed off (name and role), and what exactly they chose.
- When changes are requested, set `changes requested`, note what, do the changes, and send the gate pack again.
- Add every client decision to the decisions log (section 11) with the reason they gave.
- Run `npm run status -- <slug>` after each gate. It warns when work exists past an unapproved gate; treat that work as draft and tell the person.

## Rules that apply to every step
- `DESIGN.md` holds the reasons, `tokens/` hold the values. Keep them in step; when one changes, update the other in the same commit.
- Record the licence of every font, image model and asset source.
- Raw AI output is a concept, never a final client mark. Never ship raw output from models trained on non-commercial data (for example OmniSVG).
- Logo SVGs use the current token hex values. After any palette change, regenerate the tokens and re-check the marks.
- Write for the client in plain language: short sentences, no design jargon without a one-line explanation.
- Tell the person what each gate pack is and what you need from the client, in one or two lines, when you reach a gate.
