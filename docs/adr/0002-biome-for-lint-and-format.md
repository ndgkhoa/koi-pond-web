# ADR-0002: Biome for lint and format

**Date:** 2026-12-22 | **Status:** Accepted

## Context

ESLint 10 (227M weekly downloads) and Prettier (209M) remain the most common choice. Biome 2.6
(32.8M) is growing fast and replaces both with one Rust binary and one config file.

## Decision

Use **Biome 2.6** with the recommended preset plus stricter rules (cognitive complexity 15,
no `forEach`, no nested ternary, kebab-case filenames, naming convention, no console).
`.astro` files get the override from the Biome docs that relaxes rules Biome cannot evaluate
across frontmatter and template (`useConst`, `useImportType`, unused variables and imports).

## Consequences

- One tool and one config; CI lint runs in milliseconds (`biome ci`).
- No type-aware lint rules such as `no-floating-promises`. That is acceptable for a codebase
  with almost no async code.
- `useLiteralKeys` is off because it conflicts with TS `noPropertyAccessFromIndexSignature`.
