# koi-pond-web

![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6_strictest-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Canvas](https://img.shields.io/badge/Canvas_2D-ASCII_renderer-121C19?logo=html5&logoColor=white)
![Bun](https://img.shields.io/badge/Bun-Toolchain-000000?logo=bun&logoColor=white)
![Biome](https://img.shields.io/badge/Biome-Lint_+_Format-60A5FA?logo=biome&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-Coverage-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-E2E_+_axe-2EAD33?logo=playwright&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflareworkers&logoColor=white)

[![CI](https://img.shields.io/github/actions/workflow/status/ndgkhoa/koi-pond-web/ci.yml?branch=main&label=CI&logo=githubactions&logoColor=white)](https://github.com/ndgkhoa/koi-pond-web/actions/workflows/ci.yml)
[![CD](https://img.shields.io/github/actions/workflow/status/ndgkhoa/koi-pond-web/deploy.yml?branch=main&label=CD&logo=githubactions&logoColor=white)](https://github.com/ndgkhoa/koi-pond-web/actions/workflows/deploy.yml)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-100-F44B21?logo=lighthouse&logoColor=white)](lighthouserc.json)
[![Release](https://img.shields.io/github/v/release/ndgkhoa/koi-pond-web?sort=semver&label=Release&color=orange)](https://github.com/ndgkhoa/koi-pond-web/releases)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)
[![Conventional Commits](https://img.shields.io/badge/Conventional_Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org)
[![semantic-release](https://img.shields.io/badge/semantic--release-automated-e10079?logo=semantic-release)](https://github.com/semantic-release/semantic-release)
[![Renovate](https://img.shields.io/badge/Renovate-enabled-1A1F6C?logo=renovatebot&logoColor=white)](.github/renovate.json)

A night-time **koi pond seen from above**, drawn entirely with coloured ASCII glyphs on a canvas.
Six koi swim between lily pads and lotus flowers, sakura petals drift on the wind, the moon
shimmers on the water, and a blossoming tree hangs over the bank. Rendering redraws only the
glyph cells that change, so it holds 60 fps at full screen.

---

## Interaction

| Action                      | Result                                      |
| --------------------------- | ------------------------------------------- |
| Click / tap the water       | Drops food; nearby koi turn and race for it |
| Flick the pointer near koi  | Startles them into a short burst away       |
| Resize or rotate the screen | The pond is regenerated to fit              |
| `prefers-reduced-motion`    | Slower water, petals hold still             |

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
SITE_URL=https://koi-pond-web.<subdomain>.workers.dev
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
    ├── effects/    ripples, koi food, sakura petals
    ├── koi/        varieties, steering, fish body, outline, drawing
    └── app/        pond world, render loop, DOM mount
tests/
├── unit/           shoreline, steering, shore map, world simulation
└── e2e/            smoke, interaction, resize, reduced motion, axe
```

Imports use the `~/` alias for `src/` (`import { clamp } from '~/pond/core/math'`). Biome rejects
parent-relative imports and enforces the layer order `core → render/scenery → effects/koi → app`.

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

## Contributing

Commits follow [Conventional Commits](https://www.conventionalcommits.org) and are checked by
commitlint. `pre-commit` runs Biome on staged files, and `pre-push` runs typecheck and unit tests.
Versions, tags and `CHANGELOG.md` are produced by semantic-release from `main`.

---

## License

[MIT](LICENSE) © 2026 ndgkhoa
