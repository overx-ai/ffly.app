---
id: 035
title: "Deals pages to five destinations: Bali, Nha Trang, Phuket, Bangkok, Da Nang"
status: done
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

> **TL;DR** — Live 2026-12-13 (`acf61b9`, `f4d614e`): `/deals/to/{bali,nha-trang,phuket,bangkok,da-nang}` on
> ffly.by (Russian) and ffly.app (12 languages, plus a noindexed /ru copy), all in the sitemaps and linked from `/deals`.
> Each board lists deals from its edition's five cities. Nothing to do; Bali and some ffly.app routes stay
> thin until 1B-bots spec 684's seeding fills their months.

## Shipped (2026-12-13)
- Pages, board filter (`destinations=`), copy in 13 dictionaries (with a `name` row, because places.json says
  "Denpasar"), and the sitemap. A destination page never stores the visitor's cities and never redirects to a city page.
- Checked live: all 5 slugs answer 200 on ffly.by, ffly.app and ffly.app/de.
- Deals at launch:

  | Edition | DPS | CXR | HKT | BKK | DAD |
  |---|---|---|---|---|---|
  | ffly.by | 0 | 6 | 9 | 7 | 2 |
  | ffly.app | 3 | 0 | 4 | 1 | 0 |

- Open: the board's rows name the catalog place (DPS reads "Denpasar"), not the page's own name.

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
- [x] `npm test` passes: vitest, both builds and `check-legal`.
- [x] `ffly.by/deals/to/bali` and `ffly.app/deals/to/bali` answer 200, and the pages are in each sitemap.
