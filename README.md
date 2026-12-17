# Brand design process

A repeatable, AI-assisted process for building a brand design language, reused for every client.

Each brand lives in `brands/<slug>/` with:
- `DESIGN.md`: the written brand spec (strategy, voice, visual rules, decisions)
- `brand.json`: the inputs (seed colours, fonts, type scale settings, contrast pairs)
- `tokens/`: W3C design tokens (DTCG 2025.10) generated from those inputs
- `build/`: CSS variables, JS and flat JSON compiled by Style Dictionary
- `assets/`: logos and other files

See [docs/PROCESS.md](docs/PROCESS.md) for the eight steps and commands.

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

## Quick start
```bash
npm install
npm run new-brand -- my-brand
npm run palette -- my-brand && npm run type-scale -- my-brand && npm run check -- my-brand && npm run build -- my-brand
```
