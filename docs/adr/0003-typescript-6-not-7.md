# ADR-0003: TypeScript 6, not 7

**Date:** 2026-12-22 | **Status:** Accepted

## Context

TypeScript 7 (native Go compiler) is the latest major. `@astrojs/check@0.9` declares the peer
`typescript: ^5.0.0 || ^6.0.0`, and `astro check` is the only tool that type-checks `.astro` files.

## Decision

Pin **TypeScript ~6.0.3**. Renovate is told `allowedVersions: <7` for `typescript`.

## Consequences

- `astro check` stays supported. Revisit when `@astrojs/check` adds TypeScript 7 to its peer range.
