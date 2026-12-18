# DESIGN.md: Blue Tokai Coffee Roasters

> Process test case for the existing-brand track. Blue Tokai is not a client. See `AUDIT.md`.

The single written source of truth for this brand. Tokens in `tokens/` hold the values; this file holds the reasons. Keep both in step.

## 0. Gates
The client signs off at each gate before work moves on. Status is one of: pending, approved, changes requested. Only set "approved" when the client (or the person relaying for them) has said so in their own words, and record who.

| Gate | After step | Status | Date | Signed off by | Notes |
|---|---|---|---|---|---|
| GA Audit and change level | A2 | pending | | | Test case: agency recommends tidy up; no client sign-off |
| G2 Logo direction | 5 | pending | | | |
| G3 Logo refinement | 5 | pending | | | |
| G4 Final handover | 8 | pending | | | |

## 1. Brief
- **Client and offer:** Blue Tokai Coffee Roasters, Indian specialty roaster with cafés, a web shop and an app. Existing brand; see `AUDIT.md`.
- **Audience:** urban Indian coffee drinkers moving from instant to specialty, plus enthusiasts.
- **Competitors and category codes:** not re-researched; the brand already owns its codes (illustrated packs, cream and sky blue).
- **Business goal (assumed):** a site that is readable, consistent and easy for the web team to maintain, without losing recognition.
- **Constraints:** keep everything customers recognise; no relaunch.

## 2. Positioning
- **One-line positioning:**
- **Brand promise:**
- **Proof points:**

## 3. Personality and voice
- **Traits (kept from the site):** warm, not chummy; expert, not technical; proudly Indian, not exotic.
- **Voice and tone rules (fix):** sentence case for headings and buttons; upper case only as a styled label, never typed in caps; one exclamation mark per page at most; name Indian flavour notes (tulsi, chikoo, cardamom) as the brand already does.
- **Words we use / avoid:** use estate names, flavour notes, "brew"; avoid "premium", "world-class", and stacked offers in capitals.
- **Sample lines (rewritten from the site):** "Brew more, save more." / "New to specialty coffee? Start here." / "Sold out. Back with the next roast."

## 4. Visual principles
Three to five short rules that every design decision can be checked against.

## 5. Colour
- **Seeds and why:** kept exactly from the site: ink `#000000`, cream `#FFF9EF`, sky blue `#90C1CF`, mist `#D2ECF3`, sale `#F45050`. Near-duplicates merged (`build/migration.md`).
- **Roles:** text ink on white, cream or mist; sky blue for buttons and accents **with ink text** (10.7:1, was white at 1.96:1); `blue.600` (#526e76) for text links (5.45:1); `sale.600` behind white "Sold out" (6.0:1).
- **Accessibility:** `npm run check -- blue-tokai` passes all 10 pairs.

## 6. Typography
- **Families:** Brandon Grotesque (commercial, HVD Fonts) as one family at 400, 500 and 700 for display and body. Cormorant dropped. Licence for self-hosting to confirm with the client.
- **Scale:** 8 steps from `npm run type-scale` (15 to 18 px base, ratio 1.2 to 1.25), replacing 16 sizes.

## 7. Logo and marks
- **Concept and story:**
- **Primary mark, wordmark, symbol, monochrome versions:** files in `assets/logo/`
- **Clear space and minimum size:**
- **Misuse examples:**
- **Authorship record:** what AI generated, what a designer drew or changed (keep for ownership and trademark)

## 8. Imagery and illustration
- **Photography style:**
- **Illustration and icon style:**
- **AI image prompt recipe:** the base prompt and settings that produce on-brand images

## 9. Layout and components
- **Grid, spacing and radius:** 4 px base with the 8 steps in `tokens/base.json`; radii 2 px and pill only (was 5).
- **Key components:** one primary button (sky blue, ink text), one secondary (outline ink), text link (`blue.600`).

## 10. Applications
Packaging, signage, social, website, merchandise. Link the mockups.

## 11. Decisions log
| Date | Decision | Why | Who |
|---|---|---|---|
| 2026-12-18 | Recommend tidy up; keep logo idea, palette, Brandon and imagery | Recognition is high and every problem is execution (see AUDIT.md) | Agency (test case, not approved) |
