# AUDIT.md: Blue Tokai Coffee Roasters

> **Process test case.** Blue Tokai is a real, established Indian specialty roaster used to test the existing-brand track. They are not a client and did not commission this. Every decision below is the agency's recommendation; gate GA has not been approved by anyone at Blue Tokai.

The existing-brand track starts here instead of at a blank-page brief. We read what the brand already is, decide with the client how much to change, and only then design.

- **Live site:** https://bluetokaicoffee.com (Shopify)
- **Audit data:** `audit/report.html` (show this to the client), `audit/audit.json`, `audit/screens/`, `audit/logos/`
- **Run:** `npm run audit -- blue-tokai` on 2026-12-19 (first run 2026-12-18, same results): home, flavour wheel, all products, a product page, contact, cold brew collection.

## 1. What we found
- **Colour:** A clear, recognisable palette: black type on white and a warm cream (`#fff9ef`), with a soft sky blue (`#90c1cf`) for buttons and a pale mist blue (`#d2ecf3`) for panels. 26 distinct colour values in use. The blue exists in four near-identical versions (`#90c1cf`, `#9bc7d4`, `#89cadc`, `#8ccdde`) plus a separate teal (`#11b1c5`) for discount badges and links. Cream is typed two ways (`#fff9ef`, `#fffaf0`), near-black three ways.
- **Typography:** Brandon Grotesque does almost all the work (97% of text), with Cormorant serif for some page and product titles (3%). Brandon is loaded as separate families per weight ("Brandon Grotesque Regular", "... Bold", "... Medium"), and three font files declare the wrong weight (Bold as 450, Black as 500), so bold text depends on which family name a developer typed. 16 text sizes in use, from 10 to 60 px. Brandon Grotesque is a commercial typeface (HVD Fonts); the licence for self-hosting is unknown.
- **Logo:** Stacked "BLUE TOKAI / COFFEE ROASTERS" wordmark beside an illustrated striped mark. The site serves it only as a PNG (`logo-footer.png`, used in the header too). No SVG, no reversed version (invisible on dark, see the report), no Apple touch icon. Favicon and social share image exist.
- **Spacing and shape:** Spacing is mostly ad hoc: only 55% of values sit on a 4 px grid, with 25 values in regular use. Five corner radii (1, 2, 28, 30, 50 px). 8 button styles: two blues, square and 2 px corners, serif and sans labels.
- **Voice:** Warm, knowledgeable, Indian-rooted, and talks to the reader as much as about itself ("we/our" 24, "you/your" 26). Real lines: "As India grows into really tasting and experimenting with its coffee, we felt the need to craft a system that is truly representative of the Indian palate." / "Brew More. Save More!" / "Let's start brewing! Check beginner-friendly products to get started." Short sentences (11 words on average) but 25 exclamation marks across 30 paragraphs. Casing is mixed: headings in upper case 20 times, title case 6, sentence case 4; buttons half upper, half sentence case.
- **Accessibility:** 8 text pairs fail WCAG AA. The important one is the main "BUY NOW" button, white on sky blue at 1.96:1 (needs 4.5:1), on every product card. Light blue links and phone numbers on white or cream are 1.7:1. White on the teal discount badge is 2.6:1, "Sold Out" white on coral 3.1:1.
- **Beyond the site (ask the client):** packaging (illustrated bags, a strong asset), café signage, app, social. Not audited here.

## 2. Keep, fix or replace
| Element | Today | Equity (recognised?) | Works? | Decision | What we'll do |
|---|---|---|---|---|---|
| Logo | Wordmark and mark, PNG only | High: on every bag, café and the app | Mark yes; files no | **fix** | Get the master vector from the client. Make SVG lockups, a reversed version, a small mark for favicon and app icon. Do not redraw the mark. |
| Colour palette | Black, white, cream, sky blue, mist; 26 values | High for cream and sky blue | Inconsistent, button fails contrast | **fix** | Keep the five colours exactly. Merge the near-duplicates. Keep sky blue as a background but put black text on it (10.7:1). Use a darker blue (`blue.600`) only for text links. Darken sale red for white text. |
| Typography | Brandon Grotesque + Cormorant | High for Brandon (packaging too) | One family split three ways, wrong weights, 16 sizes | **fix** | Keep Brandon Grotesque as one family with real weights 400, 500, 700. Drop Cormorant for titles (Brandon Bold). One type scale of 8 steps. Confirm the font licence. |
| Voice | Warm, expert, Indian flavour words | Medium | Mostly; exclamation habit and mixed casing | **fix** | Write voice rules: keep the warmth and the Indian flavour vocabulary, one exclamation per page at most, sentence case for headings and buttons, upper case only as styled labels. |
| Layout, spacing, buttons | 25 spacing values, 5 radii, 8 button styles | Low | No | **fix** | 4 px spacing scale with 8 steps, two radii (2 px and pill), one primary and one secondary button. |
| Imagery | Bright illustrated packaging, lifestyle photos | High | Yes | **keep** | Document as is. |

## 3. Change level
- **Recommended level:** Tidy up.
- **Why:** Everything customers recognise (the logo, the cream and sky blue, Brandon Grotesque, the illustrated packs) works and stays. The problems are all in execution: duplicate values, a failing button, a font loaded wrongly, no vector logo on the site. Fixing them makes the site more readable and easier to maintain without anyone noticing a "new look", so there is no relaunch cost and no equity risk.

## 4. Gaps to fill
| Gap | Process step |
|---|---|
| Contrast fixes and merged palette | 3 Colour (done as draft: `tokens/color.json`, `npm run check` passes) |
| One Brandon family, one type scale | 4 Typography (done as draft: `tokens/typography.json`) |
| Vector logo, reversed and small versions | 5b Logo clean-up (needs the master file from the client) |
| Voice and casing rules | 2 Voice (DESIGN.md section 3) |
| Spacing and button rules | 6 Tokens build, DESIGN.md section 9 |
| Before and after, rollout | 9 (`before-after.html`, `build/migration.md`, `ROLLOUT.md`) |

## Gate GA. Audit and change level
Gate pack: `audit/report.html` (or its PDF), sections 1 to 4 of this file. The client approves the keep, fix or replace table and one change level, or asks for changes. Record it in `DESIGN.md` section 0 and set `scope` in `brand.json`.

**Status: pending.** Test case, no client to sign off.
