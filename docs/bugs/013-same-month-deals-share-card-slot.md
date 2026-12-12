---
id: 013
title: "Two deals on one route in the same month share one history card slot"
status: in-progress
priority: p2
created: 2026-12-12
updated: 2026-12-12
source: review of bug 012
repo: ffly-site
files: src/scripts/deals-state.ts, src/scripts/deals.ts
release:
---

# BUG 013 - Two deals on one route in the same month share one history card slot

> **TL;DR**: `dealKey` is route + trip + month, so two deals to one place in one month get the same card key; a
> redraw with one card open reopens it on both rows. Key by the deal's dates instead.

## Symptom
After bug 012, a board with MSQ → DXB 3–10 Dec and MSQ → DXB 15–24 Dec: open one row's history card, then sign in
or change plan. The board redraws and both rows claim the open card; one row is left `aria-expanded="true"` with
an empty card.

## Reproduction
1. Board with two same-route deals departing in the same month.
2. Open the history card on one.
3. Trigger a redraw (sign in, change tier).
4. Both rows' toggles reattach under one key (`legHistory.attachSlot`, `this.open?.key === slot.key`).

## Root cause
`dealKey` (`src/scripts/deals-state.ts`) joins origin, dest, trip and month. Month separates the chart fetch (the
API keeps history per month) but not the deal: two deals in one month collide.

## Fix
`dealKey` joins origin, dest, trip, depart and return dates. Dates are what the row shows and survive a redraw;
the month stays on `ChartRoute` for the fetch only. `dealRow` stores `data-back` beside `data-depart`.
