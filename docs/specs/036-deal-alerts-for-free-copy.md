---
id: 036
title: "Copy: deal alerts are free, instant with Pro"
status: approved
priority: p2
created: 2026-12-14
updated: 2026-12-14
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 036 - Copy: deal alerts are free, instant with Pro

> **TL;DR** — From ffly API 1.36.0 (1B-bots spec 686), deal alerts are free and Free's arrive 2 hours after Pro's. Once
> the ios-ffly 075 build is in the App Store, every "deal alerts come with Pro" line becomes "free deal alerts, instant
> with Pro", in all 13 languages and llms.txt. Do not ship this before that build: until then the shipped app still
> shows Free the paywall.

## Why

Owner, 2026-12-14: "make it working for free, but free users must get the alert 2 hours later, than the pro". The
server is live (1B-bots spec 686). The app half is ios-ffly spec 075.

## Requirements

- English lines to rewrite (`src/i18n/en.ts`): 144, 391, 484, 488, 552 and 963 as of `fb1589c`, plus `DEALS_FREE` in
  `src/pages/llms.txt.ts`. The meaning becomes: deal alerts are free and arrive a little later; ffly Pro sends them the
  moment a deal is found, and adds price history for every route.
- Do not state the 2-hour number in copy. It is a server tunable (`OX_FREE_DEAL_ALERT_DELAY_S`), like the search limits
  `check-legal` already keeps out of copy. "A little later" or "after Pro" is enough.
- Make the same change in every language file (`da de es fi fr it nb nl pl pt ru sv`), translated, not copied.
- `check-legal` passes for both editions.

## Tasks

| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | English + llms.txt copy | dev | ios-ffly 075 in the App Store | todo | src/i18n/en.ts, src/pages/llms.txt.ts |
| T2 | The 12 other languages | dev | T1 | todo | src/i18n/*.ts |

## Acceptance Criteria

- [ ] No page or llms.txt says deal alerts need Pro. Every one says Pro's are instant.
- [ ] `npm test` passes, including both `check-legal` editions.
