---
id: 027
title: "ffly.by: no partner offers, no partner script"
status: approved
priority: p0
created: 2026-12-07
updated: 2026-12-07
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 027 - ffly.by: no partner offers, no partner script

> **TL;DR** — The flight booking partner's legal team has prohibited one booking site's links for users from Russia and
> Belarus, and ffly.by must run under a separate partner project. The API rewrites every booking link for ffly.by (it
> reads the browser's `Origin`). This site adds the belt and braces: ffly.by never asks for or draws the Trip kit, and
> loads no partner script until the owner gives the new project's one. ffly.app is unchanged.

**Source**: owner, 2026-12-07; the approved cross-repo plan (1B-bots spec 674 rewrites links per market, ios-ffly spec 070
guards the app).
**Backend**: 1B-bots spec 674. The site sends nothing new: the browser's `Origin: https://ffly.by` already marks the
edition.

## Requirements
- R1 **Partner offers per edition.** `PARTNER_OFFERS` in `src/app.ts`, one row per host beside `AD_NETWORK`: on for
  ffly.app, off for ffly.by. Off means the search never calls `GET /trip-kit` (the progress kit) and never draws a
  route's `trip_kit`; the page carries no progress-kit box and no kit templates.
- R2 **No partner script on ffly.by.** Its `AD_NETWORK` row goes (the old loader is not the new project's). ffly.app's row
  stays as it is. The CSP is shared by both editions and keeps ffly.app's host.
- R3 **Privacy.** `/privacy` `#partner-offers` says ffly.by shows no partner offers and loads no partner script; the
  per-domain partner-script copy in `#website`, `#legal-bases`, `#sharing` and `#ccpa` follows `AD_NETWORK` and drops
  ffly.by. No partner is named. The page's last-updated date moves to 2026-12-07.
- R4 **Tests.** The ffly.by edition has no partner script and no partner offers (vitest, both editions); `check-legal`
  fails an ffly.by build whose pages carry the progress kit or the kit templates. `npm run check:by` and
  `npm run check:app` pass.

## Decisions
- Server first: links on ffly.by are rewritten by the API, so the site changes no booking link; it only stops asking for
  and drawing partner offers.
- One constant per host, as `AD_NETWORK` does, rather than a check on the language: the edition is the host.
- When the owner approves programs and gives the new project's script, ffly.by's rows come back with no other change.

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Flag, gates, AD_NETWORK row, privacy copy, tests | dev | | open | `src/app.ts`, `src/scripts/search.ts`, `src/components/SearchForm.astro`, `src/data/privacy.ts`, `src/site-pages.ts`, `scripts/check-legal.mjs`, `tests/` |
