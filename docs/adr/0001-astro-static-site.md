# ADR-0001: Astro static site, no UI framework

**Date:** 2026-12-22 | **Status:** Accepted

## Context

The pond is one full-screen canvas with no UI state, routing or data fetching. The original was
ten classic scripts sharing globals, with no build, types or tests.

## Decision

Use **Astro 7** with `output: 'static'`. The pond is mounted by one processed `<script>`, which
Astro bundles and type-checks. No React, Vue or Svelte islands.

## Consequences

- Zero framework runtime shipped. The page is HTML plus one module bundle.
- Astro brings Vite 8, `astro check`, `astro:env` typed env, and a first-class Vitest and
  Playwright story.
- A plain Vite + TypeScript setup would also work, but loses `.astro` layouts, `astro:env`
  and built-in HTML, meta and 404 handling.
