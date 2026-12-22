# ADR-0004: No Tailwind CSS

**Date:** 2026-12-22 | **Status:** Accepted

## Context

Tailwind is the most used styling tool (200M weekly). This site has one canvas, a 404 page and
about 40 lines of CSS. All visual design happens in the canvas renderer, not in CSS.

## Decision

Use plain CSS: `global.css` plus scoped `<style>` in components.

## Consequences

- No build plugin, no class soup, nothing to purge.
- Re-evaluate if the site grows real UI such as settings panels or an about page.
