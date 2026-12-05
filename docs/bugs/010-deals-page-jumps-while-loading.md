---
id: 010
title: "Deals pages jump while they load"
status: fixed
priority: p1
created: 2026-12-06
updated: 2026-12-06
source: owner
repo: ffly-site
files: src/components/DealRow.astro, src/components/PriceHistory.astro, src/views/Deals.astro, src/scripts/deals.ts, src/scripts/history-chart.ts, src/styles/deals.css, src/styles/history.css, src/app.ts, scripts/check-legal.mjs
release:
---

# BUG 010 - Deals pages jump while they load

> **TL;DR**: On `/deals/{city}` the price history card, the History column, the bookmark tip and phone-sized deal rows all
> arrived after first paint and pushed the board around. CLS was 0.18–0.29 on desktop and 0.49–1.11 on a phone. Every part
> now holds its final size from the first paint, so CLS is 0.001–0.003. Fixed on `feat/free-deals` (with spec 024).

## Symptom
Owner, 2026-12-06: "ensure that site looks beautiful while loading. without jumping". Playwright with a `layout-shift`
`PerformanceObserver`, real API answers, 1280×800 and 390×844:

| Page | Desktop | Phone |
|---|---|---|
| /deals/ber, first visit | 0.20 | 0.55–1.11 |
| /deals/lon | 0.18 | 0.49 |

## Root causes
1. The price history card was prerendered `hidden` above the board. It appeared about 0.8 s in, 366–549 px tall.
2. Loading rows had their own two-line phone grid, while real rows are three flex lines plus History (112 → 150 px).
3. `decorateRows` dropped `.with-history` when deals came before the history answer, then added it back.
4. The bookmark tip unhid inside `.deals-head`, 54–61 px tall.
5. Four loading rows left the copy under the board in view.
6. iPhone: `.can-share` was set by script and then hid the bookmark line. The CSP forbids an inline pre-paint script.
7. The prerendered origin chip lacked the × button, so the line was 4 px shorter.

## Fix
- `DealRow.astro` is both the row template and the loading row. A loading row holds blank text (`src/placeholder.ts`)
  drawn as `.sk` bones, so its line boxes are a real row's.
- `PriceHistory` `loading`: a city page prerenders the card visible with bones in its own slots (`aria-busy`).
  `HistoryCard.settle` clears that on its first show or hide. `check-legal` holds city pages loading and search pages hidden.
- The board is prerendered `.with-history` on a city page and kept that way until the card's first answer.
- The bookmark tip floats at the foot of the screen (owner's choice) and waits for the consent banner to close.
- The share button is decided by `pointer: coarse` in CSS. Without `navigator.share` it copies the link.
- `DEALS.placeholderRows` goes from 4 to 8.
- Look: a light sweep over the bones, row by row; real rows and the card fade in. Static under reduced motion.

## Known limit
When the card ends up absent (API down, or no open route for the city), it still collapses once.

## Verification
Same script after the fix: 0.0014 (desktop) and 0.0018–0.0026 (phone) on /deals/ber first and return visits and on /deals/lon. Loading rows
are 86 px (desktop) and 150 px (phone), the same as real rows. `npm test` passes: 348 tests, build, check-legal.
