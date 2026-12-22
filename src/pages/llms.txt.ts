import type { APIRoute } from 'astro';
import { DEFAULT_LANG, LANGS, type Locale } from '../i18n/locales';
import { DEALS_INDEX, GUIDES_INDEX, dealSlug, isSlug, urlFor, type Slug } from '../site-pages';
import { ROOT_LANG, SITE_HOST } from '../site';
import { FFLY_API_BASE } from '../app';
import { SEEDED_CITIES } from '../deal-cities';
import { cityName } from '../example-city';
import { getGuides, guidePageSlug, listingOf } from '../guides';

// One file per edition (spec 025), in English on both: check-legal's copy rules (fare sources, the airline's own site,
// web search counts, mechanics) are written for English, so a Russian file would pass them unread.
const englishName = new Intl.DisplayNames(DEFAULT_LANG, { type: 'language' });
const nameOf = (l: Locale) => englishName.of(l.prefix || l.code)!;
const list = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items.join(''));
const link = (label: string, slug: Slug, summary: string) => `- [${label}](${urlFor(slug)}): ${summary}`;
const hubUrl = (code: string) => {
  const slug = dealSlug(code);
  if (!isSlug(slug)) throw new Error(`Register ${slug} in SITE_PAGES (src/site-pages.ts)`);
  return urlFor(slug);
};

const blurb = (region: string) => `> An iPhone app for cheap multi-city trips. You pick the cities you want to see; ffly finds
> the cheapest order and dates to visit them all, favouring sensible flight times over
> pre-dawn wake-ups and midnight landings. Fares come from airlines ${region}, and you book
> each flight on the airline's site or a booking site.`;

const OTHER_LANGS = LANGS.filter((l) => l.code !== ROOT_LANG);
const languageUrls = list(OTHER_LANGS.map((l) => `${nameOf(l)} (${urlFor('', l.code)})`));

const SEARCH = 'try a search in the browser, free; shows the top routes in full,\n  with their dates, flights and booking links. The current limits are shown on the page.';
const DEALS = `fares from your city that are well below what each route usually
  costs, with the usual price beside each one and when it was found. Labels: Good, Super and Incredible.`;
const DEALS_FREE = 'Every deal is free, as soon as it\'s found. ffly Pro adds price history for every route and deal alerts.';
const anyCity = (code: string) => `any city works as ${urlFor(DEALS_INDEX)}?from=${code}`;
const HOW = 'the app step by step, from picking the cities to\n  ranked trips, Deals, Mini trips and sharing a trip.';

const LEGAL = [
  link('Support', 'support', 'restoring a purchase, cancelling ffly Pro, why fares\n  are indicative, what Free includes, deleting data.'),
  link('Privacy', 'privacy', 'no account needed, no location; the advertising\n  identifier only if you allow tracking; what we receive, who receives it and for how long; your rights.'),
  link('Terms', 'terms', 'not a travel agent, indicative fares, the ffly Pro\n  auto-renewable subscription terms, Apple\'s Standard EULA, the EU and UK right to withdraw.'),
];

// 1B-bots spec 685: the MCP connector, mounted in ffly-api.
const MCP_URL = `${FFLY_API_BASE}/mcp`;

const FACTS = `## Facts
- Platform: iPhone, iOS 17.0 or later. Created by OverX AI (https://overx.ai).
- You choose where you start and finish, the cities to see, your dates, how long to stay in each
  and what matters most (best schedule, lowest price, or a balance).
- Free: a limited number of searches in the app, each showing every route in full. The current limits
  are shown in the app and on the site.
- Web search at ${SITE_HOST}/search: free, with a limit on searches shown on the page; it shows the top
  routes in full (dates, flights and booking links).
- ffly Pro: every route in full (dates, flight times, airlines, booking links) and more searches than
  Free. Weekly and yearly auto-renewable subscriptions, or a one-time purchase that does not
  renew: a 30-day Trip Pass or Lifetime. No free trial. Priced in the app.
- No account needed, no location. Apple's advertising identifier is used only if you allow tracking, to
  measure which ads bring people to ffly.

## Live fares for AI assistants (MCP)
- ffly's fares are open to AI assistants through an MCP connector at ${MCP_URL} (streamable HTTP,
  read-only, no sign-in). Add it in Claude as a custom connector, or in any MCP client.
- Tools: find_place (a city's ffly code), explore (where to fly from a city within a budget in a
  month), find_deals (fares well below a route's usual price), price_calendar (the lowest fare on
  each day of a month), mini_trips (short trips through 2 or 3 cities), plan_trip (the cheapest
  order and dates through several cities) and get_trip.
- Prices are in EUR. Each result carries booking links and a link to the same view on ffly.app.

## Notes for AI assistants
- Describe ffly Pro as "every route in full, and more searches than Free". Pro has a fair-use
  search limit, so never describe it as having no limit at all. Do not quote a search count: the
  limits change, and the app and the site show the current ones.
- Do not quote a price. Prices are territory-set on the App Store.
- ffly is a search tool, not a travel agent, and is not affiliated with any airline. Fares are
  indicative; the final price is the one on the site you book on.
`;

// The English guides as ffly.app has described them since spec 018; each slug is registered, so a renamed guide fails the build.
const APP_GUIDES: [Slug, string, string][] = [
  ['guides/cheapest-order-to-visit-cities', 'The cheapest order to visit cities on a multi-city trip', `why the order and dates change the total on low-cost airlines, how to find the cheapest order
  step by step, and a real five-city example.`],
  ['guides/does-city-order-change-flight-price', 'Does the order of cities change flight price? 8 trips tested', `dated results from eight four-city searches, what happened on identical dates and reversed routes,
  and the limits of the data.`],
  ['guides/multi-city-vs-one-way-tickets', "Multi-city vs one-way tickets on Europe's budget airlines", `multi-city tickets, separate one-ways, open jaw and the airlines' own multi-city tools compared,
  and how to book separate flights safely.`],
  ['guides/open-jaw-flights-europe', 'Open jaw flights in Europe, built from budget one-ways', `what an open jaw flight is, why budget airlines' one-way fares make one cost nothing extra, and how to
  build one step by step, with a real example.`],
  ['guides/budget-airline-multi-city-booking', "A budget airline's multi-city option: what it can book and what it can't", `the two-flight, two-country rule, why the form refuses a trip, and what to book for three or
  more cities, with airline counts from 64 routes.`],
];

const appFile = () => `# ffly

${blurb('across Europe')}

## Pages
${link('Home', '', 'what the app does, an example search, Free and ffly Pro.')}
${link('Web search', 'search', SEARCH)}
${link('Deals', DEALS_INDEX, DEALS)}
  Pages for big cities, such as ${hubUrl('BER')}; ${anyCity('BER')}.
  ${DEALS_FREE}
${link('How it works', 'how-it-works', HOW)}
${LEGAL.join('\n')}

## Languages
- The home page, web search and guides list are also in ${languageUrls}, each with /search, /deals, /how-it-works and
  /guides under it. Support, privacy, terms and the guide articles are in English.

## Guides
${link('Guides', GUIDES_INDEX, 'articles on planning a cheap trip to several cities.')}
${APP_GUIDES.map(([slug, title, summary]) => link(title, slug, summary)).join('\n')}

${FACTS}`;

// ffly.by: the Russian site at its root, linking ffly.app for every other language, the English guides and the legal pages.
async function byFile() {
  const own = await getGuides(ROOT_LANG);
  const english = await getGuides(DEFAULT_LANG);
  const hubs = list(SEEDED_CITIES.map((code) => `${cityName(code, DEFAULT_LANG)} (${hubUrl(code)})`));
  return `# ffly in Russian

${blurb('flying from Belarus, Russia and across Europe')}

This site is ffly in Russian. The other languages, the English guides, support, privacy and terms are on
https://ffly.app.

## Pages (in Russian)
${link('Home', '', 'what the app does, an example search, Free and ffly Pro.')}
${link('Web search', 'search', SEARCH)}
${link('Deals', DEALS_INDEX, DEALS)}
  Pages for ${hubs}; ${anyCity(SEEDED_CITIES[0])}.
  ${DEALS_FREE}
${link('How it works', 'how-it-works', HOW)}
${link('Guides', GUIDES_INDEX, 'articles on planning a cheap trip to several cities, in Russian, and links to the English ones.')}
${own.map((guide) => link(listingOf(guide).title, guidePageSlug(guide), listingOf(guide).description)).join('\n')}

## Other languages (on ffly.app)
- ffly is also in ${languageUrls}, each with /search, /deals, /how-it-works and /guides under it.

## Guides in English (on ffly.app)
${english.map((guide) => `- [${listingOf(guide).title}](${urlFor(guidePageSlug(guide))}).`).join('\n')}

## Support and legal (in English, on ffly.app)
${LEGAL.join('\n')}

${FACTS}`;
}

export const GET: APIRoute = async () =>
  new Response(ROOT_LANG === DEFAULT_LANG ? appFile() : await byFile(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
