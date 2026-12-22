# ADR-0007: semantic-release for versioning

**Date:** 2026-12-22 | **Status:** Accepted

## Context

The site is a single app, not a published package. Changesets (9.5M weekly) leads overall but
targets monorepos and npm packages with hand-written changesets. release-please opens release
PRs. semantic-release derives versions directly from Conventional Commits.

## Decision

Run **semantic-release** after CI passes on `main`: commit analyzer, release notes,
`CHANGELOG.md`, version bump in `package.json` (`npmPublish: false`), git commit and a
GitHub release.

## Consequences

- Releases need no human step; commit hygiene matters (enforced by commitlint).
- Releases created with `GITHUB_TOKEN` do not trigger other workflows, so deployment is chained
  to CI rather than to the release event.
