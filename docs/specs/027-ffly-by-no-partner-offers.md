---
id: 027
title: "ffly.by: no partner offers"
status: done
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

# 027 - ffly.by: no partner offers

> **TL;DR** — ffly.by no longer fetches or draws the Trip kit (`PARTNER_OFFERS` off); its partner script (612167, the new
> partner project's) and the privacy pages are untouched, and ffly.app is unchanged. Booking links for ffly.by are rewritten by the API
> (1B-bots spec 674). Nothing to do until the owner names approved programs for ffly.by.

**Source**: owner, 2026-12-07; the approved cross-repo plan (1B-bots spec 674 rewrites links per market, ios-ffly spec 070
guards the app). Owner corrections, 2026-12-07: ffly.by's 612167 script IS the new partner project's and stays as it is;
no legal page changes.
**Backend**: 1B-bots spec 674. The site sends nothing new: the browser's `Origin: https://ffly.by` already marks the
edition.

## Requirements
- R1 **Partner offers per edition.** `PARTNER_OFFERS` in `src/app.ts`, one row per host beside `AD_NETWORK`: on for
  ffly.app, off for ffly.by. Off means the search never calls `GET /trip-kit` (the progress kit) and never draws a
  route's `trip_kit`; the page carries no progress-kit box and no kit templates.
- R2 **The partner script stays.** `AD_NETWORK` is unchanged: ffly.by keeps `tpembars.com/NjEyMTY3.js?t=612167` on every
  page view, ffly.app keeps 581462 after Accept. The CSP and the /privacy partner-script copy are unchanged.
- R3 **Legal pages untouched.** /privacy (`#partner-offers` included), /terms and the policy dates do not change; their
  "ffly may show offers from partners" already holds for an edition that shows none.
- R4 **Tests.** vitest (`tests/partners.test.ts`): ffly.by shows no partner offers and still loads the 612167 script with
  no consent; ffly.app unchanged. `check-legal` fails an ffly.by build whose pages carry the progress kit or kit
  templates. `npm run check:by` and `npm run check:app` pass.

## Decisions
- Server first: links on ffly.by are rewritten by the API (a different partner id there), so the site changes no
  booking link; it only stops asking for and drawing partner offers.
- One constant per host, as `AD_NETWORK` does, rather than a check on the language: the edition is the host.
- When the owner names approved programs, ffly.by's `PARTNER_OFFERS` row flips with no other change.
- Open (owner): ffly.app's `/ru` pages are ffly.app pages, so they keep the Trip kit, and the API sees
  `Origin: https://ffly.app` there (its IP rule still catches visitors in Russia and Belarus).

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Flag, gates, tests | dev | | done | `src/app.ts`, `src/scripts/search.ts`, `src/components/SearchForm.astro`, `scripts/check-legal.mjs`, `tests/partners.test.ts` |
