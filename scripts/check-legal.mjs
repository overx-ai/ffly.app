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
const LANGS = [...source('src/i18n/locales.ts').matchAll(/\{ code: '(\w+)', prefix: '(\w*)', hreflang: '([\w-]+)', tag: '([\w-]+)', og: '(\w+)'/g)]
  .map(([, code, prefix, hreflang, tag, og]) => ({ code, prefix, hreflang, tag, og }));
const LOCALIZED_SLUGS = JSON.parse(
  source('src/site-pages.ts').match(/LOCALIZED_SLUGS = (\[[^\]]*\])/)?.[1].replace(/'/g, '"') ?? '[]',
);
const X_DEFAULT = 'x-default';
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
const isSet = (initialiser) => initialiser !== undefined && initialiser !== 'undefined';
const gaId = appConstant('GA_MEASUREMENT_ID');
const gaOn = isSet(gaId);
const adNetwork = appConstant('AD_NETWORK_SCRIPT');
const adNetworkOn = isSet(adNetwork);
const adNetworkSrc = adNetworkOn ? adNetwork.slice(1, -1) : undefined;
const adNetworkHost = adNetworkSrc ? new URL(adNetworkSrc).host : undefined;
// Spec 013: the banner, Cookie settings and the consent cookie exist while anything waits for consent.
const consentOn = gaOn || adNetworkOn;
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
for (const { prefix: lang } of LANGS) {
  const home = readHtml(lang);
  check(!home.includes('<animateMotion'), `${lang || 'en'} home: the map fly must not use SMIL <animateMotion>`);
  check(/@keyframes fly-route\{/.test(home), `${lang || 'en'} home: the map fly needs its transform keyframes`);
}

// Both legal pages: required sections in GDPR Art. 13, CCPA and App Store 3.1.2/5.1.1 order of business (spec 011).
const placeholderValue = (name) => appConstant(name)?.match(/^'([^']*)'$/)?.[1];
// An empty representative means none appointed yet: /privacy then leaves #representatives out (owner, 2026-10-07).
const REPRESENTED = Boolean(placeholderValue('EU_REPRESENTATIVE') || placeholderValue('UK_REPRESENTATIVE'));
const PRIVACY_IDS = [
  'who-we-are', ...(REPRESENTED ? ['representatives'] : []), 'app-store-labels', 'not-collected', 'searches', 'app-user-id', 'ip-address',
  'purchases', 'analytics', 'crash-performance', 'attribution', 'live-activity', 'search-alerts', 'feedback', 'on-device',
  'booking-links', 'partner-offers', 'account', 'web-search', 'website', 'legal-bases', 'sharing', 'transfers',
  'security', 'retention', 'rights', 'ccpa', 'children', 'changes', 'contact',
];
const TERMS_IDS = [
  'agreement', 'service', 'not-a-travel-agent', 'prices', 'free-and-pro', 'subscriptions', 'lifetime', 'withdrawal',
  'acceptable-use', 'ip', 'availability', 'disclaimer', 'liability', 'apple', 'termination', 'privacy', 'changes',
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
check(/through the ffly app or ffly\.app/.test(terms('acceptable-use')), 'Terms Acceptable Use must allow ffly.app');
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
check(/counted in our visit measurement, without the trip it rates/.test(website) === gaOn, 'Privacy: #website must say a rating reaches analytics only after Accept, exactly while GA_MEASUREMENT_ID is set');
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
  /push token/.test(alerts) && /Apple's push notification service/.test(alerts) && /stop following it in ffly's Settings/.test(alerts) && alerts.includes(CONTACT),
  'Privacy: #search-alerts must cover the push token, Apple, how to stop and how to ask for the token to go',
);
check(/until you stop following it/.test(retention), 'Privacy: #retention must say how long a followed search stays');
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

const jsonLd = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(([, json]) => JSON.parse(json));
const ofType = (schemas, type) => schemas.filter((schema) => schema['@type'] === type);

const answers = ofType(jsonLd(readHtml('support')), 'FAQPage')
  .flatMap((faq) => faq.mainEntity.map((q) => q.acceptedAnswer.text));
check(answers.length > 0, 'Support: FAQPage JSON-LD missing');
for (const text of answers) {
  check(!/\s\s|\n|^\s|\s$/.test(text), `Support: FAQ JSON-LD answer keeps source whitespace: ${text.slice(0, 60)}`);
}

// Guides: FAQPage and HowTo are parsed from the markdown (src/guide-markdown.ts), so a heading edit can drop them.
const GUIDE_FAQ_QUESTIONS = 5;
const HOWTO_GUIDES = ['cheapest-order-to-visit-cities', 'open-jaw-flights-europe'];
const subdirs = (dir) => readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const guideNames = subdirs(`${DIST}guides`);
const sitemap = readFileSync(`${DIST}sitemap.xml`, 'utf8');
function checkGuideListed(page, schemas, index) {
  const lastmod = sitemap.match(new RegExp(`/${page}</loc>\\s*<lastmod>([^<]+)<`))?.[1];
  check(lastmod !== undefined && ofType(schemas, 'Article')[0]?.dateModified === lastmod, `${page}: Article dateModified must equal its SITE_PAGES lastmod`);
  check(readHtml(index).includes(`href="/${page}"`), `/${index} must list ${page}`);
}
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
check(guideNames.length > 0, 'Guides: no guide pages in the build');
for (const name of HOWTO_GUIDES) check(guideNames.includes(name), `Guides: ${name} missing from the build`);
for (const name of guideNames) {
  const page = `guides/${name}`;
  const html = readHtml(page);
  const schemas = jsonLd(html);
  const faq = ofType(schemas, 'FAQPage');
  check(faq.length === 1 && faq[0].mainEntity.length === GUIDE_FAQ_QUESTIONS, `${page}: FAQPage must have ${GUIDE_FAQ_QUESTIONS} questions`);
  check((ofType(schemas, 'HowTo').length === 1) === HOWTO_GUIDES.includes(name), `${page}: HowTo only on ${HOWTO_GUIDES.join(', ')}`);
  checkGuideListed(page, schemas, 'guides');
  checkHero(page, html, `en-${name}`);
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
const IMMUTABLE = 'public, max-age=31536000, immutable';
const WEEK = 'public, max-age=604800';
check(servedHeader('/_astro/page.js', 'Cache-Control') === IMMUTABLE, 'vercel.json: /_astro/ must be cached immutable');
const fonts = readdirSync(`${DIST}fonts`);
check(fonts.length > 0, 'Build: no fonts in dist/fonts');
for (const font of fonts) check(servedHeader(`/fonts/${font}`, 'Cache-Control') === IMMUTABLE, `vercel.json: /fonts/${font} must be cached immutable`);
for (const image of readdirSync(DIST).filter((f) => /\.(png|jpg|webp|ico)$/.test(f))) {
  check(servedHeader(`/${image}`, 'Cache-Control') === WEEK, `vercel.json: /${image} must be cached for a week`);
}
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
const searchPages = new Set(LANGS.flatMap(({ prefix }) => ['', 'search/'].map((page) => `${prefix && `${prefix}/`}${page}index.html`)));
const isDealsPage = (file) => /^(?:[a-z]{2}\/)?deals\/(?:[a-z]{3}\/)?index\.html$/.test(file);
for (const [file, html] of htmlPages) {
  const want = searchPages.has(file) || isDealsPage(file);
  check(html.includes(preconnect) === want, `${file}: ${want ? 'must' : 'must not'} preconnect to the API`);
}
// Spec 021: a fare exists only in what the deals script draws from the API, and no deals page carries a figure in a
// currency. The price history card is prerendered on each city page (the city's open route), loading with blank bones
// so the board never moves, and on each page with the search widget empty and hidden (spec 024: a flight in the results
// opens its route's card); no other page has one.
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
  if (cityPage) check(/\saria-busy="true"/.test(card), `${file}: the city page's price history card must be prerendered loading`);
  else check(/\shidden[\s>=]/.test(card), `${file}: the price history card must be prerendered hidden`);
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
const adsenseClient = appConstant('ADSENSE_CLIENT');
check(adsenseClient !== undefined, 'src/app.ts: the ADSENSE_CLIENT declaration was not found, so the ads checks cannot run');
check(adNetwork !== undefined, 'src/app.ts: the AD_NETWORK_SCRIPT declaration was not found, so the ads checks cannot run');
const adsenseOff = adsenseClient === 'undefined';
const AD_SCRIPT = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';
const CONSENT_SCRIPT = 'fundingchoicesmessages.google.com/i/';
for (const [file, html] of htmlPages) {
  // Founder, 2026-10-15: the partner script loads only from the consent module after Accept, never from the page.
  if (adNetworkSrc) check(!html.includes(adNetworkHost), `${file}: the AD_NETWORK_SCRIPT host must not appear in the page`);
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
if (adNetworkSrc) cspAgrees({ 'script-src': [adNetworkHost] }, true, 'AD_NETWORK_SCRIPT');
check(/shows no ads/.test(website) === adsenseOff, 'Privacy: #website must say "shows no ads" exactly while ADSENSE_CLIENT is unset');
check(
  adNetworkOn ? /booking partner's script only if you choose Accept/.test(copyText(website)) : !/booking partner/.test(website),
  "Privacy: #website must say the booking partner's script loads only after Accept, exactly while AD_NETWORK_SCRIPT is set",
);
check(
  /booking partner's script on this website only with your consent/.test(copyText(legalBases)) === adNetworkOn &&
    (legalBases.match(/booking partner/g) ?? []).length === (adNetworkOn ? 1 : 0),
  "Privacy: #legal-bases must put the booking partner's script on consent alone, exactly while AD_NETWORK_SCRIPT is set",
);
const gpc = ccpa.match(/This website honours the Global Privacy Control signal[^.]*\./)?.[0];
check(gpc !== undefined && !/except|does not stop/.test(gpc), 'Privacy: #ccpa must honour the Global Privacy Control signal with no exception');

// Analytics (spec 004): gtag.js only ever loads from the bundled consent module after Accept, never from page HTML.
check(gaId !== undefined, 'src/app.ts: the GA_MEASUREMENT_ID declaration was not found, so the analytics checks cannot run');
const GA_CSP = {
  'script-src': ['www.googletagmanager.com'],
  'connect-src': ['*.google-analytics.com', '*.analytics.google.com', '*.googletagmanager.com'],
  'img-src': ['*.google-analytics.com', '*.googletagmanager.com'],
};
cspAgrees(GA_CSP, gaOn, 'GA_MEASUREMENT_ID');
// Sign in with Apple and Google Identity Services (specs 014, 016): each provider's hosts open in the change that makes it
// ready, and only its own.
for (const [provider, hosts] of Object.entries(PROVIDER_CSP)) {
  cspAgrees(hosts, providers.includes(provider), `the ${provider} sign-in (AUTH with CONTRACT_1_12)`);
}
// Hybrid output (spec 014): every page is prerendered; the function serves the sign-in routes, the campaign redirect
// /go/<code> (in-video app ads, founder 2026-11-27) and Astro's inert /_image.
let vercelConfig = { routes: [] };
try {
  vercelConfig = JSON.parse(readFileSync(new URL('config.json', VERCEL_OUTPUT), 'utf8'));
} catch (error) {
  check(false, `.vercel/output/config.json: ${error.message}`);
}
const functionSources = functionRoutes(vercelConfig).map((route) => route.src);
const SERVER_PATHS = ['/api/auth/apple', '/api/auth/google', '/api/auth/token', '/api/auth/session', '/go/ex-ru-E31', '/t', '/_image'];
check(
  functionSources.length === SERVER_PATHS.length && SERVER_PATHS.every((path) => functionSources.some((src) => new RegExp(src).test(path))),
  `Build: the function must serve exactly ${SERVER_PATHS.join(', ')}, found ${functionSources.join(', ')}`,
);
for (const [file, html] of htmlPages) {
  check(!/googletagmanager|gtag\(/.test(html), `${file}: Google Analytics must load only from the consent module, never from the page`);
  const [banner = '', inner = ''] = html.match(/<div id="consent"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/) ?? [];
  if (!consentOn) {
    check(!banner && !html.includes('data-consent-open'), `${file}: no consent banner or Cookie settings while GA_MEASUREMENT_ID and AD_NETWORK_SCRIPT are unset`);
    continue;
  }
  check(/^<div[^>]*\brole="region"[^>]*\shidden\b/.test(banner), `${file}: the consent banner must be a region, hidden until the script shows it`);
  check(
    inner.includes('data-consent="granted"') && inner.includes('data-consent="denied"'),
    `${file}: the consent banner needs both an accept and a reject button`,
  );
  check(inner.includes('href="/privacy#website"'), `${file}: the consent banner must link /privacy#website`);
  if (html.includes('<footer')) check(html.includes('data-consent-open'), `${file}: the footer must carry Cookie settings`);
}
// Consent is specific (spec 013): the banner names each purpose that waits for it, and no other.
const homeBanner = readHtml('').match(/<div id="consent"[\s\S]*?<\/p>/)?.[0] ?? '';
check(
  /measure visits/.test(homeBanner) === gaOn && /flight booking partner/.test(homeBanner) === adNetworkOn,
  'Home: the consent banner must name analytics exactly while GA_MEASUREMENT_ID is set, and the partner script exactly while AD_NETWORK_SCRIPT is set',
);
check(
  (/Google Analytics/.test(website) && /measure visits to this website only with your consent/.test(legalBases)) === gaOn,
  'Privacy: #website must cover analytics, and #legal-bases its consent, exactly while GA_MEASUREMENT_ID is set',
);
check(
  (/Cookie settings/.test(website) && /withdraw your consent/.test(website) && /Global Privacy Control/.test(website)) === consentOn,
  'Privacy: #website must cover the banner, Global Privacy Control and Cookie settings exactly while anything waits for consent',
);
check(/runs no analytics/.test(website) !== gaOn, 'Privacy: #website must say "runs no analytics" exactly while GA_MEASUREMENT_ID is unset');

// Every localized page: self-canonical, html lang, and one reciprocal hreflang cluster shared with the sitemap.
const langRows = source('src/i18n/locales.ts').match(/\{ code: '/g)?.length ?? 0;
check(LANGS.length > 1 && LANGS.length === langRows && LANGS[0].prefix === '', 'src/i18n/locales.ts: every LANGS row must parse, English first at the root');
for (const field of ['code', 'prefix', 'hreflang', 'tag', 'og']) {
  const values = LANGS.map((lang) => lang[field].toLowerCase());
  check(new Set(values).size === values.length, `src/i18n/locales.ts: two LANGS rows share a ${field}`);
}
check(LOCALIZED_SLUGS.length > 0, 'src/site-pages.ts: LOCALIZED_SLUGS not found');
const pagePath = (slug, lang) => `/${[lang.prefix, slug].filter(Boolean).join('/')}`;
const fileOf = (path) => (path === '/' ? 'index.html' : `${path.slice(1)}/index.html`);
const canonicalOf = (html) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const headAlternates = (html) =>
  [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(([, hreflang, href]) => `${hreflang} ${href}`);
const origin = canonicalOf(readHtml(''))?.replace(/\/$/, '') ?? '';
check(origin.startsWith('https://'), 'Home: canonical missing');
const sitemapAlternates = new Map(
  [...sitemap.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)].map(([, loc, body]) => [
    loc,
    [...body.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map(([, hreflang, href]) => `${hreflang} ${href}`),
  ]),
);
const localizedFiles = new Map();
// A language's guides hub is indexed only once the language has a guide of its own (site-pages.ts isIndexed).
const hasGuides = (lang) => subdirs(`${DIST}${pagePath('guides', lang).slice(1)}`).length > 0;
const isIndexed = (slug, lang) => slug !== 'guides' || hasGuides(lang);
for (const slug of LOCALIZED_SLUGS) {
  const urlOf = (lang) => `${origin}${pagePath(slug, lang)}`;
  const indexed = LANGS.filter((lang) => isIndexed(slug, lang));
  const cluster = [...indexed.map((lang) => `${lang.hreflang} ${urlOf(lang)}`), `${X_DEFAULT} ${urlOf(LANGS[0])}`].sort();
  for (const lang of LANGS) {
    const where = pagePath(slug, lang);
    const file = fileOf(where);
    localizedFiles.set(file, slug);
    if (!isFile(`${DIST}${file}`)) {
      check(false, `${where}: localized page missing from the build`);
      continue;
    }
    const html = readFileSync(`${DIST}${file}`, 'utf8');
    check(html.includes(`<html lang="${lang.tag}">`), `${where}: <html lang> must be ${lang.tag}`);
    if (!indexed.includes(lang)) {
      check(html.includes('<meta name="robots" content="noindex') && canonicalOf(html) === undefined && headAlternates(html).length === 0, `${where}: a guides hub with no guide of its own must be noindex, with no canonical or hreflang`);
      check(!sitemapAlternates.has(urlOf(lang)), `${where}: a noindex guides hub must stay out of the sitemap`);
      continue;
    }
    check(canonicalOf(html) === urlOf(lang), `${where}: must be self-canonical`);
    const head = headAlternates(html).sort();
    check(JSON.stringify(head) === JSON.stringify(cluster), `${where}: hreflang must be the full reciprocal set (${LANGS.length} + ${X_DEFAULT})`);
    check(JSON.stringify((sitemapAlternates.get(urlOf(lang)) ?? []).sort()) === JSON.stringify(head), `${where}: sitemap alternates must equal the head`);
    check(html.includes(`<meta property="og:locale" content="${lang.og}">`), `${where}: og:locale must be ${lang.og}`);
    const ogAlternates = [...html.matchAll(/<meta property="og:locale:alternate" content="([^"]+)">/g)].map(([, og]) => og).sort();
    const otherOgs = LANGS.filter((l) => l !== lang).map((l) => l.og).sort();
    check(JSON.stringify(ogAlternates) === JSON.stringify(otherOgs), `${where}: og:locale:alternate must name every other language once`);
    if (slug === '') check(/<section[^>]*\bid="search"/.test(html), `${where}: the #search section is missing`);
    if (slug === 'guides') {
      const hub = pagePath('guides', lang);
      const own = subdirs(`${DIST}${hub.slice(1)}`).map((name) => `${hub}/${name}`);
      const listed = [...html.matchAll(/<h2[^>]*><a href="([^"]+)"/g)].map(([, href]) => href).sort();
      check(JSON.stringify(listed) === JSON.stringify(own.sort()), `${where}: must list exactly its own language's guides`);
    }
  }
}
// Spec 018: a guide written in another language is self-canonical in that language, with no hreflang alternates.
const localizedGuides = new Set();
for (const lang of LANGS.filter((l) => l.prefix)) {
  for (const name of subdirs(`${DIST}${lang.prefix}/guides`)) {
    const page = `${lang.prefix}/guides/${name}`;
    const url = `${origin}/${page}`;
    const html = readHtml(page);
    localizedGuides.add(`${page}/index.html`);
    check(html.includes(`<html lang="${lang.tag}">`), `${page}: <html lang> must be ${lang.tag}`);
    check(canonicalOf(html) === url, `${page}: must be self-canonical`);
    check(headAlternates(html).length === 0 && !html.includes('og:locale:alternate'), `${page}: must carry no hreflang alternates`);
    check(html.includes(`<meta property="og:locale" content="${lang.og}">`), `${page}: og:locale must be ${lang.og}`);
    check(sitemapAlternates.get(url)?.length === 0, `${page}: must be in the sitemap with no alternates`);
    checkGuideListed(page, jsonLd(html), `${lang.prefix}/guides`);
    checkHero(page, html, `${lang.code}-${name}`);
  }
}
for (const [file, html] of htmlPages) {
  const lang = LANGS.find((l) => l.prefix && file.startsWith(`${l.prefix}/`)) ?? LANGS[0];
  for (const [link] of html.matchAll(/<a\b[^>]*apps\.apple\.com[^>]*>/g)) check(link.includes('data-store='), `${file}: an App Store link must carry data-store: ${link}`);
  const searchLink = `${pagePath('', lang)}#search`;
  if (html.includes('<header')) check(html.includes(`href="${searchLink}"`), `${file}: the header must link ${searchLink}`);
  check(!/\bundefined\b|\[object Object\]/.test(withoutCss(html)), `${file}: a literal "undefined" or "[object Object]" leaked into the page`);
  if (!localizedFiles.has(file) && !localizedGuides.has(file)) {
    check(!/<link rel="alternate" hreflang=|og:locale/.test(html), `${file}: an English-only page must carry no hreflang alternates or og:locale`);
  }
}
const switcherLinks = (html) =>
  [...html.matchAll(/<a href="([^"]+)"[^>]*\shreflang="([^"]+)"[^>]*\sdata-lang-pick=/g)].map(([, href, hreflang]) => `${hreflang} ${href}`);
const menuOf = (html) => html.match(/<details class="lang-menu\b[\s\S]*?<\/details>/)?.[0];
const hubLinks = (html) =>
  [...html.matchAll(/<a\b[^>]*>/g)].map(([tag]) => tag).filter((tag) => /\sclass="hub\b/.test(tag)).map((tag) => tag.match(/\shref="([^"]+)"/)?.[1]);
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
  const slugFor = (lang) => (onGuide ? (hasGuides(lang) ? 'guides' : '') : localizedFiles.get(file) ?? '');
  const links = switcherLinks(menu);
  const want = LANGS.map((lang) => `${lang.hreflang} ${pagePath(slugFor(lang), lang)}`);
  const hubs = LANGS.filter(hasGuides).map((lang) => pagePath('guides', lang));
  check(JSON.stringify(hubLinks(footer)) === JSON.stringify(hubs), `${file}: the footer Guides column must link the guides hub of exactly ${hubs.join(', ')}`);
  check(JSON.stringify(links) === JSON.stringify(want), `${file}: the language switcher must link ${want.join(', ')}`);
  for (const lang of LANGS) {
    const href = pagePath(slugFor(lang), lang);
    const target = fileOf(href);
    check(isFile(`${DIST}${target}`) && canonicalOf(readFileSync(`${DIST}${target}`, 'utf8')) === `${origin}${href}`, `${file}: switcher link ${href} must be its page's canonical`);
  }
  // Spec 012: the header menu offers exactly the footer's links.
  const header = html.match(/<header\b[\s\S]*?<\/header>/)?.[0];
  check(header !== undefined, `${file}: a page with the footer switcher must have the header`);
  const headerMenu = menuOf(header ?? '');
  check(headerMenu !== undefined, `${file}: the header language switcher is missing`);
  check(JSON.stringify(switcherLinks(headerMenu ?? '')) === JSON.stringify(links), `${file}: the header language switcher must link what the footer's does`);
}
const hubUrls = new Set(LANGS.map((lang) => `${origin}${pagePath('guides', lang)}`));
for (const [loc, links] of sitemapAlternates) {
  const want = hubUrls.has(loc) ? LANGS.filter(hasGuides).length : LANGS.length;
  check(links.length === 0 || links.length === want + 1, `sitemap.xml: ${loc} must list ${want} alternates + ${X_DEFAULT}`);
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
check(bundle.includes('googletagmanager.com/gtag/js') === gaOn, 'Bundle: the consent module must carry gtag.js exactly while GA_MEASUREMENT_ID is set');
if (adNetworkSrc) check(bundle.includes(adNetworkSrc), 'Bundle: the consent module must carry the AD_NETWORK_SCRIPT loader while it is set');

// No page names a vendor (Apple aside) or describes how ffly works inside. /privacy and /terms alone name the
// processors that handle app or visitor data (NAMED_PROCESSORS, owner 2026-10-07); every other recipient stays a
// category there too. Fare sources that are also carriers (Ryanair, Volotea...) are left out: a carrier is shown
// wherever a flight is, so banning it would block legitimate UI.
const WIDGET_COPY = { 'coverage notice': ['messages', 'coverage'], 'poll retry line': ['messages', 'reconnecting'] };
// Lookbehind rather than \b: \b is ASCII-only, so it would find "server" inside the French "réserver".
const bannedTerm = (term) => new RegExp(`(?<![\\p{L}\\p{N}])${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'iu');
// Partner offers name no partner on any page (spec 013); these sell through the Trip kit (1B-bots spec 574).
const TRIP_KIT_PARTNERS = ['Trip.com', 'Agoda', 'Yesim', 'EKTA', 'KiwiTaxi', 'Welcome Pickups'];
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
const englishWidget = widgetText(readHtml('search'));
check(englishWidget !== undefined, '/search: the widget data-i18n payload is missing or not JSON');
for (const [what, keys] of Object.entries(WIDGET_COPY)) {
  check(typeof keys.reduce((o, k) => o?.[k], englishWidget) === 'string', `/search: widget ${what} missing from data-i18n`);
}
for (const [file, html] of htmlPages.filter(([, html]) => html.includes('id="search-form"'))) {
  const text = widgetText(html);
  check(text !== undefined, `${file}: the widget data-i18n payload is missing or not JSON`);
  check(JSON.stringify(shape(text)) === JSON.stringify(shape(englishWidget)), `${file}: the widget strings must have the keys of English`);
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
    check(hint?.code === lang.code && hint?.href === pagePath(slug, lang), `${file}: hint ${i} must offer ${pagePath(slug, lang)}`);
    for (const key of ['text', 'open', 'close']) {
      check(typeof hint?.[key] === 'string' && hint[key].trim() !== '', `${file}: empty language hint string ${lang.code}.${key}`);
    }
  }
}
check(!/location\.(?:replace|assign)|location\.href\s*=/.test(bundle), 'Bundle: no script may redirect by language');
const llms = readFileSync(`${DIST}llms.txt`, 'utf8');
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
if (contract112) {
  for (const [file, html] of htmlPages.filter(([, page]) => page.includes('id="search-form"'))) {
    const heading = html.match(/<template id="kit-template">[\s\S]*?<p class="kit-title">([^<]*)<\/p>/)?.[1].trim();
    check(Boolean(heading), `${file}: the Trip kit block needs its "Partner offers" heading`);
  }
  check(readHtml('search').includes('<p class="kit-title">Partner offers</p>'), '/search: the Trip kit block must be headed "Partner offers"');
}
// <link> tags are never shown, and the API preconnect names the host by design.
const copyOf = (html) => copyText(withoutCss(html).replace(/<link\b[^>]*>/g, ''));
const copyPages = [['llms.txt', copyText(llms)], ...htmlPages.map(([file, html]) => [file, copyOf(html)])];
// Spec 016: the web's limit is /meta's. No English page or llms.txt states a web search count but the home FAQ, which
// states web-meta.json's window exactly while that has one (npm run places copies it from /meta).
const { searches_per_window: perWindow, window_hours: windowHours } = JSON.parse(source('src/data/web-meta.json')).tier_limits;
// As searchWindow reads it, in en.ts's singular and plural (home.faq.free.web, every).
const positive = (n) => typeof n === 'number' && n > 0;
const windowPhrase = positive(perWindow) && positive(windowHours)
  ? `${perWindow === 1 ? 'once' : `${perWindow} times`} every ${windowHours === 1 ? 'hour' : `${windowHours} hours`}`
  : undefined;
const englishCopy = copyPages.filter(([where]) => !LANGS.some(({ prefix }) => prefix && where.startsWith(`${prefix}/`)));
// Visible sentences: JSON-LD repeats the page's own text without the spaces that end a sentence.
const sentencesOf = (text) => plainText(text.replace(/<script\b[\s\S]*?<\/script>/g, '')).split(/(?<=[.;:!?])\s/);
const WEB_COUNT = /\b\d+ (?:[a-z]+ ){0,2}(?:searches|times)\b/i;
for (const [where, text] of englishCopy) {
  const counted = sentencesOf(windowPhrase ? text.replaceAll(windowPhrase, '') : text).find((s) => /\bweb\b/i.test(s) && WEB_COUNT.test(s));
  check(counted === undefined, `${where}: no web search count but /meta's (spec 016), found "${counted?.slice(0, 80)}"`);
}
const homeText = plainText(readHtml(''));
check(
  windowPhrase ? homeText.includes(windowPhrase) : !/\b(?:times|once) every\b/.test(homeText),
  `Home: the FAQ must state the web search window exactly as web-meta.json has it (${windowPhrase ?? 'none: no count'})`,
);
// With v2 copy on, "cheaper" and "goes first" are ffly Pro's, never the app's: the pages and the widget's strings.
if (contract112) {
  for (const [where, lines] of [['/search widget', stringsOf(englishWidget)], ...englishCopy.map(([file, text]) => [file, sentencesOf(text)])]) {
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
// Book opens the airline's site or a booking site, so no page may promise the airline's own site.
for (const [where, text] of copyPages) {
  check(!/airline's (?:own )?(?:web)?site(?! or a booking site)/i.test(text), `${where}: must not promise the airline's own site`);
}
check(!/live fares/i.test(copyText(readHtml('search'))), '/search: must not promise live fares');
// /how-it-works draws an empty phone frame (class "screen") for a scene with no screenshot, or English's in its place.
if (appConstant('APP_SHOTS_REQUIRED') === 'true') {
  for (const { code, prefix } of LANGS) {
    const page = `${prefix && `${prefix}/`}how-it-works`;
    const html = readHtml(page);
    const shotLangs = new Set([...html.matchAll(/\/img\/app\/(\w+)\//g)].map(([, lang]) => lang));
    check(!/class="screen"/.test(html) && shotLangs.size === 1 && shotLangs.has(code), `/${page}: an app screenshot in ${code} is missing (missingShots() in src/app-shots.ts lists them)`);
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
