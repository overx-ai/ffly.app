---
id: 024
title: "Free deals, and a flight's price history in the search results"
status: done
priority: p1
created: 2026-12-05
updated: 2026-12-05
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 024 - Free deals, and a flight's price history in the search results

> **TL;DR** — The deals board shows every deal to everyone and drops its locked-deals row; its Pro row now sells price
> history and deal alerts only. A click on a flight in the search results opens that route's price history card under
> it (Pro: the chart; Free: the origin's open route of the day, else a locked shape). Copy in 13 languages says so.

**Source**: owner, 2026-12-05: "make deals fully free, except the history. Tap on a flight in search opens the history
for it. Applies to the website; only alerts on deals are paid from now." Also: "ensure the user can go back to the
previous screen normally, without API re-calls."
**Mockup** (approved): ios-ffly `docs/design/066-free-deals/free-deals.html`, section 4 (the web).
**Backend**: 1B-bots spec 669, ffly API contract 1.29.0: every caller gets every deal at once (`locked_count` always
0), every filter, `/explore`, `/calendar`, `/mini-trips`; price history unchanged (locked for non-Pro but the origin's
daily sample route); deal alerts stay Pro. `/meta` unchanged.

## Requirements
- R1 **Deals board.** No locked-deals row and no "newest" exception for Free: `boardOf` never reads `locked_count`.
  `#deal-pro` shows only to Free beside the price history card, with "See price history with ffly Pro" and the line
  "Deals, Explore and the price calendar are free. ffly Pro adds price history for every route and deal alerts."
  The manual's "In the app" tags only Deal alerts as Pro.
- R2 **A flight's price history.** A click on a flight row in the results (not on Book, the ··· menu or a link), or
  Enter/Space on its route button (`aria-expanded`, `aria-controls`), opens that route's card under the row; a second
  click closes it. Route: the leg's places, one way, the default range (the card has no month). Pro: the chart. Free and
  signed out: the open card when the route is the origin's sample of the day (`/routes/{o}/sample`, asked once per origin
  per page view), else the locked shape with "See price history with ffly Pro" and no history request. No history
  (404, 503): "No price history for this route yet."
- R3 **Back without API re-calls.** Opening or closing a card never re-runs the search or refetches results; a second
  open of the same route answers from `historyOf`'s cache; no history entry is pushed, so Back behaves as before.
- R4 **Copy.** Every claim that Free sees some deals, or that Mini trips, Explore or the price calendar are Pro, is
  rewritten in all 13 dictionaries: deals FAQ "Is it free?", the home FAQ on deal alerts, How it works' iPhone and
  "Is ffly free?" answers (1.0 and v2), its Mini trip step, the app strip's Mini trip nudge, the board's Pro line.
  `deals.locked.body` and `deals.script.more` are removed. History Pro copy stays.

## Cross-Repo Interfaces
| Direction | Contract | Pinned version | Owner repo/spec | Fallback until available |
|---|---|---|---|---|
| consumes | `GET /deals` with `locked_count` always 0 | 1.29.0 | 1B-bots 669 | none: the site ships after the API (a 1.28 Free board would show its few deals with no locked row) |
| consumes | `GET /routes/{o}/sample`, `GET /routes/{o}/{d}/history` | 1.24.0 / 1.25.0 | 1B-bots 663 | unchanged |

## Decisions
- One card instance moved between flights, so one is open at a time and the range kept for the same route.
- The leg's places (`from_place`/`to_place`), not its airports: the history, the sample and the deals are keyed by place.
- No month: the card's captions describe every travel date; a month would change what the chart says.
- The locked card's call to action goes to the App Store (`data-store="history"`), as the results' locked rows do.

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Deals board without locked deals; Pro row for history and alerts | dev | | done | `src/views/Deals.astro`, `src/scripts/deals.ts`, `src/scripts/deals-state.ts` |
| T2 | Flight price history in the results | dev | | done | `src/scripts/leg-history.ts`, `src/scripts/history-chart.ts`, `src/scripts/history-state.ts`, `src/scripts/search.ts`, `src/components/SearchForm.astro`, `src/components/PriceHistory.astro`, `src/styles/history.css`, `scripts/check-legal.mjs` |
| T3 | Copy in 13 languages, llms.txt, seo notes | dev | | done | `src/i18n/*.ts`, `public/llms.txt`, `seo/product.md` |
| T4 | Tests | dev | T1, T2 | done | `tests/leg-history.test.ts`, `tests/deals-state.test.ts`, `tests/contract/ffly-api-1.17.test.ts` |
