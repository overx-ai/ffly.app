---
id: 028
title: "ffly.by: sign in with Apple and Google on its own host"
status: in-progress
priority: p1
created: 2026-12-07
updated: 2026-12-07
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: [T1]
---

# 028 - ffly.by: sign in with Apple and Google on its own host

> **TL;DR** — ffly.by offers the same sign-in as ffly.app (Apple and Google on the search form, its own `/api/auth/*`
> routes and `ffly_session` cookie), and its Sign in links stay on ffly.by. Two owner steps register ffly.by with Apple
> and Google; until then the buttons render but the providers refuse the host.

**Source**: owner, 2026-12-07: "now i have a ffly.by website. i want to be able to login with google and apple on it."
Supersedes spec 025's "Sign-in is off on ffly.by" (R-list line and its test).

## Requirements
- R1 **Providers per edition.** `SIGN_IN_PROVIDERS` is the ready providers (`signInProviders(CONTRACT_1_12, AUTH)`) on
  every host; `SIGN_IN` is on wherever one is. `SIGN_IN_LINKED` goes: on ffly.by it was the only reason for a link
  without sign-in.
- R2 **Links stay on the host.** `signInHref(lang)` is this host's `/search#sign-in` (ffly.by: `/search#sign-in`), from
  the header and from the deals board's "Already Pro? Sign in".
- R3 **Same server side.** The `/api/auth/{apple,google,token,session}` function routes already build on both projects
  (host-independent: `sameOrigin` compares the request's own origin; the cookie has no `Domain`); `AUTH.appleReturnUrl`
  is already `https://${SITE_HOST}/auth/apple`. `vercel.json` redirects only `/privacy`, `/terms`, `/support` on ffly.by,
  and its one CSP already carries the Apple and Google hosts for both.
- R4 **Russian copy.** The sheet, buttons and links use the existing `ru` strings (`widget.account`, `common.nav.signIn`,
  `deals.locked.signIn`); nothing new to translate.
- R5 **Legal untouched (owner).** No edit to `/privacy`, `/terms` or `src/data/{privacy,terms}.ts`; ffly.by redirects
  them to ffly.app, whose `/privacy` already names `ffly_session` and both providers' sign-in tools.
- R6 **Untouched.** ffly.by's Travelpayouts script (612167) and `PARTNER_OFFERS` (spec 027). ffly.app's pages unchanged.
- R7 **Tests.** vitest: ffly.by lists both providers and its `signInHref()` is `/search#sign-in`; ffly.app unchanged.
  `check-legal`: a page may carry a provider's script exactly while it is ready, on either edition. `npm test` passes.

## Owner steps (outside the repo)
- Apple Developer → Identifiers → Services IDs → `ai.overx.ffly.web` → Sign In with Apple → Configure: add domain
  `ffly.by` and return URL `https://ffly.by/auth/apple`. `www.ffly.by` 308s to `ffly.by`, so it needs no entry.
- Google Cloud Console → Credentials → OAuth 2.0 client "ffly web"
  (`796601048107-5kmhle0e2m5hptu999nl7u8n52irc6dp.apps.googleusercontent.com`) → Authorized JavaScript origins: add
  `https://ffly.by`. GIS here uses the popup/One Tap credential callback, no redirect URI.

## Decisions
- One rule for both editions rather than a per-host list: the edition is the host, and both hosts now sign in.
- The Apple and Google ids stay shared: the identity token's audience (`ai.overx.ffly.web`, the Google client id) is
  what overx-auth checks, so the same account signs in on either host. Sessions do not cross hosts (one cookie each).

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|---|---|---|---|---|---|
| T1 | Providers on every host, links on the host, checks and tests | dev | | open | `src/app.ts`, `src/site-pages.ts`, `src/components/Header.astro`, `src/views/Deals.astro`, `scripts/check-legal.mjs`, `tests/sign-in.test.ts`, `CLAUDE.md` |
