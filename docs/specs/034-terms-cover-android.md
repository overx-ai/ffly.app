---
id: 034
title: "Terms: Google Play purchases on Android"
status: done
priority: p1
created: 2026-12-11
updated: 2026-12-11
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 034 - Terms: Google Play purchases on Android

> **TL;DR** — Live 2026-12-11 (`faea60d`): https://ffly.app/terms carries the Google Play counterpart of every App Store
> purchase line: Play billing in Sections 6 and 7 (numbers kept), cancelling in Google Play › Payments & subscriptions
> or Manage, price changes, refunds under Google Play's refund policy, restore, the EU/UK withdrawal through Google
> Play, and a new `#google-play` section (Section 15) applying Google Play's Terms of Service. Page date 2026-12-11;
> `check-legal.mjs` asserts the Play lines.

## Facts (android-ffly, owner)
- ffly Pro on Android is sold through Google Play with the same plans: Weekly, Annual, Lifetime.
- Payment is charged to the Google Play account; auto-renewal unless cancelled at least 24 hours before the period ends.
- Manage or cancel: Google Play › Payments & subscriptions, or Manage in ffly's Settings (opens Play's subscriptions
  page); Restore purchases exists on Android.
- Refunds on Android follow Google Play's refund policy (https://support.google.com/googleplay/answer/2479637).
- Google Play's Terms of Service (https://play.google.com/about/play-terms/) govern the purchase on Android, as Apple's
  terms do on iOS.

## Requirements
- R1 `src/data/terms.ts`: description, summary and `#agreement` name Android and Google Play's Terms of Service.
- R2 `#subscriptions` (Section 6) and `#lifetime` (Section 7): Google Play billing, renewal, where to manage and cancel,
  price changes, refunds, restore, next to the Apple lines.
- R3 `#withdrawal`: Google Play's refund policy, and the EU/UK 14-day right through Google Play for Android purchases.
- R4 New `#google-play` after `#apple`: Google Play's Terms of Service apply to the download and the purchase on Android;
  these Terms are between the user and us, not Google. `check-legal.mjs` `TERMS_IDS` gains it and asserts the Play
  lines in Sections 6, 7 and `#withdrawal`.
- R5 `EXTERNAL` gains the two Google Play links; the "Google Play → Payments & subscriptions" path is shared by /privacy
  and /terms (`src/data/sections.ts`).
- R6 `SITE_PAGES` `terms` lastmod 2026-12-11. Nothing else on the site changes.
