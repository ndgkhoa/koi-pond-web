# System Architecture

## Overview

Astro produces one static HTML page. A single processed `<script>` in
`koi-pond-canvas.astro` mounts the pond. Everything under `src/pond` is framework-free
TypeScript: it can be unit tested in Node without a DOM, apart from the canvas layers.

```mermaid
flowchart LR
  Page[index.astro] --> Canvas[koi-pond-canvas.astro]
  Canvas -->|mountKoiPond| App[KoiPondApp]
  App -->|resize| World[PondWorld]
  App -->|every frame| Renderer[AsciiRenderer]
  World --> Layout[PondLayout]
  World --> School[KoiFish x6]
  App --> Button[MusicButton]
  Button --> Player[MusicPlayer / ChipSynth]
  Button -->|each heard note| Effects
  World --> Effects[Ripples / Food / Petals / Fireflies / Basin]
  Layout --> ShoreMap[ShoreMap]
  Renderer --> Buffer[SceneBuffer]
  Renderer --> Glow[GlowLayer canvas]
  Renderer --> Glyphs[GlyphLayer canvas]
```

## Frame pipeline

```mermaid
sequenceDiagram
  participant RAF as requestAnimationFrame
  participant App as KoiPondApp
  participant World as PondWorld
  participant Buf as SceneBuffer (cols x rows)
  participant R as AsciiRenderer
  RAF->>App: tick(now)
  App->>World: update(dt, time)
  App->>Buf: beginScene() → ctx scaled 1/cell
  World->>Buf: draw koi, food, ripples, pads, petals in ink channels
  App->>R: present(waterTime, lights, basin)
  R->>Buf: classify() pixel → ink + value
  R->>R: compose each cell: ink glyph / shore glyph / water glyph + glow rgb
  R->>Glow: putImageData → blur → scale up
  R->>Glyphs: redraw only cells whose glyph changed
```

### 1. Ink encoding

Objects are drawn into a tiny offscreen buffer, one pixel per glyph cell (7×12 px). Colour
channels encode _which ink_, brightness encodes _how much_: R = sumi, G = beni, B = moss,
RG = cream, GB = gold, RB = glint, RGB = blossom. `nearestInk` classifies each pixel.

### 2. Cell composition

For each cell, `AsciiRenderer` picks, in order:

1. **Ink glyph**: from the ink's ramp and tone, unless the cell is shore (blossom petals are
   still drawn on the shore) or it is a faint sumi shadow.
2. **Shore glyph**: precomputed once per resize in `ShoreMap` (canopy, branches, stones, moss, grass).
3. **Water glyph**: wave, moon streak and depth shade, with precomputed `moonLight`,
   `waterShade`, `waterLevel` and `waterCalm` per cell. `waterCalm` is zero at the bank and rises
   offshore in broad patches. It raises the wave height a cell needs before it shows a glyph, so
   the middle of the pond stays quiet without dimming the crests that remain.

Each choice also writes an RGB glow value into an `ImageData` the size of the grid.

### 3. Two stacked canvases

| Layer    | Content                                            | Cost per frame                   |
| -------- | -------------------------------------------------- | -------------------------------- |
| `glow`   | grid-sized glow image, blurred 1.6 cells, upscaled | 1 `putImageData` + 2 `drawImage` |
| `glyphs` | transparent, glyphs blitted from an atlas          | only changed cells               |

`GlyphLayer` keeps the last drawn code per cell and only clears and redraws cells whose code
changed. Water glyphs are evaluated at a fixed 20 Hz (`waterTime`), so still water stops
producing redraws between ticks. Cell rectangles use rounded device-pixel edges so fractional
DPRs leave no seams. Compared with the original redraw of every cell (~14.8k `drawImage` per
frame), the rewrite measured 60 fps against 48.7 fps on the same machine.

## Simulation

- `PondLayout` is generated from a seeded `Random` and the `Stage` (viewport in cells):
  shoreline phases, stones, bed hollows, moon, canopy clusters, lily pads.
- `KoiFish` is a 16-segment spine with bend limits. Each frame `#chooseTarget` picks
  flee → food → wander; `koi-steering` adds separation (same depth layer only), stone
  avoidance, and clamps the target inside the shoreline.
- Koi shadows fall 1.5 to 3 rows down and to the right, further for koi near the surface. The
  offset is in pixels, not body lengths, because a shift smaller than a 7×12 cell is invisible.
  Shadow ink must stay below the sumi `shadowBelow` value or it renders as solid koi glyphs;
  darken shadows with `SHADOW_GLOW` instead.
- The koi body never tapers below `TAIL_ROOT_WIDTH`, and the tail starts inside the body, so the
  tail stays attached once it is sampled into cells.
- Food only lands on open water (`isOpenWater`). Pellets on the bank would be hidden by shore
  glyphs and often out of reach of the koi.
- Petals leave the canopy on a `PetalFall`: a swaying path to a landing point on open water,
  drawn larger while high. Touchdown adds a small ripple and hands the petal to the drift
  simulation. Petals that drift into the bank or a stone rest there, shrink away and are
  released again, so the number of petals never grows. One clock picks a resting petal every
  6–8 seconds, which keeps the fall even instead of letting many leave at once. If none
  rests on the bank, the petal that has floated longest sinks and falls again.
- The stone basin is one of the shore stones, so koi, pads and petals already avoid it. Its rim
  and bamboo spout are baked into the shore map; `paintBasinSurface` repaints only its water
  after composition. A transparent `<button>` sits on top for pointer, keyboard and screen readers.
- `MusicPlayer` creates the `AudioContext` on the first press, because browsers block sound before
  a user gesture. It schedules notes about 150 ms ahead on the audio clock, since timers alone
  drift audibly. Notes missed while the page was stalled are skipped, because scheduling them
  late would sound them all at once. It suspends the context when paused or when the tab is hidden. A lead note
  drops a ring in the basin when it is heard, not when it is scheduled; notes that follow too
  closely share a ring, because the bowl only has room for a few.
- `Fireflies` hover over the bank, not the water, where a gold dot would read as food. The
  renderer paints them after composing the cells (`paintLightSpots`) because ink other than
  blossom is hidden on shore cells.
- `shoreline.topEdge/rightEdge` clamp their curve parameter to `[0, 1]`. Without that, a
  negative base raised to `1.6` returned `NaN` and koi vanished. A unit simulation covers it.

## Resize

`ResizeObserver` only sets a flag. The next frame rebuilds `PondWorld` and resizes the renderer
once, so a window drag never rebuilds more than once per frame.

## Analytics

`cloudflare-web-analytics.astro` renders the beacon only when
`PUBLIC_CF_WEB_ANALYTICS_TOKEN` is set at build time (`astro:env` schema), so local and
preview builds send nothing.
