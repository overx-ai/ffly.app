---
id: 029
title: "Alert email images on ffly.app"
status: in-progress
priority: p1
created: 2026-12-07
updated: 2026-12-07
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: [T1]
---

# 029 - Alert email images on ffly.app

> **TL;DR** — ffly's alert emails (ios-ffly `docs/design/071-alert-emails`, owner-approved v3) load their images from
> stable public URLs on the site: `/email/{fly-letter,fly-tag,fly-dive,fly-cruise,icon}.png`, PNG, cached a year,
> never redirected, never in a sitemap. The `X-Language` half of the request needs no site change: the site makes no
> alert or follow call.

**Source**: owner-approved 071 alert-email design; the ffly API's emails (contract 1.32.0) link these files.

## Requirements
- R1 **Files.** `public/email/` holds `fly-letter.png`, `fly-tag.png`, `fly-dive.png`, `fly-cruise.png` (the 071
  `*-sm.png` exports, copied as they are) and `icon.png` (`public/icon-192.png` at 48×48).
- R2 **Served as images, for good.** `vercel.json` caches `/email/(.*)` `public, max-age=31536000, immutable` (a
  replaced image needs a new name, as `/img/`); Vercel types them `image/png`; no redirect touches `/email/` on either
  host. `check-legal` asserts the cache header for every file in `dist/email` and that each is a PNG.
- R3 **Not pages.** Nothing links them and the sitemaps (built from `SITE_PAGES`) list no `/email/` URL.
- R4 **`X-Language` on alert writes: not applicable.** The site calls no `/deal-filters`, `/deal-alert-settings` or
  `/saved-searches` route (deal alerts and follows live in the app; the site's Pro row only names them), so there is
  nothing to send the header on. When the web gains those calls, they send the page's language code (`ru`, `en`, `de`)
  as `X-Language`.

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Images, cache header, check | dev | | todo | `public/email/*`, `vercel.json`, `scripts/check-legal.mjs` |

## Verification
`npm test`; after deploy `curl -sI https://ffly.app/email/fly-tag.png` and the same on ffly.by: 200, `image/png`.
