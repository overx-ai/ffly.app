---
id: 031
title: "Email link pages on ffly.app and ffly.by"
status: done
priority: p1
created: 2026-12-08
updated: 2026-12-08
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 031 - Email link pages on ffly.app and ffly.by

> **TL;DR** — An alert email's confirm and unsubscribe links point at `ffly.app/e/confirm|unsubscribe` (`ffly.by/e/…` for
> its readers, 1B-bots spec 677). `src/pages/e/[action].ts` passes the request (method, query, form body,
> Accept-Language) to ffly-api's `/deal-filters/{action}` with `X-Ffly-Site: <this origin>`, so the designed page links
> back here; anything but confirm, unsubscribe and go.js is 404. No caching, no referrer, noindex.
