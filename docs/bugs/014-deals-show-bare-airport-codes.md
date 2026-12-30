---
id: 014
title: "Some deals show an airport code instead of a city"
status: fixed
priority: p1
created: 2026-12-30
updated: 2026-12-30
repo: ffly-site
files: public/places.json, src/data/web-meta.json, src/app.ts, src/scripts/deals.ts, src/scripts/places-store.ts, src/scripts/local-names.mjs
release:
---

# BUG 014 - Some deals show an airport code instead of a city

> **TL;DR**: a deal to TRF or NYO showed the bare code and no country. The site's place list was from 16 October, and
> the deals page never asked for a newer one.

## Reproduction
Open `/deals/war`: the top deal is "NYO", another "TRF", neither with a country.

## Root cause
The API gave 15 airports a place of their own on 2026-12-23 (1B-bots bug 543). `public/places.json` was still at
`540251b9c47308c4`, and only the search page compared versions (`PlacesStore.refresh`); the deals page used the static or
the stored list as it was, for good.

## Fix
- `npm run places`: 3,480 places at `c516dec302db47eb`.
- The deals board, given a deal from or to a place its list lacks, asks `/meta` and refreshes the list once before
  drawing, waiting at most `DEALS.placesWaitMs`.
- `withLanguages` drops the API's `nearby`, which would have added 360 KB to the file and to every visitor's copy.

## Follow-up: the names in every language
1B-bots spec 741 named the 15 airports (and Grand Canyon in Russian) on 2026-12-30.
- `npm run places`: version `610b556f868d5683`. ffly.by now says "Стокгольм-Скавста".
- A returning visitor's stored list knew these places, only in English, so nothing asked for a newer one. The stored copy
  now carries the site's own version of its day (`site`): after a deploy with another list, `PlacesStore.load` replaces it.
