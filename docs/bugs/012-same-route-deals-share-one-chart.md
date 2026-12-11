---
id: 012
title: "Deals on the same route show one price chart whatever their dates"
status: fixed
priority: p1
created: 2026-12-11
updated: 2026-12-11
source: owner
repo: ffly-site
files: src/scripts/ffly-api.ts, src/scripts/history-chart.ts, src/scripts/history-state.ts, src/scripts/deals.ts, src/scripts/deals-state.ts, src/scripts/leg-history.ts
release:
---

# BUG 012 - Deals on the same route show one price chart whatever their dates

> **TL;DR**: the site asks for a route's history by origin, destination and trip, never by departure month, so every
> deal on one route draws the same line. The API has taken `month=YYYY-MM` since 1.24.0; the site now sends the
> deal's (or flight's) departure month and keys its answers and cards by it.

## Symptom
Owner screenshot, 2026-12-11, ffly.by/deals/msq: Dubai 15–24 Dec (258 €) and Dubai 5–12 Jun (479 €) draw the same
sparkline, and the June row's card shows the December line.

## Reproduction
1. Open a city deals board with two deals to one destination in different months (MSQ → DXB above).
2. Both rows' History cells draw an identical line; DevTools shows one `/routes/MSQ/DXB/history` request with no
   `month`.

## Root cause
- `getRouteHistory` (`src/scripts/ffly-api.ts`) sends `trip` and `range` only. Without `month` the API answers with
  the route's cheapest departure in the horizon: one line for every date.
- `historyOf` (`src/scripts/history-chart.ts`) caches by origin, destination, trip and range, and `dealKey`
  (`src/scripts/deals-state.ts`) has no month either, so both rows share one answer and one card slot.
- Search-result flights (`src/scripts/leg-history.ts`) chart their route the same month-less way.

The API samples each departure month separately, so two deals in the same month still share a line: its history is
per month, not per day.

## Fix
- `ChartRoute` and `HistoryQuery` carry an optional `month`; `getRouteHistory` sends it and `historyOf` keys by it.
- `monthOf` (`history-state.ts`) is the one YYYY-MM rule; deals take it from the deal's `depart`, flights from the
  leg's `day`.
- `dealKey` includes the month, so each deal keeps its own card.
- Open rows (Free, the day's sample route) ask for their own month instead of drawing the month-less sample answer.
- No fallback to the month-less line when a month has no history: the cell stays empty.
