---
id: 040
title: "ffly.by: deals pages for Vilnius, then Chelyabinsk, Irkutsk, Krasnoyarsk and Perm"
status: approved
priority: p1
created: 2026-12-29
updated: 2026-12-29
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 040 - ffly.by: deals pages for Vilnius and four Russian cities

> **TL;DR** — Add `/deals/vno` to ffly.by now: the API already returns 300 one-way and 126 round-trip deals from Vilnius. Add
> `/deals/cek`, `/deals/ikt`, `/deals/kja` and `/deals/pee` as `seeded: false`, and turn each on once 1B-bots spec 736 gives it deals.

**Asked for by the owner**, 2026-12-29, from the SEO research of the same day (`seo/keywords.md`, "Cross-site research").

## Why
- `/deals/ufa` had 35 Search Console impressions at position 6.0, all from phones in Russia, by 2026-12-28. No clicks yet.
- Google autocomplete, 2026-12-29, for "авиабилеты из …":

  | City | Code | Suggestions | Country setting |
  |---|---|---|---|
  | Vilnius | VNO | 10 | BY |
  | Chelyabinsk | CEK | 10 | RU |
  | Irkutsk | IKT | 10, with Bangkok and Vietnam (we have pages for both) | RU |
  | Krasnoyarsk | KJA | 10, with Vietnam | RU |
  | Perm | PEE | 9 | RU |

- Left out: Tyumen and Vladivostok returned nothing for that phrase. Omsk, Khabarovsk and Mineralnye Vody have demand; they wait for
  the result of these five. Rostov has no deals (its airport was closed to civil flights, 1B-bots spec 671).

## Requirements
- R1. `DEAL_CITIES` (`src/app.ts`) gains `VNO` `seeded: true` and `CEK`, `IKT`, `KJA`, `PEE` `seeded: false`, all `hosts: ['ffly.by']`.
- R2. `ru.ts` `deals.cities.VNO`: hand-written title, h1 and description in the genitive ("из Вильнюса"), in the pattern of the other hubs:
  title and h1 "Дешёвые авиабилеты из Вильнюса ниже обычной цены". The description differs from every other city's and names no airline
  or price.
- R3. `deals/vno` joins `SITE_PAGES` and `LOCALIZED_SLUGS` (`src/site-pages.ts`) with the ship date as `lastmod`. `/deals` on ffly.by links it.
- R4. Each of the other four flips to `seeded: true`, with its copy (из Челябинска, из Иркутска, из Красноярска, из Перми) and sitemap entry,
  only after `GET /ffly/deals?origins={code}&trip=one_way` returns deals. Never publish an empty page.
- R5. No border, visa or transfer advice on these pages: `product.md` has no source for it.

## Tasks
| # | Task | Files |
|---|------|-------|
| T1 | Vilnius page live, four cities listed unseeded | `src/app.ts`, `src/i18n/ru.ts`, `src/site-pages.ts`, `tests/deals-state.test.ts` |
| T2 | After 1B-bots spec 736 is live: check each of the four, then flip the ones with deals | same |

T1 depends on nothing. T2 waits for 1B-bots spec 736.

## Acceptance
- [ ] `npm test` passes for both editions.
- [ ] `https://ffly.by/deals/vno` answers 200, is in ffly.by's sitemap, and lists deals. ffly.app has no such page.
- [ ] Each of the four is live with deals, or stays `seeded: false` with the reason noted here.

## Measure
Search Console on 2027-02-15: impressions, position and clicks for the five pages and `/deals/ufa`. Add Omsk, Khabarovsk and Mineralnye Vody
only if these pages get clicks.
