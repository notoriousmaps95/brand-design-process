# Brand design process

A repeatable, AI-assisted process for building a brand design language, reused for every client.

Each brand lives in `brands/<slug>/` with:
- `DESIGN.md`: the written brand spec (strategy, voice, visual rules, decisions)
- `brand.json`: the inputs (seed colours, fonts, type scale settings, contrast pairs)
- `tokens/`: W3C design tokens (DTCG 2025.10) generated from those inputs
- `build/`: CSS variables, JS and flat JSON compiled by Style Dictionary
- `assets/`: logos and other files

See [docs/PROCESS.md](docs/PROCESS.md) for the eight steps, four client gates and commands. Two tracks: **new brand** (blank-page brief) and **existing brand** (starts by auditing the client's live website, then keep, fix or replace). To run a new brief with Claude, use the skill in [.claude/skills/brand-design-process](.claude/skills/brand-design-process/SKILL.md).

## Stack
| Job | Tool | Licence |
|---|---|---|
| Token format | W3C Design Tokens Format 2025.10 | W3C CG |
| Token build | Style Dictionary 5 | Apache-2.0 |
| Colour and contrast | Color.js | MIT |
| Type scale | utopia-core | ISC |
| SVG clean-up | SVGO | MIT |
| Vectorising concepts | VTracer (Python or CLI) | MIT / Apache-2.0 |
| Figma | Figma connector | Figma terms |
| Site audit, before and after, PDFs | Playwright (Chromium) | Apache-2.0 |

## Quick start
```bash
npm install
npm run new-brand -- my-brand "My Brand"
npm run status -- my-brand
npm run palette -- my-brand && npm run type-scale -- my-brand && npm run check -- my-brand && npm run build -- my-brand

# existing brand with a website
npm run new-brand -- their-brand "Their Brand" --existing https://their-site.com
npm run audit -- their-brand
```
