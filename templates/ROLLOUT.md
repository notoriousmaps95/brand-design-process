# ROLLOUT.md: <Brand name>

How the updated brand reaches the live site (<website>) without a big-bang relaunch. Each phase can ship on its own and be rolled back on its own.

- **Before and after:** `before-after.html` (built by `npm run before-after -- <slug>`)
- **Find-and-replace map:** `build/migration.md` (every old colour and font on the site, and what replaces it)

## 0. Platform and owner
- **Platform:** (Shopify theme, WordPress, Webflow, custom...) and where its colours and fonts are set (theme settings, a CSS file, a page builder)
- **Who edits the site:** (client team, their developer, us)
- **Staging:** (a duplicate theme, a staging URL, or none)

## 1. Phases
| # | Phase | What ships | Where on the site | Check |
|---|---|---|---|---|
| 1 | Tokens | Add `build/tokens.css` (CSS variables). Change nothing visible yet. | Theme stylesheet or head | Site looks identical |
| 2 | Colour | Swap old colours for tokens using `build/migration.md`. Fix contrast failures. | Theme colour settings, then CSS | `npm run audit` shows 0 failing pairs |
| 3 | Type | Load the brand fonts, apply display and body roles and the type scale. | Theme typography settings, CSS | Text sizes drop to the scale |
| 4 | Logo and icons | Replace header and footer logo with the SVG from `assets/logo/final/`, add favicon, Apple touch icon and social share image. | Theme logo setting, head | Sharp at 2x, shows in a shared link |
| 5 | Components | Buttons, links, forms, cards to the new styles. | Theme CSS, page sections | One primary and one secondary button style |
| 6 | Words | Headlines, buttons and key pages rewritten to the voice rules. | Page content | Read aloud test |
| 7 | Beyond the site | Social profiles, email templates, packaging reprints on next order, signage. | Outside the site | Matches the brand book |

Skip any phase whose element was a **keep** in `AUDIT.md` section 2.

## 2. Quality checks after each phase
- Re-run `npm run audit -- <slug>` and compare with the first audit (issues should go down, never up).
- Check home, a product page, cart and checkout on desktop and mobile.
- Check page speed did not drop (fonts are the usual cause).

## 3. Rollback
- Keep the previous theme or stylesheet as a duplicate before every phase.
- A phase is rolled back by restoring that duplicate; later phases do not depend on earlier ones except phase 1.

## 4. Timeline and owners
| Phase | Owner | Target date | Status |
|---|---|---|---|
