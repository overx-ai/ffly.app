# ffly-site (ffly.app and ffly.by)

Marketing, support and legal site for **ffly** (`ai.overx.ffly`), the iPhone app for cheap
multi-city trips. Astro 4, hybrid output on Vercel: every page prerendered, only the sign-in routes run on a server (spec 014). Client JavaScript only in the search widget (`/` and `/search`), the deals board (`/deals`, `/deals/{city}`, `/deals/to/{place}`), the consent banner and the language module (every page).

The app source lives at `../../0E-extensions/ios-ffly`, the API at `1B-bots` `apps/ffly-api`.
Those repos are the source of truth for copy, colours and claims.

## Tech Stack
- Astro 4, `output: 'hybrid'` with `@astrojs/vercel/serverless`, `trailingSlash: 'never'`. **Two dependencies: `astro` and
  the adapter**, plus `vitest` (dev only) for `tests/`. Every page stays prerendered; only `src/pages/api/auth/*` and the campaign
  redirect `src/pages/go/[ct].ts` (`/go/<code>` → App Store with `pt`/`ct`, `campaignUrl` in `src/app.ts`; one code per video)
  (`prerender = false`) run, as one Vercel function, beside Astro's `/_image`, pointed at a 404 stub
  (`src/server/no-image.ts`; the site has no `astro:assets` images). The build writes `.vercel/output/` (`static/` is what
  `check-legal` reads, `config.json` the routes it checks); `npm run preview` is `scripts/preview.mjs`, because
  `astro preview` does not support the adapter.
- **Two editions (spec 025): ffly.app and ffly.by, the Russian site.** Two Vercel projects build the same commit; the
  edition comes from `PUBLIC_SITE_URL` (Astro `site`) alone, read in `src/site.ts`: `SITE_HOST`, `BUILD_LANGS` (all 13 on
  ffly.app, only `ru` on ffly.by), `ROOT_LANG` (`en` / `ru`, the language at `/`) and `prefixOn`. Each `LANGS` row has
  a `host`, its canonical one. ffly.app keeps a `/ru` copy whose canonical is on ffly.by, with `noindex, follow` (owner, 2026-12-06; never a
  robots.txt Disallow, which would hide the noindex), no hreflang and no sitemap entry (owner: the later wind-off is a
  host-gated 301 of `/ru/:path*`). Links go through `src/site-pages.ts`: `pathFor`
  (a path when built here, else the canonical URL), `langHref` (a language's canonical page: Русский on ffly.app links
  ffly.by), `hasPage` (a page exists for a language when its host has it). English-only pages (support, privacy, terms)
  are `src/pages/[page].astro`, built on ffly.app only; ffly.by links them there, and `vercel.json` 308s its
  `/privacy`, `/terms`, `/support` to ffly.app (`has` host `ffly.by`). Guide markdown links pages by their ffly.app path,
  rewritten per build by `markdownHref` (GuideLayout). Each edition signs in on its own host (spec 028, owner 2026-12-07):
  the same providers, `/api/auth/*` routes and `AUTH.cookie`, and `signInHref` stays on the host. ffly.by's guides
  hub lists the English guides at ffly.app under `guides.inEnglish`; the 404 is in the root language (`common.notFound`).
  `robots.txt` and `llms.txt` are endpoints (`src/pages/*.txt.ts`) per edition; `llms.txt` is English on both, so
  `check-legal`'s copy rules read it. `npm test` = vitest once, then build and `check-legal` for `check:by` and `check:app`
  (`check-legal` reads the edition from `PUBLIC_SITE_URL`, as the site does).
- **Zero client JavaScript, except the search widget, the deals board, the consent module and the language module.** Theme switching
  is pure CSS, the FAQ and the header language menu are `<details>`; on phones the header links sit in a `popover` menu. `ConsentBanner.astro` (in `BaseLayout`, every page)
  loads `src/scripts/consent.ts`, whose logic is the DOM-free, tested `consent-state.ts`. `LangHint.astro` (in
  `BaseLayout`, every page) loads `src/scripts/lang-hint.ts` (spec 012), whose logic is the DOM-free, tested
  `lang-hint-state.ts`: it shows the language hint, remembers a picked language, and closes the header menu on Escape
  or a click outside.
  `SearchForm.astro` (specs 001 and 003) sits on `/` under `#search` and on `/search`, and ships one bundled
  script: `src/scripts/search.ts` over small DOM-free modules (`ffly-api`, `combobox`, `calendar`, `route-view`, `sheet`, `prefs`,
  `nudges`, `results`, `notify`, `scroll`, `ticker`, `places`, `places-store`, `filters`, `library`, `share-text`, `visa`, `booking-check`)
  that `tests/` covers. Plain TypeScript, no framework, custom controls
  only (no `<select>`, `<datalist>`, date, time or number input), rendering via `textContent`/`<template>` only (never
  `innerHTML` with API data). **Inside a `<template>`, a formatting element (`a`, `b`, `em`, `small`, …) takes its text by
  `set:text`, never an `{expression}` child**: Astro's compiler re-opens such an element after the template (bug 011,
  once wrapping every deals page's footer); `check-legal` `STRAY_FORMATTING` fails the build on it. It calls `FFLY_API_BASE` (contract pinned in `docs/PINS.md`) anonymously and with no
  custom header (no `X-Platform`, never `X-Client-Id`): the API's default channel is web, so its GETs are simple CORS
  requests with no preflight. The pages carrying it preconnect to the API origin
  (`BaseLayout` `preconnectApi`). Its cookies and scroll time live in `src/app.ts`, its copy in `src/i18n/en.ts`
  (`widget.script`, shipped in SearchForm's `data-i18n` attribute).
- **Accounts, Pro and the Trip kit (spec 014), behind `CONTRACT_1_12`** (`src/app.ts`, shared with spec 015; false until
  ffly API 1.12.0 is live). Off, the site behaves as before: a 1.12.0 answer renders as 1.11's and no request carries a
  header. On:
  - **Sign-in**, per provider (spec 016): `SIGN_IN_PROVIDERS` (`signInProviders`) holds Apple once `AUTH.appleRegistered`
    is true (the Services ID `AUTH.appleServiceId` registered with its return URL, 1B-bots spec 573 T1) and Google once
    `AUTH.googleClientId` is set (573 T2); `SIGN_IN` is on while either is. Only a ready provider's button renders and only
    its script loads, so Apple can go live without Google. The page gets an Apple identity token (Apple JS, popup, scope
    `email`, `signIn()` inside the click) or a Google credential (GIS button plus One Tap), each script loaded only when
    the visitor opens the sheet, and posts it to `/api/auth/{apple,google}`.
    `src/server/auth-session.ts` trades it at overx-auth (`AUTH.base`); `/api/auth/token` refreshes, `/api/auth/session`
    (DELETE) revokes. Every route: POST or DELETE only, this site's own `Origin`, `Cache-Control: no-store`, no secret.
    The refresh token lives only in `AUTH.cookie` (`HttpOnly; Secure; SameSite=Strict; Path=/api/auth`); the access token
    only in page memory (`src/scripts/auth-state.ts`), never in storage, a script-readable cookie or the URL.
    `localStorage` `AUTH.hintKey` holds `1` once this browser signed in, so a visitor who never did costs no request.
    The header's Sign in link (`.nav-sign-in`) opens the sheet on `/` and `/search` and becomes Account (to
    `#account-status`) with a Free or Pro chip once signed in, there and on `/deals` (`nav-account.ts` `renderNav`,
    strings from Header's data attributes; `/deals` resumes the session and asks `/meta` for the plan); elsewhere it goes to `/search#sign-in` (`AUTH.signInHash`), which opens the sheet
    for a signed-out visitor and is then dropped from the URL, so a reload loads no provider script.
  - **API calls** (`ffly-api.ts` `setCaller`): no header while signed out (no preflight), `Authorization: Bearer` while
    signed in on `/meta`, `/searches`, `/trip-kit`; never on `/places` or `/searches/shared`. A 401 refreshes once and
    retries; a second signs out and goes on as Free. Signing in or out asks `/meta` again and `applyMeta` redraws the caps:
    **no limit is ever a literal in the site**. The web's searches per window (ffly API 1.13.0, `searchWindow`) word the
    quota note and spent line (`quota.ts`) and, through `web-meta.json`, the home FAQ; without them no count is named.
    A Pro account (`proCaller`) sees no app strip, queue line, quota note or city-cap notice (spec 016).
  - **Results** (`results.ts`): one plain Book per leg, the first of `leg.offers[]` whatever its kind (founder, 2026-10-17) (`rel="sponsored noopener"`, the URL as
    the API sends it, https only), no commission line beside them (founder, 2026-10-15); `route.pro_preview` becomes one
    "Pro found this route about €X cheaper" line under the first route that has one, replacing the app hint; the upsell
    compares Free and Pro with no number and leads with "Already have Pro? Sign in with the same account".
  - **Trip kit**: `GET /trip-kit` in the progress card, `route.trip_kit[]` in each route's details, each block headed
    **"Partner offers"** (spec 037): one line per kind (`KIT_KINDS` order, labelled from the site's i18n), each partner by
    the API's `seller` (`textContent`; none falls back to `kitOpen`). One page to open is a plain link, several a native
    popover of "city, dates", grouped by `url`; a link several stops share names none of them. Text only, no logos yet.
    No partner's name is written in the repo outside tests (`TRIP_KIT_PARTNERS` in `check-legal`); flight Book still names no one.
    Per host (`PARTNER_OFFERS`, `SHOWS_PARTNER_OFFERS`, spec 027): **off on ffly.by**, which never calls `/trip-kit`, draws
    no `route.trip_kit` and carries no kit box or templates (`check-legal`), until the owner names programs its own partner
    project approved; the API also sends ffly.by (its `Origin`) no kit and its own booking links (1B-bots spec 674).
    The partner script is a separate row (`AD_NETWORK`) and stays on ffly.by; /privacy is unchanged (owner, 2026-12-07).
  - **Tracking** (`track.ts`): App Store links carry `data-store="<placement>"`, counted by one listener in `consent.ts` as `EVENTS.store`. Book and kit clicks send GA4 `EVENTS` (`placement`, `kind`, `tier`, a kit click's `seller`; never a city, date,
    price or account) only once Accept has started analytics (`consent-state.ts` `analytics()`), by beacon, never
    delaying or cancelling the click. `EVENTS.search` (`trackSearch`) counts each search the API accepted, never one resubmitted unasked.
  - **CSP**: `PROVIDER_CSP` in `scripts/sign-in.mjs` (Apple JS's host in `script-src`; GIS's in `script-src`,
    `frame-src`, `connect-src`, `style-src`): each provider's hosts must be in `vercel.json` exactly while it is ready
    (`check-legal` reads readiness from `AUTH` as the site does, and a test holds the two to one answer). While sign-in is
    on, /privacy `#website` names `AUTH.cookie` and the storage note, and `#account`'s website sentence the ready
    providers (bump its `lastmod`). Bundle bans skip the Services ID, an identifier Apple's script needs.
- **Every app feature on the web (spec 015); only the plan limits differ, and those come from `/meta`.**
  - **One request model.** `buildRequest` sends the trip, then each option only when the visitor set it **and**
    `allowedFields` allows it: absent from `/meta` `tier_limits.app_only_fields`, and for the 1.12.0 fields (`optional`,
    `excluded`, `pinned`, `max_stops_per_leg`, `max_stops_total`, `schedule`, `airports`, `priority`) `CONTRACT_1_12` on.
    A `/meta` without the list allows none. So a default search is byte-identical to the request before spec 015, and
    1.11 (which lists all eight for the web) gets only `travellers`. A `422 app_only` naming a field drops it for the
    page view ("That option isn't on the web yet.") and keeps the form filled. `submit` passes every request through the
    gate again (`allowedOnly`), so a skipped flight's, a retry's or a kept one's never carries a field refused since.
    Flight hours equal to the API's defaults (`API_HOURS`, held to the pinned schema) count as unset.
  - **Controls** (`SearchForm.astro`): the trip type above the trip (round trip is `cities: [To]`, `ends: [From]`;
    one way `cities: []`, `ends: [To]`, API 1.10.0; multi-city today's form), and a closed **Options** panel (CLS 0):
    travellers, What matters most? (`/meta` `priorities`, labels from the site's i18n), direct flights only and max
    connections, flight hours (a time list, `time-list.ts`), a city's date pin (`calendar.ts` with bounds and one-day
    picks) and airports, and passports. Must or maybe is a toggle on each city chip. Each shows while its field is
    allowed (`data-field`/`data-any`); each "In the app" chip (`data-locked-field`) shows while its field is refused, and
    "More cities" (a plan limit) always in 1.0, never in v2 (spec 016); the group hides while no chip shows. Rules as the
    API's, in `filters.ts`; caps in `REQUEST_LIMITS` (`src/app.ts`, held to the pinned schema by
    `tests/contract/ffly-api-parity.test.ts`). The v2 rotation has no flight hours tip.
  - **After results:** a leg's ⋯ menu skips a flight (`excluded`, built from the leg; its `source` is sent back as
    received and never shown, logged or put in a link) and runs the search again; the skipped-flights bar's Undo brings
    the previous result back from the page without a search. Each full route's details carry Save and Share
    (`share-text.ts`, the app's RouteShareText: `navigator.share` with the text and the link, else the clipboard).
    Visa flags (`visa.ts`, the app's VisaRules and MIT Passport Index table in `public/visa.json` with
    `public/visa-LICENSE.txt`, fetched only once a passport is set; passports never leave the browser). A rating
    (`#rating`, settled once given; one to three stars link to /support) goes out only as GA4 `EVENTS.rate` through
    `track()` after Accept.
  - **Check every flight (spec 026)**: the first Book click (per page load) on a full route with two or more linked
    flights opens `#book-check` instead (every flight with its own Book, "✓ Opened" once clicked, Done); Done, or closing
    after opening one, marks the route checked (`booking-check.ts` `CheckedRoutes`, keyed by its flights' links). The
    intercepted click is `preventDefault`ed and `tracked` skips a prevented click, so it counts no `book_click`; the dialog
    sends `EVENTS.bookCheck`. Deals pages never ask.
  - **Your trips** (`#library-sheet`, a `<dialog>`): saved routes (`LIBRARY.maxSaved`, compare two or three) and
    recent searches (`LIBRARY.maxHistory`), each kept whole (`library.ts`) because a web result expires at its first
    day; with storage off or full the search still runs and Save says so. Keys and caps in `LIBRARY`; /privacy
    `#website` says they stay in the browser (`check-legal` asserts it).
  - **Shared links** carry each set option readably (`maybe`, `pins=ROM:2026-11-05..2026-11-06`, `stops`,
    `connections`, `hours=07:00-21:00`, `airports`, `priority`, `adults`/`children`/`infants`; an empty `cities=` with
    `back` is one way), never skipped flights. A link with any option only pre-fills (`canLookup`): the shared lookup
    names the trip alone.
- **Shareable searches (spec 005).** The URL carries the whole trip: `from`, `back` (omitted when it is just `from`),
  `cities` (comma-separated, as in the app's share link), `dates=YYYY-MM-DD..YYYY-MM-DD`, `nights=min-max`
  (`shareQuery` in `prefs.ts`, written with `replaceState` on submit and on results). A complete link with a future
  `date_from` asks `GET /searches/shared` (API ≥ 1.5.0, no quota): a finished hit renders with "Searched {date}" and
  **Search again** and is never polled or saved; a running one is polled; anything else only pre-fills the form, so no
  free search is spent unasked. The results table is always on the page (empty state, placeholders).
  `AppStrip.astro` (`#app-side`) rotates the nudges every `WEB_SEARCH.nudgeMs` (`ticker.ts`), paused on hover, focus,
  a hidden tab or off screen, never under reduced motion; its dots stop it.
- **Back to (spec 006)** is a chip list like Cities, capped by `/meta` `tier_limits.max_ends` (`endLimit`; at 1 it is
  the old single field), sent as `ends` and as `back=A,B` in the URL and cookie; chip rules live in `places.ts`.
  Every place field has a clear button shown by CSS only while it has text (`PlaceCombo`).
- **Deals (ffly API 1.17.0, `docs/PINS.md`).** `src/views/Deals.astro` at `/deals` and one page per seeded hub in
  `DEAL_CITIES` (`src/app.ts`) at `/deals/{code lowercase}`, in every language of each host in its `hosts` (spec 025):
  the 14 European hubs on both, the Russian and Belarusian ones (all seeded but ROV, CEK, IKT, KJA and PEE) on ffly.by alone, so
  they carry only `ru` in hreflang, no `x-default`; `ru.ts` `deals.cities` holds them too (`SeededHubOf`,
  `DealCitiesOf<'ru'>`), the other dictionaries only the shared hubs. A hub with `seeded: false` gets no page
  until it flips, and then needs its `deals/{code}` row in `SITE_PAGES` and `LOCALIZED_SLUGS` (a test holds the two to
  `DEAL_CITIES`; the build fails without the row). Each language's `deals.cities` table holds that hub's whole title,
  H1 and description: the one place copy puts a city in a grammatical case. One bundled script, `src/scripts/deals.ts`,
  over the DOM-free, tested `deals-state.ts`: the URL is the bookmark (the first city in the path when it has a page,
  `cityPage`, else `/deals`; then `from=` comma city codes, `trip=round`, `min=super|incredible`), and `/deals` without
  `from=` opens on the cities kept under `DEALS.originsKey` (`/privacy` `#website` says so; `check-legal` asserts it).
  **Deals to a place (spec 035)**: `/deals/to/{slug}` for each `DEAL_DESTINATIONS` row (Bali, Nha Trang, Phuket,
  Bangkok, Da Nang; CXR, never NHA, which the API 422s), on both hosts in every built language, the same view with `dest`:
  copy in `deals.destinations` (a `name` for the crumb and the `/deals` links, the API's being Denpasar or a province; Russian names
  the page «Я хочу на Бали» and puts the cheap-fares line under it as `lead`),
  no price history, `GET /deals?destinations=`. The board opens on the edition's `DEAL_DESTINATION_ORIGINS` (the API's
  `DEALS_PINNED_ORIGINS`) unless `from=` names others, never on the stored cities, never stores its own, and keeps its
  path (`from=` only when the cities are not the defaults); it never moves to a city page.
  One address per city (bug 008): a bookmark on another path moves the page there (`location.replace` on opening,
  `assign` on a change, never on Back nor when a deals page linked to `/deals`, `movesOnOpening`), else `replaceState`; `/deals` links every seeded hub (`deals.links.hubs`). The picker is the
  search form's combobox (`PlaceTemplates`, `place-option.ts`, `search.css`). Rows via `<template>` and `textContent`;
  `airline` never read; Book `rel="sponsored noopener nofollow"`, https only, counted as `EVENTS.book` after Accept;
  Plan a trip opens `/search?from=&cities=`. **Every deal is free (spec 024, ffly API 1.29.0, owner 2026-12-05: "only
  alerts on deals are paid")**: every caller gets every deal at once, so the board never reads `locked_count` and has no
  locked-deals row or "newest" exception. The Pro row (`#deal-pro`: price history and deal alerts, never deals, with
  StoreCtas and, while `SIGN_IN`, "Already Pro? Sign in", hidden once signed in) shows only to Free while the city has an open
  route (the board's History column); a signed-in caller sends `Authorization`, which opens every route's history. The manual tags only Deal alerts Pro.
  **The best 100 first (1B-bots bug 482, ffly API 1.35.0)**: every load asks `limit=DEALS.pageSize`, which must equal the
  API's `DEALS_SITE_LIMIT` (the queries it pre-builds); the count line says the API's `total`, and Show all (`#deal-all`,
  `showAllOffered`) asks the same query with no limit, keeping the drawn rows until it answers. Any new load is limited again.
  **Phones (max-width 760px, `deals.css`)**: the filter wraps (never scrolls sideways; owner 2026-12-05) and keeps its lead
  and the labelled "+ city" pill, gold-filled while no city is chosen (on every width); on a touch screen
  (`pointer: coarse`, known at first paint) the bookmark line gives way to a share button (the share sheet, else Copy) that ends
  the city line, the trip and tier picks wrapping below it (flex `order`, DOM order the same), and a deal is three flex lines (city and
  fare; the phone-only `.meta` small print, dates over country and found time, and the usual fare; meter, tier and Book), the city name being the Plan a
  trip link. Desktop is the table, the start city (only when several are picked) beside the country. **Flight length** (ffly API 1.45.0, `flightLength`): under the dates, beside the
  city (`.length`) on a phone; a round trip's is its longer flight, so it says "up to"; unknown says nothing. An empty city field closes with its sheet (bug 009).
  **Nothing moves while it loads (bug 010)**: loading rows are `DealRow.astro` with `placeholder`, the template's own
  shape holding blank text (`src/placeholder.ts`, figure spaces drawn as `.sk` bones with a sweep), so they match a real
  row on every layout; a city page prerenders the board `.with-history`, kept until the first history answer;
  `DEALS.placeholderRows` keeps the copy under the board below the fold. Only an absent open route still collapses the column.
  A bookmark tip (`#deal-hint`, floating at the foot of the screen, after the consent banner: ⌘D/Ctrl D, or the share sheet on a touch screen) shows to every visitor but Pro, unless
  `bookmarkHint` rules it out: settled under `DEALS.hintKey` (×, the shortcut, Copy or share), a home-screen window, or a
  direct return with saved cities (`/privacy` `#website` says so). GA4 `EVENTS.bookmark` after Accept.
  **Price history (spec 021, ffly API 1.24.0)** on `/deals/{city}`: never above the board (owner, 2026-12-07: the deals come
  first). `PriceHistory.astro` (prerendered hidden and empty, an h3) opens under the deal whose History line is tapped (a
  button, `aria-expanded`; a second tap closes it, one at a time), moved there by `leg-history.ts` `attachSlot` into a
  `tr.history-row` after the deal (`dealKey`: kept across a redraw of the same route, trip and dates (bug 013), closed by an origin or trip
  change, or once the drawn deals leave it out, `closeIfGone`). The city's sample route (`getRouteSample`) is drawn by `history-chart.ts` over the DOM-free,
  tested `history-state.ts` (`HISTORY` in `src/app.ts`); it opens at 3M when it has an average, else the longest range
  with one (`HISTORY.opening`, `openingRange`, the app's spec 063), disables a range without one and keeps the range on
  a trip switch (bug 007). Each deal and flight charts its own departure month (`month=YYYY-MM`, `monthOf`, bug 012), so two deals on one route in different months draw different lines; no fallback to the month-less line. ffly API 1.25.0's `usual_eur` adds a dashed "Usual price" line,
  broken where a point has none and absent from an older answer. Any failure hides it and the board is as before. While the
  city has an open route, the board's History column gives Free that route's line (the toggle) and a fixed blurred shape
  linking `#deal-pro` elsewhere, and a Pro account each route's own line. `check-legal` holds the card prerendered hidden
  and every deals page free of a prerendered fare.
  **A flight's price history in the search results (spec 024, mockup ios-ffly `docs/design/066-free-deals/` section 4)**:
  `SearchForm.astro` carries the same card (`#leg-history`, prerendered hidden, an h3) and a locked one
  (`HistoryLockedTemplate.astro`, also on city deals pages: `history-locked-card-template`, a fixed blurred shape, "See price history with ffly Pro" to the App Store,
  `data-store="history"`). `leg-history.ts` (`LegHistory`) moves the one card under the flight clicked (the route
  button `.leg-path`, `aria-expanded`, or anywhere on the flight but Book, the ··· menu and the card); a second click
  closes it, one open at a time, kept across a redraw of the same result (`legKey`) and closed by a new one. It charts
  the leg's places (`legRoute`: `from_place` → `to_place`, one way, the leg's departure month), Pro each route, anyone else only the
  origin's sample route (`sampleOf`, one ask per origin per page view) and the locked card elsewhere without asking
  that route's history. Answers come from `historyOf`'s cache; nothing re-runs the search or pushes a history entry.
  `check-legal` allows the card on the search pages and city pages only.
  `/how-it-works` (`src/views/HowItWorks.astro`) is the app step by step, with HowTo and FAQPage; its screenshots come
  from `public/img/app/{lang}/{scene}-{width}.{avif,webp}` (`APP_SHOTS`, English standing in), and `missingShots()`
  in `src/app-shots.ts` lists the files still to make: none, in any language, while `APP_SHOTS_REQUIRED` is on (a test and
  `check-legal`). They are cached immutable, so a replaced screenshot needs a new name.
- **Analytics only after consent; the partner script per edition.** GA4 loads only after Accept in the first-party banner (spec
  004): one GA4 stream per edition (`GA_MEASUREMENT_IDS`: ffly.app `G-JYLD2DWSJG`, ffly.by `G-R8JFS4MWKK`, owner 2026-12-07;
  /privacy names each domain's `_ga_` cookie) and `CONSENT` in
  `src/app.ts`, `GA_CSP` in `scripts/check-legal.mjs`. gtag is defined in
  `consent.ts` and `gtag/js` injected only after Accept (Consent Mode v2 basic, ad storage and signals off); no page HTML
  may reference it, and the footer "Cookie settings" reopens the banner. The flight booking partner's loader is
  `AD_NETWORK` (`src/app.ts`), one row per host with its own script and a `consent` flag; `AD_NETWORK_SCRIPT` and
  `PARTNER_NEEDS_CONSENT` are this edition's. ffly.app's waits for Accept (founder, 2026-10-15, spec 013); **ffly.by's
  loads on every page view, whatever the choice or GPC (owner, 2026-12-06, spec 025)**; its 612167 script is ffly.by's
  own partner project's and stays (owner, 2026-12-07, spec 027). `consent-state.ts` `loadsFor`
  decides what a choice loads; `consent.ts` loads it on start and after a choice. The banner, its Cookie settings
  control and the consent cookie exist while anything waits for consent (`CONSENT_NEEDED`), and the banner says one
  sentence per purpose that waits (`consent.analytics`, `consent.partner`, then `consent.ask` only while nothing loads
  without consent, in all 13 languages), so ffly.by's asks about analytics alone. Remove a row or GA and its CSP host,
  banner sentence and `/privacy` copy go. The cookie
  stores the choice with `CONSENT.revision` (`granted.2`): **raise it whenever the banner gains a purpose**, so a choice
  stored before is asked again (consent is specific). A browser sending Global Privacy Control counts as Reject until the
  visitor accepts in Cookie settings (`initialChoice`), as `/privacy` `#ccpa` promises. When ads go on, AdSense in the EEA needs a Google-certified CMP, so
  that step replaces this banner with Google's consent message, covering analytics too.
- **Ads only after consent.** While `ADSENSE_CLIENT` in `src/app.ts` is undefined, no consent or ad script loads
  and `AdSlot` renders nothing (`npm test` asserts it). Set it, and `AD_SLOTS`, to load Google's consent message
  and then AdSense; `/privacy` switches its ad copy on the same constant.
  No page's HTML may reference the `AD_NETWORK_SCRIPT` host; the bundle carries the edition's loader, its host stays in
  the CSP `script-src` and `connect-src` (it fetches its settings there) with `worker-src blob:`, and `/privacy` `#website` and `#legal-bases` say per domain whether it waits for Accept (consent)
  or loads on every visit (legitimate interests); `npm test` checks all of it. Ungating it on another host is a new owner
  decision, never a silent change.
- **One-character links** (owner, 2026-12-27): `ffly.by/v`, `ffly.app/w` on a deal picture open its fares. One `vercel.json` redirect each, absolute
  (same page from both hosts), temporary; `/p` alone is the App Store (`src/pages/p.ts`). META_STATE `bin/deals.py` reads the characters from
  `vercel.json` by destination, so a destination changes there, never the picture; `tests/short-links.test.ts` checks each one.
- Deploy: `git push origin main`, then Vercel builds. `vercel.json` holds clean URLs, the
  security headers (CSP, nosniff, Referrer-Policy), immutable caching of `/_astro/`, `/fonts/` and `/places.json`, a week's caching
  of the icons and images, and the `Speculation-Rules` header naming `public/speculation-rules.json` (prefetch on
  hover or touch, never prerender; served as `application/speculationrules+json`); `npm test` checks them. The CSP
  allows no inline script and no third-party host but `api.overx.ai`, the analytics hosts (`GA_CSP`, only while
  `GA_MEASUREMENT_ID` is set) and the `AD_NETWORK` host: add any new one there. One `vercel.json` serves both editions.
  The ad and consent hosts (`AD_CSP` in `scripts/check-legal.mjs`) go in only with `ADSENSE_CLIENT`; `npm test`
  fails if the CSP and the constant disagree.
  `public/email/*.png` (spec 029) are the alert emails' images, linked by sent mail for good: never removed or renamed,
  cached immutable (a new image needs a new name), not pages and in no sitemap; `check-legal` holds all of it. The site
  makes no alert or follow call; when it does, those calls send the page's language as `X-Language` (ffly API 1.32.0).
  Hosting and DNS: [docs/001-deployment.md](docs/001-deployment.md).

## Critical conventions
- **`/`, `/support`, `/privacy`, `/terms` are fixed URLs.** The app's `LegalLinks.swift` and the
  App Store listing (`fastlane/metadata/*/{marketing,support,privacy}_url.txt`) point at them.
- **Register every page in `src/site-pages.ts`.** It drives the sitemap, the canonical tag and the
  "Last updated" line, so a page's date lives only there. Bump a page's `lastmod` only when its copy
  actually changed, never from the build clock.
- **Canonical URLs are non-trailing** (`/support`, not `/support/`). Never link one.
- **Guides are markdown in `src/content/guides/{lang}/`** (schema `src/content/config.ts`; the folder is the locale,
  `GUIDE_LANGS` in `src/guides.ts`: every language in `LANGS`, folder `nb` for `/no`), rendered by
  `GuideLayout.astro`. Frontmatter `cluster:` (the `seo/clusters.md` letter) links a guide to the same-cluster guides in
  the other languages. A language's `/{prefix}/guides` is noindex, without hreflang and out of the sitemap until it has a
  guide of its own (`isIndexed` in `src/site-pages.ts`); the footer's Guides column links a language's guides hub, by its native name, once it has one.
  A guide whose title or description names a carrier sets `listing` (title, description), shown instead on the guides
  index, the home page and `llms.txt`, where `check-legal` bans carrier names.
  The markdown `# ` heading is the H1. `src/guide-markdown.ts` builds FAQPage from the
  `## FAQ` section's `### question`s and HowTo from `### 1.`...`### N.` headings; `npm test` asserts both.
  A new guide needs its `guides/{slug}` entry in `SITE_PAGES` (`de/guides/{slug}` for a German one; the build fails
  without it), with `lastmod` equal to its frontmatter `updated`.
- Every guide has a hero photo: `hero_alt` and `hero_color` in its frontmatter, files in `public/img/guides/{lang}-{slug}-*` from `~/.claude/skills/seo/scripts/encode-hero.py` (AVIF and WebP, one grade, byte budgets in `check-legal`), cached immutable, so a replaced photo needs a new name.
- Search data (Search Console, Bing Webmaster, IndexNow) comes only from `~/.claude/skills/seo/scripts/` (`gsc.py`, `bing.py`), never a third-party tool. ru guides' live URL is `https://ffly.by/guides/{slug}` everywhere in `seo/`. See docs/003-search-engines.md.
- **App facts live in `src/app.ts`**: limits, operator, publisher, API hosts,
  retention, external URLs. Do not hardcode any of them in a page.
- **One contact address: `CONTACT_EMAIL` (`support@overx.ai`)** for support, contact and privacy
  requests, as on the sibling sites. Change it there and nowhere else.
- **`APP_STORE_ID` is `undefined` until App Store Connect has the app.** The badge then renders
  "Coming soon", and the Smart App Banner and schema `installUrl` are omitted. Set the id to go live.
- **Legal and support copy lives in `src/data/{privacy,terms,support}.ts`**, typed by
  `src/data/types.ts`. TypeScript rather than the siblings' JSON so the email, operator and limits
  come from `src/app.ts`. English only.
- The operator is a person: `OPERATOR` = `Yauheni Malashchytski` (owner, 2026-10-07: "don't mention overx, just my name"),
  with `OPERATOR_COUNTRY` (Belarus) in `src/app.ts`. OverX appears only in the
  footer credit and the contact address: `check-legal` fails on "OverX" in the main content of /privacy, /terms, /support.
- **No page shows a postal address or a phone number** (owner, 2026-10-08). The legal pages say the address is given
  on request by email (`ADDRESS_ON_REQUEST` in `src/data/sections.ts`); `check-legal` fails on a street address, a
  flat number, a phone number or a `tel:` link in any built page or `llms.txt`.
- Footer of every page carries "Created by overx.ai" linking to `https://overx.ai` (followed).

## Languages (spec 004)
- On ffly.app, en at the root; de, fr, es, it, nl, pl, pt (pt-PT), ru, sv, da, nb (prefix `/no`), fi under their prefix
  (spec 010). On ffly.by, ru at the root and nothing else (spec 025). Rows in `src/i18n/locales.ts`, fields in the order
  `code, prefix, hreflang, tag, og, host` (two regexes read it). Norwegian
  is `nb` in code, tag and hreflang (the API's names and the app's strings), `/no` in the URL.
- Localized: `/`, `/search`, `/guides`, `/deals`, `/deals/{city}`, `/deals/to/{place}` and `/how-it-works` only (views in `src/views`, routes in `src/pages/[lang]`).
  Support, privacy and terms stay English at ffly.app's root; the 404 is in the root language. Guide articles (spec 018)
  are English at `/guides/{slug}`, or written natively at `/{prefix}/guides/{slug}` (Russian at ffly.by's
  `/guides/{slug}`): canonical on their language's host, no alternates, never translations. A language's guides hub
  lists its own guides; ffly.by's also lists the English ones at ffly.app (`guides.inEnglish`).
- Every page canonical on its language's host (`urlFor`): self-canonical, except ffly.app's `/ru` copies, canonical on
  ffly.by, `noindex, follow`, with no hreflang. Localized pages: one reciprocal hreflang cluster for all 13, each at its canonical URL, plus
  `x-default` → ffly.app's English page, the same set in each host's sitemap (`alternates()` in `src/site-pages.ts`),
  which lists only the pages canonical on that host. English-only pages: no alternates.
- Never redirect by browser language or IP. Instead (spec 012): the header and the footer carry one switcher
  (`LanguageMenu.astro` over `LanguageLinks.astro`, one list for both, opening upward in the footer, the same page in each language where it has one, else that language's
  home; the same page keeps its query, read at the click, `lang-hint.ts` `keepQuery`) as a globe `<details>` menu, and on localized pages only a hidden card (`LangHint.astro`, every language's
  `common.langHint` and target in `data-hints`) offers the first of `navigator.languages` the site has when it is not
  the page's, in that language. It never shows again once dismissed or once any language link is clicked
  (`LANG_HINT.storageKey` in `localStorage`, `/privacy` `#website` says so). A hint in another script than the page's
  uses the system font, so a Latin page never fetches Onest. `check-legal` asserts the header menu equals the footer
  list and the card is on exactly the localized pages with every string filled.
- Copy lives in `src/i18n/{lang}.ts`, each `satisfies Dict`; never hardcode copy in a view.
- **Two editions (spec 016).** Each dictionary's `v2` block holds the v2 money model's copy (Free the same in the app and
  on the web; "cheaper", "goes first" and "more cities" said of ffly Pro, never of the app), in the dictionary's own
  shape. `useLang` serves `editionOf(dict, CONTRACT_1_12)`, the one place that picks 1.0 or v2; `overlay` replaces a
  plural or a list whole. A 1.0 line that v2 makes false gets a `v2` key, never a branch in a view. Spec 014's flag-only
  UI (`widget.offers`, `widget.account`) keeps its own keys. `APP_CLAIM` (`scripts/copy-rules.mjs`) holds English v2 to
  no app claim, in `tests/i18n.test.ts` and, with the flag on, in `check-legal`.
- Shared terms (plan names, Book, priorities) come from ios-ffly `Scripts/l10n/{lang}.json`; German says "du".
- City names come from the API's `names` in the page's language (`placeName`: exact tag, then base language, then the
  English `name`), nominative and never inflected: copy never puts a city into a grammatical case (the hand-written `deals.cities` phrases aside). Polish and Russian plurals need
  `few` and `many`.
- **Places open at once (specs 007, 008).** `npm run places` (committed output) writes `src/data/web-meta.json`, the web
  tier's limits, currency and places version, bundled for first paint, and `public/places.json`, the 3,480 places (API
  1.8.0, names trimmed to the site's languages, the app's `nearby` left out), **never in the JS bundle**: the page fetches it same-origin on the first
  focus in the form or once idle. Until then a place field says "Loading cities…", never an empty list; only a link or
  cookie naming places waits for it. A visitor's own copy lives in `localStorage` under `WEB_SEARCH.placesKey`, keyed
  by `/meta` `places_version`; a version past the static file's fetches `/places` (If-None-Match); the
  deals board asks once a page, before drawing, when a deal's place is unknown (bug 014), and waits at most
  `DEALS.placesWaitMs`; a place still unknown then shows its code. **Spec 009:** `/meta` is
  asked with `?places=false`; the stored list is read only once the page is idle or a place field needs it; a stored
  list whose version equals `/meta`'s `places_version` is never fetched again; `places.json` is fetched as
  `?v={version}&l={PLACES_LANGS}` and cached immutably (`check-legal` asserts the header, the versioned URL and that the file's
  version is `web-meta.json`'s). The place fields
  never wait for `/meta`; Find route does. `matchPlaces` folds each list once per language (keep it under the
  keystroke budget in `tests/combobox.test.ts`). A query matches the page language's name, the English name, the city's local name (`local`, or its name in
  `COUNTRY_LANG[country]`, `src/scripts/local-names.mjs`), the city code and every airport code, as the app does plus the
  local name. Suggestions show the country (`Intl.DisplayNames`), nothing else does; a city with more than one airport
  shows `allAirports` beside its codes in the list, never in the chosen field. The stored list carries `PLACES_LANGS`, so
  adding a language replaces every visitor's copy once, and the site's own version (`site`), so a deploy with a new
  `places.json` does too, on pages that never ask `/meta`.
  The example trip's labels (map, pass) are named from `public/places.json` at build time (`src/example-city.ts`); the
  map's `europe-map.json` and `LABELS` stay keyed by the English name.
- Every copy rule holds in every language; `check-legal` bans "unlimited" in all thirteen (`UNLIMITED`).

## Legal pages are one decision across repos
- `/privacy` `#app-store-labels` lists exactly the nine types in `ios-ffly/Template/PrivacyInfo.xcprivacy` and
  `docs/compliance/data-inventory.yaml`, in Apple's names, each in a `<span class="label">`: **tracking** Device ID (the
  IDFA, only after ATT "Allow", with AppsFlyer, ios-ffly specs 016 and 024); **linked** Search History, Purchase History,
  User ID, Email Address, Customer Support and Device ID; **not linked** Product Interaction, Crash Data and Performance
  Data. `check-legal` reads the inventory when the sibling is checked out (else its pinned copy, `PINNED_LABELS`) and
  fails on any difference, and on any "no tracking" claim. `#attribution` describes AppsFlyer, SKAdNetwork and the Apple
  Search Ads token, the EEA/UK/CH rule (nothing until Settings › Privacy › Ad measurement) and how to withdraw;
  `#live-activity` the push token, gone with the search. Change one, change all, plus the App Store Connect privacy
  answers. **Android (spec 033):** `#play-data-safety` lists the Play Data safety types in android-ffly
  `docs/compliance/data-inventory.yaml` (Google's names); `#purchases` Google Play billing and where to cancel,
  `#attribution` Google's advertising ID (outside the EEA/UK/CH at launch, inside after Ad measurement) and how to reset
  it. The Android app has no sign-in, no push token, no Live Activities and no alerts; change the page with that inventory
  and the Play Console form. Retention (24 h jobs) is from the API config. A finished web search is kept, with nothing
  that identifies the searcher, until its `date_from` (1B-bots spec 535), so shared links work: `/privacy`
  `#web-search` and `#retention` say so and `check-legal` asserts it.
  Feedback goes to 1B-bots `shared/form-aggregator` (database, logs, Telegram chat), which has no
  retention job: never state a number of days for it. The one feedback figure on the site, the app's
  offline queue expiry (ios-ffly `FeedbackQueueRules`), is `FEEDBACK` in `src/app.ts`.
- **Only /privacy and /terms name vendors, and only the processors** (`NAMED_PROCESSORS` in `check-legal`, owner
  2026-10-07): Apple, RevenueCat, AppsFlyer and Google (website analytics after consent; AdSense only with
  `ADSENSE_CLIENT`), each with its role, the data and a link to its policy (`EXTERNAL` in `src/app.ts`). Every other page
  names none of them, and every other recipient stays a category everywhere: "our hosting providers", "a messaging
  service our team uses to read feedback", "a booking partner". Legal pages describe no mechanics: no hosts, endpoints, storage or restart
  mechanics, cache durations, internal identifier names or field lists: retention is a promise ("deleted
  within 24 hours"), identifiers are plain words ("a random identifier for your installation, not your
  Apple ID"). Model the voice on `src/data/support.ts`.
- `/terms` section 6 is the App Store 3.1.2(c) auto-renewable block (weekly and yearly), section 7
  the one-time Lifetime purchase (does not renew, does not cancel a running subscription), and
  section 1 links Apple's Standard EULA, and `#apple` carries Apple's minimum EULA terms. No free trial is offered on
  any plan. Both are submission requirements, and `check-legal` asserts 6 and 7 keep their numbers and titles. The
  layout numbers sections by order; cross-references come from the same order (`legalSections` in
  `src/data/sections.ts`, `privacySection` for /support), never a typed number.
- **One wording for app 1.0 and v2 (spec 013, founder 2026-10-15).** Every line of /terms and /privacy holds both for
  app 1.0 (free searches counted on the device, no accounts) and for v2 (accounts, new limits, partner offers): a
  v2-only feature is conditional ("if you sign in", "ffly may show"), never a present-tense promise.
  - No free-search count on either page (`check-legal` rejects one): /terms says "Free searches and trip size are
    limited; the current limits are shown in the app and on the site." in the summary and `#free-and-pro`.
  - /privacy `#account` (sign-in through "our sign-in service, with Apple or Google": email address, possibly an Apple
    private relay address, and an account identifier) and `#partner-offers` ("ffly may earn a commission"); quotas are
    counted "per device (your installation), per account if you sign in, or per IP address".
  - /terms `#not-a-travel-agent` says "Partners don't pay for placement; routes follow the priority you choose."
  - No partner, no "OverX" and no auth host on either page: partners are "a flight booking partner" and "hotel, eSIM,
    travel insurance and airport transfer partners"; `TRIP_KIT_PARTNERS` in `check-legal` joins the vendor bans.
- **Operator placeholders gate publishing (spec 011).** `check-legal` fails `npm test` on any `REPLACE_ME` in
  `src/app.ts`'s operator constants. `GOVERNING_LAW` is the Republic of Belarus; `EU_REPRESENTATIVE` / `UK_REPRESENTATIVE`
  are empty until the owner appoints them (2026-10-07), and /privacy then leaves `#representatives` out rather than
  claim one. Both legal pages show "Effective: … · Last updated: …", both the `SITE_PAGES` lastmod.
- Copy was ported from the overx.ai worktree (`sites/main/src/content/ffly/*.ts`) on 2026-10-03.
  **This repo is now the source of truth**; do not re-extract.

## Copy rules
- **Never "unlimited".** Pro has a fair-use cap. The 1.0 Pro line is "Every route in full, and no 3-search limit"; v2's
  is "The lowest fares we find", and Free's says "partner fares".
- **Never name where fares come from**, in any language (founder, 2026-10-17); `check-legal` fails on the known English
  phrasings on any page. Pro sells on price: "often finds the same trip for less".
- **No web search count in copy** (spec 016): the web's limit is `/meta`'s. `check-legal` fails on a web search count on
  any English page or in `llms.txt`, except the home FAQ's, which must equal `web-meta.json`'s window. Support, guides
  and `llms.txt` name no count at all, so they hold for 1.0 and v2.
- **No prices**, in copy or JSON-LD (`offers`). No ratings or download counts. Fare figures appear only
  as real example searches, and each one carries its date and a "not a price you'll get" caveat:
  - `EXAMPLE_TRIP` on the home page (a live search, ios-ffly spec 001), labelled "Example search";
  - the dated searches the guides quote, recorded in `seo/experience.md` with their raw results.

  Never restate an example as a saving.
- **The value section follows `ios-ffly/docs/specs/002-value-story.md`**, and its "Never" column is
  binding: no invented or unmeasured numbers, no fear or guilt copy, no fake discounts or urgency,
  no medical claims about sleep, no claim that one priority is the right way to travel.
- "Favour sensible flight times over pre-dawn wake-ups and midnight landings", never a promise
  that no route has them.
- ffly is a search tool, not a travel agent; fares are indicative; Book opens "the airline's site or a booking
  site". Never write a data source, partner or vendor (Aviasales, Travelpayouts, the Trip kit partners, Telegram,
  Vercel...) into any page (the Trip kit block alone shows its partners' names, from the API, spec 037), the legal ones included (only the processors above, on /privacy and /terms): they say "a
  booking partner" and disclose its cookies, the partner identifier and the commission. Carriers are not named on the home, search and guides-index pages (any language) or in
  `llms.txt` (`CARRIERS` in `scripts/check-legal.mjs`); the guides and legal pages may name them, and search
  results show the carriers the API returns.
- **Value, not mechanics**, on every page: no cache, Keychain, server, memory, database, background,
  bundle id, endpoints or the API host, nor search limits such as "up to 8" cities. `MECHANICS` and
  `COPY_BANS` in `scripts/check-legal.mjs` ban them on every page (legal included), in `llms.txt`, and,
  except the API host, its URL and "HTTPS", in the JS bundle.
- **Never "cheapest guaranteed"** (or lowest), in any language: `check-legal` fails on a guarantee word and a
  cheapest or lowest word in one sentence (`GUARANTEED`, `CHEAPEST`).
- **No em dashes in published copy.** British spelling, and each language's `tag` in `src/i18n/locales.ts`
  (`en-GB` for English) for every date and number.
  `npm test` fails on an em dash or "unlimited" (any language) on any page or in `llms.txt`.

## Design
- Follows the system colour scheme, as the app does (it uses iOS semantic colours). Light tokens
  on bare `:root`, dark in the `prefers-color-scheme` media query; there is no theme toggle. Never
  declare a colour only inside a media block.
- **Owner rule: only the icon's colours** (navy, gold, red, white, black) and their tints and shades, as
  primitives at the top of `src/styles/global.css`; no other hue, no gradients. **Gold stays yellow**
  (`#F2C14E`, tint `#FCEFCB`), never darkened. On a light background gold is only a fill (with navy text),
  an underline of 2px or more, or a highlight; light-mode links and accents are navy. Dark mode may use
  gold as text and accent. Red is for the boarding-pass stamp, errors and the results' "Watch out" chips only.
- The home hero map follows the colour scheme: mist sea, white land, `--navy-blue` legs and a navy fly in
  light, the night set in dark, all as custom properties in `src/components/RouteMap.astro`. Its geometry is
  computed at build time there from `src/data/europe-map.json` (regenerate: README); the fly is a CSS `transform`
  animation sampled from the legs at build time (`fly-route`), so it runs on the compositor and needs no JavaScript.
  Never use SMIL `<animateMotion>` there: it re-laid out the page every frame, off screen too (`check-legal` bans it). Label offsets there are hand-placed for
  `EXAMPLE_TRIP`: a new example needs new ones, and a new city needs a point in `scripts/europe-map.py`.
- Fonts are self-hosted latin and latin-ext woff2 (split by `unicode-range`) in `public/fonts/`, plus cyrillic subsets
  (spec 010): Onest after Bricolage and Figtree in the stacks, and IBM Plex Mono's own; only a page with Cyrillic text
  fetches them, and footer links in another script use the system font. Bricolage Grotesque (display), Figtree (body),
  IBM Plex Mono (data). They are cached immutably by name, so **a changed font file gets a new name**. Bricolage is
  cut to weights 700-800 (`scripts/fonts.py`): never ask the display font for a lighter weight.
- `og:image:width/height` in `BaseLayout` match `public/og-image.jpg` (1200x675). Change both together.
- **No `favicon.svg`**: an SVG icon silently outranks every PNG.
- Hyphenated words in large headings go in `<span class="nw">` so they do not break at the hyphen.

## Workflows
- Verify: `npm test` (vitest, build, then `scripts/check-legal.mjs`), then the checks in README "Verification".
- Preview: `npm run preview`, read every page at 390px and 1280px in both colour schemes.

## Code comments
- **A comment is written only when it is essential to understanding intricate logic.** No
  boilerplate docstrings, never a comment "just in case". A wrong comment is worse than none.
