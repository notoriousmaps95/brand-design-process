---
name: brand-design-process
description: Run a new client brief through the agency's eight-step brand design language process, from brief to brand book, stopping at each client sign-off gate. Use for a new brand, a rebrand, or to continue a brand already in the brands folder.
---

# Brand design process

This skill runs one client brand through the eight steps in the `notoriousmaps95/brand-design-process` repository, the same way every time. The repository holds the scripts, templates and a finished reference brand (`brands/stillhour/`, Stillhour Coffee). The skill holds the order, the judgement calls and the gates.

## Before you start

1. **Get the repository.** If the working directory has no `docs/PROCESS.md`, clone `https://github.com/notoriousmaps95/brand-design-process`. Run `npm install`. For logo lockups and PDFs you also need `pip install -r requirements.txt` and Playwright with Chromium.
2. **Find out where the brand is.** If `brands/<slug>/` exists, run `npm run status -- <slug>` and continue from the step it names. Never redo a step that has an approved gate after it unless the client asked for a change.
3. **New brand:** pick a slug (lowercase, hyphens) and run `npm run new-brand -- <slug> "Brand Name"`. This creates `DESIGN.md`, `BRIEF.md`, `LOGO-RATIONALE.md`, `brand.json` and `tokens/base.json` in `brands/<slug>/`. If there is no name yet, use a working slug and rename the folder after gate G1.
4. **Work on a branch** named `brand/<slug>` and open one pull request per brand. Commit after each step, so each gate has a clean diff to review.
5. **Look at Stillhour** when unsure what "done" looks like for a step. Copy its structure, never its content.

## The steps and gates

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
Gates are the client's decisions, never yours.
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
