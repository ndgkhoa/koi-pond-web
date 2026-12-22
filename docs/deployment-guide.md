# Deployment Guide: Cloudflare Workers Static Assets

The site is a static Astro build (`dist/`) served by a Worker with **no Worker script**: only
the `assets` binding in `wrangler.jsonc`. Static asset requests on Workers are free and unmetered.

```jsonc
{
  "name": "koi-pond-web",
  "compatibility_date": "2026-12-01",
  "assets": { "directory": "./dist", "not_found_handling": "404-page" }
}
```

## Overview

| Step                                | Where                        | One-time? |
| ----------------------------------- | ---------------------------- | --------- |
| 1. First deploy from your machine   | terminal                     | yes       |
| 2. Turn on Web Analytics            | Cloudflare dashboard         | yes       |
| 3. Deploy automatically from GitHub | Cloudflare + GitHub settings | yes       |
| 4. Custom domain                    | Cloudflare dashboard         | optional  |

---

## 1. First deploy from your machine

```bash
bunx wrangler login                 # opens the browser and authorises wrangler
bun run build
bun run deploy                      # = wrangler deploy
```

Wrangler creates the Worker `koi-pond-web` and prints its URL:
`https://koi-pond-web.<your-subdomain>.workers.dev`. Open it and check that the pond renders.

> `bunx wrangler deploy --dry-run` validates `wrangler.jsonc` without uploading anything.

## 2. Cloudflare Web Analytics

Web Analytics is cookie-free and does not track individuals, so no consent banner is needed.

1. Dashboard → **Analytics & Logs** → **Web Analytics** → **Add a site**.
2. Hostname: the `*.workers.dev` hostname from step 1 (or your custom domain later).
3. Choose the **manual JavaScript snippet**. Automatic injection only works for hostnames
   proxied through a Cloudflare zone.
4. Copy the `token` value out of the snippet:
   `data-cf-beacon='{"token": "THIS_VALUE"}'`.
5. Put it in a local `.env` (git-ignored; see `.env.example`):

   ```bash
   SITE_URL=https://koi-pond-web.<your-subdomain>.workers.dev
   PUBLIC_CF_WEB_ANALYTICS_TOKEN=<token>
   ```

6. `bun run build && bun run deploy`.

The token is public by design: it ends up in the page HTML. `cloudflare-web-analytics.astro`
only renders the beacon when the variable is set, so local builds send nothing.

**Verify:** open the site with DevTools → Network: you should see `beacon.min.js` and a POST to
`/cdn-cgi/rum`. Visits appear in the Web Analytics dashboard within a few minutes.

> If you later add a custom domain on a proxied zone, keep the manual snippet and **do not**
> also enable automatic injection, or page views are counted twice.

## 3. Deploy automatically from GitHub

`.github/workflows/deploy.yml` deploys after the **CI** workflow succeeds on `main`, and can also
be run by hand (**Actions → Deploy → Run workflow**). It is disabled until you opt in.

### 3.1 Create an API token

Dashboard → **My Profile** → **API Tokens** → **Create Token** → template
**Edit Cloudflare Workers** → limit _Account Resources_ to your account → **Create**.
Copy the token; it is shown only once.

### 3.2 Find the account ID

Dashboard → **Workers & Pages** → the **Account ID** in the right sidebar.

### 3.3 Add secrets and variables to the repository

GitHub → repo **Settings** → **Secrets and variables** → **Actions**, or with `gh`:

```bash
gh secret set CLOUDFLARE_API_TOKEN          # paste the API token
gh secret set CLOUDFLARE_ACCOUNT_ID         # paste the account ID
gh variable set SITE_URL --body "https://koi-pond-web.<your-subdomain>.workers.dev"
gh variable set PUBLIC_CF_WEB_ANALYTICS_TOKEN --body "<web analytics token>"
gh variable set CLOUDFLARE_DEPLOY_ENABLED --body "true"
```

| Name                            | Kind     | Used for                                   |
| ------------------------------- | -------- | ------------------------------------------ |
| `CLOUDFLARE_API_TOKEN`          | secret   | wrangler authentication                    |
| `CLOUDFLARE_ACCOUNT_ID`         | secret   | target account                             |
| `SITE_URL`                      | variable | canonical URL and Open Graph at build time |
| `PUBLIC_CF_WEB_ANALYTICS_TOKEN` | variable | analytics beacon (public value)            |
| `CLOUDFLARE_DEPLOY_ENABLED`     | variable | `true` switches the deploy job on          |

The workflow uses a GitHub **environment** called `production`, which is created on first run.
Add required reviewers under **Settings → Environments** if you want a manual gate.

### 3.4 Flow after setup

```
push to main → CI (lint, typecheck, unit, e2e) ─┬─ success → Deploy → Cloudflare
                                                └─ success → Release → tag + CHANGELOG
```

## 4. Custom domain (optional)

Dashboard → **Workers & Pages** → `koi-pond-web` → **Settings** → **Domains & Routes** →
**Add** → **Custom domain**. The domain's zone must be on Cloudflare. Then:

1. Update the `SITE_URL` variable (and `.env`) to the new origin.
2. Add the new hostname in Web Analytics, or edit the existing site.
3. Optionally turn off the `workers.dev` route in the same settings page.

## Rollback

```bash
bunx wrangler deployments list
bunx wrangler rollback                      # back to the previous deployment
```

Or use Dashboard → `koi-pond-web` → **Deployments** → **Rollback**.

## Troubleshooting

| Symptom                                    | Cause / fix                                                               |
| ------------------------------------------ | ------------------------------------------------------------------------- |
| `Authentication error [code: 10000]` in CI | Token lacks _Workers Scripts: Edit_ or is scoped to the wrong account     |
| Deploy job skipped                         | `CLOUDFLARE_DEPLOY_ENABLED` is not `true`, or CI did not succeed          |
| No analytics data                          | Token missing at build time, or an ad blocker is blocking `beacon.min.js` |
| Wrong canonical URL                        | `SITE_URL` not set for the build                                          |
