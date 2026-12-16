# ffly-site Documentation Index

## Quick Links
- [README](../README.md): pages, local commands, verification
- [CLAUDE.md](../CLAUDE.md): rules for every session (fixed URLs, facts, legal coupling, copy rules)
- [001 - Deployment](001-deployment.md): Vercel project, Namecheap DNS, go-live checks
- [002 - Design, palette and guides](002-design-and-guides.md): Night palette, route map, boarding pass, `/guides` and the `seo/` pipeline
- [003 - Search engines](003-search-engines.md): Google Search Console, Bing Webmaster and IndexNow for ffly.app and ffly.by, the `/seo` scripts that read them
- [Spec 001 - Web search](specs/001-search-web-app.md): `/search`, the free web search on ffly API v1.2
- [000 - Tasks](000-tasks.md): low-severity backlog from the 2026-10-04 audit
- [Bugs](bugs/): one doc per broken thing, 001 to 011 (latest: 011, the deals footer wrapped in a stray link)
- [Spec 002 - Privacy: feedback form](specs/002-privacy-feedback.md): `/privacy` Section 8, linked Email Address and Customer Support
- [Spec 003 - Search on home, results table, nudges](specs/003-search-home-table-nudges.md): `#search` on `/`, custom controls, cookies, notifications, consent-gated ads, light/dark map
- [Spec 004 - Eight languages, analytics behind consent](specs/004-localization-and-analytics.md): `/de` … `/pt` for home, `/search` and `/guides`, canonicals and hreflang, GA4 after Accept
- [Spec 005 - Compact search, shareable links](specs/005-compact-search-and-shared-links.md): nights per leg, two-row form, animated app strip, always-visible table, full trip in the URL, stored results for shared links
- [Spec 006 - Clear buttons, several Back to cities](specs/006-clear-buttons-and-several-back-cities.md): × on place fields, Back to as a chip list, dark-mode range
- [Spec 007 - Localized places, better matching, instant list](specs/007-localized-places.md): names per language, folded and ranked matching, the places snapshot and the stored copy
- [Spec 008 - Worldwide places](specs/008-worldwide-places.md): API 1.8.0's 3,493 places in `public/places.json` (out of the bundle, loaded lazily), a folded index, the country in suggestions
- [Spec 009 - /meta without places](specs/009-meta-without-places.md): `/meta?places=false`, the stored list read when idle, a stored list at the live version never fetched again, `places.json?v=` cached immutably
- [Spec 010 - Russian and Nordic languages, local city names](specs/010-russian-and-nordic.md): ru, sv, da, nb, fi; search by local name and every code, "All airports", Cyrillic fonts only where needed, places cache marked with the site's languages
- [Spec 012 - Header language switcher, language hint](specs/012-language-hint-and-header-switcher.md): the footer's switcher as a globe menu in the header, a dismissable card offering the visitor's own language, never a redirect
- [Spec 019 - Privacy covers search alerts](specs/019-privacy-search-alerts.md): the push token, how long a followed search stays, how to stop it.
- [Spec 020 - Very good search on phones](specs/020-mobile-search.md): home hero, sheets, compact results, sort and filter on phones.
- [Spec 024 - Free deals, a flight's price history](specs/024-free-deals-and-flight-history.md): every deal for everyone, the Pro row for history and alerts, a flight's history card in the results
- [Spec 026 - Check every flight before you pay](specs/026-check-every-flight.md): the first Book on a route of two or more flights lists every flight to open and check first
- [Spec 027 - ffly.by: no partner offers](specs/027-ffly-by-no-partner-offers.md): ffly.by never fetches or draws the Trip kit; its partner script stays; ffly.app unchanged
- [Spec 029 - Alert email images](specs/029-alert-email-images.md): `/email/*.png` for the ffly alert emails, cached a year, never redirected or in a sitemap
- [Spec 031 - Email link pages](specs/031-email-link-pages.md): `/e/confirm`, `/e/unsubscribe`, `/e/go.js` pass to ffly-api with `X-Ffly-Site`; no-store, noindex, no referrer
- [Spec 033 - Privacy covers the Android app](specs/033-privacy-covers-android.md): Google Play billing, Google's advertising ID and the Ad measurement rule, a Play Data safety section, no push token or sign-in on Android
- [Spec 034 - Terms cover Google Play purchases](specs/034-terms-cover-android.md): Play billing, renewal, cancelling, refunds and Google Play's Terms of Service beside every App Store line
- [Spec 037 - Partner offers by name](specs/037-partner-offers-by-name.md): one line per kind, each partner by the name the API sends, a menu of cities and dates where its links differ
- [PINS](PINS.md): the ffly API contract version the site codes against
- [Plan - Spec 003](plans/spec-003.md): how spec 003 was built, and its binding deviations

## Documentation Tree
```
README.md (overview + verification)
├── CLAUDE.md (conventions)
├── docs/001-deployment.md (host + DNS)
│   ├── vercel.json
│   └── src/site-pages.ts (the URLs the deploy must serve)
└── docs/002-design-and-guides.md (palette, map, pass, languages, guides)
    ├── seo/ (product fence, experience, keywords, published)
    └── docs/003-search-engines.md (GSC, Bing, IndexNow per site)
```

## Cross-project
- App: `../../0E-extensions/ios-ffly` (`docs/specs/014-night-gold-palette.md` shares this palette; `Template/PrivacyInfo.xcprivacy`,
  `docs/compliance/data-inventory.yaml`, `Template/Core/Constants/LegalLinks.swift`,
  `fastlane/metadata/en-US/*_url.txt`)
- API: `1B-bots` `apps/ffly-api` (`config.py` retention values)
- Feedback: `1B-bots` `shared/form-aggregator` (storage, Telegram forward; no retention job)
- Sibling sites: `../refresher` (tryrefresher.app), `../new-moon` (trynewmoon.app), `../vocele-web` (vocele.app)

## Orphans
- none

---
*Last updated: 2026-12-08 (003, search engines and Bing)*
