---
id: 033
title: "Privacy: the policy covers the Android app"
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

# 033 - Privacy: the policy covers the Android app

> **TL;DR** — Live 2026-12-11 (`ce44efe`): https://ffly.app/privacy covers the Android app on Google Play: Play billing
> and where to cancel, Google's advertising ID with AppsFlyer and the EEA/UK/CH Ad measurement rule, how to reset the ID,
> a Google Play Data safety section (Section 3), local notifications with no push token, no sign-in on Android. Every
> iPhone sentence stays true; `check-legal.mjs` asserts the Android lines. Page date unchanged (already 2026-12-11).
> Open: /terms still describes App Store purchases only (out of scope here).

## Source of the facts
`android-ffly` `docs/compliance/data-inventory.yaml` (last verified 2026-12-11), checked against the code:
- Purchases: Google Play Billing through RevenueCat (weekly, annual, lifetime); charged to the Google Play account;
  manage or cancel in Google Play › Payments & subscriptions.
- Advertising ID: AppsFlyer reads Google's advertising ID for install attribution. Outside the EEA, the UK and
  Switzerland it starts on its own; inside them, or when the region is unknown, only after Settings › Privacy › Ad
  measurement. The region is the SIM's country, else the network's, else the phone's region, read on the phone. No ads.
  RevenueCat gets the advertising ID (`$gpsAdId`, `collectDeviceIdentifiers`) only once attribution starts. Users can
  reset or delete the ID in Android settings.
- No ATT on Android. Analytics opt-out is the same Settings › Privacy › Share usage analytics; crash and diagnostics
  events ride it. Analytics carry only the random install id (no advertising ID, no Android ID).
- Notifications are local; the Android app sends no push token. No Live Activities, search alerts or deal alerts.
- No sign-in on Android; the same anonymous installation identifier (RevenueCat app user id) as iOS.
- Android Auto Backup carries the trips, settings, the free-search count and the install id (AppsFlyer's data excluded),
  so a reinstall can restore them.
- Play Data safety types: Device or other IDs, Purchase history, App interactions, In-app search history, Other
  user-generated content, Crash logs, Diagnostics, Email address, Other in-app messages. Location is not collected.

## Requirements
- R1 `src/data/privacy.ts`: name Android beside the iPhone in the description, the summary and `#who-we-are`.
- R2 New `#play-data-safety` after `#app-store-labels`: the nine Play types in Google's names, each pointing at its
  section; analytics, crash logs and diagnostics optional. `scripts/check-legal.mjs` `PRIVACY_IDS` gains the id.
- R3 `#purchases`, `#not-collected`, `#rights`, `#sharing`: Google Play sells and charges for Pro on Android, where to
  manage or cancel it, Google's role as an independent company for Play.
- R4 `#attribution`, `#analytics`, `#legal-bases`, `#ccpa`: Google's advertising ID on Android, when it starts, the
  EEA/UK/CH opt-in, how the region is read, how to reset or delete it; analytics opt-out for both platforms; the
  legitimate-interests basis for Android attribution outside the EEA, the UK and Switzerland.
- R5 `#on-device`, `#search-alerts`, `#deal-alerts`, `#account`, `#feedback`, `#crash-performance`, `#changes`:
  platform-neutral wording ("your phone"), Android backup, local notifications, no push token, no sign-in on Android.
- R6 `check-legal.mjs` asserts `#purchases` covers Google Play's Payments & subscriptions and `#attribution` covers
  Google's advertising ID.
- R7 The page date stays `SITE_PAGES` `privacy` lastmod (already 2026-12-11, today). Nothing else on the site changes;
  no assetlinks (a separate step).

## Out of scope
- /terms (App Store subscription block, Apple EULA) for Play purchases: a follow-up if Play or the owner asks.
- ios-ffly `LegalLinks.currentVersion`: the iPhone app's data use is unchanged, so no re-acceptance.
