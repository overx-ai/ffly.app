---
id: 032
title: "Privacy: the search-alert push token has a deletion date"
status: done
priority: p2
created: 2026-12-11
updated: 2026-12-11
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 032 - Privacy: the search-alert push token has a deletion date

> **TL;DR** — Live 2026-12-11 (`2974c61`): `#search-alerts` and `#retention` now say a push token ffly stops using
> (Apple rejects it, or 90 days unsent) is deleted 30 days later, with account deletion and asking us still sooner; the
> page date is 2026-12-11 and `check-legal.mjs` asserts the sentence. The same change seeded SVX, OVB, KRR, KGD, UFA, GOJ,
> KUF on ffly.by (1B-bots spec 671); ROV stays off, its airport is closed. Nothing to do.

## Requirements
- R1 `src/data/privacy.ts` `#search-alerts` (line ~288): replace the keep-until sentence with: we keep the push token
  while ffly uses it; when Apple tells us it no longer works, or ffly hasn't sent it to us for 90 days, we stop using
  it and delete it 30 days later. You can still delete it sooner by deleting your account or asking at the contact
  address.
- R2 `#retention`: one clause on the search-alert push token with the same 90 + 30 days.
- R3 `scripts/check-legal.mjs` (spec 019 check, ~line 345): also require `/30 days/` in `#search-alerts`.
- R4 Bump the page's effective date only if the site's policy requires it for a narrowing of retention (a shorter
  keep is not a new collection); follow the 030 precedent when in doubt.

## Source of the numbers
Server tunables in infra-config `k8s/apps/notifications-api/deployment.yaml`: `STALE_TOKEN_MAX_AGE_DAYS=90`,
`OX_INACTIVE_TOKEN_PURGE_DAYS=30`. If either changes, this page changes with it.
