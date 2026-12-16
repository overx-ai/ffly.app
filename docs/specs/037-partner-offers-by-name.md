---
id: 037
title: "Partner offers: one line per kind, partners by name, a city menu"
status: done
priority: p1
created: 2026-12-17
updated: 2026-12-17
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 037 - Partner offers: one line per kind, partners by name, a city menu

> **TL;DR** — The Trip kit now shows one line per kind with each partner named, and a partner whose links differ by city
> opens a small menu of cities and dates. It was built on `feat/037-partner-offers` and is not live until that branch is
> merged. The menus appear once 1B-bots spec 691 makes the links open the city; until then each partner is one link.

**Related**: 1B-bots spec 691 (the server: links that open the city, dates that match the flights).
This replaces spec 013's rule that a Trip kit link never names its partner, inside this block only.
**Mockup**: `../../0E-extensions/ios-ffly/docs/design/077-partner-offers/` (`Names`, `MenuOpen`, `SitePhone`, `SiteNew`; approved by the owner 2026-12-17, "too much clutter" ruled
out every longer layout).

## Why
Partner links look identical: two partners sell the same stay, and nothing names them. The owner (2026-12-17) wants each
partner told apart, the right city opened, and dates that match the flights.

## Requirements

### R1. Four lines at most
One line per kind, in this order: **Hotels · Airport transfers · eSIM · Travel insurance**. A kind with no offer has no line.
No city, date or "Trip kit" title in the block; its caption stays "Partner offers". Each partner (`seller`) is one link on
its line, in the server's order.

### R2. Names now, logos later
A partner shows its name as text. The official logo files are not here yet (Agoda's press logos are editorial use only), so
no logo code is written now. When files arrive, a 34 pt logo tile replaces the name (`Main`, `Dark`); the name stays the
accessibility label.
On a computer the whole block is one wrapping row; on a phone, one row per kind.

### R3. The city menu
Group one partner's offers of one kind by `url`, so two stops that open the same page are one entry.
- One entry: a tap opens it.
- Several: a tap opens a small list (native `<details>` or `popover`, no library; Escape and a click outside close it) with one row per stop, "Rome, Feb 12 – 15" (hotel) or "Rome, Feb 12" (transfer), in trip
  order. City names come from `/meta`, never inflected; dates from the app's formatter.

Until spec 691 is live every stop has the same homepage link, so each partner is one plain link and no menu promises a city
the link would not open.

### R4. The vendor bans stay everywhere else
`scripts/check-legal.mjs` still bans the partners' names in every page's copy, i18n and HTML, with VisitorsCoverage added to
`TRIP_KIT_PARTNERS`. The names reach the page only from the API's `seller`, so no literal name is written in the repo
outside tests. ffly.by still has no offers. `rel="sponsored noopener"` and https-only stay.

### Analytics
The GA4 kit event gains `seller`. Never the city or the dates.

## Flight links are untouched
Book stays one plain Book that names nobody (ios-ffly spec 037).

## Tests (core and main corners only)
1. Two hotel partners with two cities → one Hotels line, two partners, two menu entries each, dates as sent.
2. The same link for every city → one entry, no menu.
3. The order of lines; an unknown kind draws nothing.
4. A link that is not https is left out; ffly.by's build carries no kit.
