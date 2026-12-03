---
id: 021
title: "Price history charts on city deal pages and route pages (one open, the rest blurred)"
status: approved
priority: p1
created: 2026-12-03
updated: 2026-12-03
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 021 - Price history charts on city deal pages and route pages (one open, the rest blurred)

> **TL;DR** — Approved 2026-12-03. `/deals/{city}` shows one open price-history chart (the API's sample route for that
> city: lowest price over time, today against the 1-month, 3-month and 1-year averages); every other destination gets
> a blurred chart placeholder asking for ffly Pro. Route pages do the same for their route. Hand-drawn SVG, no new
> dependency. Owner: approve the mockup.

**Source**: owner, 2026-12-03 ("price charts from the city… price vs avg for last month, 3 month, 1 year… both app,
back, frontend"; "public also see charts, not all, just one, the rest of charts blurred (without sending real data in
response)"). Producer: 1B-bots spec 663 (contract 1.24.0). Sibling: ios-ffly spec 063.

## Requirements
- R1 **Data.** `GET /routes/{origin}/sample` names the city's open route; `GET
  /routes/{origin}/{dest}/history?range=1m|3m|1y` serves it (`points`, `averages`, `current_eur`). Any other route
  answers `locked: true` with no data. Anonymous requests stay simple CORS GETs (no `X-Platform`, as today); a
  signed-in Pro session sends its Bearer and gets every route open.
- R2 **City page** `/deals/{city}`: one chart card above the departures table for the sample route; each other
  destination row gets a small blurred placeholder (fixed decorative SVG shape, not data) with "See price history
  with ffly Pro" → the existing sign-in / store buttons.
- R3 **Route pages** (spec 662's pages, if present on `main`; the `feat/route-pages` worktree is another session's —
  coordinate, don't edit it): the route's chart, open when it is the sample route or the caller is Pro, else blurred.
- R4 **Drawing.** Hand-drawn SVG in plain TypeScript (`src/scripts/`), `textContent` only, CSP-safe (`script-src
  'self'`), no new dependency (the two-dependency rule). Tokens per the design rules (icon colours, no gradients, gold
  never text in light mode), dark mode via the existing `prefers-color-scheme` block. 1M · 3M · 1Y toggle; the
  average as a dashed rule; an accessible summary (`<figcaption>` / `aria-label`).
- R5 **Copy rules.** Prices exist only in client-rendered chart data, never in prerendered copy or JSON-LD
  (`check-legal.mjs`); never name a fare source; no urgency. Strings in all 13 dictionaries.
- R6 Contract tests pin 1.24.0 (fixtures for an open and a locked answer); a failed or 503 history call hides the card.

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|----|-------------|-------|------------|--------|-------|
| T1 | Mockup (city page open chart + blurred rows, route page, light/dark, mobile); owner approval | dev | - | todo | docs/design/021-price-history/ |
| T2 | Contract pin 1.24.0 + fixtures + `ffly-api.ts` calls | dev | 1B-bots 663 deployed | todo | tests/contract/, src/scripts/ffly-api.ts, docs/PINS.md |
| T3 | Chart module + city page + route page per the mockup; 13 dictionaries; legal check | dev | T1, T2 | todo | src/scripts/, src/views/, src/i18n/, src/styles/ |

## Acceptance Criteria
- [ ] A city page shows one real chart and blurred placeholders elsewhere; the network shows no locked data.
- [ ] `npm test` and `npm run build` (legal check) pass; no new dependency.
