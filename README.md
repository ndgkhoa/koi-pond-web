# koi-pond-web

[![CI](https://img.shields.io/github/actions/workflow/status/ndgkhoa/koi-pond-web/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white)](https://github.com/ndgkhoa/koi-pond-web/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ndgkhoa/koi-pond-web?sort=semver&label=Release&color=orange)](https://github.com/ndgkhoa/koi-pond-web/releases)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

[![Koi pond rendered in coloured ASCII: koi, lily pads, a stone basin, sakura petals and moonlight](.github/assets/koi-pond-preview.webp)](https://koi-pond.ndgkhoa.workers.dev)

A night-time **koi pond seen from above**, drawn entirely with coloured ASCII glyphs on a canvas.
Six koi swim between lily pads and lotus flowers, sakura petals fall from a
blossoming tree and ripple the water, the moon shimmers, fireflies blink over the bank, and a
stone basin plays an 8-bit tune. Rendering redraws only the
glyph cells that change, so it holds 60 fps at full screen.

---

## Interaction

| Action                      | Result                                        |
| --------------------------- | --------------------------------------------- |
| Click / tap the stone basin | Plays or pauses a soft 8-bit tune             |
| Click / tap the water       | Drops food; nearby koi turn and race for it   |
| Flick the pointer near koi  | Startles them into a short burst away         |
| Resize or rotate the screen | The pond is regenerated to fit                |
| `prefers-reduced-motion`    | Slower water; petals and fireflies hold still |

---

## Stack

**Site:** Astro 7 (static output) · Vite 8 · TypeScript 6 (`strictest`) · plain CSS

**Rendering:** Canvas 2D · ink-channel scene buffer · glyph atlas · dirty-cell redraw · 20 Hz water tick

**Quality:** Biome · Knip · Vitest + v8 coverage · Playwright + axe-core · Lighthouse CI

**Workflow:** Bun · Husky + lint-staged · commitlint · semantic-release · Renovate · GitHub Actions

**Hosting:** Cloudflare Workers Static Assets · Cloudflare Web Analytics (cookie-free)

---

## Getting Started

Requires **Bun ≥ 1.3** and **Node ≥ 22.23.4** (see `.nvmrc`).

```bash
bun install
bun run dev            # http://localhost:4321
```

Optional `.env` (see `.env.example`):

```bash
SITE_URL=https://koi-pond.<subdomain>.workers.dev
PUBLIC_CF_WEB_ANALYTICS_TOKEN=
```

### Scripts

| Script                        | What it does                                 |
| ----------------------------- | -------------------------------------------- |
| `bun run dev`                 | Dev server with HMR                          |
| `bun run build`               | `astro check`, then static build to `dist/`  |
| `bun run preview`             | Serve the built site                         |
| `bun run check` / `check:fix` | Biome lint + format (and fix)                |
| `bun run typecheck`           | `astro check` for `.ts` and `.astro`         |
| `bun run knip`                | Unused files, exports and dependencies       |
| `bun run test` / `test:cov`   | Vitest unit tests (with coverage)            |
| `bun run e2e`                 | Playwright against the built preview         |
| `bun run lhci`                | Lighthouse CI against `dist/`                |
| `bun run deploy`              | `wrangler deploy` (see the deployment guide) |

---

## Project Structure

```
src/
├── pages/          index.astro, 404.astro
├── layouts/        base-layout.astro (head, meta, analytics)
├── components/     koi-pond-canvas.astro, cloudflare-web-analytics.astro
├── styles/         global.css
└── pond/           framework-free simulation + renderer
    ├── core/       math, seeded random, stage grid, motion preference, canvas paths
    ├── render/     glyph palette, inks, scene buffer, glow layer, dirty-cell glyph layer
    ├── scenery/    shoreline, stones, sakura canopy, moonlit water, lily pads, shore map
    ├── effects/    ripples, koi food, sakura petals, fireflies
    ├── music/      generated 8-bit tune: score, synth, player
    ├── koi/        varieties, steering, fish body, outline, drawing
    └── app/        pond world, render loop, DOM mount
tests/
├── unit/           shoreline, steering, shore map, world simulation
└── e2e/            smoke, interaction, resize, reduced motion, axe
```

---

## Documentation

- **[System Architecture](docs/system-architecture.md)**: frame pipeline, ink encoding, two-canvas rendering, simulation
- **[Codebase Summary](docs/codebase-summary.md)**: what each module owns
- **[Code Standards](docs/code-standards.md)**: naming, layering, hot-path rules (Biome-enforced)
- **[Deployment Guide](docs/deployment-guide.md)**: Cloudflare Workers, Web Analytics, GitHub secrets, rollback
- **[Architecture Decisions](docs/adr/)**: Astro, Biome, TS 6, no Tailwind, Cloudflare, hooks, semantic-release, dirty-cell rendering
- **[Project Overview / PDR](docs/project-overview-pdr.md)**: purpose, requirements, success criteria
- **[Stack Research](docs/research/)**: npm adoption data behind each tooling choice

---

## License

[MIT](LICENSE) © 2026 ndgkhoa
