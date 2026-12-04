---
id: 022
title: "Watched routes and deal alerts on the web (From, To, Direct only, price), each with its chart"
status: approved
priority: p1
created: 2026-12-04
updated: 2026-12-04
repo: ffly-site
release:
story:
depends_on: [021]
conflicts_with: []
tasks: []
---

# 022 - Watched routes and deal alerts on the web

> **TL;DR** — A signed-in ffly Pro user can watch a route from the web: "Watch this route" on a route page or a city
> deals row, and a "Your alerts" page to set From, To, Direct only, max price and email per alert, each watched route
> with spec 021's chart. Same API as the app (`/deal-filters`), so an alert made on one shows on the other.

**Source**: owner, 2026-12-04 (watch prices of chosen routes with charts; deal alerts for chosen destinations with
controls like Direct only; "applies to web" too).
**Builds on**: 014 (accounts, Pro on the web), 021 (the SVG price-history card). Producer: 1B-bots 658 (saved filters),
657 (`max_stops`), 665 (`destinations`). Sibling: ios-ffly 064.
**Waits for**: the route pages (`feat/route-pages`, another session's worktree; don't edit it) to land on `main` before R1's
route-page button.

## Today
- One open chart per city on `/deals/{city}`; every other row blurred, linking to ffly Pro.
- No alerts of any kind on the web.

## Requirements
- R1 **Watch this route.** On a route page and on each `/deals/{city}` row. Signed-in Pro: opens the alert form
  prefilled (that origin and destination). Free or signed out: the existing Pro row / sign-in, never a dead button.
- R2 **Your alerts** (`/alerts`, `noindex`, client-rendered, signed-in only): the list from `GET /deal-filters`; a form
  with Name, From, To (multi, the site's place picker), Direct only (`max_stops: 0`), max price per person, Email
  (verified address, double opt-in as 658 sends it). Ten at most (409 says so). Delete. Lapsed Pro: greyed under
  "Alerts are paused".
- R3 **Watching.** Each alert with destinations lists its From/To pairs with spec 021's chart card (Bearer, so every
  pair is open for Pro), at most 6 cards; 404/503 hides a card.
- R4 **Rules.** Prices only in client-rendered data, never prerendered (`check-legal.mjs`); never name a fare source;
  no urgency; no new dependency; CSP-safe; strings in all 13 dictionaries.
- R6 **Offer on a refined search** (from spec 023, owner 2026-12-04). On the second search in a tab that changes only
  dates, nights or priority, offer the alert on the result, once per tab (`sessionStorage`). Signed-out and Free
  visitors get the same sign-in / Pro row as R1.
- R5 **Tests.** Contract fixtures for `DealFilterView` with `destinations`; form validation; Free/signed-out paths.

## Cross-Repo Interfaces
| Direction | Contract | Pinned version | Owner repo/spec | Fallback until available |
|---|---|---|---|---|
| consumes | `/deal-filters` CRUD, `max_stops`, `destinations` | 1.26.0 | 1B-bots 658, 665 | ship without the To row (origins only) |

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Mockup: Watch button, Your alerts list and form, Watching cards | main | | done | docs/design/022-watched-routes/ |
| T2 | API client for `/deal-filters` + contract fixtures | dev | 1B-bots 665 | todo | src/scripts/ffly-api.ts, tests/ |
| T3 | `/alerts` page, form, watching cards, entry buttons | dev | T1 approved, T2, route pages on main | todo | src/pages/alerts.astro, src/scripts/alerts.ts |
