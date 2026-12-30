// Every fact about the app lives here. Pages must not hardcode any of it.
// Source of truth: ../../0E-extensions/ios-ffly (fastlane/metadata/en-US, PrivacyInfo.xcprivacy,
// docs/compliance/data-inventory.yaml) and the ffly API in 1B-bots apps/ffly-api.
import type { APIRoute } from 'astro';
import type { Provider } from './server/auth-session';
import type { Host, Locale } from './i18n/locales';
import { HOSTS, SITE_HOST } from './site';

export const APP = {
  name: 'ffly',
  storeName: 'ffly',
  proName: 'ffly Pro',
  lifetimeName: 'Lifetime',
  minimumOs: '17.0',
  freeSearches: 3,
  savedTrips: 20,
} as const;

// A real search, not a promise: ios-ffly docs/specs/001 "Verification (2026-10-02)", the default
// trip against the live API. Always shown labelled as an example; never restate it as a saving.
export const EXAMPLE_TRIP = {
  searchedOn: '2026-10-02',
  start: 'Warsaw',
  finish: 'Warsaw or Vilnius',
  routesFound: 6,
  bestTotal: 129.62,
  currency: 'EUR',
  stops: [
    { city: 'Warsaw', code: 'WAW' },
    { city: 'Madrid', code: 'MAD', nights: 2 },
    { city: 'Amsterdam', code: 'AMS', nights: 2 },
    { city: 'Rome', code: 'FCO', nights: 4 },
    { city: 'Warsaw', code: 'WAW' },
  ],
} as const;

// No storefront in the path: Apple opens each visitor's own.
export const APP_STORE_ID = '6818642936';
export const APP_STORE_URL = `https://apps.apple.com/app/id${APP_STORE_ID}`;

// App Store Connect provider token (Analytics → Campaigns). Empty: /go/<code> still opens the store, uncounted.
export const APP_STORE_PROVIDER_TOKEN = '128544487';
const CAMPAIGN = /^[A-Za-z0-9-]{1,40}$/;

// /go/<code> (src/pages/go/[ct].ts): one code per video, e.g. ex-ru-E31, counted in App Store Connect → Campaigns.
export function campaignUrl(ct: string, pt: string = APP_STORE_PROVIDER_TOKEN): string {
  return pt && CAMPAIGN.test(ct) ? `${APP_STORE_URL}?pt=${pt}&ct=${ct}&mt=8` : APP_STORE_URL;
}

// A root short link (ffly.app/t, /p): the path is the campaign code; HEAD too, for link checkers and previews.
export const campaignRedirect = (ct: string): APIRoute => ({ redirect }) => redirect(campaignUrl(ct), 307);

// The domain as named in copy is the edition's (spec 025): ffly.by when PUBLIC_SITE_URL is on it, else ffly.app.
export { SITE_HOST };

// Every edition's domain, as legal copy names the websites: each runs the same search, storage and consent (spec 025).
export const siteHosts = (joiner = 'and') => HOSTS.join(` ${joiner} `);

// The controller of personal data on /privacy and the trader on /terms: a person, never a company name (owner, 2026-10-07).
export const OPERATOR = 'Yauheni Malashchytski';
export const OPERATOR_COUNTRY = 'Belarus';
// TODO(owner): spec 011. GDPR and UK GDPR Art. 27 representatives (name and postal address of each). Empty = none appointed
// yet (owner, 2026-10-07): /privacy then leaves the section out rather than claim one. REPLACE_ME fails `npm test`.
export const EU_REPRESENTATIVE = '';
export const UK_REPRESENTATIVE = '';
export const GOVERNING_LAW = 'the Republic of Belarus';
export const DEVELOPER = 'Yauheni Malashchytski';
export const PUBLISHER = { name: 'OverX AI', label: 'overx.ai', url: 'https://overx.ai' } as const;

// One address for support, contact and privacy requests, as on the sibling sites.
export const CONTACT_EMAIL = 'support@overx.ai';

export const SERVICE = {
  apiHost: 'api.overx.ai',
  authHost: 'auth.overx.ai',
  searchRetentionHours: 24,
} as const;

export const FFLY_API_BASE = `https://${SERVICE.apiHost}/ffly`;

// ffly API contract 1.12.0 (1B-bots spec 574): sign-in, per-leg offers, the Pro teaser and the Trip kit (spec 014),
// and the search options the web may send from 1.12.0 (spec 015), and the v2 copy edition (spec 016). On since
// 2026-10-16, with ffly-api tiers v2 (founder: the web runs v2 now). Sign-in still waits for a ready provider.
export const CONTRACT_1_12: boolean = true;

// Sign in with Apple or Google on the web search (spec 014). The page hands the provider's token to this site's own
// /api/auth routes, which trade it at overx-auth and keep only its refresh token, in an HttpOnly cookie; the access
// token lives in page memory. Public ids only, no secret. Each provider goes live on its own (spec 016). Apple: the
// Services ID and its return URL were registered 2026-10-16 (1B-bots spec 573 T1). Google: the "ffly web" OAuth client
// (573 T2, 2026-10-16), with its CSP hosts in vercel.json (npm test names them).
export const AUTH = {
  base: `https://${SERVICE.authHost}`,
  routes: '/api/auth',
  appleServiceId: 'ai.overx.ffly.web',
  appleRegistered: true as boolean,
  appleReturnUrl: `https://${SITE_HOST}/auth/apple`,
  googleClientId: '796601048107-5kmhle0e2m5hptu999nl7u8n52irc6dp.apps.googleusercontent.com' as string | undefined,
  cookie: 'ffly_session',
  days: 180,
  refreshSkewS: 60,
  timeoutMs: 8000,
  hintKey: 'ffly.account',
  // Also the search form's Sign in button id, so a signed-in visitor following the header link lands on the account row.
  signInHash: '#sign-in',
} as const;
export function signInProviders(contract: boolean, auth: Pick<typeof AUTH, 'appleServiceId' | 'appleRegistered' | 'googleClientId'>): Provider[] {
  if (!contract) return [];
  const ready: Record<Provider, boolean> = { apple: Boolean(auth.appleServiceId) && auth.appleRegistered, google: Boolean(auth.googleClientId) };
  return (['apple', 'google'] as const).filter((provider) => ready[provider]);
}
// Both editions sign in on their own host (spec 028), with the same provider ids, routes and cookie name.
export const SIGN_IN_PROVIDERS = signInProviders(CONTRACT_1_12, AUTH);
export const SIGN_IN = SIGN_IN_PROVIDERS.length > 0;
export const APPLE_JS = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
export const GOOGLE_JS = 'https://accounts.google.com/gsi/client';

// GA4 events of the web search (specs 014 and 015), sent only after Accept. Their params name a placement, an offer kind
// or kit category, a rating and the tier; never a city, date, price or account.
export const EVENTS = { book: 'book_click', bookCheck: 'book_check_shown', bookmark: 'bookmark_hint', kit: 'kit_click', rate: 'search_rating', store: 'app_store_click', search: 'search_started' } as const;

// Contract caps of a search request (ffly API SearchRequest, unchanged by 1.12.0), never plan limits: those come only
// from /meta. tests/contract/ffly-api-parity.test.ts reads them back from the pinned schema.
export const REQUEST_LIMITS = {
  pins: 5,
  excluded: 50,
  stopsPerLeg: 3,
  stopsTotal: 6,
  minAdults: 1,
  seated: 9,
  sourceLength: 32,
} as const;

// Flight hours (spec 015), as the app's Settings: a time list in quarter hours, the API's own defaults shown until the
// visitor picks one. Only the short-leg fields are sent; the long-leg ones keep the API's defaults.
export const FLIGHT_HOURS = { stepMinutes: 15, from: '10:00', to: '22:00' } as const;

// Saved routes, history, passports and ratings (spec 015): this browser's own, in localStorage, never sent.
export const LIBRARY = {
  savedKey: 'ffly.saved',
  historyKey: 'ffly.history',
  passportsKey: 'ffly.passports',
  ratingsKey: 'ffly.ratings',
  maxSaved: 50,
  maxHistory: 20,
  maxRatings: 50,
  compareMin: 2,
  compareMax: 3,
  stars: 5,
  // The app's rating policy: one to three stars ask what went wrong.
  lowStars: 3,
} as const;

// The app's MIT-licensed Passport Index table (ios-ffly spec 029, notice in public/visa-LICENSE.txt), fetched only once
// a passport is set.
export const VISA = { url: '/visa.json' } as const;

// The app's offline feedback queue (ios-ffly FeedbackQueueRules.expiry): an unsent message is dropped after this.
export const FEEDBACK = {
  queuedDays: 7,
} as const;

// The web search on / (#search) and /search (src/scripts/search.ts), an anonymous Free caller of FFLY_API_BASE.
export const WEB_SEARCH = {
  pollMs: 2000,
  requestTimeoutMs: 15000,
  pollRetries: 3,
  pollRetryBaseMs: 2000,
  storageKey: 'ffly.search',
  placesKey: 'ffly.places',
  placesUrl: '/places.json',
  startInDays: 21,
  windowDays: 7,
  minNights: 2,
  maxNights: 4,
  placeMatches: 8,
  nudgeMs: 5000,
  earlyBefore: '07:00',
  lateFrom: '23:00',
} as const;

// Deals from your city (ffly API 1.17.0 GET /deals; ios-ffly specs 039-045). Origins are city codes (WAR covers WAW and
// WMI). A hub's page exists only once its feed returns deals: unseeded hubs (1B-bots spec 643) get no page and no
// sitemap entry until `seeded` flips, and SITE_PAGES must list `deals/{code}` for each seeded one. `hosts` are the
// editions with a page for the hub (spec 025): the Russian and Belarusian hubs are ffly.by's alone.
export const DEAL_CITIES = [
  { code: 'WAR', seeded: true, hosts: HOSTS },
  { code: 'LON', seeded: true, hosts: HOSTS },
  { code: 'BER', seeded: true, hosts: HOSTS },
  { code: 'PAR', seeded: true, hosts: HOSTS },
  { code: 'BCN', seeded: true, hosts: HOSTS },
  { code: 'MAD', seeded: true, hosts: HOSTS },
  { code: 'ROM', seeded: true, hosts: HOSTS },
  { code: 'AMS', seeded: true, hosts: HOSTS },
  { code: 'STO', seeded: true, hosts: HOSTS },
  { code: 'CPH', seeded: true, hosts: HOSTS },
  { code: 'OSL', seeded: true, hosts: HOSTS },
  { code: 'HEL', seeded: true, hosts: HOSTS },
  { code: 'LIS', seeded: true, hosts: HOSTS },
  { code: 'VNO', seeded: true, hosts: HOSTS },
  { code: 'MSQ', seeded: true, hosts: ['ffly.by'] },
  { code: 'MOW', seeded: true, hosts: ['ffly.by'] },
  { code: 'LED', seeded: true, hosts: ['ffly.by'] },
  { code: 'KZN', seeded: true, hosts: ['ffly.by'] },
  { code: 'AER', seeded: true, hosts: ['ffly.by'] },
  { code: 'SVX', seeded: true, hosts: ['ffly.by'] },
  { code: 'OVB', seeded: true, hosts: ['ffly.by'] },
  { code: 'KRR', seeded: true, hosts: ['ffly.by'] },
  { code: 'KGD', seeded: true, hosts: ['ffly.by'] },
  { code: 'UFA', seeded: true, hosts: ['ffly.by'] },
  { code: 'GOJ', seeded: true, hosts: ['ffly.by'] },
  { code: 'ROV', seeded: false, hosts: ['ffly.by'] },
  { code: 'KUF', seeded: true, hosts: ['ffly.by'] },
  { code: 'CEK', seeded: false, hosts: ['ffly.by'] },
  { code: 'IKT', seeded: false, hosts: ['ffly.by'] },
  { code: 'KJA', seeded: false, hosts: ['ffly.by'] },
  { code: 'PEE', seeded: false, hosts: ['ffly.by'] },
] as const satisfies readonly { code: string; seeded: boolean; hosts: readonly Host[] }[];
export type DealCityCode = (typeof DEAL_CITIES)[number]['code'];
type HostOf<L> = Extract<Locale, { code: L }>['host'];
// The seeded hubs with a page on a language's host: the deals.cities rows that language's dictionary must write.
export type SeededHubOf<L> = (typeof DEAL_CITIES)[number] extends infer C
  ? C extends { code: infer K; seeded: true; hosts: readonly (infer H)[] } ? (HostOf<L> extends H ? K : never) : never
  : never;

// Deals TO a place (spec 035): /deals/to/{slug}, on every host, asking GET /deals?destinations= from the edition's own
// cities. CXR, never the catalog's NHA, which the API answers with 422. The origins are the API's DEALS_PINNED_ORIGINS
// (1B-bots spec 684), the routes it keeps dense.
export const DEAL_DESTINATIONS = [
  { code: 'DPS', slug: 'bali' },
  { code: 'CXR', slug: 'nha-trang' },
  { code: 'HKT', slug: 'phuket' },
  { code: 'BKK', slug: 'bangkok' },
  { code: 'DAD', slug: 'da-nang' },
] as const satisfies readonly { code: string; slug: string }[];
export type DealDestinationCode = (typeof DEAL_DESTINATIONS)[number]['code'];
export const destinationSlugOf = (code: DealDestinationCode) => DEAL_DESTINATIONS.find((row) => row.code === code)!.slug;
export const DEAL_DESTINATION_ORIGINS = {
  'ffly.app': ['LON', 'PAR', 'BER', 'AMS', 'WAR'],
  'ffly.by': ['MSQ', 'MOW', 'LED', 'SVX', 'OVB'],
} as const satisfies Record<Host, readonly DealCityCode[]>;

// maxOrigins is the contract's cap (tests/contract/ffly-api-1.17.test.ts), never a plan limit. `tiers` is how far below
// the usual price each label starts (ffly-api DEAL_TIERS). The bar is full at barFullPct.
export const DEALS = {
  originsKey: 'ffly.deals',
  hintKey: 'ffly.deals.hint',
  bookmarkKeys: { mac: '⌘ D', other: 'Ctrl D' },
  maxOrigins: 5,
  tiers: { good: 20, super: 35, incredible: 50 },
  barFullPct: 80,
  placeholderRows: 8,
  // Must equal ffly-api DEALS_SITE_LIMIT (1B-bots bug 482): the API pre-builds the site's queries with exactly this limit.
  pageSize: 100,
  // The longest a loaded board waits for a newer place list (bug 014).
  placesWaitMs: 5000,
} as const;

// Price history (ffly API 1.24.0, spec 021). `everyCheck` ranges draw each check, the others each day's lowest; the
// headline compares today with the first average in `headline` that has data. Sizes are the chart's own pixels.
export const HISTORY = {
  ranges: ['1m', '3m', '1y'],
  defaultRange: '3m',
  // The app's rule (ios-ffly spec 063): open at 3M when it has an average, else at the longest range that has one.
  opening: ['3m', '1y', '1m'],
  days: { '1m': 30, '3m': 90, '1y': 365 },
  everyCheck: ['1m'],
  average: { '1m': 'm1', '3m': 'm3', '1y': 'y1' },
  headline: ['m3', 'm1', 'y1'],
  currency: 'EUR',
  height: { wide: 220, compact: 170 },
  compactBelow: 500,
  steps: [5, 10, 20, 25, 50, 100, 200, 250, 500],
  maxGridSteps: 4,
  spark: { width: 88, height: 26, days: 30, range: '1m' },
  sparkMargin: '200px',
} as const;

// App screenshots on /how-it-works: public/img/app/{lang}/{scene}-{width}.{avif,webp}, English standing in for a
// language without its own. The phone's own pixels set the frame's aspect ratio.
export const APP_SHOTS = {
  dir: '/img/app',
  widths: [300, 600],
  fallbackWidth: 300,
  formats: ['avif', 'webp'],
  width: 1320,
  height: 2868,
  sizes: '150px',
  scenes: ['search', 'options', 'priority', 'results', 'compare', 'sleep', 'saved', 'deals', 'mini-trips', 'share'],
  newScenes: ['saved', 'deals', 'mini-trips'],
} as const;
export type AppScene = (typeof APP_SHOTS)['scenes'][number];
// Every language needs every screenshot of its own: a missing file fails tests/app-shots.test.ts, and an empty phone
// frame or another language's screenshot on a built /how-it-works fails check-legal.
export const APP_SHOTS_REQUIRED: boolean = true;

// Phones in script; the CSS says the same 760px in its own media queries.
export const PHONE_QUERY = '(max-width: 760px)';

// The "this page is in your language" hint (spec 012) stops once the visitor dismisses it or picks a language.
export const LANG_HINT = {
  storageKey: 'ffly.lang',
  dismissed: 'dismissed',
} as const;

// The hero button and the header "Search" glide to #search over this long (instant under reduced motion).
export const SCROLL_MS = 1200;

// First-party functional cookies of the web search. Dates are never stored.
export const PREFS = {
  from: { cookie: 'ffly_from', days: 365 },
  back: { cookie: 'ffly_back', days: 365 },
  cities: { cookie: 'ffly_cities', days: 30 },
  nudge: { cookie: 'ffly_nudge', days: 365 },
} as const;

export interface Pref {
  readonly cookie: string;
  readonly days: number;
}

export const WEB_NOTIFY = {
  icon: '/icon-192.png',
} as const;

// TODO(owner): set the AdSense publisher id (ca-pub-...) and the ad unit ids to turn ads on. While the client
// id is undefined, no consent or ad script loads and every AdSlot renders nothing.
export const ADSENSE_CLIENT: string | undefined = undefined;
export const AD_SLOTS: Record<'searchResults', string | undefined> = { searchResults: undefined };
export const AD_SIZES = {
  banner: { width: 728, height: 90 },
  rectangle: { width: 300, height: 250 },
  mobile: { width: 320, height: 100 },
} as const;
export const CONSENT_SCRIPT = (client: string) => `https://fundingchoicesmessages.google.com/i/${client.replace(/^ca-/, '')}?ers=1`;
export const ADSENSE_SCRIPT = (client: string) => `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
// The flight booking partner's loader per edition, injected by the consent module. On ffly.app it waits for Accept
// (founder, 2026-10-15, spec 013); on ffly.by it loads on every page view (owner, 2026-12-06, spec 025). A host without
// a row loads none, and its banner and /privacy copy drop it.
export const AD_NETWORK: Record<Host, { script: string; consent: boolean } | undefined> = {
  'ffly.app': { script: 'https://tpembars.com/NTgxNDYy.js?t=581462', consent: true },
  'ffly.by': { script: 'https://tpembars.com/NjEyMTY3.js?t=612167', consent: false },
};
export const AD_NETWORK_SCRIPT = AD_NETWORK[SITE_HOST]?.script;
export const PARTNER_NEEDS_CONSENT = AD_NETWORK[SITE_HOST]?.consent === true;
// Partner offers (the Trip kit) per edition: none on ffly.by until the owner names programs its partner project has
// approved (spec 027).
export const PARTNER_OFFERS: Record<Host, boolean> = { 'ffly.app': true, 'ffly.by': false };
export const SHOWS_PARTNER_OFFERS = CONTRACT_1_12 && PARTNER_OFFERS[SITE_HOST];

// Google Analytics 4, one stream per edition (owner, 2026-12-07), loaded only after Accept in the consent banner
// (src/scripts/consent.ts). Undefined turns off analytics on that host; /privacy switches its copy on it too.
export const GA_MEASUREMENT_IDS: Record<Host, string | undefined> = { 'ffly.app': 'G-JYLD2DWSJG', 'ffly.by': 'G-R8JFS4MWKK' };
export const GA_MEASUREMENT_ID = GA_MEASUREMENT_IDS[SITE_HOST];
// The visitor's choice, `granted` or `denied`, for every page of the site, stored with `revision`. Raise the revision
// whenever the banner gains a purpose: consent must be specific, so a choice stored before it is asked again.
export const CONSENT = { cookie: 'ffly_consent', days: 182, revision: 2 } as const satisfies Pref & { revision: number };
// The banner, the footer "Cookie settings" and the consent cookie exist while anything waits for consent.
export const CONSENT_NEEDED = Boolean(GA_MEASUREMENT_ID || PARTNER_NEEDS_CONSENT);
export const GTAG_SCRIPT = (id: string) => `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;

// The articles at /guides (src/content/guides).
export const GUIDES = {
  wordsPerMinute: 230,
  // Encoded by ~/.claude/skills/seo/scripts/encode-hero.py; `sizes` follows .page's --max-width-prose.
  hero: { widths: [480, 800, 1200, 1600], fallback: 800, width: 1600, height: 900, sizes: '(min-width: 768px) 720px, 100vw', dir: '/img/guides' },
} as const;

export const EXTERNAL = {
  appleEula: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
  applePrivacy: 'https://www.apple.com/legal/privacy/',
  appleRefund: 'https://reportaproblem.apple.com',
  revenuecatPrivacy: 'https://www.revenuecat.com/privacy/',
  appsflyerPrivacy: 'https://www.appsflyer.com/legal/privacy-policy/',
  appsflyerOptout: 'https://www.appsflyer.com/optout',
  googlePrivacy: 'https://policies.google.com/privacy',
  googlePlayTerms: 'https://play.google.com/about/play-terms/',
  googlePlayRefund: 'https://support.google.com/googleplay/answer/2479637',
  googlePartnerSites: 'https://policies.google.com/technologies/partner-sites',
} as const;

export const mailto = (email: string) => `<a href="mailto:${email}">${email}</a>`;

export const externalLink = (url: string, label: string = url) =>
  `<a href="${url}" rel="noopener noreferrer">${label}</a>`;
