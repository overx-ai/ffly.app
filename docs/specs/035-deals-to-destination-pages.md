---
id: 035
title: "Deals pages to five destinations: Bali, Nha Trang, Phuket, Bangkok, Da Nang"
status: in-progress
priority: p1
created: 2026-12-13
updated: 2026-12-13
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 035 - Deals pages to five destinations: Bali, Nha Trang, Phuket, Bangkok, Da Nang

> **TL;DR** — Adds pages that list cheap flights *to* a place, both on ffly.by and on ffly.app in every language:
> `/deals/to/bali`, `/deals/to/nha-trang`, `/deals/to/phuket`, `/deals/to/bangkok`, `/deals/to/da-nang`. Each page's
> board asks `GET /deals?destinations=` from its edition's five hubs. 1B-bots spec 684 densifies those routes.
> Nothing to do.

## Requirements
- `DEAL_DESTINATIONS` in `src/app.ts`, keyed by API code with a Latin slug:
  - DPS `bali`
  - CXR `nha-trang` (CXR, not the catalog's NHA, which the API answers with 422)
  - HKT `phuket`
  - BKK `bangkok`
  - DAD `da-nang`
- Default origins per edition, the same as the API's `DEALS_PINNED_ORIGINS`:
  - ffly.by: MSQ, MOW, LED, SVX, OVB
  - ffly.app: LON, PAR, BER, AMS, WAR
- Pages are `/deals/to/{slug}` and `/{prefix}/deals/to/{slug}` in every language each host builds, are listed in the sitemap, and are linked from `/deals`.
- The board on a destination page:
  - starts on the edition's default origins, unless `from=` names others;
  - keeps its own path, and never redirects to a city page;
  - has no price-history column.
- Copy: `deals.destinations.{code}` holds a title, an h1 and a description, hand-written in every dictionary. Place names are in their grammatical case: на Бали, в Нячанг, на Пхукет, в Бангкок, во Вьетнам/Дананг.

## Tasks
| # | Task | Files |
|---|------|-------|
| T1 | Destination pages, board filter, copy, sitemap | `src/app.ts`, `src/deal-cities.ts`, `src/views/Deals.astro`, `src/pages/deals/to/`, `src/pages/[lang]/deals/to/`, `src/scripts/deals.ts`, `src/scripts/deals-state.ts`, `src/scripts/ffly-api.ts`, `src/site-pages.ts`, `src/i18n/*.ts`, `tests/` |

## Acceptance
- [ ] `npm test` passes: vitest, both builds and `check-legal`.
- [ ] `ffly.by/deals/to/bali` and `ffly.app/deals/to/bali` answer 200, and the pages are in each sitemap.
