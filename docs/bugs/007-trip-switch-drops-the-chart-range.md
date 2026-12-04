---
id: 007
title: "On /deals/war, switching One way and Return drops the chart's average and usual-price lines"
status: fixed
priority: p1
severity: medium
created: 2026-12-05
updated: 2026-12-05
source: owner (Chrome, https://ffly.app/deals/war)
repo: ffly-site
files: src/app.ts, src/scripts/history-state.ts, src/scripts/history-chart.ts, src/styles/history.css, tests/history-state.test.ts
---

# 007 - On /deals/war, switching One way and Return drops the chart's average and usual-price lines

> **TL;DR**: a trip switch redrew the price-history chart at 3M whatever range was on screen. A young route has no
> 3-month average yet, so the average rule went and the usual price shrank to one dot. The chart now keeps the picked
> range, opens where an average exists, and disables the ranges that have none (the app's spec 063 rule).

## Symptom
https://ffly.app/deals/war, Chrome, 2026-12-05. Pick 1M on the price-history card: the dotted average and the dashed
usual-price line show, for One way and for Return. Click One way to switch to Return (or back). Expected: the chart
stays on 1M with both lines. Actual: it jumps to 3M, the average rule is gone and the usual price is a single dot.

## Root cause
A trip switch calls `HistoryCard.show()` (`src/scripts/history-chart.ts`) again, and `show()` always rendered
`HISTORY.defaultRange` (3M). The Warsaw sample route's history began on 23 Nov, so the API answers `averages.m3: null`
(only `m1` has a value) and 3M draws each day's lowest check: the usual price collapses into one daily point. The range
the visitor picked was never consulted, and nothing stopped a range without an average from opening.

## Fix
- `src/scripts/history-state.ts`: `rangesWithAverage(history)` and `openingRange(history, kept?)`, pure. The kept range
  while it has an average; else the first of `HISTORY.opening` (`src/app.ts`: 3M, 1Y, 1M) that has one; else 3M.
- `HistoryCard.show()` keeps `this.range` when the same origin and destination are shown again (the trip switch), decides
  from the default answer (it carries every range's average) and fetches the chosen range through the cached
  `historyOf`; if that answer fails it falls back to the default one. A trip switch while a range is still loading
  keeps that range; a range click while `show()` is pending is ignored, since it would draw the previous trip's line.
- Range buttons without an average get `disabled` and `aria-disabled="true"` (`history.css`: 0.4 opacity, no hover);
  `pick()` ignores them. The board's row sparklines are unchanged.

## Regression test
`tests/history-state.test.ts` "the opening range": the kept range stays while it has an average and falls back when it
has none; 3M is preferred; then 1Y before 1M; none gives 3M; `rangesWithAverage` lists only ranges with an average.
Checked in headless Chromium against `npm run preview` with the live API (2026-12-05): `/deals/war` opens at 1M with 3M
and 1Y disabled, the average and usual lines drawn; switching to Return and back keeps 1M and both lines.
