---
id: 026
title: "Check every flight before you pay"
status: approved
priority: p1
created: 2026-12-07
updated: 2026-12-07
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 026 - Check every flight before you pay

> **TL;DR** — A route of two or more flights is bought as separate tickets, and our fares aren't live. The first Book
> click on such a route, per page load, opens a dialog listing every flight with its own Book link, so the visitor opens
> each one and checks it before buying any. After Done the route's Book links open straight away, as today.

**Source**: owner, 2026-12-07 (approved mockup). The iOS app gets the same feature as ios-ffly spec 069.
**Mockup** (approved): ios-ffly `docs/design/069-check-every-flight/check.html`, the "ffly.app — search results" frames:
a centred dialog on desktop, a bottom sheet on phones.
**Backend**: none. The dialog reads the route already on the page.

## Requirements
- R1 **When it asks.** A full route in the search results whose flights carry at least two Book links (multi-city, round
  trip, a one way with connections bought separately). The first click on any of its Book links opens the dialog
  instead of the booking page and sends no `book_click`. A route with fewer than two linked flights, a partial or
  locked route and every deals page never ask.
- R2 **The dialog.** Title "Check every flight before you pay", body "Prices and seats change fast, and ours aren't live.
  Open each flight and check it's still there at that price before you buy any of them.", then one row per linked
  flight: from → to, day · price, and that flight's own Book (`<a class="btn book" target="_blank" rel="sponsored
  noopener">`, the results' aria label, the same `book_click`). A clicked row turns to "✓ Opened". Done closes it.
- R3 **Checked.** Done marks the route checked; closing with ×, Esc or the backdrop marks it checked only when at least
  one flight was opened, else the next Book asks again. A checked route's Book links open straight away until the page
  is loaded again. A route is known by its flights' links, so a redraw of the same result keeps it checked.
- R4 **Layout.** Desktop: the site's sheet, centred. Phones (760px): a bottom sheet like Sort and filter, the flights
  scrolling and Done pinned at the foot.
- R5 **Analytics.** `book_check_shown` (`EVENTS.bookCheck`) with `placement: results` and the tier when the dialog opens,
  after Accept like every event; never a city, date or price.
- R6 **Copy** in all 13 dictionaries (`widget.bookCheck`); Done and Close reuse `widget.done` and `widget.account.close`.
  It names no fare source and makes no promise about prices.

## Decisions
- The pure rules live in `src/scripts/booking-check.ts` (`needsCheck`, `CheckedRoutes`), DOM-free and tested; the
  dialog is wired in `search.ts` and rendered by `SearchForm.astro`, its strings server-side, so the `data-i18n`
  payload is unchanged.
- An intercepted click calls `preventDefault`; the results' tracking listener skips a prevented click, so a Book click
  that opened the dialog is not counted as a booking.
- Rows list only the flights with a link: a flight without one cannot be opened.

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Rules and tests | dev | | todo | `src/scripts/booking-check.ts`, `tests/booking-check.test.ts` |
| T2 | Dialog, wiring, styles, event | dev | T1 | todo | `src/components/SearchForm.astro`, `src/scripts/search.ts`, `src/styles/search.css`, `src/app.ts` |
| T3 | Copy in 13 languages | dev | | todo | `src/i18n/*.ts` |
