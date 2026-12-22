# ADR-0008: Dirty-cell glyph rendering with a 20 Hz water tick

**Date:** 2026-12-22 | **Status:** Accepted

## Context

The original renderer blitted every grid cell every frame. That is about 14.8k
`drawImage` calls at 1440×860, and `presentScene` took around 17 ms, leaving no headroom at 60 fps.

## Decision

- Split output into a **glow** canvas (redrawn each frame with 3 cheap calls) and a transparent
  **glyph** canvas.
- `GlyphLayer` remembers the last code per cell and redraws only changed cells.
- Water glyphs use time quantised to **20 Hz**, so between ticks still water produces no redraws.
- Precompute static per-cell data at resize: hashes, moonlight, shore glyphs, depth shading.
- Cell rectangles use rounded device-pixel edges to avoid seams at fractional DPR.

## Consequences

- Measured 60 fps against 48.7 fps for the original on the same machine and viewport.
- Water shimmer is slightly steppier at 20 Hz. This is visually indistinguishable in a glyph
  grid and still respects reduced motion.
