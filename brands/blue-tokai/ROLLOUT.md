# ROLLOUT.md: Blue Tokai Coffee Roasters

> Process test case, not a client plan. Written as if gate GA approved "tidy up".

How the updated brand reaches the live site (https://bluetokaicoffee.com) without a big-bang relaunch. Each phase can ship on its own and be rolled back on its own.

- **Before and after:** `before-after.html` (built by `npm run before-after -- blue-tokai https://bluetokaicoffee.com/ https://bluetokaicoffee.com/products/coffee-french-press`)
- **Find-and-replace map:** `build/migration.md`

## 0. Platform and owner
- **Platform:** Shopify (Online Store 2.0 theme). Colours and fonts live partly in theme settings and partly in the theme's CSS; fonts are uploaded to Files.
- **Who edits the site:** client's in-house web team (to confirm).
- **Staging:** duplicate the live theme and preview it before publishing.

## 1. Phases
| # | Phase | What ships | Where on the site | Check |
|---|---|---|---|---|
| 1 | Tokens | Add `build/tokens.css` to the theme as a snippet. Nothing visible changes. | `layout/theme.liquid` head | Site identical |
| 2 | Colour | Replace the 24 old colour values with tokens from `build/migration.md`. Black text on sky-blue buttons; `blue.600` for text links; `sale.600` behind "Sold Out". | Theme colour settings, then CSS | `npm run audit` shows 0 failing pairs |
| 3 | Type | One `@font-face` family "Brandon Grotesque" at 400, 500, 700 with correct weights. Swap Cormorant titles to Brandon Bold. Snap sizes to the 8-step scale. | Theme CSS, section settings | 8 sizes or fewer in the audit |
| 4 | Logo and icons | SVG logo in header and footer, reversed version on dark sections, Apple touch icon. | Theme logo setting, head | Sharp at 2x; visible on dark |
| 5 | Components | One primary and one secondary button, 2 px and pill radii, 4 px spacing scale. | Theme CSS | Audit: 2 to 3 button styles |
| 6 | Words | Sentence case headings and buttons; trim exclamation marks; keep the flavour vocabulary. | Page and product copy | Read aloud test |
| 7 | Beyond the site | App, email templates, social templates. Packaging unchanged (keep). | Outside the site | Matches the brand book |

## 2. Quality checks after each phase
- Re-run `npm run audit -- blue-tokai` and compare with the first audit (16 issues on 2026-12-18; should go down, never up).
- Check home, a product page, cart and checkout on desktop and mobile.
- Check page speed did not drop.

## 3. Rollback
- Duplicate the theme before every phase. Roll back by publishing the duplicate.

## 4. Timeline and owners
| Phase | Owner | Target date | Status |
|---|---|---|---|
| 1 to 3 | Client web team | Week 1 | Not started (test case) |
| 4 | Agency (needs master logo file) | Week 2 | Not started |
| 5 to 6 | Client web team with agency review | Weeks 2 to 3 | Not started |
