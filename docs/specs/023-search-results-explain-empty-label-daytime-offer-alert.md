---
id: 023
title: "Search results: explain an empty result, label the daytime route"
status: approved
priority: p1
created: 2026-12-04
updated: 2026-12-04
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 023 - Search results: explain empty, label daytime, offer the alert

> **TL;DR** — Three changes on the web results page, from 30 days of production searches (1B-bots report
> 2026-12-04): an empty result shows why and the nearest dates with fares; the route with no early, late or
> after-midnight leg is labelled; the price alert is offered on the result when a visitor re-runs a search with
> changed settings.

**Source**: owner, 2026-12-04. 27% of searches returned nothing (Seattle twice on the web, then the visitor left);
12 of 22 results had every route at bad hours; only 2 searches were saved in 30 days.
**Backend**: 1B-bots spec 666 (`empty_reason`, `empty_leg`, `nearest_dates`) and spec 667 (`Route.daytime`,
`insights.daytime_available`). Both additive and null by default.

## Requirements
- R1 **Empty state.** When `routes` is empty and `empty_reason` is set, one plain sentence per reason (`no_fares`,
  `filtered`, `no_fares_for_leg` naming {from}→{to}, `dates_dont_chain`), and each of `nearest_dates` as a link that
  re-runs the search shifted to it. Through the site's existing localization. Without `empty_reason`, today's state.
- R2 **Daytime label.** A route with `daytime: true` (full routes only; the API sends null on a locked route) gets a "Daytime flights" label;
  `insights.daytime_available == false` shows one line above the list.
- R3 **Alert while refining** moved to spec 022 (owner, 2026-12-04): the web alert flow it opens is not built yet.

## Cross-Repo Interfaces
| Direction | Contract | Pinned version | Owner repo/spec | Fallback until available |
|---|---|---|---|---|
| consumes | `SearchView.empty_reason`, `empty_leg`, `nearest_dates`; `Route.daytime`; `insights.daytime_available` | 1.27.0 | 1B-bots 666, 667 | fields absent → today's behaviour |

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Types for the new optional fields | dev | | done | API types |
| T2 | Empty state with reason and nearest-date links | dev | T1 | done | results page, locales |
| T3 | Daytime label and none-available line | dev | T1 | done | route card, results page, locales |
