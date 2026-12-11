---
id: 032
title: "Privacy: the search-alert push token has a deletion date"
status: approved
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

> **TL;DR** — `#search-alerts` says we keep the push token "until you delete your account, or until you ask us". Since
> 1B-bots bug 437 (notifications-api, live 2026-12-11) a token stops being used when Apple rejects it or the app has
> not registered it for 90 days, and it is deleted 30 days after that. Say so in `#search-alerts` and `#retention`,
> keep the account-deletion and ask-us routes, and let `check-legal.mjs` assert the new sentence.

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
