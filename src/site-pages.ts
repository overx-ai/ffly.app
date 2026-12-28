import { DEFAULT_LANG, LANGS, X_DEFAULT, localeOf, type Host, type Lang } from './i18n/locales';
import { AUTH, DEAL_CITIES, destinationSlugOf, type DealDestinationCode } from './app';
import { HOSTS, ROOT_LANG, SITE_HOST, isBuilt, originOf, prefixOn } from './site';

// Single source of truth for every indexable route.
// Three consumers read it: BaseLayout (canonical, via urlFor), sitemap.xml.ts (<lastmod>) and
// each page's "Last updated" line (via lastUpdated), so they cannot drift. An unregistered page
// is invisible to crawlers.
//
// `lastmod` is a claim made to search engines and readers, not a build artefact. Bump a date only
// when that page's copy actually changed. Never wire it to the build clock.
//
// One lastmod per slug, shared by every language of a localized page.
//
// A guide written in another language (spec 018) is its own page, its slug led by that language's LANGS prefix,
// e.g. { slug: 'de/guides/{slug}', lastmod }: self-canonical, with no alternates. The slug names the page, not its URL:
// 'ru/guides/{slug}' is /guides/{slug} on ffly.by and /ru/guides/{slug} on ffly.app (spec 025, pathOn).
//
// /, /support, /privacy and /terms are fixed: the iOS app (LegalLinks.swift) and the App Store
// listing (fastlane/metadata/*/{marketing,support,privacy}_url.txt) point at them.
export const SITE_PAGES = [
  { slug: '',        lastmod: '2026-11-23' },
  { slug: 'support', lastmod: '2026-11-05' },
  { slug: 'privacy', lastmod: '2026-12-24' },
  { slug: 'terms',   lastmod: '2026-12-24' },
  { slug: 'search',  lastmod: '2026-10-16' },
  { slug: 'guides',  lastmod: '2026-10-05' },
  { slug: 'deals',   lastmod: '2026-11-23' },
  { slug: 'deals/war', lastmod: '2026-11-23' },
  { slug: 'deals/lon', lastmod: '2026-11-23' },
  { slug: 'deals/ber', lastmod: '2026-11-23' },
  { slug: 'deals/par', lastmod: '2026-11-23' },
  { slug: 'deals/bcn', lastmod: '2026-11-23' },
  { slug: 'deals/mad', lastmod: '2026-11-23' },
  { slug: 'deals/rom', lastmod: '2026-11-23' },
  { slug: 'deals/ams', lastmod: '2026-11-23' },
  { slug: 'deals/sto', lastmod: '2026-11-24' },
  { slug: 'deals/cph', lastmod: '2026-11-24' },
  { slug: 'deals/osl', lastmod: '2026-11-24' },
  { slug: 'deals/hel', lastmod: '2026-11-24' },
  { slug: 'deals/lis', lastmod: '2026-11-24' },
  { slug: 'deals/vno', lastmod: '2026-12-29' },
  { slug: 'deals/msq', lastmod: '2026-12-06' },
  { slug: 'deals/mow', lastmod: '2026-12-06' },
  { slug: 'deals/led', lastmod: '2026-12-06' },
  { slug: 'deals/kzn', lastmod: '2026-12-06' },
  { slug: 'deals/aer', lastmod: '2026-12-06' },
  { slug: 'deals/svx', lastmod: '2026-12-11' },
  { slug: 'deals/ovb', lastmod: '2026-12-11' },
  { slug: 'deals/krr', lastmod: '2026-12-11' },
  { slug: 'deals/kgd', lastmod: '2026-12-11' },
  { slug: 'deals/ufa', lastmod: '2026-12-11' },
  { slug: 'deals/goj', lastmod: '2026-12-11' },
  { slug: 'deals/kuf', lastmod: '2026-12-11' },
  { slug: 'deals/to/bali', lastmod: '2026-12-17' },
  { slug: 'deals/to/nha-trang', lastmod: '2026-12-17' },
  { slug: 'deals/to/phuket', lastmod: '2026-12-17' },
  { slug: 'deals/to/bangkok', lastmod: '2026-12-17' },
  { slug: 'deals/to/da-nang', lastmod: '2026-12-17' },
  { slug: 'how-it-works', lastmod: '2026-11-23' },
  { slug: 'guides/cheapest-order-to-visit-cities', lastmod: '2026-11-23' },
  { slug: 'guides/multi-city-vs-one-way-tickets',  lastmod: '2026-12-23' },
  { slug: 'guides/open-jaw-flights-europe',        lastmod: '2026-11-23' },
  { slug: 'guides/does-city-order-change-flight-price', lastmod: '2026-11-09' },
  { slug: 'guides/flexible-dates-multi-city-flights', lastmod: '2026-12-28' },
  { slug: 'guides/budget-airline-multi-city-booking', lastmod: '2026-12-22' },
  { slug: 'de/guides/guenstigste-reihenfolge-staedte', lastmod: '2026-10-24' },
  { slug: 'de/guides/gabelflug-europa-billigflieger', lastmod: '2026-10-26' },
  { slug: 'de/guides/multi-stopp-flug-billigflieger', lastmod: '2026-11-30' },
  { slug: 'fr/guides/ordre-visiter-plusieurs-villes-moins-cher', lastmod: '2026-11-16' },
  { slug: 'fr/guides/vol-multi-destinations-pas-cher', lastmod: '2026-11-16' },
  { slug: 'es/guides/orden-visitar-varias-ciudades-mas-barato', lastmod: '2026-11-02' },
  { slug: 'es/guides/vuelos-multidestino-baratos-europa', lastmod: '2026-11-02' },
  { slug: 'fi/guides/lennot-useita-kohteita', lastmod: '2026-11-03' },
  { slug: 'it/guides/voli-multitratta-low-cost', lastmod: '2026-11-23' },
  { slug: 'it/guides/in-che-ordine-visitare-piu-citta', lastmod: '2026-11-23' },
  { slug: 'pt/guides/viajar-varias-cidades-europa-aviao', lastmod: '2026-11-03' },
  { slug: 'pt/guides/voos-multidestino-europa', lastmod: '2026-12-14' },
  { slug: 'pl/guides/jak-zaplanowac-podroz-po-kilku-miastach-europy', lastmod: '2026-11-03' },
  { slug: 'pl/guides/tanie-loty-multicity-europa', lastmod: '2026-12-07' },
  { slug: 'nl/guides/volgorde-steden-bezoeken-goedkoopst', lastmod: '2026-11-03' },
  { slug: 'nl/guides/vliegtickets-meerdere-bestemmingen', lastmod: '2026-12-21' },
  { slug: 'ru/guides/kak-sostavit-marshrut-po-evrope', lastmod: '2026-11-03' },
  { slug: 'ru/guides/slozhnyj-marshrut-aviabilety', lastmod: '2026-12-14' },
  { slug: 'ru/guides/samostoyatelnaya-peresadka', lastmod: '2026-12-21' },
  { slug: 'ru/guides/deshevye-perelety-po-evrope', lastmod: '2026-12-28' },
  { slug: 'sv/guides/flyga-mellan-flera-stader-europa', lastmod: '2026-12-23' },
  { slug: 'da/guides/flyve-mellem-flere-byer-europa', lastmod: '2026-12-23' },
  { slug: 'no/guides/rundreise-i-europa-med-fly', lastmod: '2026-11-03' },
] as const;

export type Slug = (typeof SITE_PAGES)[number]['slug'];

export const isSlug = (slug: string): slug is Slug => SITE_PAGES.some((page) => page.slug === slug);

export const DEFAULT_OG_IMAGE = '/og-image.jpg';

// Only these have a page per language (/de, /de/search, /de/guides). Every other page is in one language (placeOf).
// A literal list: scripts/check-legal.mjs reads it as JSON. Each seeded DEAL_CITIES hub is `deals/{code}`, whichever
// hosts it is on (hasPage), and each DEAL_DESTINATIONS page is `deals/to/{slug}`.
export const LOCALIZED_SLUGS = ['', 'search', 'guides', 'deals', 'deals/war', 'deals/lon', 'deals/ber', 'deals/par', 'deals/bcn', 'deals/mad', 'deals/rom', 'deals/ams', 'deals/sto', 'deals/cph', 'deals/osl', 'deals/hel', 'deals/lis', 'deals/vno', 'deals/msq', 'deals/mow', 'deals/led', 'deals/kzn', 'deals/aer', 'deals/svx', 'deals/ovb', 'deals/krr', 'deals/kgd', 'deals/ufa', 'deals/goj', 'deals/kuf', 'deals/to/bali', 'deals/to/nha-trang', 'deals/to/phuket', 'deals/to/bangkok', 'deals/to/da-nang', 'how-it-works'] as const satisfies readonly Slug[];

export const DEALS_INDEX = 'deals' satisfies Slug;
export const dealSlug = (code: string) => `${DEALS_INDEX}/${code.toLowerCase()}`;
export const destinationSlug = (code: DealDestinationCode) => `${DEALS_INDEX}/to/${destinationSlugOf(code)}`;

export const isLocalized = (slug: Slug) => (LOCALIZED_SLUGS as readonly Slug[]).includes(slug);

export const GUIDES_INDEX = 'guides' satisfies Slug;

export const isGuidePage = (slug: Slug) => slug.split('/').includes(GUIDES_INDEX);

// A path led by a LANGS prefix (de/guides/x): that language, and the path below the prefix.
function splitPrefix(path: string): { lang: Lang; rest: string } | undefined {
  const [first, ...rest] = path.split('/');
  const own = LANGS.find((l) => l.prefix && l.prefix === first);
  return own && { lang: own.code, rest: rest.join('/') };
}

// A page's language and its path below that language's prefix. A localized slug is in `lang`; any other in the
// language of its prefix, else in English.
function placeOf(slug: Slug, lang: Lang) {
  if (isLocalized(slug)) return { lang, rest: slug };
  return splitPrefix(slug) ?? { lang: DEFAULT_LANG, rest: slug };
}

export const pageLang = (slug: Slug, lang: Lang = ROOT_LANG) => placeOf(slug, lang).lang;

const hostOf = (slug: Slug, lang: Lang) => localeOf(pageLang(slug, lang)).host;

function pathOn(slug: Slug, lang: Lang, host: Host = SITE_HOST) {
  const page = placeOf(slug, lang);
  return `/${[prefixOn(page.lang, host), page.rest].filter(Boolean).join('/')}`;
}

// The hosts with this page: a deals hub's own (DEAL_CITIES), every host for any other page.
const hostsOf = (slug: Slug): readonly Host[] => DEAL_CITIES.find((c) => dealSlug(c.code) === slug)?.hosts ?? HOSTS;

// A language has the page when its canonical host does: ffly.by's own hubs have no English page, nor a /ru copy on ffly.app.
export const hasPage = (slug: Slug, lang: Lang) => hostsOf(slug).includes(hostOf(slug, lang));

export const isCanonicalHere = (slug: Slug, lang: Lang = ROOT_LANG) => hostOf(slug, lang) === SITE_HOST;

// Canonical on the host of the page's language: ffly.app's /ru copies point at ffly.by.
export function urlFor(slug: Slug, lang: Lang = ROOT_LANG) {
  const host = hostOf(slug, lang);
  return `${originOf(host)}${pathOn(slug, lang, host)}`;
}

// A path when the page is built here, the /ru copies on ffly.app included; else its canonical URL.
export const pathFor = (slug: Slug, lang: Lang = ROOT_LANG) =>
  isBuilt(pageLang(slug, lang)) ? pathOn(slug, lang) : urlFor(slug, lang);

// A link into another language goes to its canonical page: Русский on ffly.app links ffly.by.
export const langHref = (slug: Slug, lang: Lang) => (isCanonicalHere(slug, lang) ? pathFor(slug, lang) : urlFor(slug, lang));

// The same page in a language that has it, else that language's home (the language switcher and hint).
export const sameOrHome = (slug: Slug, lang: Lang): Slug => (isLocalized(slug) && hasPage(slug, lang) ? slug : '');

// Guide markdown links a page by its ffly.app path (/ru/search, /guides/{slug}); this build links it as pathFor does:
// /search on ffly.by, and the English guides there at ffly.app. A path naming no registered page is left as written.
export function markdownHref(href: string) {
  const [, path, suffix] = href.match(/^\/([^?#]*)(.*)$/) ?? [];
  if (path === undefined) return href;
  const prefixed = splitPrefix(path);
  const local = prefixed?.rest ?? path;
  if (isSlug(local) && isLocalized(local)) return `${pathFor(local, prefixed?.lang ?? DEFAULT_LANG)}${suffix}`;
  return isSlug(path) ? `${pathFor(path)}${suffix}` : href;
}

// A language has guides once one of its own is registered above. Until then its guides hub (which lists the
// English ones) stays out of search: noindex, no hreflang, not in the sitemap.
export const hasGuides = (lang: Lang) => SITE_PAGES.some(({ slug }) => isGuidePage(slug) && !isLocalized(slug) && pageLang(slug) === lang);

export const isIndexed = (slug: Slug, lang: Lang = ROOT_LANG) => slug !== GUIDES_INDEX || hasGuides(lang);

export const indexedLangs = (slug: Slug) => LANGS.filter((l) => hasPage(slug, l.code) && isIndexed(slug, l.code));

// The pages this host's sitemap lists: each language of a localized page, else the page's own, canonical here.
export const sitemapLangs = (slug: Slug): Lang[] =>
  (isLocalized(slug) ? indexedLangs(slug).map((l) => l.code) : [pageLang(slug)]).filter((lang) => isCanonicalHere(slug, lang));

export interface Alternate {
  hreflang: string;
  href: string;
}

// The head and the sitemap both read this, so the hreflang cluster cannot drift between them. Both hosts list the
// same cluster, each language at its canonical URL; only a page canonical here renders it. x-default is the English
// page, so a page English lacks (ffly.by's own hubs) has none: its one language is no choice to fall back from.
export const alternates = (slug: Slug): Alternate[] =>
  isLocalized(slug)
    ? [
        ...indexedLangs(slug).map((l) => ({ hreflang: l.hreflang, href: urlFor(slug, l.code) })),
        ...(hasPage(slug, DEFAULT_LANG) ? [{ hreflang: X_DEFAULT, href: urlFor(slug, DEFAULT_LANG) }] : []),
      ]
    : [];

// A page linking one in another language (an English-only page from /fr) says so, for the reader and for crawlers.
export const hreflangOf = (slug: Slug, lang: Lang = ROOT_LANG) => {
  const target = pageLang(slug, lang);
  return target !== lang ? localeOf(target).hreflang : undefined;
};

export function pageLink(slug: Slug, label: string, lang: Lang = ROOT_LANG) {
  const hreflang = hreflangOf(slug, lang);
  const href = hreflang ? langHref(slug, lang) : pathFor(slug, lang);
  return `<a href="${href}"${hreflang ? ` hreflang="${hreflang}"` : ''}>${label}</a>`;
}

export const signInHref = (lang: Lang = ROOT_LANG) => `${pathFor('search', lang)}${AUTH.signInHash}`;

export const formatDate = (date: Date, lang: Lang = DEFAULT_LANG) =>
  new Intl.DateTimeFormat(localeOf(lang).tag, { dateStyle: 'long', timeZone: 'UTC' }).format(date);

export const lastUpdated = (slug: Slug, lang: Lang = DEFAULT_LANG) =>
  formatDate(new Date(SITE_PAGES.find((page) => page.slug === slug)!.lastmod), lang);

export const isoDate = (date: Date) => date.toISOString().slice(0, 10);
