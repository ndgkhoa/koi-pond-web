# Project Overview

## Purpose

A calm, interactive art piece: a top-down koi pond at night, rendered as coloured ASCII glyphs.
It began as ten classic `<script>` files sharing globals and was rewritten as a typed,
tested Astro site so it can be maintained, measured and deployed like production software.

## Users and use

- Visitors who open the page and watch, click to feed, or flick to startle.
- The author, as a portfolio piece showing rendering, simulation and tooling craft.

## Functional requirements

| ID  | Requirement                                                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | Render shoreline, grass, stones, sakura canopy, moon reflection, lily pads with lotus, petals, ripples, food, fireflies and six koi as glyphs |
| F2  | Koi wander, keep personal space per depth layer, avoid stones, stay inside the shoreline                                                      |
| F3  | Click/tap on open water drops food; nearby koi chase and eat it, leaving a ripple                                                             |
| F4  | A fast pointer flick near a koi makes it flee briefly                                                                                         |
| F5  | Scene rebuilds to fit any viewport size and device pixel ratio                                                                                |
| F6  | `prefers-reduced-motion` slows the water and freezes petals and fireflies                                                                     |
| F7  | A stone basin on the top bank plays or pauses a generated 8-bit tune; music is off until pressed and stops while the tab is hidden            |

## Non-functional requirements

| ID  | Requirement                                             | How it is checked                       |
| --- | ------------------------------------------------------- | --------------------------------------- |
| N1  | 60 fps at 1440×860 on a laptop                          | manual FPS probe; dirty-cell rendering  |
| N2  | No NaN or off-stage koi for any viewport                | unit simulation at three sizes          |
| N3  | Accessible: labelled canvas, heading, no axe violations | Playwright + axe                        |
| N4  | Lighthouse accessibility and best practices ≥ 0.95      | Lighthouse CI on PRs and pushes to main |
| N5  | Static output, no server runtime                        | Astro `output: 'static'`                |
| N6  | Privacy-friendly analytics only                         | Cloudflare Web Analytics (no cookies)   |

## Out of scope

Multiple pages, user accounts, persistence, i18n, a UI framework.

## Success criteria

- All CI jobs green on `main`: Biome, Knip, typecheck, unit coverage thresholds, e2e.
- Visual parity with the original script version (verified side by side at 1288×710, DPR 2).
- Deployed on Cloudflare with Web Analytics receiving page views.
