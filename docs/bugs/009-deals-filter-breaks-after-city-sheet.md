---
id: 009
title: "Deals filter breaks on a phone after the city sheet closes"
status: fixed
priority: p1
created: 2026-12-05
updated: 2026-12-05
source: regression
repo: ffly-site
files: src/scripts/deals.ts, src/styles/deals.css
release:
---

# BUG 009 - Deals filter breaks on a phone after the city sheet closes

> **TL;DR**: After the compact phone layout (a12d11d) put the deals filter on one line, closing the city sheet with Back
> left the empty city field inline in that line. The line scrolled, cutting Minsk and pushing "one way" and "any deal"
> off screen. The empty field now closes with the sheet.

## Symptom
On `/deals?from=MSQ` at phone width: tap "+", then Back in the city sheet. Expected: the filter as before. Actual: a
"Type a city" field at the right edge, the first city cut off, the trip and tier picks scrolled out of view (owner's
screenshot, 2026-12-05).

## Root cause
Back moves focus into the sheet before closing it, so the combo's `focusout` never sees focus leave and the field stays
shown (`#deal-combo` not hidden). Before a12d11d the filter wrapped, so the leftover field sat on its own line; the
one-line, sideways-scrolling filter turned it into a broken layout.

## Fix
`deals.ts`: Back or Done on the sheet with an empty field calls `closeCombo()` (field hidden, "+" back, focus on it).
`deals.css`: the filter now wraps on phones instead of scrolling sideways (owner, 2026-12-05), so any other path that
leaves the field open (Back or Done with a typed city, the system back gesture) still lays out.

## Regression test
Playwright at 390 px: tap "+", Back, then `#deal-combo` is hidden, "+" is visible and focused, `.ask` is one line
(40 px); picking London after that adds `LON` and closes the field.
