# ADR-0006: Husky, lint-staged and commitlint

**Date:** 2026-12-22 | **Status:** Accepted

## Context

Husky (56.5M weekly) with lint-staged (45.9M) is the dominant git-hook setup. Lefthook (10.8M)
is faster but less common.

## Decision

- `pre-commit`: lint-staged runs `biome check --write` on staged files.
- `commit-msg`: commitlint with `@commitlint/config-conventional`.
- `pre-push`: `astro check` and unit tests.

## Consequences

- Broken formatting and malformed commit messages never reach the remote.
- Conventional commits feed semantic-release (ADR-0007).
