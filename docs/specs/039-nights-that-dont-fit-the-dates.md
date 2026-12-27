---
id: 039
title: "Search flags nights that don't fit the dates and won't start"
status: in-progress
priority: p1
created: 2026-12-27
updated: 2026-12-27
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 039 - Nights that don't fit the dates

> **TL;DR** — A return trip of 5–7 nights between 3 and 4 May can never have a route, yet the form let it start. Find routes now opens a
> modal instead: it says the nights don't fit, and one tap moves the last day.

**Asked for by the owner**, 2026-12-27: shown, flagged and not submitted; a modal, not a notice in the form. The apps' versions are ios-ffly
spec 093 and android-ffly spec 018. The API doesn't change.

- `nightsMisfit` (`src/scripts/filters.ts`) is the apps' `nightsFitWindow`: days in the window ≥ least nights × cities slept in. A maybe and a
  city the trip ends in need no night; a one-way trip always fits.
- The form's submit handler asks it about the request it is about to send, so Find routes, Enter and "Search again" are all covered.
- The modal (`#nights-fit`): "5 nights don't fit in these dates.", the dates, "Back by Tue 11 May" and Edit. Back by sets the last day to the
  current one + most nights × cities slept in, inside `max_window_days`, and closes; it doesn't search. No such button when even the longest
  window is too short. Edit closes the modal on the dates.
- Shared links and stored results of such a trip still open; only a new search from the form is refused.
