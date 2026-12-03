---
id: 006
title: "On iPhone, the round ··· button beside Book on a leg does nothing"
status: fixed
priority: p1
severity: high
created: 2026-12-03
updated: 2026-12-03
source: owner (iPhone screenshot, Brave on iOS, ffly.app search results, Warsaw → Batumi)
repo: ffly-site
files: src/styles/search.css, tests/search-css.test.ts
---

# 006 - On iPhone, the round ··· button beside Book on a leg does nothing

> **TL;DR** — On an iPhone, tapping the "···" button beside Book on a leg seemed to do nothing. The "Skip this flight" menu did open, but about a screen away from the button. The rule that anchors a menu to its button covered only the form, and the leg menu sits in the results table. That rule now covers the whole search widget.

## Symptom
Brave on iOS, ffly.app, a Warsaw → Batumi search with results. Open a route and tap "···" beside Book on any leg. Expected: the "Skip this flight" menu (spec 015) opens under the button. Actual: nothing visible happens.

## Root cause
`.leg-menu` carries `.popover-anchor`, but `search.css` positioned anchors only under the form (`.search-form .popover-anchor { position: relative; }`). The leg menu is cloned into `#route-rows` in `#results`, which is outside `<form class="search-form">`. Its anchor therefore stayed `position: static`, and the absolutely positioned `.menu` (`top: calc(100% + 4px); right: 0`) was placed against the initial containing block: one viewport height down from the top of the page, at its right edge, beside the form's "Cities to visit".

Reproduced in Playwright WebKit with the iPhone 13 profile and real taps, against `npm run preview` with the API mocked (a shared Warsaw → Barcelona, Rome result, legs that can be skipped). After a tap on "···" the script still worked: `aria-expanded="true"` and the list was not hidden. The other suspects were ruled out. The `pointerdown` and `focusout` handlers did not close the menu, and `elementFromPoint` at the menu's centre returned the "Skip this flight" item, so nothing covered it. But the anchor's computed `position` was `static` and the menu's `offsetParent` was `BODY`. The menu was drawn at viewport y=305 while the button was at y=984. `skip.focus()` had scrolled the page up to the form. A browser that does not scroll to the focused item shows nothing at all. Desktop had the same fault, partly hidden because the menu happened to land near the right edge.

## Fix
`search.css`: `.search-ui .popover-anchor { position: relative; }` replaces the `.search-form` one. Every anchor in the widget, the form's pickers and the results table's leg menus, is now the containing block of its own popover. No script change.

Checked after the fix:
- WebKit iPhone: the menu opens 4 px under the button, on the first leg and on the last.
- Escape closes it and returns focus to "···".
- A tap on "Skip this flight" posts the search again with `excluded`.
- Desktop Chromium behaves the same, and the table does not clip the menu on the last leg.

## Regression test
`tests/search-css.test.ts` reads `search.css` and requires a `position: relative` rule for `.popover-anchor` or `.leg-menu` under `.search-ui`, `.results` or `.results-table` (that is, not only under the form). It failed before the fix and passes after. Device check: the owner taps "···" on a leg in Brave on their iPhone and sees "Skip this flight" under the button.
