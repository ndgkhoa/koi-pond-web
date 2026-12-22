# ADR-0005: Cloudflare Workers Static Assets and Web Analytics

**Date:** 2026-12-22 | **Status:** Accepted

## Context

Both Vercel and Cloudflare host static sites for free. Cloudflare now recommends Workers with
Static Assets over Pages for new projects. Static asset requests are free and unmetered, and
Web Analytics is cookie-free.

## Decision

Deploy `dist/` with `wrangler deploy` using an assets-only `wrangler.jsonc` (no Worker script).
Enable Cloudflare Web Analytics through a build-time token (`PUBLIC_CF_WEB_ANALYTICS_TOKEN`),
rendered only when set. CI deploys after CI passes on `main`, once the `SITE_URL` variable is set.

## Consequences

- No consent banner is needed for analytics.
- A Worker script can be added later (for example security headers) without changing hosts.
- See [deployment-guide.md](../deployment-guide.md).
