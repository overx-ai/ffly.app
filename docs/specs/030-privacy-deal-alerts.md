---
id: 030
title: "Privacy: deal alerts and alert emails"
status: done
priority: p1
created: 2026-12-08
updated: 2026-12-08
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 030 - Privacy: deal alerts and alert emails

> **TL;DR** — /privacy covered push search alerts only, while the app (1.2.0) saves Pro deal alerts and, signed in,
> emails alerts (ffly-api specs 658, 662, 675). A new `#deal-alerts` section says what is kept (filters, quiet hours,
> time zone, daily cap, deals already sent; the confirmed address, the app language and the site), the 7-day
> confirmation link, the unsubscribe link in every email, where to stop (Settings → Notifications, ios-ffly spec 072)
> and when it is deleted. `#legal-bases` and `#retention` name it; `check-legal.mjs` asserts it. Page date 2026-12-08,
> which ios-ffly's `LegalLinks.currentVersion` adopts so every app user accepts the update once.
