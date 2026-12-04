---
id: 008
title: "/deals?from=WAR and /deals/war show the same deals, but only the city page has the chart"
status: fixed
priority: p1
severity: medium
created: 2026-12-05
updated: 2026-12-05
source: owner (https://ffly.app/deals and /deals/war)
repo: ffly-site
files: src/scripts/deals-state.ts, src/scripts/deals.ts, src/views/Deals.astro, src/styles/deals.css, src/i18n/*.ts, tests/deals-state.test.ts
---

# 008 - /deals?from=WAR and /deals/war show the same deals, but only the city page has the chart

> **TL;DR**: picking Warsaw on /deals stayed on `/deals?from=WAR`, a page without the price-history chart, and no page
> linked the 13 city pages. The first picked city's page is now the one address: the board moves there, and /deals
> lists every city page.

## Symptom
Open https://ffly.app/deals and pick Warsaw: the address becomes `/deals?from=WAR` and the board shows Warsaw's deals,
but no price-history chart. https://ffly.app/deals/war shows the same deals with the chart. Header and Footer link only
`/deals`, so a visitor reaches `/deals/war` only from a search engine.

## Root cause
`serialise` in `src/scripts/deals-state.ts` kept a city path only for the page the visitor started on (`pathCity`):
from `/deals` every pick serialised to `/deals?from=`, and `deals.ts` only ever `replaceState`d that address, so the
document stayed the `/deals` page, which carries no chart. The seeded hubs (`DEAL_CITIES`, `SEEDED_CITIES`) are
prerendered and in the sitemap, but nothing on the site linked to them.

## Fix
- `deals-state.ts`: `cityPage(origins)` is the first origin when it is a seeded hub; `serialise(state, prefix)` puts it
  in the path on any page, the other origins in `from=`, and keeps `/deals?from=` only when the first origin has no page.
  Locale prefixes kept.
- `deals.ts`: when the bookmark's path differs from the page's own, the page moves: `location.replace()` when opening
  (`/deals?from=WAR`, or `/deals` with stored cities), `location.assign()` when the visitor changes the cities. An
  emptied list stays on the page. Back to a `/deals` that moved itself on does not move again (navigation type
  `back_forward`), so Back never traps; nor does `/deals` opened from one of the site's deals pages (`movesOnOpening`):
  "Deals from other cities" on `/deals/war` would otherwise land straight back on `/deals/war` through the stored
  cities. A pick that moves leaves the page's own state untouched, so Back from the bfcache shows it as drawn. Other parameters (utm_*, gclid) ride along (`addressOf`).
- `vercel.json` unchanged: a `has`-query redirect would need the seeded codes typed into it by hand, and Vercel cannot
  lowercase the captured code for `/deals/{code}`. `/deals?from=` is the `/deals` document, canonical to `/deals`, so it
  is never indexed on its own; `/deals/war` is canonical to itself.
- `Deals.astro`: `/deals` lists the seeded hubs as plain links, "Deals from: Warsaw · London · ...", city names from
  `cityName` (the bundled places, in the page's language, nominative), label `deals.links.hubs` in all 13 dictionaries.

## Regression test
`tests/deals-state.test.ts` "moves to the first city's page from anywhere": a seeded first origin gives `/deals/war`,
a second origin rides in `from=` (`/no/deals/lon?from=WAR`), an unseeded first origin stays `/deals?from=KTW,WAR`, an
empty list is `/pl/deals`; "moves on opening, but never on Back or Forward, nor when a deals page linked here". Checked in headless Chromium against `npm run preview` (2026-12-05): `/deals?from=WAR`
replaces itself with `/deals/war`; `/de/deals?from=LON,WAR&trip=round&utm_source=x` lands on
`/de/deals/lon?from=WAR&trip=round&utm_source=x`; `/pl/deals?from=KTW` stays; `/fr/deals` with stored `ROM,WAR` lands on
`/fr/deals/rom?from=WAR`; picking Warsaw on `/deals` goes to `/deals/war` and Back returns to `/deals`; the 13 hub links
fit a 390 px screen.
