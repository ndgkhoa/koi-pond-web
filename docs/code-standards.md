# Code Standards

Rules here are enforced by tools wherever possible. If a rule is not checked by a tool, it is
marked _(review)_.

## Language

- TypeScript 6 with `astro/tsconfigs/strictest`, plus `verbatimModuleSyntax`,
  `noUncheckedIndexedAccess` and `exactOptionalPropertyTypes`.
- No `any`, no non-null assertions (`!`). Handle `undefined` from indexing explicitly
  (`?? fallback` or an early return).
- Type-only imports use `import type` / inline `type` (Biome `useImportType`).
- Prefer `readonly` fields and `readonly T[]` for data that is not mutated after construction.
- Private class state uses `#private` fields.

## Naming

| Thing                | Convention              | Example                                     |
| -------------------- | ----------------------- | ------------------------------------------- |
| Files                | kebab-case, descriptive | `sakura-canopy.ts`, `koi-pond-canvas.astro` |
| Types, classes       | PascalCase              | `PondLayout`, `GlyphLayer`                  |
| Functions, variables | camelCase               | `openWaterPoint`                            |
| Module constants     | UPPER_SNAKE_CASE        | `WATER_TICKS_PER_SECOND`                    |
| Enum-like objects    | PascalCase + `as const` | `ShoreGlow.moss`                            |

## Structure

- Every import from `src` goes through the `~/` alias (`~/pond/core/math`), including files in the
  same folder. Relative imports (`./`, `../`) are rejected by Biome `noRestrictedImports`.
- Class state lives in `#private` fields; no TypeScript parameter properties
  (`erasableSyntaxOnly`). Read-only access goes through getters.
- Unit tests: one `describe` per module named after it in plain words, `it` sentences in the
  present tense, seeded randomness, no mocks. E2E: one `test.describe` per behaviour group.
- `src/pond/**` is framework-free. It must not import from Astro (Biome-enforced).
- Dependencies flow one way: `core` ← `render` / `scenery` ← `effects` / `koi` ← `app`; `music` stands alone and only `app` uses it
  (Biome-enforced per folder).
- Keep files under ~200 lines. Split by responsibility, not by type.
- Named exports only. Default exports are allowed only where a tool requires them
  (`*.config.ts`, `.astro`).
- No magic numbers for tunables: name them as module constants. Geometry coefficients that only
  shape a curve may stay inline _(review)_.

## Comments

None in source. Names, types and small functions carry the meaning; the _why_ behind
non-obvious choices lives in `docs/` and ADRs _(review)_.

## Performance in hot paths

Code that runs per cell per frame (`ascii-renderer`, `moonlit-water`, `scene-buffer`) must not
allocate: no object literals, closures or array methods per cell. Pass primitives and use
indexed loops. Precompute anything static (hashes, moonlight, shore glyphs) at resize _(review)_.

## Lint and format

Biome 2 (`biome.json`) on the recommended preset, with stricter rules:

- complexity: `noExcessiveCognitiveComplexity` (15), `noForEach`
- style: `noNestedTernary`, `noParameterAssign`, `useNamingConvention`,
  `useFilenamingConvention` (kebab-case)
- suspicious: `noConsole`, `noExplicitAny`

`useLiteralKeys` is off because `noPropertyAccessFromIndexSignature` (strictest) requires
`process.env['X']`.

## Testing

- Unit (`tests/unit`): pure logic with seeded randomness. Cover regressions with a scenario
  name, not a ticket code. Coverage thresholds: 80% lines, functions and statements; 70% branches.
- E2E (`tests/e2e`): runs against the production build. Assert behaviour and accessibility,
  not pixels (the scene is randomised).

## Git

- Conventional Commits, enforced by commitlint (`header-max-length` 100).
- Messages describe the change, never plan phases or finding codes.
- `pre-commit`: lint-staged runs Biome. `pre-push`: typecheck and unit tests.
- semantic-release cuts versions, tags and `CHANGELOG.md` from `main`; never edit them by hand.
- Never commit `.env*` (only `.env.example`).
