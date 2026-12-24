# Codebase Summary

| Path                                                | Responsibility                                                                                            |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `src/pages/index.astro`                             | The only page: layout + pond component                                                                    |
| `src/pages/404.astro`                               | Not-found page served by Workers Static Assets                                                            |
| `src/layouts/base-layout.astro`                     | `<head>`: meta, canonical, Open Graph, favicon, analytics                                                 |
| `src/components/koi-pond-canvas.astro`              | Landmark, two canvas layers, mount script                                                                 |
| `src/components/cloudflare-web-analytics.astro`     | Beacon, only rendered when a token is configured                                                          |
| `src/pond/core/`                                    | `math` (clamp, hash, angles), `random` (seeded mulberry32), `stage` (grid size), `motion`, `canvas-paths` |
| `src/pond/render/glyph-palette.ts`                  | Charset, colour palette registry, glyph code encode/decode                                                |
| `src/pond/render/ink-channels.ts`                   | Fill styles that encode ink in RGB channels                                                               |
| `src/pond/render/ink-styles.ts`                     | Ink ramps, tones, glow; nearest-ink classifier                                                            |
| `src/pond/render/scene-buffer.ts`                   | Offscreen grid buffer and pixel classification                                                            |
| `src/pond/render/glow-layer.ts`                     | Blurred glow underlay canvas                                                                              |
| `src/pond/render/glyph-atlas.ts` / `glyph-layer.ts` | Pre-rendered glyph atlas and dirty-cell blitting                                                          |
| `src/pond/render/ascii-renderer.ts`                 | Per-cell composition of ink, shore and water                                                              |
| `src/pond/render/light-spots.ts`                    | Gold points of light with a halo, painted over composed cells                                             |
| `src/pond/scenery/`                                 | Shoreline curves, stones, sakura canopy, land and depth, moonlit water, lily pads, layout, shore map      |
| `src/pond/effects/`                                 | Water ripples, koi food, petals, fireflies                                                                |
| `src/pond/music/`                                   | Generated 8-bit tune: score, synth, player                                                                |
| `src/pond/koi/`                                     | Varieties and markings, steering, fish body, outline geometry, drawing                                    |
| `src/pond/app/`                                     | `PondWorld` (owns one scene), `KoiPondApp` (loop, resize, pointer), `mount-koi-pond`                      |
| `tests/unit/`                                       | Random, palette, shoreline, water, shore map, steering, world simulation                                  |
| `tests/e2e/`                                        | Smoke, a11y labels, click, resize, axe, reduced motion                                                    |
