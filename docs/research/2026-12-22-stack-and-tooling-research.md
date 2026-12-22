# Stack and tooling research (2026-12-22)

Data: npm registry "last-week" downloads and latest versions, fetched 2026-12-22. Supporting
sources: State of JS 2025, Thoughtworks Technology Radar, Cloudflare and Astro documentation.

## Weekly downloads

| Area          | Package              | Weekly downloads | Latest  |
| ------------- | -------------------- | ---------------- | ------- |
| Build         | vite                 | 321.9M           | 8.4.5   |
| Framework     | astro                | 14.2M            | 7.5.3   |
| Language      | typescript           | 491.8M           | 7.1.2   |
| Lint          | eslint               | 226.6M           | 10.17.0 |
| Lint          | oxlint               | 61.3M            | 1.99.0  |
| Lint + format | @biomejs/biome       | 32.8M            | 2.6.11  |
| Format        | prettier             | 209.0M           | 3.10.3  |
| Hooks         | husky                | 56.5M            | 9.1.7   |
| Hooks         | lint-staged          | 45.9M            | 17.7.1  |
| Hooks         | lefthook             | 10.8M            | 2.3.3   |
| Commits       | @commitlint/cli      | 17.3M            | 21.3.0  |
| Release       | @changesets/cli      | 9.5M             | 3.2.0   |
| Release       | semantic-release     | 4.7M             | 26.0.3  |
| Release       | release-please       | 0.65M            | 17.13.1 |
| Unit          | vitest               | 209.3M           | 5.1.2   |
| Unit          | jest                 | 65.6M            | 30.5.2  |
| E2E           | @playwright/test     | 131.8M           | 1.66.1  |
| E2E           | cypress              | 7.8M             | 16.6.0  |
| A11y          | @axe-core/playwright | 30.9M            | 4.14.1  |
| Dead code     | knip                 | 39.0M            | 6.57.0  |
| Performance   | @lhci/cli            | 2.9M             | 0.18.0  |
| Deploy        | wrangler             | 55.1M            | 4.176.2 |
| CSS           | tailwindcss          | 200.5M           | 4.3.5   |

## Observations

- Vite has overtaken webpack (State of JS 2025), and Vitest is close to overtaking Jest.
- Cloudflare recommends Workers Static Assets over Pages for new projects. Static asset requests
  are free on both.
- `@astrojs/check` peers `typescript ^5 || ^6`, so TypeScript 7 cannot be used yet (ADR-0003).
- ESLint with Prettier is still the most common pairing. Biome is the fastest-growing all-in-one
  option and has Astro support (ADR-0002).
- Changesets suits monorepos and npm packages. semantic-release suits a single app (ADR-0007).
- Renovate is preferred over Dependabot by many teams (Thoughtworks Radar) for grouping and
  scheduling.

## Rejected

| Option                        | Why not                                                                    |
| ----------------------------- | -------------------------------------------------------------------------- |
| React or another UI framework | One canvas, no UI state                                                    |
| Tailwind                      | About 40 lines of CSS (ADR-0004)                                           |
| TypeScript 7                  | Unsupported by `astro check`                                               |
| Lefthook                      | Less common than Husky by about 5×                                         |
| Changesets / release-please   | Package- or PR-oriented; semantic-release fits a single app                |
| Pixel snapshot tests          | Scene is randomised each load; e2e asserts behaviour instead               |
| Vercel                        | Fine too; Cloudflare gives free unmetered assets and cookie-free analytics |
