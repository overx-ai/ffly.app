---
id: 025
title: "ffly.by: the Russian edition of the site"
status: done
priority: p1
created: 2026-12-06
updated: 2026-12-06
repo: ffly-site
release:
story:
depends_on: []
conflicts_with: []
tasks: []
---

# 025 - ffly.by: the Russian edition of the site

> **TL;DR** — The same repo now builds a second site for `https://ffly.by` (`PUBLIC_SITE_URL`): Russian only, at the
> root, with Minsk, Moscow, St Petersburg, Kazan and Sochi deals pages. ffly.app kept `/ru` live, but its canonical and
> the `ru` hreflang point at ffly.by, so Russian is indexed only there. ffly.by loads its own booking partner script on
> every visit (owner, 2026-12-06), and its banner asks about analytics only. `npm test` checks both editions. The owner
> sets up the second Vercel project and DNS (list below).

## Requirements
Owner, 2026-12-06:
- ffly.by serves the Russian site, and only Russian.
- Russian SEO happens on ffly.by alone. **ffly.app keeps its Russian pages for now** and winds them off later. It does
  not delete them immediately.
- The two domains link to each other and to the app.
- Deals pages on ffly.by: the Russian and Belarusian cities (Minsk, Moscow, St Petersburg and other big Russian cities)
  plus the 13 existing European city pages.
- No article is duplicated between the two sites. Russian guides are canonical on ffly.by, and ffly.by links to the
  English guides on ffly.app instead of copying them.
- Sign-in is off on ffly.by at launch: "Already Pro? Sign in" goes to ffly.app.
- /privacy, /terms and /support stay on ffly.app only, and ffly.by links to them.
- **Owner, 2026-12-06: the Travelpayouts Drive script loads by default on ffly.by**, with no EU-style blocking. The
  cookie banner stays, but only for analytics. ffly.by has its own Travelpayouts site script,
  `https://tpembars.com/NjEyMTY3.js?t=612167` (`data-cmp-ab="2"`); ffly.app keeps `NTgxNDYy.js?t=581462`, still loaded
  only after Accept. This is the owner decision CLAUDE.md requires before ungating the partner script, and it covers
  ffly.by only.

## Architecture
**One repo, two builds.** The edition comes from the host of `import.meta.env.SITE` (Astro `site`, set by
`PUBLIC_SITE_URL`). It needs no new variable. Two Vercel projects build the same commit, and ffly.by's sets
`PUBLIC_SITE_URL=https://ffly.by`.

- **`src/i18n/locales.ts`:** each `LANGS` row gains `host`, the language's canonical host (`ru` → `ffly.by`, the rest →
  `ffly.app`). All 13 rows stay, because guides (`guideLang` throws on an unknown folder), places and the switcher
  need the full table. `check-legal` and `scripts/places.mjs` read this file by regex, so keep the field order readable
  for them.
- **New `src/site.ts`** (one place, derived from the build's origin):
  - `SITE_HOST`, which replaces the `src/app.ts` constant (re-export it or move its users);
  - `BUILD_LANGS`: all 13 on ffly.app, where `ru` stays at `/ru` as a non-canonical copy; only `ru` on ffly.by;
  - `ROOT_LANG`: `en` on ffly.app, `ru` on ffly.by;
  - `PREFIX`: on ffly.by, `ru` renders with prefix `''`.
- **`DEFAULT_LANG` is split.** Root routes use `ROOT_LANG`. The English-only pages (legal, support), `hreflangOf` and
  `x-default` stay a fixed `en`, always on ffly.app.
- **`src/site-pages.ts`:**
  - `urlFor(slug, lang)` uses the language's canonical host. So the canonical of a ffly.app `/ru/…` page is its
    ffly.by URL, and that page renders no hreflang block (a non-canonical page must not join the cluster).
  - `pathFor` and `pageLink` return an absolute URL when the target is not built on this host, or is canonical on
    another host when linking a language. Otherwise they return a path.
  - `alternates()` lists every language at its canonical URL, `x-default` at ffly.app.
  - The sitemap lists only the pages canonical on this host, with alternates from both.
- **Routes:**
  - The root stubs (`src/pages/index.astro`, `search.astro`, `how-it-works.astro`, `deals/index.astro`,
    `deals/[city].astro`, `guides/index.astro`, `guides/[slug].astro`) render `ROOT_LANG`.
  - `src/pages/[lang]/**` renders `BUILD_LANGS` minus the root language.
  - `404.astro` renders in the root language.
  - Legal and support pages are not built on ffly.by.
- **Deals:**
  - `DEAL_CITIES` (`src/app.ts`) rows gain `hosts`. The existing 13 hubs are on both hosts.
  - New `MSQ`, `MOW`, `LED`, `KZN`, `AER` are ffly.by only and `seeded: true`. The API answers them today; spec
    1B-bots#670/671 makes it permanent.
  - New `SVX`, `OVB`, `KRR`, `KGD`, `UFA`, `GOJ`, `ROV`, `KUF` are ffly.by only and `seeded: false`.
  - `SEEDED_CITIES` and `dealCityPaths` filter by `SITE_HOST`.
  - `ru.ts` `deals.cities` gets the new seeded cities' hand-written title, H1 and description, using correct cases
    (из Минска, из Москвы, из Санкт-Петербурга, из Казани, из Сочи).
  - `tests/i18n.test.ts` shape test: `deals.cities` keys may be a superset for a language whose host has extra hubs.
  - `tests/deals-state.test.ts` holds SITE_PAGES and `LOCALIZED_SLUGS` `deals/*` to the hubs seeded per host.
  - `/deals` on ffly.by links its hubs (`deals.links.hubs`).
- **Guides:**
  - The Russian guide `kak-sostavit-marshrut-po-evrope` is canonical on ffly.by at `/guides/{slug}`. The ffly.app
    `/ru/guides/{slug}` copy stays live with its canonical on ffly.by.
  - The guide markdown's links `[..](/ru)` and `(/ru/search)` become prefix-free relative links resolved per build:
    the root on ffly.by, `/ru` on ffly.app. English guide links become absolute `https://ffly.app/guides/…`.
    `check-legal`'s link-resolution check must stay green on both.
  - `GuidesIndex` on ffly.by adds one "Статьи на английском" list, linking every English guide on ffly.app
    (absolute). Copy goes in `ru.ts`.
  - Guide sibling links (`GuideLayout`), the footer Guides column, and the hard-coded English guide links in
    `Home.astro`, `Search.astro`, `Deals.astro` and `HowItWorks.astro` go through `pageLink`, so they come out absolute
    to ffly.app on ffly.by.
- **Cross-links:**
  - `LanguageLinks`, `LangHint` and the footer list every language at its canonical URL. On ffly.app, Русский goes to
    ffly.by. On ffly.by, the 12 others go to ffly.app. `keepQuery` already works across origins.
  - On ffly.by, the footer, header Support, consent banner and Home terms links point at `https://ffly.app/…`.
  - App Store CTAs are unchanged.
- **Sign-in:** `SIGN_IN` (and the providers) is false when `SITE_HOST` is ffly.by. The `AUTH` literal stays as is,
  because `tests/sign-in.test.ts` and `scripts/sign-in.mjs` read it as text. The "Already Pro? Sign in" link and the
  header Sign in point at ffly.app.
- **Privacy:** `src/data/privacy.ts` `#website` (and any sentence naming `SITE_HOST`) names both domains, since ffly.by
  runs the same search, storage and consent. Bump `/privacy` `lastmod` in SITE_PAGES. `terms.ts` and `support.ts` name
  the site as "ffly.app and ffly.by" where they name it.
- **`public/llms.txt` and `public/robots.txt`** become endpoints (`src/pages/llms.txt.ts`, `robots.txt.ts`) per host:
  the Sitemap line, the URLs, and the language list. ffly.by's describes the Russian site and links ffly.app for the
  rest.
- **`vercel.json`:** `/privacy`, `/terms` and `/support` → `https://ffly.app/…` (308), only when the host is ffly.by
  (`has: [{ "type": "host", "value": "ffly.by" }]`). **No `/ru` redirect.** That is the later wind-off.
- **`scripts/check-legal.mjs`:** reads the edition from `process.env.PUBLIC_SITE_URL`, the same rule as the site.
  - The English-only assertions (legal pages, banner wording, carriers, English FAQ) run on ffly.app only.
  - Prefix uniqueness is per host.
  - On ffly.app, every `/ru` page has its canonical on ffly.by, carries no hreflang, and is absent from the sitemap.
  - On ffly.by, every page is Russian, at the root, self-canonical, with the full reciprocal cluster (12 alternates on
    ffly.app plus `x-default`).
  - Switcher and hint targets may be absolute cross-host URLs, which are checked by shape, not by file.
- **`package.json`:** `npm test` runs vitest once, then for each edition the build and `check-legal`
  (`PUBLIC_SITE_URL=https://ffly.by` for the second).
- **Docs:** CLAUDE.md: Languages, Deploy (two Vercel projects), the Deals hubs per host, and guides.

## Edge Cases & Risks
| Case | Impact | Mitigation | Source |
|------|--------|------------|--------|
| ffly.by build before the API allows its origin | Search and deals fail on ffly.by (no CORS header) | Launch order: 1B-bots#670 first; the deals board already shows "Deals aren't loading" | plan |
| New hubs drop out of the API after 30 days without a request (`DEALS_REQUESTED_TTL_DAYS`) | City pages go empty | 1B-bots#671 adds them to `DEALS_DEFAULT_ORIGINS`; the empty board copy covers the gap | plan |
| `ru` at prefix `''` collides with `en` at `''` | Wrong paths, or check-legal's prefix-uniqueness fails | Prefixes are unique per host; `en` is never built on ffly.by | code map |
| Hreflang not reciprocal across domains | Google ignores the cluster | One `alternates()` for both builds; check-legal asserts both sides | plan |
| ffly.app `/ru` page carries hreflang while canonical elsewhere | Mixed signals | Non-canonical pages render no hreflang block; asserted | plan |
| Guide link hard-coded to `/ru/...` or an English slug | Broken link on one build | Links via `pageLink`/relative; check-legal link resolution per build | code map |
| `SITE_HOST` in the bookmark text and copy | ffly.by shows "ffly.app/deals/…" to keep | `SITE_HOST` from `src/site.ts` | code map |
| localStorage per origin (lang hint, deals origins, bookmark tip) | Settled hints reappear once on the other domain | Accepted; nothing shared across domains | code map |
| `places.json` names per language | None, because all 13 rows stay | — | code map |
| Two builds double `npm test` time | Slower gate | Accepted; vitest runs once | plan |

## Cross-Repo Interfaces
| Direction | Contract | Pinned version | Owner repo/spec | Fallback until available |
|-----------|----------|----------------|-----------------|--------------------------|
| consumes | ffly API CORS allows `https://ffly.by` | n/a (config) | 1B-bots#670 | The ffly.by board shows its "not loading" state; ffly.by is not launched before it |
| consumes | Deals seeded for the Russian and Belarusian hubs | ffly API 1.29.0 (unchanged) | 1B-bots#671 | Seeded today by request; the `seeded: false` hubs get no page |
| consumes | `applinks:ffly.by` in the app | n/a | ios-ffly#068 | ffly.by search links open in the browser |

## Tasks
| ID | Description | Agent | Depends On | Status | Files |
|----|-------------|-------|------------|--------|-------|
| T1 | Edition core: `LANGS.host`, `src/site.ts`, `DEFAULT_LANG` split, `site-pages.ts` (urlFor, pathFor, pageLink, alternates, sitemap), root and `[lang]` route stubs, 404, BaseLayout canonical with no hreflang for non-canonical pages; vitest for `src/site.ts`/`alternates` on both origins | dev | | done | `src/i18n/locales.ts`, `src/site.ts`, `src/site-pages.ts`, `src/pages/**`, `src/layouts/BaseLayout.astro`, `src/schema.ts`, `src/app.ts`, `tests/i18n.test.ts` |
| T2 | Deals hubs per host: `DEAL_CITIES.hosts`, the 13 new codes, `ru.ts` `deals.cities` for the 5 seeded ones, `SEEDED_CITIES` and paths per host, `SITE_PAGES`/`LOCALIZED_SLUGS` rows, the shape and deals-state tests | dev | T1 | done | `src/app.ts`, `src/deal-cities.ts`, `src/i18n/ru.ts`, `src/site-pages.ts`, `tests/deals-state.test.ts`, `tests/i18n.test.ts` |
| T3 | Guides and cross-links: Russian guide canonical on ffly.by and its links, the GuidesIndex English list, GuideLayout siblings, footer Guides, the English guide links in views, `LanguageLinks`/`LangHint`, legal and support links absolute on ffly.by, `SIGN_IN` off on ffly.by, privacy/terms/support copy naming both domains (lastmod) | dev | T1 | done | `src/content/guides/ru/*.md`, `src/views/*.astro`, `src/layouts/GuideLayout.astro`, `src/components/{Footer,Header,LanguageLinks,LangHint,ConsentBanner}.astro`, `src/app.ts`, `src/data/{privacy,terms,support}.ts`, `src/i18n/ru.ts` |
| T4 | Host files and checks: `llms.txt` and `robots.txt` endpoints, `vercel.json` host-gated legal redirects, `check-legal` edition-aware, `npm test` over both editions | dev | T1, T2, T3 | done | `src/pages/llms.txt.ts`, `src/pages/robots.txt.ts`, `public/llms.txt`, `public/robots.txt`, `vercel.json`, `scripts/check-legal.mjs`, `package.json` |
| T6 | Partner script per host: `AD_NETWORK_SCRIPT` per host (ffly.by `NjEyMTY3.js?t=612167`); on ffly.by `consent.ts` loads it on every page view regardless of choice or GPC, and GA stays gated; the ffly.by banner drops the partner sentence and the "nothing loads until you agree" line (`ru.ts` consent copy per host); `/privacy` `#website` and `#legal-bases` say the partner script loads on every visit on ffly.by and only after Accept on ffly.app (bump lastmod); check-legal per host | dev | T4 | done | `src/app.ts`, `src/scripts/consent.ts`, `src/scripts/consent-state.ts`, `src/components/ConsentBanner.astro`, `src/i18n/ru.ts`, `src/data/privacy.ts`, `src/site-pages.ts`, `scripts/check-legal.mjs`, `tests/consent*.test.ts` |
| T5 | Docs: CLAUDE.md (Languages, Deploy, Deals, Guides, partner script per host) and the owner's launch checklist in this spec | dev | T4, T6 | done | `CLAUDE.md`, `docs/specs/025-ffly-by-russian-edition.md` |

## Owner launch checklist (in order)
1. 1B-bots#670 (CORS) is deployed: `curl -sI -H 'Origin: https://ffly.by' 'https://api.overx.ai/ffly/deals?origins=MSQ&trip=one_way'` shows `access-control-allow-origin: https://ffly.by`.
2. Vercel: create a new project from the `overx-ai/ffly.app` repo, set env `PUBLIC_SITE_URL=https://ffly.by` (Production
   and Preview), and add the domains `ffly.by` and `www.ffly.by`, with www redirecting to the apex.
3. DNS at the `.by` registrar: apex `A 76.76.21.21`, `www CNAME cname.vercel-dns.com`.
4. Google Search Console: add a Domain property `ffly.by` (DNS TXT) and submit `https://ffly.by/sitemap.xml`. Yandex
   Webmaster: add `ffly.by` and submit the sitemap.
5. GA4: keep the same measurement ID, or add an ffly.by stream.
6. Check Belarusian rules for `.by` sites run by a Belarusian resident (for example hosting for e-services) before
   launch.
7. Later, the owner's call: wind off ffly.app's Russian with a host-gated 301 of `/ru/:path*` → `https://ffly.by/:path*`,
   and drop `ru` from the ffly.app build.

## Acceptance Criteria
- [x] `PUBLIC_SITE_URL=https://ffly.by npm run build` outputs only Russian pages at the root, including `/`, `/search`,
      `/deals`, `/deals/{msq,mow,led,kzn,aer}`, the 13 European hubs, `/guides` and `/guides/{ru-slug}`, and
      `/how-it-works`, plus `sitemap.xml`, `robots.txt` and `llms.txt`.
- [x] Every ffly.by page is self-canonical on ffly.by, with hreflang for all 13 languages and `x-default`, `ru` on
      ffly.by and the rest on ffly.app (the ffly.by-only hubs, which have no other language, carry `ru` alone).
- [x] Every ffly.app page lists `ru` at its ffly.by URL. Every ffly.app `/ru/…` page returns 200, has its canonical on
      ffly.by and no hreflang, and is absent from ffly.app's sitemap.
- [x] Each Russian guide's canonical is on ffly.by. ffly.by's guides hub links the English guides on ffly.app and has no
      copies.
- [x] ffly.by's legal, support and sign-in links go to ffly.app, `/privacy` on ffly.by redirects there, and no
      sign-in script loads on ffly.by.
- [x] The language switcher on ffly.app sends Русский to ffly.by, and ffly.by's sends the other 12 to ffly.app, keeping
      the query.
- [x] `/privacy` names both domains.
- [x] On ffly.by, the partner script (`NjEyMTY3.js`) loads on first page view with no choice made, analytics loads only
      after Accept, and the banner asks about analytics only. On ffly.app nothing changes.
- [x] `npm test` passes for both editions.
- [ ] Code review clean (the `/code` gate, not yet run).
