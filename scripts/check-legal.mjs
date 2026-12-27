// Asserts legal and site facts in the built output (run after `astro build`). Regressions: docs/bugs/001, 002, 003.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { APP_CLAIM, stringsOf } from './copy-rules.mjs';
import { PROVIDER_CSP, readyProviders } from './sign-in.mjs';
import { VERCEL_OUTPUT, functionRoutes } from './vercel-output.mjs';

const DIST = fileURLToPath(new URL('static/', VERCEL_OUTPUT));
const source = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
// A constant's initialiser in src/app.ts, or undefined when its declaration is missing.
const appConstant = (name) => source('src/app.ts').match(new RegExp(`export const ${name}\\b[^=]*=\\s*([^;]+);`))?.[1].trim();

// The languages and localized slugs, read from the TypeScript that drives the build (src/i18n/locales.ts, src/site-pages.ts).
const LANGS = [...source('src/i18n/locales.ts').matchAll(/\{ code: '(\w+)', prefix: '(\w*)', hreflang: '([\w-]+)', tag: '([\w-]+)', og: '(\w+)', host: '([\w.-]+)'/g)]
  .map(([, code, prefix, hreflang, tag, og, host]) => ({ code, prefix, hreflang, tag, og, host }));
const LOCALIZED_SLUGS = JSON.parse(
  source('src/site-pages.ts').match(/LOCALIZED_SLUGS = (\[[^\]]*\])/)?.[1].replace(/'/g, '"') ?? '[]',
);
const X_DEFAULT = 'x-default';
const EN = LANGS[0];
const HOSTS = [...new Set(LANGS.map((l) => l.host))];
// A hub's hosts (src/app.ts DEAL_CITIES `hosts: HOSTS` or a list); any other page is on every host.
const DEAL_HOSTS = new Map(
  [...source('src/app.ts').matchAll(/\{ code: '(\w+)', seeded: \w+, hosts: (HOSTS|\[[^\]]*\]) \}/g)]
    .map(([, code, hosts]) => [`deals/${code.toLowerCase()}`, hosts === 'HOSTS' ? HOSTS : JSON.parse(hosts.replace(/'/g, '"'))]),
);
const rootLangOf = (host) => LANGS.find((l) => l.host === host);

// The edition being checked (spec 025), as src/site.ts derives it: the LANGS host of PUBLIC_SITE_URL, else ffly.app.
// ffly.app builds every language (ru as a /ru copy canonical on ffly.by); any other host only its own, at its root.
const edition = (() => {
  const origin = (process.env.PUBLIC_SITE_URL || `https://${EN.host}`).replace(/\/$/, '');
  const host = HOSTS.find((h) => h === new URL(origin).host) ?? EN.host;
  const main = host === EN.host;
  return { origin, host, main, root: rootLangOf(host), langs: main ? LANGS : LANGS.filter((l) => l.host === host) };
})();
const prefixOn = (lang, host = edition.host) => (rootLangOf(host) === lang ? '' : lang.prefix);
const pathOn = (slug, lang, host) => `/${[prefixOn(lang, host), slug].filter(Boolean).join('/')}`;
// A page in a language: its path in this build, its canonical URL on its language's host, and the link to it from here
// (a path when that host is this one, else the URL: site-pages.ts langHref).
const isCanonicalHere = (lang) => lang.host === edition.host;
const pagePath = (slug, lang) => pathOn(slug, lang, edition.host);
const fileOf = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}/index.html`);
const urlOf = (slug, lang) => `${isCanonicalHere(lang) ? edition.origin : `https://${lang.host}`}${pathOn(slug, lang, lang.host)}`;
const linkTo = (slug, lang) => (isCanonicalHere(lang) ? pagePath(slug, lang) : urlOf(slug, lang));
// site-pages.ts hasPage: a language has the page when its host does (ffly.by's own hubs have no English page).
const hostsOf = (slug) => DEAL_HOSTS.get(slug) ?? HOSTS;
const hasPage = (slug, lang) => hostsOf(slug).includes(lang.host);
const isBuiltHere = (slug, lang) => edition.langs.includes(lang) && hostsOf(slug).includes(edition.host);
// Support and the legal pages: English, at fixed URLs on ffly.app alone (spec 025).
const ENGLISH_ONLY = ['privacy', 'terms', 'support'];
const langOfFile = (file) => edition.langs.find((l) => prefixOn(l) && file.startsWith(`${prefixOn(l)}/`)) ?? edition.root;
// Carriers are named in the guides, the legal pages and live search results, never in the site's own pitch.
const CARRIERS = ['Ryanair', 'Wizz Air', 'airBaltic', 'Volotea'];

// The App Store privacy labels, read from the app's inventory when the sibling repo is checked out, else this copy of
// ios-ffly docs/compliance/data-inventory.yaml (2026-10-07). /privacy #app-store-labels must list exactly these.
const INVENTORY = new URL('../../../0E-extensions/ios-ffly/docs/compliance/data-inventory.yaml', import.meta.url);
const PINNED_LABELS = [
  { type: 'Search History', linked: true, tracking: false },
  { type: 'User ID', linked: true, tracking: false },
  { type: 'Purchase History', linked: true, tracking: false },
  { type: 'Product Interaction', linked: false, tracking: false },
  { type: 'Device ID', linked: true, tracking: true },
  { type: 'Crash Data', linked: false, tracking: false },
  { type: 'Performance Data', linked: false, tracking: false },
  { type: 'Email Address', linked: true, tracking: false },
  { type: 'Customer Support', linked: true, tracking: false },
];
function inventoryLabels(yaml) {
  const field = (block, key) => block.match(new RegExp(`^\\s+${key}:\\s*"?([^"#\\n]*?)"?\\s*(?:#.*)?$`, 'm'))?.[1];
  return yaml
    .split(/^data_categories:/m)[1]
    ?.split(/^[^\s#]/m)[0]
    .split(/^\s+- id:/m)
    .slice(1)
    .filter((block) => field(block, 'collected') === 'true')
    .map((block) => ({
      type: field(block, 'apple_category'),
      linked: field(block, 'linked_to_identity') === 'true',
      tracking: field(block, 'used_for_tracking') === 'true',
    })) ?? [];
}
const LABELS = existsSync(INVENTORY) ? inventoryLabels(readFileSync(INVENTORY, 'utf8')) : PINNED_LABELS;

const CONTACT = appConstant('CONTACT_EMAIL')?.replace(/'/g, '') ?? '';
// One GA4 stream per edition (src/app.ts GA_MEASUREMENT_IDS, owner 2026-12-07).
const gaBlock = appConstant('GA_MEASUREMENT_IDS');
const GA_IDS = new Map([...(gaBlock ?? '').matchAll(/'([\w.-]+)': '(G-[A-Z0-9]+)'/g)].map(([, host, id]) => [host, id]));
const gaId = GA_IDS.get(edition.host);
const gaOn = Boolean(gaId);
// /privacy (ffly.app only) covers both domains and vercel.json's CSP is shared, so both follow any host's stream.
const gaAnyOn = GA_IDS.size > 0;
// The booking partner's loader per host (src/app.ts AD_NETWORK): ffly.app waits for Accept, ffly.by loads it on every
// page view (owner, 2026-12-06).
const adNetworkBlock = appConstant('AD_NETWORK');
const AD_NETWORKS = new Map(
  [...(adNetworkBlock ?? '').matchAll(/'([\w.-]+)': \{ script: '([^']+)', consent: (true|false) \}/g)]
    .map(([, host, src, consent]) => [host, { src, consent: consent === 'true' }]),
);
const adNetworkSrc = AD_NETWORKS.get(edition.host)?.src;
const adNetworkHost = adNetworkSrc ? new URL(adNetworkSrc).host : undefined;
const partnerGated = AD_NETWORKS.get(edition.host)?.consent === true;
const partnerHosts = (consent) => HOSTS.filter((host) => AD_NETWORKS.get(host)?.consent === consent);
// Spec 027: partner offers (the Trip kit) per host, src/app.ts PARTNER_OFFERS.
const partnerOffersBlock = appConstant('PARTNER_OFFERS');
const offersOff = HOSTS.filter((host) => partnerOffersBlock?.includes(`'${host}': false`));
// Spec 013: the banner, Cookie settings and the consent cookie exist while anything waits for consent.
const consentOn = gaOn || partnerGated;
const adsenseClient = appConstant('ADSENSE_CLIENT');
const adsenseOff = adsenseClient === 'undefined';
// Spec 016: sign-in exists while CONTRACT_1_12 is on and at least one provider is ready (AUTH in src/app.ts).
const contract112 = appConstant('CONTRACT_1_12') === 'true';
const authConstant = appConstant('AUTH') ?? '';
const providers = readyProviders(contract112, authConstant);
const signInOn = providers.length > 0;
const sessionCookieName = authConstant.match(/cookie: '([^']+)'/)?.[1];
const appleServiceId = authConstant.match(/appleServiceId: '([^']+)'/)?.[1];

const failures = [];

function check(ok, message) {
  if (!ok) failures.push(message);
}
check(sessionCookieName !== undefined && appleServiceId !== undefined, 'src/app.ts: AUTH must declare cookie and appleServiceId');

function plainText(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

// Inlined CSS is not copy, and words like "background" are CSS properties.
const withoutCss = (html) => html.replace(/<style\b[\s\S]*?<\/style>/g, '').replace(/\sstyle="[^"]*"/g, '');

// Astro escapes ' as &#39; in {expressions} but not in set:html, so copy checks must see both as one apostrophe.
function copyText(text) {
  return text.replace(/&#0*39;|&#x0*27;|&apos;|&rsquo;|\\u0027|\u2019/gi, "'").replace(/\s+/g, ' ');
}

function readHtml(page) {
  return readFileSync(`${DIST}${page ? `${page}/` : ''}index.html`, 'utf8');
}

const mainOf = (page) => readHtml(page).match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? '';

// A missing section is itself a failure, so the "must not" checks cannot pass on an empty string.
function readPage(page) {
  const html = readHtml(page);
  const found = html.matchAll(/<section class="block" id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g);
  const sections = new Map([...found].map(([, id, body]) => [id, plainText(body)]));
  return (id) => {
    const text = sections.get(id) ?? '';
    check(text !== '', `${page}: section #${id} missing from the build`);
    return text;
  };
}

// SMIL <animateMotion> re-laid out the home page every frame, off screen too; the fly is a compositor transform animation.
for (const lang of edition.langs) {
  const home = readHtml(prefixOn(lang));
  check(!home.includes('<animateMotion'), `${lang.code} home: the map fly must not use SMIL <animateMotion>`);
  check(/@keyframes fly-route\{/.test(home), `${lang.code} home: the map fly needs its transform keyframes`);
}

const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(([, json]) => JSON.parse(json));
const ofType = (schemas, type) => schemas.filter((schema) => schema['@type'] === type);

// The English legal and support pages, and the English home's consent banner: built on ffly.app only (spec 025).
if (edition.main) {
  // Both legal pages: required sections in GDPR Art. 13, CCPA and App Store 3.1.2/5.1.1 order of business (spec 011).
  const placeholderValue = (name) => appConstant(name)?.match(/^'([^']*)'$/)?.[1];
  // An empty representative means none appointed yet: /privacy then leaves #representatives out (owner, 2026-10-07).
  const REPRESENTED = Boolean(placeholderValue('EU_REPRESENTATIVE') || placeholderValue('UK_REPRESENTATIVE'));
  const PRIVACY_IDS = [
    'who-we-are', ...(REPRESENTED ? ['representatives'] : []), 'app-store-labels', 'play-data-safety', 'not-collected', 'searches', 'app-user-id', 'ip-address',
    'purchases', 'analytics', 'crash-performance', 'attribution', 'live-activity', 'search-alerts', 'deal-alerts', 'feedback', 'on-device',
    'booking-links', 'partner-offers', 'account', 'web-search', 'website', 'legal-bases', 'sharing', 'transfers',
    'security', 'retention', 'rights', 'ccpa', 'children', 'changes', 'contact',
  ];
  const TERMS_IDS = [
    'agreement', 'service', 'not-a-travel-agent', 'prices', 'free-and-pro', 'subscriptions', 'lifetime', 'withdrawal',
    'acceptable-use', 'ip', 'availability', 'disclaimer', 'liability', 'apple', 'google-play', 'termination', 'privacy', 'changes',
    'governing-law', 'general', 'contact',
  ];
  // "Section 6" and "Section 7" are cited by the app's paywall review notes and by these pages: their numbers are fixed.
  const FIXED_TERMS_SECTIONS = [
    ['06', 'subscriptions', 'Subscription Terms (Auto-Renewable)'],
    ['07', 'lifetime', 'ffly Pro Lifetime Purchase'],
  ];

  const terms = readPage('terms');
  for (const id of TERMS_IDS) terms(id);
  const termsHtml = readHtml('terms');
  for (const [num, id, title] of FIXED_TERMS_SECTIONS) {
    check(
      new RegExp(`<section class="block" id="${id}"[^>]*>\\s*<h2[^>]*><span class="num"[^>]*>${num}</span>${title.replace(/[()]/g, '\\$&')}</h2>`).test(termsHtml),
      `Terms: Section ${Number(num)} must stay #${id} "${title}"`,
    );
  }
  const sites = `through the ffly app, ${HOSTS.join(' or ')}`;
  check(copyText(terms('acceptable-use')).includes(sites), `Terms: Acceptable Use must allow use "${sites}"`);
  check(/web search/i.test(terms('free-and-pro')), 'Terms section 5 must describe the web search');
  check(/every route in full/.test(terms('free-and-pro').split('ffly Pro:')[0]), 'Terms: app Free searches show every route in full (ios-ffly spec 016, T-023)');
  // Cached partner fares carry no checked time (ffly-api spec 532), so no page may promise one for every fare.
  check(!/when each\s+fare was last checked/.test(terms('prices')), 'Terms: must not promise a checked time for every fare');
  check(/up to a week old and show no checked time/.test(terms('prices')), 'Terms: must say cached fares may be up to a week old and show no checked time');
  check(/at no extra cost/.test(terms('not-a-travel-agent')), 'Terms: partner links must disclose the commission');
  check(/next renewal/.test(terms('subscriptions')), 'Terms: a price change must take effect at the next renewal');
  const withdrawal = terms('withdrawal');
  check(/14 days/.test(withdrawal) && /immediate|at once/.test(withdrawal) && termsHtml.includes('href="https://reportaproblem.apple.com"'), 'Terms: #withdrawal must give the EU/UK 14-day right, the immediate-access waiver and Apple\'s refund link');
  const apple = copyText(terms('apple'));
  for (const clause of ['acknowledge', 'licence', 'maintenance and support', 'warranty', 'product claims', 'intellectual property', 'legal compliance', 'third-party', 'third-party beneficiar']) {
    check(apple.toLowerCase().includes(clause), `Terms: #apple must carry the Apple EULA clause on ${clause}`);
  }
  check(/mandatory/.test(terms('liability')), 'Terms: liability needs the mandatory-law carve-out');
  // Spec 034: the Android paywall and the Play listing link this page, so Google Play's purchase terms sit beside Apple's.
  check(/Google Play account/.test(terms('subscriptions')) && /Payments &amp; subscriptions/.test(terms('subscriptions')), 'Terms: Section 6 must cover Google Play billing and where to cancel');
  check(/Google Play account/.test(terms('lifetime')), 'Terms: Section 7 must cover Google Play billing');
  check(termsHtml.includes('href="https://support.google.com/googleplay/answer/2479637"') && /Google Play/.test(withdrawal), "Terms: #withdrawal must link Google Play's refund policy");
  check(termsHtml.includes('href="https://play.google.com/about/play-terms/"') && /not Google/.test(terms('google-play')), "Terms: #google-play must link Google Play's Terms of Service");
  check(/30 days/.test(terms('changes')), 'Terms: material changes need 30 days\' notice');
  check(/consumer/.test(terms('governing-law')) && /courts/.test(terms('governing-law')), 'Terms: governing law needs the courts and the consumer carve-out');
  // Spec 013: every line holds for app 1.0 (free searches counted on the device, no accounts) and for v2 (accounts, new
  // limits, partner offers), so no limit is stated as a number.
  const LIMITS = 'Free searches and trip size are limited; the current limits are shown in the app and on the site.';
  const termsSummary = copyText(plainText(termsHtml.match(/<aside class="summary"[^>]*>([\s\S]*?)<\/aside>/)?.[1] ?? ''));
  check(termsSummary.includes(LIMITS) && copyText(terms('free-and-pro')).includes(LIMITS), 'Terms: the summary and #free-and-pro must give the limits sentence');
  check(/if you sign in with the same account/.test(terms('free-and-pro')), 'Terms: #free-and-pro must say Pro applies to the web search if you sign in with the same account');
  for (const id of ['subscriptions', 'lifetime']) check(/as shown at purchase/.test(terms(id)), `Terms: #${id} must charge the price as shown at purchase`);
  const notAgent = copyText(terms('not-a-travel-agent'));
  check(
    /hotels, eSIMs, travel insurance and airport transfers/.test(notAgent) && /ffly may earn a commission, at no extra cost to you, and that partner's terms apply/.test(notAgent),
    "Terms: #not-a-travel-agent must disclose partner offers, the commission and the partner's terms",
  );
  check(notAgent.includes("Partners don't pay for placement; routes follow the priority you choose."), 'Terms: #not-a-travel-agent must say partners never pay for placement');
  const termination = copyText(terms('termination'));
  check(/delete your account in the app's Settings/.test(termination) && termination.includes(CONTACT), 'Terms: #termination must say how to delete an account');
  const SEARCH_COUNT = /\b\d+ (?:free )?searches\b|\b\d+-search\b/i;
  const PER_DAY = /\b\d+ (?:[a-z-]+ ){0,2}(?:a|per) day\b/i;
  for (const page of ['terms', 'privacy']) {
    const counted = plainText(mainOf(page))
      .split(/(?<=[.;:])\s/)
      .filter((sentence) => SEARCH_COUNT.test(sentence) || (/search/i.test(sentence) && PER_DAY.test(sentence)));
    check(counted.length === 0, `${page}: must state no free-search count, found "${counted[0]}"`);
  }
  const general = terms('general');
  for (const [term, what] of [[/unenforceable/, 'severability'], [/transfer/, 'assignment'], [/whole agreement/, 'entire agreement'], [/not a waiver/, 'no waiver']]) {
    check(term.test(general), `Terms: #general must carry ${what}`);
  }

  const privacy = readPage('privacy');
  const privacyHtml = readHtml('privacy');
  for (const id of PRIVACY_IDS) privacy(id);
  // The App Store labels, each named in a <span class="label">, grouped as Apple groups them.
  const labelsHtml = privacyHtml.match(/<section class="block" id="app-store-labels"[^>]*>([\s\S]*?)<\/section>/)?.[1] ?? '';
  const labelGroup = (heading) =>
    [...(labelsHtml.match(new RegExp(`${heading}:</strong>([\\s\\S]*?)</li>`))?.[1] ?? '').matchAll(/<span class="label">([^<]+)<\/span>/g)]
      .map(([, type]) => type).sort();
  const want = (pick) => LABELS.filter(pick).map(({ type }) => type).sort();
  for (const [heading, pick] of [
    ['Data used to track you', (l) => l.tracking],
    ['Data linked to you', (l) => l.linked],
    ['Data not linked to you', (l) => !l.linked],
  ]) {
    const got = labelGroup(heading);
    check(JSON.stringify(got) === JSON.stringify(want(pick)), `Privacy: "${heading}" must list exactly ${want(pick).join(', ')} (app inventory), got ${got.join(', ') || 'nothing'}`);
  }
  const privacyText = copyText(plainText(privacyHtml));
  for (const [pattern, what] of [
    [/\bno tracking\b/i, '"no tracking"'],
    [/(?:don't|doesn't|do not|does not|never) track(?:s)? you/i, 'a "does not track you" claim'],
    [/(?:doesn't|does not|never) use the advertising identifier/i, 'a "does not use the advertising identifier" claim'],
    [/track you:?\s*none/i, '"Data used to track you: none"'],
    [/never used for tracking/i, '"never used for tracking"'],
  ]) check(!pattern.test(privacyText), `Privacy: must not say ${what}: the app uses the IDFA after ATT Allow`);
  const attribution = privacy('attribution');
  for (const [term, what] of [
    ['AppsFlyer', 'AppsFlyer'], ['App Tracking Transparency', 'the ATT prompt'], ['SKAdNetwork', 'SKAdNetwork'],
    ['Apple Search Ads', 'the Apple Search Ads token'], ['Ad measurement', 'the EEA/UK/CH Ad measurement switch'],
    ['Switzerland', 'the EEA, UK and Switzerland rule'], ['Tracking', 'withdrawal in iOS Settings'],
  ]) check(attribution.includes(term), `Privacy: #attribution must cover ${what}`);
  check(privacyHtml.includes('href="https://www.appsflyer.com/optout"'), 'Privacy: #attribution must link AppsFlyer\'s opt-out page');
  // Spec 033: the Android app on Google Play (android-ffly docs/compliance/data-inventory.yaml).
  check(/Google's advertising ID/.test(attribution) && /reset or delete your advertising ID/.test(attribution), "Privacy: #attribution must cover Google's advertising ID on Android and how to reset it");
  check(/Google Play/.test(privacy('purchases')) && /Payments &amp; subscriptions/.test(privacy('purchases')), 'Privacy: #purchases must say Google Play sells Pro on Android and where to cancel it');
  check(/Device or other IDs/.test(privacy('play-data-safety')), 'Privacy: #play-data-safety must list the Play Data safety types');
  check(/push token/.test(privacy('live-activity')) && /deleted with the search/.test(privacy('live-activity')), 'Privacy: #live-activity must say the push token goes with the search');
  check(/Standard Contractual Clauses/.test(privacy('transfers')) && /UK/.test(privacy('transfers')) && /Belarus/.test(privacy('transfers')), 'Privacy: transfers must name the controller\'s country and the SCCs with the UK Addendum');
  if (REPRESENTED) check(/Article 27/.test(privacy('representatives')), 'Privacy: #representatives must name the Art. 27 representatives');
  const rights = privacy('rights');
  for (const right of ['access', 'correct', 'delete', 'portable', 'object', 'restrict', 'withdraw', 'one month', 'identity', 'data protection authority', 'automated']) {
    check(rights.includes(right), `Privacy: #rights must cover "${right}"`);
  }
  const legalBases = privacy('legal-bases');
  for (const basis of ['consent', 'contract', 'legitimate interest']) check(legalBases.includes(basis), `Privacy: #legal-bases must name ${basis}`);
  check(/App Tracking Transparency|advertising identifier/.test(legalBases) && /Ad measurement/.test(legalBases), 'Privacy: #legal-bases must put the IDFA and EEA/UK/CH attribution on consent');
  const ccpa = copyText(privacy('ccpa'));
  for (const [term, what] of [[/sharing/, 'IDFA attribution as "sharing"'], [/Ask App Not to Track/, 'ATT as the opt-out'], [/Global Privacy Control/, 'GPC'], [/do not sell/i, 'no sale'], [/sensitive personal information/, 'no sensitive data'], [/categor/i, 'the categories']]) {
    check(term.test(ccpa), `Privacy: #ccpa must cover ${what}`);
  }
  check(/13/.test(privacy('children')) && /16/.test(privacy('children')), 'Privacy: children must say under 13, and under 16 in the EEA and UK');
  check(/30 days/.test(privacy('changes')), 'Privacy: material changes need 30 days\' notice');
  check(!/\b\d+ days?\b/.test(copyText(privacy('feedback')).replace(/up to \d+ days and is sent once/, '')), 'Privacy: feedback has no retention job, so #feedback states no day count but the offline queue');
  check(!/your installation identifier\.?<\/li>/.test(privacyHtml.match(/id="feedback"[\s\S]*?<\/section>/)?.[0] ?? ''), 'Privacy: feedback carries its own random id, never the installation identifier');
  check(/nothing that identifies you/.test(privacy('searches')), 'Privacy: fare sources must be said to get nothing that identifies you');
  check(!/not linked to your identity/.test(privacy('searches')), 'Privacy: trip searches must not be called unlinked');
  check(/same for every ffly user/.test(privacy('booking-links')), 'Privacy: the partner identifier must be said to be ffly-wide');
  check(/ffly may earn a commission/.test(privacy('partner-offers')), 'Privacy: #partner-offers must disclose the commission');
  const account = copyText(privacy('account'));
  for (const term of ['Apple', 'Google', 'private relay', "delete it in the app's Settings", CONTACT]) {
    check(account.includes(term), `Privacy: #account must name ${term}`);
  }
  // Spec 016: the app signs in with Apple and Google; the website's sentence names the providers it offers once it does.
  const webSignIn = account.match(/On this website, (.+?) sign-in tools load/)?.[1] ?? '';
  check(webSignIn !== '', "Privacy: #account must say when the website's sign-in tools load");
  if (signInOn) {
    for (const [provider, name] of [['apple', 'Apple'], ['google', 'Google']]) {
      check(webSignIn.includes(name) === providers.includes(provider), `Privacy: #account must name ${name}'s sign-in on this website exactly while it is ready`);
    }
  }
  for (const id of ['app-user-id', 'ip-address', 'on-device', 'retention']) {
    check(/per device \(your installation\), per account if you sign in, or per IP address/.test(privacy(id)), `Privacy: #${id} must say how free searches and fair use are counted`);
  }
  // Spec 003: the web search remembers places in functional cookies, never dates; notifications only on request.
  const website = privacy('website');
  check(/cookies never remember your travel dates/.test(website), 'Privacy: #website must cover the search cookies and say they never keep dates');
  // Spec 015: saved routes, history, passports and ratings stay in the browser; a rating reaches analytics only after Accept.
  check(
    /Routes you save, your recent searches and the passports you set stay in your browser's storage and are never\s+sent to us/.test(website),
    'Privacy: #website must say saved routes, history and passports stay in the browser and are never sent',
  );
  check(/counted in our visit measurement, without the trip it rates/.test(website) === gaAnyOn, 'Privacy: #website must say a rating reaches analytics only after Accept, exactly while a host has a GA_MEASUREMENT_IDS stream');
  check(/pick a language/.test(website), 'Privacy: #website must say the language choice is remembered (spec 012)');
  check(/deals page also keeps the cities you last looked at in your browser's storage/.test(copyText(website)), 'Privacy: #website must say the deals page remembers its cities in the browser');
  // The consent cookie exists only while the banner does.
  const consentCookie = appConstant('CONSENT')?.match(/cookie: '([^']+)'/)?.[1];
  const siteCookies = [...source('src/app.ts').matchAll(/cookie: '([^']+)'/g)].map(([, name]) => name)
    .filter((name) => (name !== consentCookie || consentOn) && (name !== sessionCookieName || signInOn));
  check(website.includes(sessionCookieName) === signInOn, `Privacy: #website must name ${sessionCookieName} exactly while sign-in is on`);
  for (const cookie of siteCookies) {
    check(website.includes(cookie), `Privacy: #website must name the cookie ${cookie}`);
  }
  for (const [host, id] of GA_IDS) {
    check(website.includes(`_ga_${id.replace(/^G-/, '')}`), `Privacy: #website must name ${host}'s analytics cookie _ga_${id.replace(/^G-/, '')}`);
  }
  const webSearch = privacy('web-search');
  check(/Notify me/.test(webSearch) && /notification/.test(webSearch), 'Privacy: #web-search must cover notifications');
  check(/booking partner/.test(webSearch) && /at no extra cost/.test(webSearch), 'Privacy: #web-search must cover partner booking links');
  check(/at no extra cost/.test(privacy('booking-links')), 'Privacy: partner links must disclose the commission');
  // Spec 005: a web search's result is kept, unlinked, so its shared link opens with it until the trip starts.
  const sharedSearch = /without anything that identifies you[^.]*link[^.]*until the trip's first day/;
  check(sharedSearch.test(copyText(webSearch)), "Privacy: #web-search must say shared web searches are stored without anything that identifies you, until the trip's first day");
  const retention = copyText(privacy('retention'));
  // Spec 019: a followed search and the device's push token outlive the 24 hours every other app search keeps to.
  const alerts = copyText(privacy('search-alerts'));
  check(
    /push token/.test(alerts) && /delete it 30 days later/.test(alerts) && /Apple's push notification service/.test(alerts) && /stop following it in ffly's Settings/.test(alerts) && alerts.includes(CONTACT),
    'Privacy: #search-alerts must cover the push token, its 30-day deletion (1B-bots bug 437), Apple, how to stop and how to ask for the token to go',
  );
  check(/until you stop following it/.test(retention), 'Privacy: #retention must say how long a followed search stays');
  // Spec 030: deal alerts and alert emails (ffly-api specs 658, 662, 675) say what is kept, the confirmed address only, and how to stop.
  const dealAlerts = copyText(privacy('deal-alerts'));
  check(
    /confirmation link/.test(dealAlerts) && /turns emails off/.test(dealAlerts) && /Settings &rarr; Notifications|Settings → Notifications/.test(dealAlerts) && /quiet hours/.test(dealAlerts),
    'Privacy: #deal-alerts must cover the saved filters and quiet hours, the confirmation link, the unsubscribe link and Settings → Notifications',
  );
  check(/Deal alerts[^.]*kept until you delete/.test(retention), 'Privacy: #retention must say how long deal alerts stay');
  check(/search alerts/.test(copyText(privacy('legal-bases'))) && /search alerts/.test(copyText(privacy('sharing'))), 'Privacy: #legal-bases and #sharing must cover search alerts');
  check(
    /in the app are deleted within \d+ hours/.test(retention) && /until the trip's first day/.test(retention),
    "Privacy: #retention must keep app searches to 24 hours and web search results until the trip's first day",
  );

  // Both legal pages show when they take effect, the same date as "Last updated" (src/site-pages.ts lastmod).
  for (const page of ['privacy', 'terms']) {
    const [, effective, updated] = readHtml(page).match(/Effective: ([^<·]+?) · Last updated: ([^<]+?)</) ?? [];
    check(effective !== undefined && effective === updated, `${page}: must show "Effective: {date} · Last updated: {date}", both the lastmod`);
  }

  // Operator details the owner must supply (spec 011). Until each is filled, the pages are not fit to publish.
  const OPERATOR_PLACEHOLDERS = ['EU_REPRESENTATIVE', 'UK_REPRESENTATIVE', 'GOVERNING_LAW'];
  const OPTIONAL = new Set(['EU_REPRESENTATIVE', 'UK_REPRESENTATIVE']);
  const unfilled = OPERATOR_PLACEHOLDERS.filter((name) => {
    const v = placeholderValue(name);
    return v === undefined || v === 'REPLACE_ME' || (v === '' && !OPTIONAL.has(name));
  });
  check(unfilled.length === 0, `src/app.ts: fill ${unfilled.join(', ')} (still REPLACE_ME): the legal pages cannot be published without them`);
  for (const [name, page, id] of [
    ['EU_REPRESENTATIVE', 'privacy', 'representatives'], ['UK_REPRESENTATIVE', 'privacy', 'representatives'],
    ['GOVERNING_LAW', 'terms', 'governing-law'],
  ]) {
    const value = placeholderValue(name);
    if (value === '' && OPTIONAL.has(name)) continue;
    check(value !== undefined && (page === 'privacy' ? privacy : terms)(id).includes(value), `${page}: #${id} must show ${name} from src/app.ts`);
  }

  // Owner, 2026-10-08: no page shows a postal address or a phone number; the legal pages offer the address on request.
  for (const [page, id] of [['privacy', 'who-we-are'], ['privacy', 'contact'], ['terms', 'apple'], ['terms', 'contact']]) {
    check(/postal address on request/.test((page === 'privacy' ? privacy : terms)(id)), `${page}: #${id} must offer the postal address on request`);
  }

  // Owner, 2026-10-07: the operator is a person; OverX is named only by the footer credit and the contact address.
  for (const page of ['privacy', 'terms', 'support']) {
    const main = mainOf(page);
    check(main !== '' && !/overx/i.test(main.replaceAll(CONTACT, '')), `${page}: must not mention OverX (the contact address aside)`);
  }
  // App Free is full since ios-ffly spec 016: nothing may call its routes hidden or blurred.
  for (const page of ['privacy', 'terms', 'support', '']) {
    check(!/partially hidden|blurred|blurs|hidden results/i.test(plainText(withoutCss(readHtml(page)))), `${page || 'home'}: app Free shows every route in full, never "hidden" or "blurred"`);
  }

  const feedbackNum = readHtml('privacy').match(/id="feedback"[^>]*>\s*<h2[^>]*><span class="num"[^>]*>0*(\d+)</)?.[1];
  check(
    feedbackNum !== undefined && readHtml('support').includes(`href="/privacy#feedback">Section ${feedbackNum} `),
    'Support: the delete-my-data answer must link the privacy feedback section by its number',
  );

  const answers = ofType(jsonLd(readHtml('support')), 'FAQPage')
    .flatMap((faq) => faq.mainEntity.map((q) => q.acceptedAnswer.text));
  check(answers.length > 0, 'Support: FAQPage JSON-LD missing');
  for (const text of answers) {
    check(!/\s\s|\n|^\s|\s$/.test(text), `Support: FAQ JSON-LD answer keeps source whitespace: ${text.slice(0, 60)}`);
  }

  check(/shows no ads/.test(website) === adsenseOff, 'Privacy: #website must say "shows no ads" exactly while ADSENSE_CLIENT is unset');
  // Per domain (spec 025): on consent where AD_NETWORK says so, on every visit elsewhere.
  const [gatedOn, alwaysOn] = [partnerHosts(true), partnerHosts(false)].map((hosts) => hosts.join(' and '));
  check(
    AD_NETWORKS.size > 0
      ? (!gatedOn || copyText(website).includes(`On ${gatedOn}, this website loads our flight booking partner's script only if you choose Accept`)) &&
          (!alwaysOn || copyText(website).includes(`On ${alwaysOn}, this website loads our flight booking partner's script on every visit`))
      : !/booking partner/.test(website),
    "Privacy: #website must say, per domain, whether the booking partner's script loads only after Accept or on every visit, as AD_NETWORK sets",
  );
  check(
    copyText(legalBases).includes(`booking partner's script on ${gatedOn} only with your consent`) === Boolean(gatedOn) &&
      copyText(legalBases).includes(`booking partner's script on ${alwaysOn}, which helps fund ffly`) === Boolean(alwaysOn) &&
      (legalBases.match(/booking partner/g) ?? []).length === Number(Boolean(gatedOn)) + Number(Boolean(alwaysOn)),
    "Privacy: #legal-bases must put the booking partner's script on consent where it waits for Accept, and on legitimate interests where it loads on every visit",
  );
  const gpc = ccpa.match(/This website honours the Global Privacy Control signal[^.]*\./)?.[0];
  check(gpc !== undefined && !/except|does not stop/.test(gpc), 'Privacy: #ccpa must honour the Global Privacy Control signal with no exception');

  // Consent is specific (spec 013): the banner names each purpose that waits for it, and no other.
  const homeBanner = readHtml('').match(/<div id="consent"[\s\S]*?<\/p>/)?.[0] ?? '';
  check(
    /measure visits/.test(homeBanner) === gaOn && /flight booking partner/.test(homeBanner) === partnerGated,
    'Home: the consent banner must name analytics exactly while GA_MEASUREMENT_ID is set, and the partner script exactly while it waits for consent',
  );
  check(
    (/Google Analytics/.test(website) && /measure visits to this website only with your consent/.test(legalBases)) === gaAnyOn,
    'Privacy: #website must cover analytics, and #legal-bases its consent, exactly while a host has a GA_MEASUREMENT_IDS stream',
  );
  check(
    (/Cookie settings/.test(website) && /withdraw your consent/.test(website) && /Global Privacy Control/.test(website)) === consentOn,
    'Privacy: #website must cover the banner, Global Privacy Control and Cookie settings exactly while anything waits for consent',
  );
  check(/runs no analytics/.test(website) !== gaAnyOn, 'Privacy: #website must say "runs no analytics" exactly while no host has a GA_MEASUREMENT_IDS stream');

  // Each named processor comes with its role and a link to its own privacy policy.
  const PROCESSOR_POLICIES = {
    Apple: 'https://www.apple.com/legal/privacy/',
    RevenueCat: 'https://www.revenuecat.com/privacy/',
    AppsFlyer: 'https://www.appsflyer.com/legal/privacy-policy/',
    Google: 'https://policies.google.com/privacy',
  };
  const sharing = privacy('sharing');
  for (const [name, policy] of Object.entries(PROCESSOR_POLICIES)) {
    check(sharing.includes(name) && /<section class="block" id="sharing"[\s\S]*?<\/section>/.exec(privacyHtml)?.[0].includes(`href="${policy}"`), `Privacy: #sharing must name ${name} with its policy ${policy}`);
  }
}

// Guides: FAQPage and HowTo are parsed from the markdown (src/guide-markdown.ts), so a heading edit can drop them.
const GUIDE_FAQ_QUESTIONS = 5;
const HOWTO_GUIDES = ['cheapest-order-to-visit-cities', 'open-jaw-flights-europe'];
const subdirs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const sitemap = readFileSync(`${DIST}sitemap.xml`, 'utf8');
// Where a guide is canonical, the sitemap carries it and its date.
function checkGuideDate(page, schemas) {
  const lastmod = sitemap.match(new RegExp(`/${page}</loc>\\s*<lastmod>([^<]+)<`))?.[1];
  check(lastmod !== undefined && ofType(schemas, 'Article')[0]?.dateModified === lastmod, `${page}: Article dateModified must equal its SITE_PAGES lastmod`);
}
const checkGuideListed = (page, index) => check(readHtml(index).includes(`href="/${page}"`), `/${index} must list ${page}`);
const isFile = (path) => existsSync(path) && statSync(path).isFile();
// A guide's hero: its LCP element, so the two widths most devices fetch have a hard byte budget.
const HERO_BUDGET = { avif: { 800: 40_000, 1600: 80_000 }, webp: { 800: 60_000, 1600: 120_000 } };
const HERO_ALT_MAX = 125;
const heroAlts = new Set();
function checkHero(page, html, stem) {
  const base = `img/guides/${stem}`;
  check(isFile(`${DIST}${base}-og.jpg`) && new RegExp(`<meta property="og:image" content="[^"]*/${base}-og\\.jpg">`).test(html), `${page}: og:image must be its own hero`);
  check(ofType(jsonLd(html), 'Article')[0]?.image?.endsWith(`/${base}-og.jpg`), `${page}: the Article image must be its own hero`);
  check(html.includes('<link rel="preload" as="image" type="image/avif"'), `${page}: the hero must be preloaded`);
  const img = html.match(/<img\b[^>]*class="hero[^>]*>/)?.[0] ?? '';
  const alt = img.match(/\balt="([^"]*)"/)?.[1] ?? '';
  check(!/loading=/.test(img) && /fetchpriority="high"/.test(img), `${page}: the hero must load eagerly with fetchpriority=high`);
  check(alt.length > 0 && alt.length <= HERO_ALT_MAX && !heroAlts.has(alt) && !html.includes(`<title>${alt}`), `${page}: hero alt must be set, under ${HERO_ALT_MAX} characters, unique and not the title`);
  heroAlts.add(alt);
  for (const [ext, widths] of Object.entries(HERO_BUDGET)) {
    for (const [width, bytes] of Object.entries(widths)) {
      const file = `${DIST}${base}-${width}.${ext}`;
      check(isFile(file) && statSync(file).size <= bytes, `${base}-${width}.${ext}: missing or over ${bytes} bytes`);
    }
  }
}
const resolves = (path) => isFile(`${DIST}${path}`) || isFile(`${DIST}${path}/index.html`);
// The English guides are built on ffly.app only: ffly.by links them there.
if (edition.main) {
  const guideNames = subdirs(`${DIST}guides`);
  check(guideNames.length > 0, 'Guides: no guide pages in the build');
  for (const name of HOWTO_GUIDES) check(guideNames.includes(name), `Guides: ${name} missing from the build`);
  for (const name of guideNames) {
    const page = `guides/${name}`;
    const html = readHtml(page);
    const schemas = jsonLd(html);
    const faq = ofType(schemas, 'FAQPage');
    check(faq.length === 1 && faq[0].mainEntity.length === GUIDE_FAQ_QUESTIONS, `${page}: FAQPage must have ${GUIDE_FAQ_QUESTIONS} questions`);
    check((ofType(schemas, 'HowTo').length === 1) === HOWTO_GUIDES.includes(name), `${page}: HowTo only on ${HOWTO_GUIDES.join(', ')}`);
    checkGuideDate(page, schemas);
    checkGuideListed(page, 'guides');
    checkHero(page, html, `en-${name}`);
  }
}

const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
function headersFor(source) {
  const rule = vercel.headers?.find((h) => h.source === source);
  return Object.fromEntries(rule?.headers.map((h) => [h.key, h.value]) ?? []);
}
const siteHeaders = headersFor('/(.*)');
const csp = siteHeaders['Content-Security-Policy'] ?? '';
check(/default-src 'self'/.test(csp) && /frame-ancestors 'none'/.test(csp), 'vercel.json: CSP missing or incomplete');
check(siteHeaders['X-Content-Type-Options'] === 'nosniff', 'vercel.json: X-Content-Type-Options nosniff missing');
check(siteHeaders['Referrer-Policy'] === 'strict-origin-when-cross-origin', 'vercel.json: Referrer-Policy missing');
// Every vercel.json source here is a regex of groups and literals (no :params), so it can be matched as one.
check(vercel.headers.every((h) => !h.source.includes(':')), 'vercel.json: a :param source breaks servedHeader');
function servedHeader(path, key) {
  const rules = vercel.headers.filter((h) => new RegExp(`^${h.source}$`).test(path));
  return rules.flatMap((h) => h.headers).findLast((h) => h.key === key)?.value;
}
// Every other edition sends the English-only pages to ffly.app for good; ffly.app redirects none, and no /ru redirect
// exists until the owner winds ffly.app's Russian off (spec 025).
const ENGLISH_ONLY_SOURCE = `/:page(${ENGLISH_ONLY.join('|')})`;
for (const host of HOSTS.filter((h) => h !== EN.host)) {
  const rule = vercel.redirects?.find((r) => r.has?.some((h) => h.type === 'host' && h.value === host));
  check(
    rule?.source === ENGLISH_ONLY_SOURCE && rule.destination === `https://${EN.host}/:page` && rule.permanent === true,
    `vercel.json: ${host} must redirect ${ENGLISH_ONLY_SOURCE} to https://${EN.host}/:page, permanent`,
  );
}
// One character after the domain: the address on a deal picture, the same on both hosts (tests/short-links.test.ts).
const isShortLink = (r) => /^\/[a-z0-9]$/.test(r.source) && r.permanent === false;
check(
  (vercel.redirects ?? []).filter((r) => !isShortLink(r)).every((r) => r.has?.some((h) => h.type === 'host' && h.value !== EN.host) && !r.source.startsWith('/ru')),
  `vercel.json: every redirect but the one-character links must be gated to a host other than ${EN.host}, and none may move /ru`,
);
const IMMUTABLE = 'public, max-age=31536000, immutable';
const WEEK = 'public, max-age=604800';
check(servedHeader('/_astro/page.js', 'Cache-Control') === IMMUTABLE, 'vercel.json: /_astro/ must be cached immutable');
const fonts = readdirSync(`${DIST}fonts`);
check(fonts.length > 0, 'Build: no fonts in dist/fonts');
for (const font of fonts) check(servedHeader(`/fonts/${font}`, 'Cache-Control') === IMMUTABLE, `vercel.json: /fonts/${font} must be cached immutable`);
for (const image of readdirSync(DIST).filter((f) => /\.(png|jpg|webp|ico)$/.test(f))) {
  check(servedHeader(`/${image}`, 'Cache-Control') === WEEK, `vercel.json: /${image} must be cached for a week`);
}
// Sent alert emails link these for good (spec 029): never removed or renamed, and cached immutable, so a new image
// needs a new name.
const EMAIL_IMAGES = ['fly-letter.png', 'fly-tag.png', 'fly-dive.png', 'fly-cruise.png', 'icon.png'];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const emailImages = readdirSync(`${DIST}email`);
for (const name of EMAIL_IMAGES) check(emailImages.includes(name), `Build: dist/email/${name} is linked by sent alert emails and must stay`);
for (const image of emailImages) {
  const file = `${DIST}email/${image}`;
  check(image.endsWith('.png') && isFile(file) && readFileSync(file).subarray(0, 8).equals(PNG_SIGNATURE), `dist/email/${image}: must be a PNG`);
  check(servedHeader(`/email/${image}`, 'Cache-Control') === IMMUTABLE, `vercel.json: /email/${image} must be cached immutable`);
}
check(!sitemap.includes('/email/'), 'sitemap.xml: the alert email images are not pages');
check(servedHeader('/places.json', 'Cache-Control') === IMMUTABLE, 'vercel.json: /places.json must be cached immutable');
// The page asks for /places.json?v={web-meta places_version}: a file under another version would be cached for good.
const staticPlacesVersion = JSON.parse(readFileSync(`${DIST}places.json`, 'utf8')).version;
check(
  Boolean(staticPlacesVersion) && staticPlacesVersion === JSON.parse(source('src/data/web-meta.json')).places_version,
  'places.json: its version must be web-meta.json places_version (run npm run places)',
);
check(servedHeader('/', 'Cache-Control') === undefined, 'vercel.json: pages must keep the default revalidating cache');

// Speculation rules (header-delivered, so the CSP needs no inline script): prefetch only, never prerender.
const SPECULATION_URL = '/speculation-rules.json';
check(siteHeaders['Speculation-Rules'] === `"${SPECULATION_URL}"`, 'vercel.json: Speculation-Rules header missing');
check(servedHeader(SPECULATION_URL, 'Content-Type') === 'application/speculationrules+json', `vercel.json: ${SPECULATION_URL} needs its MIME type`);
let speculation = {};
try {
  speculation = JSON.parse(readFileSync(`${DIST}${SPECULATION_URL.slice(1)}`, 'utf8'));
} catch (error) {
  check(false, `${SPECULATION_URL}: ${error.message}`);
}
check(!('prerender' in speculation), `${SPECULATION_URL}: prefetch only, never prerender`);
const prefetch = speculation.prefetch ?? [];
check(prefetch.length > 0 && prefetch.every((rule) => rule.eagerness === 'moderate'), `${SPECULATION_URL}: prefetch rules must be moderate`);
// `/*\?*` would match every URL, a query-less one too (its search part `*` matches ""), and so exclude every link.
const SPECULATION_EXCLUDES = ['/_astro/*', '/*.webmanifest', '/*.json', '/*.xml', '/*.txt', '/*\\?(.+)'];
for (const rule of prefetch) {
  const excluded = new Set((rule.where?.and ?? []).map((condition) => condition.not?.href_matches));
  for (const pattern of SPECULATION_EXCLUDES) check(excluded.has(pattern), `${SPECULATION_URL}: must exclude ${pattern}`);
}

// The CSP has no 'unsafe-inline' for scripts: every executable script must load from a file.
const htmlPages = readdirSync(DIST, { recursive: true })
  .filter((f) => f.endsWith('.html'))
  .map((file) => [file, readFileSync(`${DIST}${file}`, 'utf8')]);
for (const [file, html] of htmlPages) {
  for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) {
    check(/\ssrc=|type="application\/ld\+json"/.test(tag), `${file}: inline ${tag} is blocked by the CSP`);
  }
  check(!/<[a-z][^>]*\son[a-z]+=/i.test(html), `${file}: inline event handlers are blocked by the CSP`);
  for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/g)) {
    check(href === '/' || (!href.endsWith('/') && resolves(href.slice(1))), `${file}: link ${href} does not resolve`);
  }
  check(!/"(?:offers|aggregateRating)"/.test(JSON.stringify(jsonLd(html))), `${file}: JSON-LD must carry no offers or aggregateRating`);
}

// The pages that call the API (the search widget, the deals board) open its connection with the HTML; no other page does.
const apiHost = source('src/app.ts').match(/apiHost: '([^']+)'/)?.[1];
check(apiHost !== undefined, 'src/app.ts: no SERVICE.apiHost');
const preconnect = `<link rel="preconnect" href="https://${apiHost}" crossorigin>`;
const searchPages = new Set(edition.langs.flatMap((lang) => ['', 'search'].map((page) => fileOf(pagePath(page, lang)))));
const isDealsPage = (file) => /^(?:[a-z]{2}\/)?deals\/(?:[a-z]{3}\/|to\/[a-z-]+\/)?index\.html$/.test(file);
for (const [file, html] of htmlPages) {
  const want = searchPages.has(file) || isDealsPage(file);
  check(html.includes(preconnect) === want, `${file}: ${want ? 'must' : 'must not'} preconnect to the API`);
}
// Spec 021: a fare exists only in what the deals script draws from the API, and no deals page carries a figure in a
// currency. The price history card is prerendered empty and hidden on each city page (a deal opens its route's card
// under it) and on each page with the search widget (spec 024: a flight in the results opens its route's card); no
// other page has one.
const FARE_FIGURE = /(?:[€$£]|\bEUR)\s?\d|\d\s?(?:[€$£]|EUR\b)/;
for (const [file, html] of htmlPages.filter(([page]) => isDealsPage(page))) {
  const main = copyText(withoutCss(html.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? ''));
  check(!FARE_FIGURE.test(main), `${file}: no fare in prerendered copy ("${main.match(FARE_FIGURE)?.[0]}")`);
}
for (const [file, html] of htmlPages) {
  const card = html.match(/<figure class="history[\s"][^>]*>/)?.[0];
  const cityPage = /deals\/[a-z]{3}\/index\.html$/.test(file);
  const wanted = cityPage || searchPages.has(file);
  check(wanted === Boolean(card), `${file}: ${wanted ? 'needs' : 'must not have'} the price history card`);
  if (!card) continue;
  check(/\shidden[\s>=]/.test(card), `${file}: the price history card must be prerendered hidden`);
}

// Astro's compiler re-opens a formatting element (<a>, <b>, <em>...) holding an {expression} child inside a <template>:
// the empty copy lands after the template's last element or after </template>, where it once wrapped the footer (bug 011).
const FORMATTING = '(?:a|b|code|em|i|s|small|strong|u)';
const STRAY_FORMATTING = new RegExp(`<\\/template>\\s*<${FORMATTING}\\b|<\\/[a-z]+>\\s*<(${FORMATTING})\\b[^>]*>\\s*<\\/\\1>\\s*<\\/template>`);
for (const [file, html] of htmlPages) {
  check(!STRAY_FORMATTING.test(html), `${file}: a stray "${html.match(STRAY_FORMATTING)?.[0]}" at a </template> (give the element its text by set:text)`);
}

for (const [file, html] of htmlPages) {
  for (const [, font] of html.matchAll(/url\("?\/fonts\/([^")]+)/g)) check(fonts.includes(font), `${file}: @font-face names /fonts/${font}, which is not in the build`);
}

function cspAgrees(hosts, on, constant) {
  for (const [directive, list] of Object.entries(hosts)) {
    const sources = csp.match(new RegExp(`${directive} ([^;]*)`))?.[1].split(' ') ?? [];
    for (const host of list) {
      check(
        sources.includes(`https://${host}`) === on,
        `vercel.json: CSP ${directive} must ${on ? 'allow' : 'not allow'} ${host} while ${constant} is ${on ? 'set' : 'unset'}`,
      );
    }
  }
}

// Ads (spec 003): no consent or ad script while ADSENSE_CLIENT is unset, and AdSense never before the consent message.
check(adsenseClient !== undefined, 'src/app.ts: the ADSENSE_CLIENT declaration was not found, so the ads checks cannot run');
check(adNetworkBlock !== undefined, 'src/app.ts: the AD_NETWORK declaration was not found, so the ads checks cannot run');
check(partnerOffersBlock !== undefined, 'src/app.ts: the PARTNER_OFFERS declaration was not found, so the partner offers checks cannot run');
const AD_SCRIPT = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const CONSENT_SCRIPT = 'fundingchoicesmessages.google.com/i/';
for (const [file, html] of htmlPages) {
  // The partner script loads only from the consent module (after Accept on ffly.app, founder 2026-10-15), never from the page.
  if (adNetworkSrc) check(!html.includes(adNetworkHost), `${file}: the AD_NETWORK_SCRIPT host must not appear in the page`);
  if (offersOff.includes(edition.host)) {
    check(!/id="(?:progress-kit|kit-[\w-]*template)"/.test(html), `${file}: ${edition.host} shows no partner offers (PARTNER_OFFERS), so no page may carry the Trip kit`);
  }
  if (adsenseOff) {
    check(!/googlesyndication|fundingchoicesmessages|adsbygoogle/.test(html), `${file}: an ad or consent script loads while ADSENSE_CLIENT is unset`);
  } else {
    const ad = html.indexOf(AD_SCRIPT);
    const consent = html.indexOf(CONSENT_SCRIPT);
    check(ad < 0 || (consent >= 0 && consent < ad), `${file}: the consent message must load before AdSense`);
  }
}
// The CSP opens to the ad and consent hosts in the same change that sets ADSENSE_CLIENT, never before.
const AD_CSP = {
  'script-src': ['pagead2.googlesyndication.com', 'fundingchoicesmessages.google.com', 'tpc.googlesyndication.com', 'partner.googleadservices.com', 'www.googletagservices.com', 'ep2.adtrafficquality.google'],
  'connect-src': ['pagead2.googlesyndication.com', 'fundingchoicesmessages.google.com', 'ep1.adtrafficquality.google'],
  'frame-src': ['googleads.g.doubleclick.net', 'tpc.googlesyndication.com', 'fundingchoicesmessages.google.com', 'www.google.com', 'ep2.adtrafficquality.google'],
  'img-src': ['pagead2.googlesyndication.com', 'tpc.googlesyndication.com', 'googleads.g.doubleclick.net', 'www.google.com', 'fundingchoicesmessages.google.com'],
};
cspAgrees(AD_CSP, !adsenseOff, 'ADSENSE_CLIENT');
if (adNetworkSrc) cspAgrees({ 'script-src': [adNetworkHost] }, true, 'AD_NETWORK');

// Analytics (spec 004): gtag.js only ever loads from the bundled consent module after Accept, never from page HTML.
check(gaBlock !== undefined, 'src/app.ts: the GA_MEASUREMENT_IDS declaration was not found, so the analytics checks cannot run');
const GA_CSP = {
  'script-src': ['www.googletagmanager.com'],
  'connect-src': ['*.google-analytics.com', '*.analytics.google.com', '*.googletagmanager.com'],
  'img-src': ['*.google-analytics.com', '*.googletagmanager.com'],
};
cspAgrees(GA_CSP, gaAnyOn, 'a GA_MEASUREMENT_IDS stream');
// Sign in with Apple and Google Identity Services (specs 014, 016): each provider's hosts open in the change that makes it
// ready, and only its own.
for (const [provider, hosts] of Object.entries(PROVIDER_CSP)) {
  cspAgrees(hosts, providers.includes(provider), `the ${provider} sign-in (AUTH with CONTRACT_1_12)`);
  if (providers.includes(provider)) continue;
  for (const [file, html] of htmlPages) {
    check(!hosts['script-src'].some((host) => html.includes(host)), `${file}: names the ${provider} sign-in script, which ${edition.host} does not offer`);
  }
}
// Hybrid output (spec 014): every page is prerendered; the function serves the sign-in routes, the campaign redirect
// /go/<code> (in-video app ads, founder 2026-11-27), the email link pages /e/<action> (spec 031) and Astro's inert /_image.
let vercelConfig = { routes: [] };
try {
  vercelConfig = JSON.parse(readFileSync(new URL('config.json', VERCEL_OUTPUT), 'utf8'));
} catch (error) {
  check(false, `.vercel/output/config.json: ${error.message}`);
}
const functionSources = functionRoutes(vercelConfig).map((route) => route.src);
const SERVER_PATHS = ['/api/auth/apple', '/api/auth/google', '/api/auth/token', '/api/auth/session', '/go/ex-ru-E31', '/e/confirm', '/p', '/_image'];
check(
  functionSources.length === SERVER_PATHS.length && SERVER_PATHS.every((path) => functionSources.some((src) => new RegExp(src).test(path))),
  `Build: the function must serve exactly ${SERVER_PATHS.join(', ')}, found ${functionSources.join(', ')}`,
);
for (const [file, html] of htmlPages) {
  check(!/googletagmanager|gtag\(/.test(html), `${file}: Google Analytics must load only from the consent module, never from the page`);
  const [banner = '', inner = ''] = html.match(/<div id="consent"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/) ?? [];
  if (!consentOn) {
    check(!banner && !html.includes('data-consent-open'), `${file}: no consent banner or Cookie settings while nothing waits for consent`);
    continue;
  }
  check(/^<div[^>]*\brole="region"[^>]*\shidden\b/.test(banner), `${file}: the consent banner must be a region, hidden until the script shows it`);
  check(
    inner.includes('data-consent="granted"') && inner.includes('data-consent="denied"'),
    `${file}: the consent banner needs both an accept and a reject button`,
  );
  const privacyLink = `${linkTo('privacy', EN)}#website`;
  check(inner.includes(`href="${privacyLink}"`), `${file}: the consent banner must link ${privacyLink}`);
  if (html.includes('<footer')) check(html.includes('data-consent-open'), `${file}: the footer must carry Cookie settings`);
}

// Every localized page: canonical on its language's host, html lang, and one reciprocal hreflang cluster shared with the
// sitemap. Both hosts render the same cluster, each language at its canonical URL; only a page canonical here carries it.
const langRows = source('src/i18n/locales.ts').match(/\{ code: '/g)?.length ?? 0;
check(LANGS.length > 1 && LANGS.length === langRows && LANGS[0].prefix === '', 'src/i18n/locales.ts: every LANGS row must parse, English first at the root');
for (const field of ['code', 'prefix', 'hreflang', 'tag', 'og']) {
  const values = LANGS.map((lang) => lang[field].toLowerCase());
  check(new Set(values).size === values.length, `src/i18n/locales.ts: two LANGS rows share a ${field}`);
}
// Prefixes are unique per host: ffly.by renders ru at '', and never builds en.
for (const host of HOSTS) {
  const prefixes = (host === EN.host ? LANGS : LANGS.filter((l) => l.host === host)).map((l) => prefixOn(l, host));
  check(new Set(prefixes).size === prefixes.length, `src/i18n/locales.ts: two languages share a URL prefix on ${host}`);
}
check(DEAL_HOSTS.size > 0, 'src/app.ts: DEAL_CITIES rows with hosts not found');
check(LOCALIZED_SLUGS.length > 0, 'src/site-pages.ts: LOCALIZED_SLUGS not found');
const canonicalOf = (html) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const headAlternates = (html) =>
  [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(([, hreflang, href]) => `${hreflang} ${href}`);
const ogAlternatesOf = (html) => [...html.matchAll(/<meta property="og:locale:alternate" content="([^"]+)">/g)].map(([, og]) => og).sort();
check(canonicalOf(readHtml('')) === `${edition.origin}/`, `Home: must be canonical at ${edition.origin}/`);
const sitemapAlternates = new Map(
  [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(([, loc, body]) => [
    loc,
    [...body.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map(([, hreflang, href]) => `${hreflang} ${href}`),
  ]),
);
for (const loc of sitemapAlternates.keys()) check(loc.startsWith(`${edition.origin}/`), `sitemap.xml: ${loc} is not on ${edition.origin}`);
const localizedFiles = new Map();
// A language's guides hub is indexed only once the language has a guide of its own (site-pages.ts isIndexed), on
// whichever host: read from the sources, since ffly.by's build holds no other language's guides.
const guidesSource = (lang) => new URL(`../src/content/guides/${lang.code}/`, import.meta.url);
const hasGuides = (lang) => existsSync(guidesSource(lang)) && readdirSync(guidesSource(lang)).some((f) => f.endsWith('.md'));
const isIndexed = (slug, lang) => slug !== 'guides' || hasGuides(lang);
for (const slug of LOCALIZED_SLUGS) {
  const indexed = LANGS.filter((lang) => hasPage(slug, lang) && isIndexed(slug, lang));
  const cluster = [
    ...indexed.map((lang) => `${lang.hreflang} ${urlOf(slug, lang)}`),
    ...(hasPage(slug, EN) ? [`${X_DEFAULT} ${urlOf(slug, EN)}`] : []),
  ].sort();
  const clusterOgs = (lang) => indexed.filter((l) => l !== lang).map((l) => l.og).sort();
  for (const lang of LANGS) {
    const where = pagePath(slug, lang);
    const file = fileOf(where);
    if (!isBuiltHere(slug, lang)) {
      check(!edition.langs.includes(lang) || !isFile(`${DIST}${file}`), `${where}: built on ${edition.host}, which has no such page`);
      continue;
    }
    localizedFiles.set(file, slug);
    if (!isFile(`${DIST}${file}`)) {
      check(false, `${where}: localized page missing from the build`);
      continue;
    }
    const html = readFileSync(`${DIST}${file}`, 'utf8');
    check(html.includes(`<html lang="${lang.tag}">`), `${where}: <html lang> must be ${lang.tag}`);
    if (!indexed.includes(lang)) {
      check(html.includes('<meta name="robots" content="noindex') && canonicalOf(html) === undefined && headAlternates(html).length === 0, `${where}: a guides hub with no guide of its own must be noindex, with no canonical or hreflang`);
      check(!sitemapAlternates.has(urlOf(slug, lang)), `${where}: a noindex guides hub must stay out of the sitemap`);
      continue;
    }
    check(canonicalOf(html) === urlOf(slug, lang), `${where}: canonical must be ${urlOf(slug, lang)}`);
    check(html.includes(`<meta property="og:locale" content="${lang.og}">`), `${where}: og:locale must be ${lang.og}`);
    if (isCanonicalHere(lang)) {
      const head = headAlternates(html).sort();
      check(JSON.stringify(head) === JSON.stringify(cluster), `${where}: hreflang must be the reciprocal set of the ${indexed.length} languages with the page${hasPage(slug, EN) ? ` + ${X_DEFAULT}` : ''}`);
      check(JSON.stringify((sitemapAlternates.get(urlOf(slug, lang)) ?? []).sort()) === JSON.stringify(head), `${where}: sitemap alternates must equal the head`);
      check(JSON.stringify(ogAlternatesOf(html)) === JSON.stringify(clusterOgs(lang)), `${where}: og:locale:alternate must name every other language of the cluster once`);
    } else {
      // A copy canonical on another host (ffly.app's /ru) joins no cluster and is no sitemap entry of this host.
      check(headAlternates(html).length === 0 && ogAlternatesOf(html).length === 0, `${where}: a copy canonical on ${lang.host} must carry no hreflang`);
      check(!sitemapAlternates.has(`${edition.origin}${where}`), `${where}: a copy canonical on ${lang.host} must stay out of the sitemap`);
    }
    if (slug === '') check(/<section[^>]*\bid="search"/.test(html), `${where}: the #search section is missing`);
    if (slug === 'guides') {
      const hub = pagePath('guides', lang);
      const own = subdirs(`${DIST}${hub.slice(1)}`).map((name) => `${hub}/${name}`);
      const listed = [...html.matchAll(/<h2[^>]*><a href="([^"]+)"/g)].map(([, href]) => href).sort();
      check(JSON.stringify(listed) === JSON.stringify(own.sort()), `${where}: must list exactly its own language's guides`);
    }
  }
}
// Spec 018: a guide written in another language is canonical on its language's host, with no hreflang alternates; where
// it is canonical, the sitemap carries it with its date.
const localizedGuides = new Set();
for (const lang of edition.langs.filter((l) => l !== EN)) {
  const hub = pagePath('guides', lang).slice(1);
  for (const name of subdirs(`${DIST}${hub}`)) {
    const page = `${hub}/${name}`;
    const url = urlOf(`guides/${name}`, lang);
    const html = readHtml(page);
    localizedGuides.add(`${page}/index.html`);
    check(html.includes(`<html lang="${lang.tag}">`), `${page}: <html lang> must be ${lang.tag}`);
    check(canonicalOf(html) === url, `${page}: canonical must be ${url}`);
    check(headAlternates(html).length === 0 && !html.includes('og:locale:alternate'), `${page}: must carry no hreflang alternates`);
    check(html.includes(`<meta property="og:locale" content="${lang.og}">`), `${page}: og:locale must be ${lang.og}`);
    if (isCanonicalHere(lang)) {
      check(sitemapAlternates.get(url)?.length === 0, `${page}: must be in the sitemap with no alternates`);
      checkGuideDate(page, jsonLd(html));
    } else {
      check(!sitemapAlternates.has(`${edition.origin}/${page}`), `${page}: a copy canonical on ${lang.host} must stay out of the sitemap`);
    }
    checkGuideListed(page, hub);
    checkHero(page, html, `${lang.code}-${name}`);
  }
}
for (const [file, html] of htmlPages) {
  const lang = langOfFile(file);
  for (const [link] of html.matchAll(/<a\b[^>]*apps\.apple\.com[^>]*>/g)) check(link.includes('data-store='), `${file}: an App Store link must carry data-store: ${link}`);
  const searchLink = `${pagePath('', lang)}#search`;
  if (html.includes('<header')) check(html.includes(`href="${searchLink}"`), `${file}: the header must link ${searchLink}`);
  check(!/\bundefined\b|\[object Object\]/.test(withoutCss(html)), `${file}: a literal "undefined" or "[object Object]" leaked into the page`);
  if (!localizedFiles.has(file) && !localizedGuides.has(file)) {
    const ogLocale = lang === EN ? /og:locale/ : /og:locale:alternate/;
    check(!/<link rel="alternate" hreflang=/.test(html) && !ogLocale.test(html), `${file}: a page in one language must carry no hreflang alternates${lang === EN ? ' or og:locale' : ''}`);
  }
}
// A copy canonical on another host (ffly.app's /ru) is noindex, follow (owner, 2026-12-06); a page canonical here is
// never noindex. Pages with no canonical (the 404, a guides hub before its first guide) are noindex, nofollow above.
const robotsOf = (html) => [...html.matchAll(/<meta name="robots" content="([^"]+)">/g)].map(([, content]) => content);
for (const [file, html] of htmlPages) {
  const canonical = canonicalOf(html);
  if (canonical === undefined) continue;
  const robots = robotsOf(html);
  if (canonical.startsWith(`${edition.origin}/`)) check(robots.length === 1 && !robots[0].includes('noindex'), `${file}: canonical here, so it must carry one robots meta and no noindex`);
  else check(robots.length === 1 && robots[0] === 'noindex, follow', `${file}: a copy canonical on ${new URL(canonical).host} must carry exactly <meta name="robots" content="noindex, follow">`);
}
for (const lang of edition.langs.filter((l) => !isCanonicalHere(l))) {
  const copies = [...htmlPages].filter(([file]) => langOfFile(file) === lang);
  check(copies.length > 0 && copies.every(([, html]) => JSON.stringify(robotsOf(html)) === '["noindex, follow"]'), `${edition.host}: every /${prefixOn(lang)} page must be noindex, follow`);
}
// ffly.by (spec 025): every page Russian at its root, self-canonical on ffly.by, and the English-only pages left to ffly.app.
if (!edition.main) {
  for (const page of ENGLISH_ONLY) check(!resolves(page), `${page}: built on ${edition.host}, where it belongs to ${EN.host}`);
  for (const [file, html] of htmlPages) {
    const canonical = canonicalOf(html);
    const path = file === 'index.html' ? '' : file.replace(/\/?index\.html$/, '');
    check(html.includes(`<html lang="${edition.root.tag}">`), `${file}: every page on ${edition.host} must be in ${edition.root.code}`);
    check(canonical === undefined || canonical === `${edition.origin}/${path}`, `${file}: must be self-canonical on ${edition.origin}`);
    const local = html.match(new RegExp(`href="/(?:${ENGLISH_ONLY.join('|')}|[a-z]{2}(?=[/"#?]))[^"]*"`))?.[0];
    check(local === undefined, `${file}: ${local} is not on ${edition.host}: link ${EN.host}`);
  }
}
// Each language's link from here: a path on this host, else the canonical URL on its own (Русский on ffly.app links
// ffly.by; ffly.by's other twelve link ffly.app).
const switcherLinks = (html) =>
  [...html.matchAll(/<a href="([^"]+)"[^>]*\shreflang="([^"]+)"[^>]*\sdata-lang-pick=/g)].map(([, href, hreflang]) => `${hreflang} ${href}`);
const menuOf = (html) => html.match(/<details class="lang-menu\b[\s\S]*?<\/details>/)?.[0];
const hubLinks = (html) =>
  [...html.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => /\sclass="hub\b/.test(tag)).map((tag) => tag.match(/\shref="([^"]+)"/)?.[1]);
// The same page in a language where it has one, else that language's home (LanguageLinks, LangHint).
const sameOrHome = (slug, lang) => (slug !== undefined && hasPage(slug, lang) ? slug : '');
// The footer's language menu links, in the order of LANGS, each language's guides hub from a guide page (its home while
// it has no guide), else the same page in each language where it has one, else its home: each link that page's
// canonical URL. Its Guides column links the hub of every language with a guide, and no other.
for (const [file, html] of htmlPages) {
  const footer = html.match(/<footer\b[\s\S]*?<\/footer>/)?.[0];
  if (footer === undefined) continue;
  const menu = menuOf(footer);
  if (menu === undefined) {
    check(false, `${file}: the footer language switcher is missing`);
    continue;
  }
  const onGuide = file.split('/').includes('guides');
  const slugFor = (lang) => (onGuide ? (hasGuides(lang) ? 'guides' : '') : sameOrHome(localizedFiles.get(file), lang));
  const links = switcherLinks(menu);
  const want = LANGS.map((lang) => `${lang.hreflang} ${linkTo(slugFor(lang), lang)}`);
  const hubs = LANGS.filter(hasGuides).map((lang) => linkTo('guides', lang));
  check(JSON.stringify(hubLinks(footer)) === JSON.stringify(hubs), `${file}: the footer Guides column must link the guides hub of exactly ${hubs.join(', ')}`);
  check(JSON.stringify(links) === JSON.stringify(want), `${file}: the language switcher must link ${want.join(', ')}`);
  // A target on this host must be a built page canonical at that URL; one on another host is checked by its shape above.
  for (const lang of LANGS.filter(isCanonicalHere)) {
    const href = pagePath(slugFor(lang), lang);
    const target = fileOf(href);
    check(isFile(`${DIST}${target}`) && canonicalOf(readFileSync(`${DIST}${target}`, 'utf8')) === `${edition.origin}${href}`, `${file}: switcher link ${href} must be its page's canonical`);
  }
  // Spec 012: the header menu offers exactly the footer's links.
  const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0];
  check(header !== undefined, `${file}: a page with the footer switcher must have the header`);
  const headerMenu = menuOf(header ?? '');
  check(headerMenu !== undefined, `${file}: the header language switcher is missing`);
  check(JSON.stringify(switcherLinks(headerMenu ?? '')) === JSON.stringify(links), `${file}: the header language switcher must link what the footer's does`);
}

const connectHosts = (csp.match(/connect-src ([^;]*)/)?.[1] ?? '')
  .split(' ')
  .filter((src) => src.startsWith('https://'))
  .map((src) => new URL(src).host);
const bundle = readdirSync(`${DIST}_astro`)
  .filter((f) => f.endsWith('.js'))
  .map((f) => readFileSync(`${DIST}_astro/${f}`, 'utf8'))
  .join('');
// Apple's sign-in script takes the Services ID as its client id: an identifier the bundle must carry, never copy.
const bundleCopy = appleServiceId ? bundle.replaceAll(appleServiceId, '') : bundle;
check(
  connectHosts.some((host) => bundle.includes(`"${host}"`)),
  'vercel.json: CSP connect-src must allow the API host the search bundle calls (SERVICE.apiHost)',
);
// Cached immutably, so the file is only ever fetched under its version: a new list is a new URL.
check(
  /(placesUrl\}|\/places\.json)\?v=[^;]{0,120}&l=/.test(bundle),
  'Bundle: places.json must be fetched as /places.json?v={places_version}&l={site languages}',
);
// A per-host lookup is never constant-folded, so an edition without a stream still bundles the (unreachable) loader.
if (gaOn) check(bundle.includes('googletagmanager.com/gtag/js') && bundle.includes(gaId), `Bundle: the consent module must carry gtag.js and ${edition.host}'s GA_MEASUREMENT_IDS stream`);
// The partner script fetches its settings from its own host and runs a blob: worker; without both it loads but does nothing.
if (adNetworkHost) {
  check(connectHosts.includes(adNetworkHost), `vercel.json: CSP connect-src must allow the partner script's host ${adNetworkHost}`);
  check(/worker-src [^;]*blob:/.test(csp), "vercel.json: CSP worker-src must allow blob: for the partner script's worker");
}
if (adNetworkSrc) check(bundle.includes(adNetworkSrc), `Bundle: the consent module must carry ${edition.host}'s AD_NETWORK loader`);
// ffly.by (owner, 2026-12-06): the partner script loads on every page view, so its banner asks about analytics alone.
if (adNetworkSrc && !partnerGated) {
  for (const [file, html] of htmlPages) {
    const banner = html.match(/<div id="consent"[\s\S]*?<\/p>/)?.[0] ?? '';
    check(!/партн|partner/i.test(banner), `${file}: the consent banner names the partner script, which ${edition.host} loads without consent`);
  }
}

// No page names a vendor (Apple aside) or describes how ffly works inside. /privacy and /terms alone name the
// processors that handle app or visitor data (NAMED_PROCESSORS, owner 2026-10-07); every other recipient stays a
// category there too. Fare sources that are also carriers (Ryanair, Volotea...) are left out: a carrier is shown
// wherever a flight is, so banning it would block legitimate UI.
const WIDGET_COPY = { 'coverage notice': ['messages', 'coverage'], 'poll retry line': ['messages', 'reconnecting'] };
// Lookbehind rather than \b: \b is ASCII-only, so it would find "server" inside the French "réserver".
const bannedTerm = (term) => new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu');
// No page carries a Trip kit partner's name: the block's come from the API at runtime (spec 037).
// These sell through it (1B-bots spec 574).
const TRIP_KIT_PARTNERS = ['Trip.com', 'Agoda', 'Yesim', 'EKTA', 'KiwiTaxi', 'Welcome Pickups', 'VisitorsCoverage'];
const MECHANICS = [
  ...['AZair', 'Aviasales', 'Travelpayouts', 'Telegram', 'Vercel', ...TRIP_KIT_PARTNERS].map((name) => [name, `the vendor ${name}`]),
  ...['cache', 'Keychain', 'server', 'memory', 'database', 'restart', 'endpoint', 'background', 'bundle id', 'install id', 'request id', 'ai.overx.ffly']
    .map((term) => [term, `the technical term "${term}"`]),
  ...['up to 8', 'up to 3 places', 'must or a maybe'].map((phrase) => [phrase, `the mechanics phrase "${phrase}"`]),
].map(([term, what]) => [bannedTerm(term), what]);
// The search bundle builds the API URL and every page links https:// URLs, so these are banned in copy only.
// Only the hosts the bundle calls are the API: the ad hosts in connect-src appear in script tags once ads are on.
const apiHosts = connectHosts.filter((host) => bundle.includes(host));
const COPY_BANS = [
  ...MECHANICS,
  ...apiHosts.map((host) => [bannedTerm(host), `the API host ${host}`]),
  [bannedTerm('overx.ai/'), 'an API URL under overx.ai/'],
  [/\bHTTPS(?!:\/\/)/i, 'the technical term "HTTPS"'],
];
// The search widget's strings ship in SearchForm's data-i18n attribute: every language with the keys of English.
const decode = (attr) => attr.replace(/&#34;|&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const widgetText = (html) => {
  const attr = html.match(/\sdata-i18n="([^"]*)"/)?.[1];
  try {
    return attr === undefined ? undefined : JSON.parse(decode(attr));
  } catch {
    return undefined;
  }
};
// A plural object is one leaf: Polish adds few/many forms that English does not need.
const PLURAL_FORMS = ['zero', 'one', 'two', 'few', 'many', 'other'];
const isPlural = (value) => typeof value.other === 'string' && Object.keys(value).every((k) => PLURAL_FORMS.includes(k));
const shape = (value) =>
  !value || typeof value !== 'object' ? typeof value
    : isPlural(value) ? 'plural'
    : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
const emptyLeaves = (value, path = []) =>
  typeof value === 'string' ? (value.trim() ? [] : [path.join('.')])
    : value && typeof value === 'object' ? Object.entries(value).flatMap(([k, v]) => emptyLeaves(v, [...path, k]))
    : [];
// The reference is the root language's /search: English on ffly.app, Russian on ffly.by.
const rootWidget = widgetText(readHtml('search'));
check(rootWidget !== undefined, '/search: the widget data-i18n payload is missing or not JSON');
for (const [what, keys] of Object.entries(WIDGET_COPY)) {
  check(typeof keys.reduce((o, k) => o?.[k], rootWidget) === 'string', `/search: widget ${what} missing from data-i18n`);
}
for (const [file, html] of htmlPages.filter(([, html]) => html.includes('id="search-form"'))) {
  const text = widgetText(html);
  check(text !== undefined, `${file}: the widget data-i18n payload is missing or not JSON`);
  check(JSON.stringify(shape(text)) === JSON.stringify(shape(rootWidget)), `${file}: the widget strings must have the keys of /search`);
  const empty = emptyLeaves(text);
  check(empty.length === 0, `${file}: empty widget strings: ${empty.join(', ')}`);
}
// Spec 012: the language hint exists, hidden, on exactly the localized pages, with every language's strings and the
// same page in that language. It is never a redirect.
for (const [file, html] of htmlPages) {
  const card = html.match(/<[a-z]+ id="lang-hint"[^>]*>/)?.[0];
  const slug = localizedFiles.get(file);
  if (slug === undefined) {
    check(card === undefined, `${file}: the language hint belongs on localized pages only`);
    continue;
  }
  check(card !== undefined && /\shidden\b/.test(card), `${file}: the language hint must be on the page, hidden until the script shows it`);
  let hints;
  try {
    hints = JSON.parse(decode(card?.match(/\sdata-hints="([^"]*)"/)?.[1] ?? ''));
  } catch {
    hints = undefined;
  }
  check(Array.isArray(hints) && hints.length === LANGS.length, `${file}: the language hint must carry all ${LANGS.length} languages in data-hints`);
  for (const [i, lang] of LANGS.entries()) {
    const hint = Array.isArray(hints) ? hints[i] : undefined;
    const href = linkTo(sameOrHome(slug, lang), lang);
    check(hint?.code === lang.code && hint?.href === href, `${file}: hint ${i} must offer ${href}`);
    for (const key of ['text', 'open', 'close']) {
      check(typeof hint?.[key] === 'string' && hint[key].trim() !== '', `${file}: empty language hint string ${lang.code}.${key}`);
    }
  }
}
check(!/location\.(?:replace|assign)|location\.href\s*=/.test(bundle), 'Bundle: no script may redirect by language');
// Per-edition endpoints (src/pages/*.txt.ts), served as text/plain by their extension.
for (const file of ['robots.txt', 'llms.txt']) {
  check(isFile(`${DIST}${file}`) && servedHeader(`/${file}`, 'Content-Type') === undefined, `${file}: must be built and keep Vercel's text/plain`);
}
check(readFileSync(`${DIST}robots.txt`, 'utf8').includes(`\nSitemap: ${edition.origin}/sitemap.xml\n`), `robots.txt: must name ${edition.origin}/sitemap.xml`);
const llms = readFileSync(`${DIST}llms.txt`, 'utf8');
for (const lang of LANGS.filter((l) => l !== edition.root)) {
  check(llms.includes(`(${urlOf('', lang)})`), `llms.txt: must link ${lang.code} at its canonical ${urlOf('', lang)}`);
}
// Pro has a daily fair-use cap, so no language may call it unlimited. Exact phrases, so "sem o limite de 3" passes.
const UNLIMITED = [
  'unlimited',
  'unbegrenzt', 'unbeschränkt', 'grenzenlos',
  'illimité', 'sans limite',
  'ilimitad', 'sin límite',
  'illimitat', 'senza limit',
  'onbeperkt', 'ongelimiteerd', 'onbegrensd',
  'nieograniczon', 'bez limitu', 'bez ogranicze',
  'sem limite',
  'безлимит', 'неограничен', 'без ограничени', 'без лимит',
  'obegränsa', 'utan gräns',
  'ubegrænse', 'uden grænse',
  'ubegrense', 'uten grense',
  'rajaton', 'rajattom', 'rajoittamaton', 'ilman raj',
].map((term) => [bannedTerm(term), term]);
// Copy rules for every published page, the legal ones included.
// Founder (spec 014): never "cheapest guaranteed" or "lowest guaranteed", in any language, in one sentence or across a list.
const GUARANTEED = /(?<!\p{L})(?:guarant|garant|garand|gegarand|gwarant|гарант|taat|takuu)/iu;
const CHEAPEST = new RegExp(`(?<!\\p{L})(?:${[
  'cheapest', 'lowest', 'günstigst', 'billigst', 'niedrigst', 'moins cher', 'plus bas', 'más barat', 'más baj', 'più econom',
  'più bass', 'goedkoopst', 'laagst', 'najtańsz', 'najniższ', 'mais barat', 'mais baix', 'самы[ейх]? (?:дешёв|дешев|низк)',
  'дешевле', 'lägst', 'billigast', 'lavest', 'halvin', 'edullisin', 'alhaisin',
].join('|')})`, 'iu');
// Founder (2026-10-17): copy never names where fares come from.
const FARE_SOURCE = /direct airline|airlines directly|book direct\b/i;
for (const [where, text] of [['llms.txt', llms], ...htmlPages]) {
  check(!/\u2014|&mdash;|&#8212;|&#x2014;/i.test(text), `${where}: no em dashes in published copy`);
  check(!FARE_SOURCE.test(text), `${where}: never name where fares come from ("${text.match(FARE_SOURCE)?.[0]}")`);
  for (const [pattern, term] of UNLIMITED) check(!pattern.test(text), `${where}: Pro is never "unlimited" (${term})`);
  const promised = copyText(withoutCss(text)).split(/(?<=[.!?])\s|",/).find((sentence) => GUARANTEED.test(sentence) && CHEAPEST.test(sentence));
  check(promised === undefined, `${where}: never promise the cheapest or lowest fare as guaranteed: "${promised?.slice(0, 80)}"`);
}
// The Trip kit reads as ads (founder, 2026-10-15): every block is headed "Partner offers", never a commission line.
if (contract112 && !offersOff.includes(edition.host)) {
  for (const [file, html] of htmlPages.filter(([, page]) => page.includes('id="search-form"'))) {
    const heading = html.match(/<template id="kit-template">[\s\S]*?<p class="kit-title">([^<]*)<\/p>/)?.[1].trim();
    check(Boolean(heading), `${file}: the Trip kit block needs its "Partner offers" heading`);
  }
  if (edition.main) check(readHtml('search').includes('<p class="kit-title">Partner offers</p>'), '/search: the Trip kit block must be headed "Partner offers"');
}
// <link> tags are never shown, and the API preconnect names the host by design.
const copyOf = (html) => copyText(withoutCss(html).replace(/<link\b[^>]*>/g, ''));
// 1B-bots spec 685: the MCP connector's URL is what an AI assistant needs to call it, so llms.txt names it; the copy
// around it still obeys every ban.
const mcpUrl = `https://${apiHost}/ffly/mcp`;
check(llms.includes(mcpUrl), `llms.txt: must name the MCP connector at ${mcpUrl}`);
const copyPages = [['llms.txt', copyText(llms.replaceAll(mcpUrl, ''))], ...htmlPages.map(([file, html]) => [file, copyOf(html)])];
// Spec 016: the web's limit is /meta's. No English page or llms.txt states a web search count but the home FAQ, which
// states web-meta.json's window exactly while that has one (npm run places copies it from /meta).
const { searches_per_window: perWindow, window_hours: windowHours } = JSON.parse(source('src/data/web-meta.json')).tier_limits;
// As searchWindow reads it, in en.ts's singular and plural (home.faq.free.web, every).
const positive = (n) => typeof n === 'number' && n > 0;
const windowPhrase = positive(perWindow) && positive(windowHours)
  ? `${perWindow === 1 ? 'once' : `${perWindow} times`} every ${windowHours === 1 ? 'hour' : `${windowHours} hours`}`
  : undefined;
const englishCopy = copyPages.filter(([where]) => where === 'llms.txt' || langOfFile(where) === EN);
// Visible sentences: JSON-LD repeats the page's own text without the spaces that end a sentence.
const sentencesOf = (text) => plainText(text.replace(/<script\b[\s\S]*?<\/script>/g, '')).split(/(?<=[.;:!?])\s/);
const WEB_COUNT = /\b\d+ (?:[a-z]+ ){0,2}(?:searches|times)\b/i;
for (const [where, text] of englishCopy) {
  const counted = sentencesOf(windowPhrase ? text.replaceAll(windowPhrase, '') : text).find((s) => /\bweb\b/i.test(s) && WEB_COUNT.test(s));
  check(counted === undefined, `${where}: no web search count but /meta's (spec 016), found "${counted?.slice(0, 80)}"`);
}
const homeText = plainText(readHtml(''));
check(
  !edition.main || (windowPhrase ? homeText.includes(windowPhrase) : !/\b(?:times|once) every\b/.test(homeText)),
  `Home: the English FAQ must state the web search window exactly as web-meta.json has it (${windowPhrase ?? 'none: no count'})`,
);
// With v2 copy on, "cheaper" and "goes first" are ffly Pro's, never the app's: the pages and the widget's strings.
if (contract112) {
  for (const [where, lines] of [...(edition.main ? [['/search widget', stringsOf(rootWidget)]] : []), ...englishCopy.map(([file, text]) => [file, sentencesOf(text)])]) {
    const claim = lines.find((line) => APP_CLAIM.test(line));
    check(claim === undefined, `${where}: v2 makes no app-cheaper or app-queue claim (spec 016), found "${claim?.slice(0, 80)}"`);
  }
}
// Owner, 2026-10-08: no published page shows a postal address or a phone number, in any of the shapes either is written in.
const CONTACT_LEAKS = [
  [/\+\d{1,3}(?:[\s.()-]*\d){7,}/, 'an international phone number'],
  [/\b(?:phone|tel|telephone)(?:\.\s*:?|\s*:)\s*[\d(+]/i, 'a phone number label'],
  // An abbreviation followed by a capital is a saint, never a street: "2 nights St. John's" is a trip.
  [/\b\d+[A-Za-z]?,?\s+(?:\p{Lu}[\p{L}'-]*\s+){1,3}(?:(?:Street|Road|Avenue|Lane|Boulevard|Blvd|Prospekt|Prospect|Drive|Highway)(?!\p{L})|(?:St|Rd|Ave|Blvd)\.(?!\s*\p{Lu}))/u, 'a street address (number first)'],
  [/\p{Lu}[\p{L}'-]+\s+(?:Street|Road|Avenue|Lane|Boulevard|Prospekt|Prospect)\s*,?\s*\d+/u, 'a street address (street first)'],
  // \b is ASCII-only, so the Cyrillic prefixes need a letter lookbehind.
  [/(?<!\p{L})(?:ul|vul|str|ул|вул)\.\s*\p{Lu}[\p{L}'-]+,?\s*\d+/u, 'a street address (ul./vul./str.)'],
  // A priced or measured number is a "flat fee", never a flat: "a flat 4.99 €", "a flat 10%".
  [/\b(?:flat|apt\.?|apartment)\s+(?:no\.?\s*)?\d+[A-Za-z]?\b(?![.,]\d|\s*(?:%|[€$£]|EUR\b|USD\b|GBP\b))/i, 'a flat or apartment number'],
];
for (const [where, text] of copyPages) {
  const shown = plainText(text);
  for (const [pattern, what] of CONTACT_LEAKS) check(!pattern.test(shown), `${where}: must not show ${what}`);
}
for (const [file, html] of htmlPages) check(!/href="tel:/i.test(html), `${file}: must not link a phone number`);
const banScans = [['Search bundle', bundleCopy, MECHANICS], ...copyPages.map(([where, text]) => [where, text, COPY_BANS])];
for (const [where, text, banned] of banScans) {
  for (const [pattern, what] of banned) {
    check(!pattern.test(text), `${where}: must not name ${what}`);
  }
}
// The consent module drives gtag.js, so the bundle is held only to the app's processors.
const NAMED_PROCESSORS = ['RevenueCat', 'AppsFlyer', 'Google'];
const LEGAL_FILES = ['privacy/index.html', 'terms/index.html'];
const processorBans = NAMED_PROCESSORS.map((name) => [name, bannedTerm(name)]);
for (const [where, text] of [['Search bundle', bundleCopy], ...copyPages]) {
  if (LEGAL_FILES.includes(where)) continue;
  for (const [name, pattern] of processorBans) {
    if (where === 'Search bundle' && name === 'Google') continue;
    check(!pattern.test(text), `${where}: must not name the vendor ${name} (legal pages only)`);
  }
}
// Book opens the airline's site or a booking site, so no page may promise the airline's own site.
for (const [where, text] of copyPages) {
  check(!/airline's (?:own )?(?:web)?site(?! or a booking site)/i.test(text), `${where}: must not promise the airline's own site`);
}
check(!/live fares/i.test(copyText(readHtml('search'))), '/search: must not promise live fares');
// /how-it-works draws an empty phone frame (class "screen") for a scene with no screenshot, or English's in its place.
if (appConstant('APP_SHOTS_REQUIRED') === 'true') {
  for (const lang of edition.langs) {
    const page = pagePath('how-it-works', lang).slice(1);
    const html = readHtml(page);
    const shotLangs = new Set([...html.matchAll(/\/img\/app\/(\w+)\//g)].map(([, code]) => code));
    check(!/class="screen"/.test(html) && shotLangs.size === 1 && shotLangs.has(lang.code), `/${page}: an app screenshot in ${lang.code} is missing (missingShots() in src/app-shots.ts lists them)`);
  }
}
const carrierBans = CARRIERS.map((name) => [bannedTerm(name), `the carrier ${name}`]);
for (const [where, text] of [['llms.txt', llms], ...htmlPages.filter(([file]) => localizedFiles.has(file))]) {
  for (const [pattern, what] of carrierBans) check(!pattern.test(copyText(text)), `${where}: must not name ${what}`);
}

if (failures.length) {
  console.error(`check-legal: ${failures.length} failed\n- ${failures.join('\n- ')}`);
  process.exit(1);
}
console.log('check-legal: ok');
