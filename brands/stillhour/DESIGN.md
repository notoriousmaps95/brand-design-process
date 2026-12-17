# DESIGN.md: Stillhour Coffee

The written source of truth for Stillhour. Tokens in `tokens/` hold the values; this file holds the reasons.

> Status: first draft for the internal test case. Name chosen by trisdel on 17 Dec 2026; trademark search not yet done.

## 0. Gates
Internal test case, so trisdel stands in for the client.

| Gate | After step | Status | Date | Signed off by | Notes |
|---|---|---|---|---|---|
| G1 Strategy and name | 2 | approved | 2026-12-17 | trisdel | Chose the name Stillhour; strategy accepted by going ahead, not signed off as a document. Trademark search still needed |
| G2 Logo direction | 5 | approved | 2026-12-17 | trisdel | I. Pour-over hourglass |
| G3 Logo refinement | 5 | approved | 2026-12-17 | trisdel | 1. Classic |
| G4 Final handover | 8 | pending | | | Brand book and Figma library sent for review in PR 1 |

## 1. Brief
- **Client and offer:** a small specialty roaster with one café and an online bean subscription. Single-origin filter and espresso, roasted weekly.
- **Audience:** people aged 25 to 45 who make coffee at home with care (pour-over, AeroPress, home espresso) and treat the café as a calm start to the day. They read tasting notes, but don't want to be lectured.
- **Category codes:** specialty coffee leans either loud and playful (bright illustration, neon) or stark and Scandinavian (white boxes, tiny type). Stillhour borrows the restraint of the second and adds warmth, so it feels human rather than clinical.
- **Business goal:** grow subscriptions and make the bags recognisable on a retail shelf.
- **Constraints:** small budget, so open-licence fonts and a system that is easy to apply to labels, cups, social and web.

## 2. Positioning
- **One-line positioning:** Specialty coffee for the quiet first hour.
- **Brand promise:** every bag is roasted to taste its best in the slow part of your morning, and we tell you exactly how to get there.
- **Proof points:** roast date on every bag, a brew card per origin, small weekly batches, named producers.

## 3. Personality and voice
| Trait | This | Not that |
|---|---|---|
| Calm | unhurried, spacious | sleepy, vague |
| Precise | clear numbers, real recipes | jargon, gatekeeping |
| Warm | generous, welcoming | cutesy, over-familiar |
| Curious | interested in origin and craft | showing off |

- **Voice rules:** short sentences. Lead with the sensory, then the useful detail. One idea per line on packaging. Numbers as numerals (18 g, 94 °C, 3:30).
- **Words we use:** first light, slow, brew, origin, producer, roast date, notes of.
- **Words we avoid:** "artisanal", "best coffee ever", "hustle", "fuel", exclamation marks.
- **Sample lines:**
  - Headline: "Coffee for the quiet first hour."
  - Product: "Huila, Colombia. Notes of red apple, panela and cocoa. Roasted 12 Dec. Brew it slow."
  - Social: "6:40 am. Kettle on. This week's Huila is the one for slow mornings."
  - Apology: "Your bag is running a day late. We've added a brew card from our next roast to make up for it."

## 4. Visual principles
1. **Light before ink.** Generous warm off-white space; dark espresso used for weight, not decoration.
2. **One glow per surface.** Dawn apricot appears once per layout, as the moment of light.
3. **Precise, not cold.** Clean grid and real data, softened by a rounded serif.
4. **Quiet hierarchy.** Size and weight do the work; no boxes, badges or bursts.

## 5. Colour
- **Seeds:** espresso `#4A3426` (roasted depth), dawn `#E8A46A` (first light), sage `#7C8B6F` (origin, plants, calm), stone `#8A8178` (warm neutral).
- **Roles:**
  - Background `stone.50`, surface `espresso.50`, text `stone.900`, secondary text `stone.600`
  - Primary action and dark panels `espresso.900`, on-dark text `stone.50`
  - Highlight `dawn.300` (labels, roast date tag, hover), supporting `sage.200` (origin and tasting tags)
- **Ratio:** about 70 % stone light, 20 % espresso, 7 % sage, 3 % dawn.
- **Accessibility:** all 7 listed text/background pairs pass WCAG AA (4.5:1). Lowest is `stone.600` on `stone.50` at 5.1:1. Run `npm run check -- stillhour`.

## 6. Typography
- **Display: Fraunces** (OFL-1.1). A soft, slightly old-style variable serif. Use the "soft" axis high and optical size on for headlines, to give the warmth.
- **Body: Inter** (OFL-1.1). Neutral and very legible on small labels and screens. Use tabular numerals for brew recipes.
- **Scale:** fluid 1.2 to 1.25 ratio, 16 to 18 px base (`npm run type-scale -- stillhour`).
- **Rules:** headlines in sentence case, never all caps. Small caps or letter-spaced Inter only for tiny labels (roast date, origin). Maximum two weights on a surface.

## 7. Logo and marks
- **Concept:** a half-risen sun over a horizon line that doubles as the surface of a cup. Wordmark set in Fraunces, symbol usable alone on cup lids and stamps.
- **Brand ideas the marks come from:** stillness, the hour, first light, the slow ritual of brewing.
- **Final mark (trisdel, 17 Dec 2026): Classic pour-over hourglass.** Files in `assets/logo/final/`: `symbol`, `symbol-small`, `lockup-horizontal`, `lockup-stacked`, each with a `-reversed` version. Wordmark is outlined Fraunces (built by `build-lockups.py`).
- **Chosen direction:** I. Pour-over hourglass. A pour-over can't be rushed, so brewing measures out the still hour.
- **Refinements:** four in `assets/logo/hourglass/`, compared in `logo-hourglass.html`: classic, solid, hour seal, drip to dawn. trisdel chose **classic**.
- **Small-size version:** `i-small.svg` (solid, no drops) for 24 px and below, favicon and app icon.
- **Lockups:** horizontal (symbol left of wordmark), stacked (symbol above). Clear space: half the symbol's height on every side.
- **Earlier exploration:** nine concepts in `logo-concepts.html`.
- **Authorship record:**
  - 2026-12-17: concepts A to I drawn directly as SVG code by Claude (no image model, no VTracer), optimised with SVGO. Wordmark is Fraunces (OFL-1.1), unmodified.
  - 2026-12-17: hourglass refinements 1 to 4 and small version drawn as SVG by Claude.
  - Still needed: a designer to refine the chosen concept (custom-drawn wordmark, optical corrections, minimum-size version). Record who did what here.

## 7b. Deliverables
- **Brand book:** `brand-book.html`, exported to `stillhour-brand-book.pdf` (9 pages).
- **Figma library:** [Stillhour Coffee: Brand Library](https://www.figma.com/design/LRqHLPZkPwa0PDUwxtTj2m). Primitives, Color (semantic aliases) and Spacing variables with CSS code syntax; Display, Body and Label text styles; a Logo component set (Symbol, Symbol small, Horizontal, Stacked × Light, Reversed) bound to the colour variables.

## 8. Imagery and illustration
- **Photography:** low, warm side light; steam, hands, kitchen counters, early-morning windows. Muted, not glossy.
- **Illustration:** fine single-weight line drawings of brewing tools and origin landscapes in `espresso.900` on stone.
- **AI image prompt recipe:** "Early-morning kitchen, low warm side light through a window, pour-over coffee being brewed, soft steam, muted warm palette of off-white, espresso brown and pale apricot, shallow depth of field, calm, editorial photography, no text."

## 9. Layout and components
- **Grid:** 12 columns web, 4-column label grid. Spacing and radius tokens in `tokens/base.json`. Radius stays small (4 to 8 px) except pills for tags.
- **Key components:** bag label, brew card, origin tag, roast date tag, subscription card, primary button.

## 10. Applications
Coffee bag label, brew card, takeaway cup, social post, website hero. See `preview.html` for the first token preview.

## 11. Decisions log
| Date | Decision | Why | Who |
|---|---|---|---|
| 2026-12-17 | Proposed name Halflight and the calm specialty direction | Clearest test of the full process | Claude |
| 2026-12-17 | Dropped Halflight | An existing brand already uses the name (spotted by trisdel) | trisdel |
| 2026-12-17 | Chose the classic hourglass refinement | Clearest hourglass read; the lower glass fills with warm light | trisdel |
| 2026-12-17 | Chose the pour-over hourglass logo direction | Strongest story; ties brewing to the hour | trisdel |
| 2026-12-17 | Chose Stillhour Coffee | Carries the positioning; no coffee brand found in a web search. Trademark search still needed | trisdel |
| 2026-12-17 | Palette generator now peaks chroma at each seed's lightness | Dawn apricot came out muddy with a fixed midpoint | Claude |
