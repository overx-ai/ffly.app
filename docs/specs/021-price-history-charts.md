---
id: 021
title: "Price history charts on city deal pages and route pages (one open, the rest blurred)"
status: done
priority: p1
created: 2026-12-03
updated: 2026-12-05
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 021 - Price history charts on city deal pages and route pages (one open, the rest blurred)

> **TL;DR** — `/deals/{city}` now shows one open price-history chart (the API's daily sample route: lowest fare over
> time, today against the 3-month average, 1M · 3M · 1Y; since 2026-12-04 also the usual price as a dashed line) above
> the board, and every other row a blurred History placeholder linking to ffly Pro. Hidden until the API has a sample
> route. Route pages (R3) mount the same card later.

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

## Mockup decisions (owner approved 2026-12-03: "looks amazing. i like it")
Mockup: `docs/design/021-price-history/charts.html`. All four recommendations accepted as mocked:
1. **Placement.** The open chart card goes above the departures board on `/deals/{city}` (170 px chart on mobile).
2. **Default range.** 3M. The headline always compares today with the 3-month average (the steadiest one with data);
   the dashed rule and legend show the average of the range on screen.
   Bug 007 (2026-12-05) adopts the app's spec 063 rule: open at 3M when it has an average, else at the longest range
   with one (`HISTORY.opening`, `openingRange`); a range without an average is disabled; a trip switch keeps the range.
3. **Locked routes.** A History column: the same fixed blurred shape + lock in every other row, "See price history
   with ffly Pro" → the board's existing Pro row (`#deal-pro`, which now always shows for Free and gains "ffly Pro
   also shows the price history of every route."). The open route's row shows its real sparkline + "Price history ↑".
4. **Label.** Kicker "Price history · open to everyone today"; the caption says one route per city opens each day and
   ffly Pro opens every route. No countdown, no urgency.

Also fixed by the mockup:
- Route name "Warsaw to Rome" (U+2192 is outside the self-hosted Bricolage subset).
- Average shown in a small legend above the chart, not inside the plot.
- 1M draws every check; 3M and 1Y draw each day's lowest check; averages always use every check.
- Light: line `--navy-blue`, 9% flat area tint, today's point gold with a navy outline; dark: gold line. Gold never text.
- A11y: `<figure>` > `<svg role="img" aria-label=summary>`, visible lines in `<figcaption>`, range toggle
  `role="group"` with `aria-pressed` buttons and spoken labels; placeholders `aria-hidden`; no animation.
- Open for T3: word "usually €58" (board, server usual) vs "3-month average €54" (chart) so they don't read as a
  contradiction; make the caption range-aware (1Y has no dashed line until its average exists).

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|----|-------------|-------|------------|--------|-------|
| T1 | Mockup (city page open chart + blurred rows, route page, light/dark, mobile); owner approval | dev | - | done | docs/design/021-price-history/ |
| T2 | Contract pin 1.24.0 + fixtures + `ffly-api.ts` calls | dev | 1B-bots 663 deployed | done | tests/contract/, src/scripts/ffly-api.ts, docs/PINS.md |
| T3 | Chart module + city page + route page per the mockup; 13 dictionaries; legal check | dev | T1, T2 | done | src/scripts/, src/views/, src/i18n/, src/styles/ |

## Implementation notes (T2, T3)
- **R3 skipped**: spec 662's route pages are not on `main` (they live in another session's `feat/route-pages`
  worktree). The card is reusable: a route page renders `src/components/PriceHistory.astro` and mounts
  `new HistoryCard(figure, locale).show({origin, dest, trip}, names, open)` from `src/scripts/history-chart.ts`; the
  locked route card of the mockup is left to that page.
- **"usually" vs "average"**: the chart never says "usual". Its caption adds that it follows the route's lowest fare
  for any travel date, so it can differ from a deal's usual price, which is for that deal's own dates.
- **Range-aware caption**: 1M says "the lowest fare at each check", 3M/1Y "each day's lowest fare"; with the range's
  average it names the dashed line, without it says there is no dashed line yet (and the plot notes the first check).
- **Pro rows**: each row's real 30-day line, fetched when the row scrolls near (`HISTORY.sparkMargin`); its
  "Price history ↑" link opens that route in the card. The History column and the Pro row's extra sentence show only
  while the card does.

## 2026-12-04: usual-price line (owner-approved mockup)
Mockup: ios-ffly `docs/design/063-price-history/usual-line.html`, "Website card". Producer: ffly API 1.25.0
(`HistoryPoint.usual_eur`, nullable; docs/PINS.md).
- The chart draws the usual price (the month's median of per-departure-day lows, what a deal is judged against) as a
  dashed `--ink-2` line under the lowest fare, broken where a point has none (a lone point is a dot); 3M and 1Y take each
  day's latest. A "Usual price" legend entry follows "Lowest fare" only while the range has one. The y axis spans both
  lines and the average. The x axis, the "First check" note and the caption are unchanged.
- The range average's rule is now the faint dotted accent rule of the app's mockup (frame 3), so it no longer looks like
  the usual line; its legend swatch matches.
- The SVG's spoken summary ends with "Usual price: €X", the last one drawn, built at runtime like the fares (no price in
  prerendered copy). "Usual price" in all 13 dictionaries, in each language's existing deals wording.
- The footnote follows the lines (coordinator, 2026-12-04): the average sentences say "dotted line"; while the usual
  line is drawn, "The dashed line is the usual price, the middle of the lowest fares across travel dates." follows the
  lowest-fare sentence (`caption.usualLine`, all 13 languages); the deal sentence now starts "The chart covers every
  travel date", since "It" no longer named one line.

## Acceptance Criteria
- [ ] A city page shows one real chart and blurred placeholders elsewhere; the network shows no locked data.
- [ ] `npm test` and `npm run build` (legal check) pass; no new dependency.
