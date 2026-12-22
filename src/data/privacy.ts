import {
  AD_NETWORK,
  ADSENSE_CLIENT,
  APP,
  AUTH,
  CONSENT,
  CONSENT_NEEDED,
  CONTACT_EMAIL,
  EU_REPRESENTATIVE,
  EXTERNAL,
  FEEDBACK,
  GA_MEASUREMENT_IDS,
  OPERATOR,
  OPERATOR_COUNTRY,
  PREFS,
  SERVICE,
  SIGN_IN,
  SIGN_IN_PROVIDERS,
  siteHosts,
  UK_REPRESENTATIVE,
  externalLink,
  mailto,
} from '../app';
import { pathFor } from '../site-pages';
import { HOSTS } from '../site';
import { ADDRESS_ON_REQUEST, PLAY_SUBSCRIPTIONS, legalSections } from './sections';
import type { LegalDocument } from './types';

// #app-store-labels is ios-ffly/Template/PrivacyInfo.xcprivacy and docs/compliance/data-inventory.yaml, in Apple's
// names: scripts/check-legal.mjs reads the inventory and fails on any difference. Change one, change all three, and
// the App Store Connect privacy answers. #play-data-safety is android-ffly docs/compliance/data-inventory.yaml, in
// Play's names, and the Play Console Data safety form (spec 033). Only this page and /terms name processors (Apple, RevenueCat, AppsFlyer,
// Google); every other recipient is a category, and no partner is ever named. The website's ad copy follows
// ADSENSE_CLIENT, its booking-partner script copy AD_NETWORK (per domain), its analytics copy GA_MEASUREMENT_IDS (per domain). Spec 013:
// every line holds for app 1.0 (no accounts) and v2, so sign-in and partner offers are always conditional.
const ADS = Boolean(ADSENSE_CLIENT);
const partnerHosts = (consent: boolean) => HOSTS.filter((host) => AD_NETWORK[host]?.consent === consent).join(' and ');
const PARTNER_ON_CONSENT = partnerHosts(true);
const PARTNER_ALWAYS = partnerHosts(false);
const PARTNER = Boolean(PARTNER_ON_CONSENT || PARTNER_ALWAYS);
const GA_HOSTS = HOSTS.filter((host) => GA_MEASUREMENT_IDS[host]);
const ANALYTICS = GA_HOSTS.length > 0;
const GA_WHERE = GA_HOSTS.length < HOSTS.length ? `On ${GA_HOSTS.join(' and ')}, if` : 'If';
const GOOGLE = ADS || ANALYTICS;
const CONSENT_MONTHS = Math.round(CONSENT.days / 30);
const ATT_SETTINGS = 'iOS Settings &rarr; Privacy &amp; Security &rarr; Tracking';
const AD_MEASUREMENT = "<strong>Ad measurement</strong> in ffly's Settings &rarr; Privacy";
const ANALYTICS_OPT_OUT = "<strong>Share usage analytics</strong> in ffly's Settings &rarr; Privacy";
const ANDROID_AD_ID_SETTINGS = 'Android Settings &rarr; Privacy &rarr; Ads (on some phones, Settings &rarr; Google &rarr; Ads)';

const REPRESENTATIVES = [
  ['EU representative', EU_REPRESENTATIVE],
  ['UK representative', UK_REPRESENTATIVE],
].filter(([, who]) => who);
const REPRESENTATIVE_ROWS = REPRESENTATIVES.map(([role, who]) => `
          <li><strong>${role}:</strong> ${who}</li>`).join('');

const ALL_IDS = [
  'who-we-are', 'representatives', 'app-store-labels', 'play-data-safety', 'not-collected', 'searches', 'app-user-id', 'ip-address',
  'purchases', 'analytics', 'crash-performance', 'attribution', 'live-activity', 'search-alerts', 'deal-alerts', 'feedback', 'on-device',
  'booking-links', 'partner-offers', 'account', 'web-search', 'website', 'legal-bases', 'sharing', 'transfers',
  'security', 'retention', 'rights', 'ccpa', 'children', 'changes', 'contact',
] as const;
const IDS = ALL_IDS.filter((id) => id !== 'representatives' || REPRESENTATIVES.length > 0);
const { number, ref, build } = legalSections(IDS);
export const privacySection = number;

const label = (type: string) => `<span class="label">${type}</span>`;
const cookie = (name: string) => `<code>${name}</code>`;
const GA_COOKIES = `${cookie('_ga')} and ${GA_HOSTS.map((host) => `${cookie(`_ga_${GA_MEASUREMENT_IDS[host]!.replace(/^G-/, '')}`)} (on ${host})`).join(' or ')}`;
const list = (items: readonly string[]) =>
  items.map((item, i) => `<li>${item}${i < items.length - 1 ? ';' : '.'}</li>`).join('\n          ');

const CONSENT_BASES = [
  "Apple's advertising identifier, only after you choose <strong>Allow</strong> when ffly asks (App Tracking Transparency)",
  `attribution with AppsFlyer in the EEA, the UK and Switzerland, on iPhone and Android, only after you turn on ${AD_MEASUREMENT}`,
  ...(ANALYTICS ? ['we measure visits to this website only with your consent'] : []),
  ...(PARTNER_ON_CONSENT ? [`we load our flight booking partner's script on ${PARTNER_ON_CONSENT} only with your consent`] : []),
  ...(ADS ? ['we show personalised ads on this website only with your consent'] : []),
];

const QUOTAS = `Free searches and the ${APP.proName} fair-use limit are counted per device (your installation), per
  account if you sign in, or per IP address.`;

const GOOGLE_ROLES = [
  ...(ANALYTICS ? ['measures visits to this website with Google Analytics'] : []),
  ...(ADS ? ['shows ads on this website with Google AdSense'] : []),
];

// Spec 016: the app signs in with Apple and Google; the website names the providers it offers once sign-in is on there.
const PROVIDER_NAMES = { apple: "Apple's", google: "Google's" } as const;
const WEB_SIGN_IN = (SIGN_IN ? SIGN_IN_PROVIDERS : (['apple', 'google'] as const)).map((p) => PROVIDER_NAMES[p]).join(' and ');

const SIGNED_IN_NOTE = SIGN_IN ? ' If you sign in, it also notes there that you did, so the next page signs you back in.' : '';
// Spec 015: the web search's saved routes, history, passports and ratings stay in the browser.
const LIBRARY_NOTE = `Routes you save, your recent searches and the passports you set stay in your browser's storage and are never
        sent to us. A rating you give a search is kept there too${ANALYTICS ? '; if you accept analytics, it is also counted in our visit measurement, without the trip it rates' : ', and is never sent to us either'}.`;

// The deals page opens on the cities this browser looked at last (DEALS.originsKey).
const DEALS_NOTE =
  "The deals page also keeps the cities you last looked at in your browser's storage, so it opens on them next time, and remembers once you have closed or used its bookmark tip.";

const DELETE_ACCOUNT = `If you have an account, you can delete it in the app's Settings, or by writing to ${mailto(CONTACT_EMAIL)}.`;

const CONTACT_ROWS = `
          <li><strong>Controller:</strong> ${OPERATOR}</li>
          <li><strong>Email:</strong> ${mailto(CONTACT_EMAIL)}</li>
          <li>${ADDRESS_ON_REQUEST}</li>`;

export const PRIVACY: LegalDocument = {
  pageTitle: 'Privacy Policy',
  description: `How the ffly app for iPhone and Android and the websites ${siteHosts()} handle your data: no account needed, sign-in only if you choose it, no location, the advertising identifier only to measure ads (on iPhone, only if you allow tracking), and searches in the app deleted within ${SERVICE.searchRetentionHours} hours.`,
  summaryTitle: 'The short version',
  summaryText: `ffly works without an account. If you choose to sign in with Apple or Google, we keep your email
    address and an account identifier, so your plan applies wherever you sign in. We don't collect your name, phone
    number or location, and we get your email address only if you add it to feedback or sign in. To find routes, we receive the trip you search for. We
    delete a search from the app within ${SERVICE.searchRetentionHours} hours, unless you ask ffly to follow it, and keep a web search's result, with
    nothing that identifies you, until the trip starts, so its link keeps working. We collect usage analytics, crash
    and performance data to improve the app. On iPhone, if you allow tracking, ffly uses Apple's advertising identifier,
    with AppsFlyer, to measure which ads bring people to ffly; on Android, AppsFlyer uses Google's advertising ID for the
    same purpose. In the EEA, the UK and Switzerland, AppsFlyer uses your data only after you turn on Ad measurement. The
    app shows no ads, apart from the partner offers ffly may show for
    your trip${ADS ? ', and this website shows ads only after you choose' : ''}. If you buy through a partner, ffly may
    earn a commission. Apple handles payments on iPhone, and Google Play on Android. We never sell your data for money.`,
  sections: build({
    'who-we-are': {
      title: 'Who We Are',
      content: `
        <p>ffly is an app for iPhone and Android that finds cheap multi-city trips. The controller of your personal data, who decides
        how it is used and is responsible for it, is <strong>${OPERATOR}</strong> ("we", "us"), an individual based in
        ${OPERATOR_COUNTRY}. This policy covers the ffly app and the websites ${siteHosts()}, with their web search; "this
        website" below means either of them.</p>
        <ul>${CONTACT_ROWS}
        </ul>`,
    },
    representatives: {
      title: 'Our Representatives in the EU and the UK',
      content: `
        <p>We are established in ${OPERATOR_COUNTRY}, outside the European Economic Area and the United Kingdom. Under
        Article 27 of the GDPR and of the UK GDPR, we have appointed representatives. You can contact them, instead of
        us or as well as us, about anything in this policy:</p>
        <ul>${REPRESENTATIVE_ROWS}
        </ul>`,
    },
    'app-store-labels': {
      title: 'App Store Privacy Details',
      content: `
        <p>The App Store shows these details on ffly's page for the iPhone app. They are the data types the app declares
        to Apple, in Apple's own names, and the sections below explain each one.</p>
        <ul>
          <li><strong>Data used to track you:</strong> ${label('Device ID')} (Apple's advertising identifier, only if you
          allow tracking; ${ref('attribution')}).</li>
          <li><strong>Data linked to you:</strong> ${label('Search History')} (your trip searches), ${label('Purchase History')}
          (your ${APP.proName} purchases), ${label('User ID')} (a random identifier for your installation, or your account if
          you sign in, never your Apple ID), ${label('Email Address')} (only if you add one to feedback or sign in),
          ${label('Customer Support')} (the feedback you
          send) and ${label('Device ID')} (the device identifiers in ${ref('analytics')}).</li>
          <li><strong>Data not linked to you:</strong> ${label('Product Interaction')} (how the app is used),
          ${label('Crash Data')} and ${label('Performance Data')} (${ref('crash-performance')}).</li>
        </ul>`,
    },
    'play-data-safety': {
      title: 'Google Play Data Safety',
      content: `
        <p>Google Play shows a Data safety section on ffly's page for the Android app. In Google's own names, the
        Android app collects:</p>
        <ul>
          ${list([
            `${label('Device or other IDs')}: the random identifier for your installation (${ref('app-user-id')}), a push token if you allow notifications (${ref('search-alerts')}) and, for attribution, Google's advertising ID (${ref('attribution')})`,
            `${label('Purchase history')}: your ${APP.proName} purchases (${ref('purchases')})`,
            `${label('In-app search history')} and ${label('Other user-generated content')}: the trips you search for (${ref('searches')}), and the searches you follow and deal alerts you save (${ref('search-alerts')}, ${ref('deal-alerts')})`,
            `${label('App interactions')}: how the app is used (${ref('analytics')})`,
            `${label('Crash logs')} and ${label('Diagnostics')} (${ref('crash-performance')})`,
            `${label('Email address')} and ${label('Other in-app messages')}: only if you send feedback (${ref('feedback')})`,
          ])}
        </ul>
        <p>All of it is encrypted in transit. Usage analytics, crash logs and diagnostics are optional: turn off
        ${ANALYTICS_OPT_OUT}. The Android app collects no location.</p>`,
    },
    'not-collected': {
      title: 'What We Do Not Collect',
      content: `
        <ul>
          <li><strong>No account needed.</strong> ffly works without signing up, and we hold no name, phone number,
          password or profile. If you choose to sign in, we keep only what ${ref('account')} lists.</li>
          <li><strong>No location.</strong> You pick places by name.</li>
          <li><strong>No contacts, photos or files</strong> from your phone.</li>
          <li><strong>No payment details.</strong> Apple handles every payment on iPhone, and Google Play on Android.
          We never see your card, your Apple ID password or your Google account password.</li>
          <li><strong>No ads in the app</strong>, apart from the partner offers ffly may show for your trip
          (${ref('partner-offers')}), and no sale of your data for money (${ref('ccpa')}).</li>
        </ul>`,
    },
    searches: {
      title: 'Your Trip Searches',
      content: `
        <p>When you search, ffly sends us the places, dates, nights, priority and flight times you chose. We use them
        only to find your routes. Each search carries the random identifier for your installation
        (${ref('app-user-id')}), so we treat your searches as linked to you.</p>
        <p>To check fares, we ask third-party airline and fare-search websites about the airports and dates in
        your search. We send them nothing that identifies you.</p>`,
    },
    'app-user-id': {
      title: 'Your Installation Identifier',
      content: `
        <p>ffly gives your installation a random identifier, through our subscription provider, RevenueCat, on iPhone
        and Android alike. It is not your Apple ID or your Google account and says nothing about who you are. We use it to:</p>
        <ul>
          ${list([
            `check whether you have ${APP.proName}`,
            `count your free searches and apply the daily fair-use limit of ${APP.proName}`,
          ])}
        </ul>
        <p>${QUOTAS} RevenueCat keeps your purchases under this identifier, or under your account if you sign in, so
        we treat it as linked to you. It is never sent to AppsFlyer.</p>`,
    },
    'ip-address': {
      title: 'Your IP Address',
      content: `
        <p>Like any internet service, we receive the IP address your connection comes from. We use it only to
        apply search limits and to protect ffly from abuse, such as floods of messages. We don't use it
        to locate you or to build a profile of you. The companies in ${ref('sharing')} also see it when ffly or this
        website connects to them.</p>
        <p>${QUOTAS}</p>`,
    },
    purchases: {
      title: 'Subscriptions and Purchases',
      content: `
        <p>${APP.proName} is sold through the App Store as weekly and yearly subscriptions and as one-time
        ${APP.passName} and ${APP.lifetimeName} purchases. Apple handles the payment, under
        ${externalLink(EXTERNAL.applePrivacy, "Apple's Privacy Policy")}.</p>
        <p>In the Android app, ${APP.proName} is sold through Google Play, with the same plans. Google Play charges
        your Google Play account and handles the payment, under ${externalLink(EXTERNAL.googlePrivacy, "Google's Privacy Policy")}.
        To manage or cancel a subscription you bought on Android, go to ${PLAY_SUBSCRIPTIONS}.</p>
        <p>Our subscription provider, RevenueCat, confirms and restores your purchases for us. It receives your
        installation identifier, or your account identifier if you sign in, the details of your ${APP.proName} purchases (product, price, dates and status, as
        Apple or Google Play reports them), your IP address, the device identifiers in ${ref('analytics')} and, on
        Android once attribution starts, Google's advertising ID (${ref('attribution')}), never your name,
        email address or card. It keeps your purchases under your identifier, so we treat your purchase history as
        linked to you. RevenueCat also passes subscription events, such as a purchase, a renewal or a cancellation, to
        AppsFlyer (${ref('attribution')}).</p>`,
    },
    analytics: {
      title: 'Usage Analytics and Device Identifiers',
      content: `
        <p>ffly sends us usage events, such as opening the app, searching, viewing the ${APP.proName} offer, buying
        and the steps of the welcome screens. Each event comes with the app version, the iOS or Android version, the device model, your
        language, region and time zone settings, whether you're on Free or ${APP.proName}, and a random session
        identifier.</p>
        <p>Events also carry device identifiers: a random identifier for this installation, which stays on your iPhone
        if you delete and reinstall ffly; Apple's identifier for vendors (IDFV); and, only if you choose
        <strong>Allow</strong> when ffly asks to track you, Apple's advertising identifier (IDFA). We treat these
        identifiers as linked to you. The advertising identifier is used for tracking, as Apple defines it, to measure
        which ads bring people to ffly (${ref('attribution')}).</p>
        <p>In the Android app, events carry only the random identifier for your installation, never the advertising
        ID. If Android's backup is on, the identifier can come back when you reinstall ffly on the same phone.</p>
        <p>Analytics never include the places you search, your travel dates, the text of your feedback or any contact
        detail. We use the usage events only to understand, in total, how ffly is used, never to profile you or to
        choose ads for you. To stop usage analytics and the reports in ${ref('crash-performance')}, turn off
        ${ANALYTICS_OPT_OUT}, on iPhone or Android.</p>`,
    },
    'crash-performance': {
      title: 'Crash and Performance Data',
      content: `
        <p>If ffly crashes, iOS or Android tells the app the next time it opens, and ffly sends us a summary of
        it: the kind of crash and the app version. It never includes what you searched or typed.</p>
        <p>ffly also sends us how long a search took, why a search failed, and an error code when something unexpected
        happens, such as an answer the app could not read, a lost connection or a purchase check that failed.</p>
        <p>We use both only to find and fix problems. Neither is linked to you.</p>`,
    },
    attribution: {
      title: 'Advertising Attribution',
      content: `
        <p>We want to know which ads and links bring people to ffly, so we spend on the ones that work. This is
        measurement, not targeting: nothing here decides what ffly shows you.</p>
        <ul>
          <li><strong>Apple Search Ads.</strong> If you found ffly through an ad on the App Store, Apple gives the app a
          short-lived token, which ffly sends to us once and which we exchange with Apple for the campaign, ad group
          and keyword that led to the install. It uses no advertising identifier.</li>
          <li><strong>SKAdNetwork.</strong> Apple's own install measurement tells an ad network that one of its ads led
          to an install, without telling it who you are. ffly asks Apple to send a copy of these reports to
          AppsFlyer.</li>
          <li><strong>AppsFlyer.</strong> AppsFlyer Ltd. matches an install to the ad or link that led to it, and
          measures the subscriptions that follow. It receives Apple's advertising identifier, only if you choose
          <strong>Allow</strong> when ffly asks to track you (App Tracking Transparency); Apple's identifier for
          vendors; your IP address; the device model and iOS version; the app version; when ffly is installed and
          opened; the Apple Search Ads token; and subscription events, such as a
          purchase, a renewal or a cancellation, which RevenueCat passes to it. Using the advertising identifier this
          way is tracking under Apple's definition, and the App Store lists it as such.</li>
          <li><strong>On Android</strong>, which has no App Tracking Transparency prompt, AppsFlyer receives Google's advertising ID;
          your IP address; the device model and Android version; the app version; when ffly is installed and opened;
          and subscription events, which RevenueCat passes to it. Outside the EEA, the UK and Switzerland this starts
          when you open ffly. ffly uses the advertising ID only to measure which ads bring people to ffly, never to
          choose ads for you.</li>
        </ul>
        <p><strong>In the EEA, the UK and Switzerland</strong>, ffly tells AppsFlyer that you have not agreed, and
        AppsFlyer does not use your personal data for attribution, until you turn on ${AD_MEASUREMENT}. The advertising
        identifier on iPhone still needs your <strong>Allow</strong> as well. On iPhone, ffly goes by your iPhone's
        region; on Android, by the country of your SIM card or mobile network, else your phone's region, checked on
        your phone. If ffly can't tell, it treats you as being in this group.</p>
        <p><strong>To stop it</strong>, turn off tracking for ffly in ${ATT_SETTINGS}, turn off Ad measurement in
        ffly's Settings &rarr; Privacy, or use ${externalLink(EXTERNAL.appsflyerOptout, "AppsFlyer's opt-out page")}.
        On Android, you can also reset or delete your advertising ID in ${ANDROID_AD_ID_SETTINGS}. Saying no
        changes nothing else in ffly.</p>`,
    },
    'live-activity': {
      title: 'Live Activities',
      content: `
        <p>While a search runs, ffly can show its progress on your Lock Screen and in the Dynamic Island. So that it
        can update while ffly is closed, iOS gives ffly a push token for that one Live Activity, which ffly sends to
        us with the search. We use it only to send that search's progress to your iPhone through Apple's push
        notification service. The push token is deleted with the search, within ${SERVICE.searchRetentionHours}
        hours. You can turn Live Activities off for ffly in iOS Settings.</p>`,
    },
    'search-alerts': {
      title: 'Search Alerts',
      content: `
        <p>If you allow notifications, iOS or Android gives ffly a push token for your phone, which ffly sends to us. Our own
        notification service keeps it under your installation identifier (${ref('app-user-id')}), or your account if
        you sign in. We use it only to send you alerts, through Apple's push notification service on iPhone and Google's
        Firebase Cloud Messaging on Android. Each alert passes through that service on its way to your phone.</p>
        <p>If you tap <strong>Tell me when this gets better</strong> on a search, we keep that search and re-run it from
        time to time, and we send you an alert when it finds a route or a lower price.</p>
        <p>A search you follow stays with us until you stop following it in ffly's Settings, you delete your account, or
        the last date of the search passes. We keep the push token while ffly uses it. When Apple or Google tells us it no longer
        works, or ffly hasn't sent it to us for 90 days, we stop using it and delete it 30 days later. You can have it
        deleted sooner by deleting your account, or by asking us at ${mailto(CONTACT_EMAIL)}. To stop the alerts alone, turn off notifications for ffly in your
        phone's settings.</p>`,
    },
    'deal-alerts': {
      title: 'Deal Alerts and Alert Emails',
      content: `
        <p>You can save deal alerts in the iPhone and Android apps: the airports you fly from, the places you watch and
        the filters you pick, plus your quiet hours, time zone and how many alerts a day you want. We keep them under
        your installation identifier (${ref('app-user-id')}), or your account if you sign in, and check new deals
        against them. We also note which deals we have already sent you, so you never get one twice.</p>
        <p>If you sign in, a deal alert or a search you follow (${ref('search-alerts')}) can also email you. We send
        only to your account's email address (${ref('account')}), and only after you tap the confirmation link we send
        there first; the link expires after 7 days. To write to you in the right language and link to the right website,
        we keep the app's language and the website you signed in on. Emails come from our own mail service, at most one
        deal email a day, and every email has a link that turns emails off at once.</p>
        <p>You can delete a deal alert, turn email off for any alert, or stop following a search in ffly's Settings
        &rarr; Notifications. Deal alerts and the email settings are deleted when you delete them or your account; the
        record of deals already sent is deleted with them.</p>`,
    },
    feedback: {
      title: 'Feedback You Send',
      content: `
        <p>You can send us a message from <strong>Send feedback</strong> in Settings, from a search, or after
        rating a search. Nothing is sent until you tap <strong>Send</strong>. A message contains:</p>
        <ul>
          ${list([
            'what you write, the category you pick, and your star rating if you rated a search',
            "the app version, the iOS or Android version, the device model, the app's language and your plan",
            'if you send it from a search: the places, dates and priority of that search and how it went',
            'your email address, only if you type one in',
            'a random identifier used only for feedback, so we can tell which messages come from the same phone, never your installation identifier or an analytics identifier',
          ])}
        </ul>
        <p>We use it only to read and answer your message and to fix what you report. We store it with the IP
        address it came from, and a copy goes to a messaging service our team uses to read feedback. If you're
        offline, the message waits on your phone for up to ${FEEDBACK.queuedDays} days and is sent once ffly can
        connect.</p>
        <p>Feedback is linked to you. If you'd rather not be contacted, leave the email field empty. To delete
        feedback and the email address you gave, write to ${mailto(CONTACT_EMAIL)}. Write from that address, or
        tell us roughly when you sent it, so we can find it.</p>`,
    },
    'on-device': {
      title: 'Data Kept on Your Phone',
      content: `
        <ul>
          <li><strong>Trips:</strong> your saved searches and their results. Swipe a trip in the Trips list to
          delete it, or on Android use the trip's menu.</li>
          <li><strong>Free-search count:</strong> how many free searches you've used on this phone. On iPhone it
          stays even after you delete the app, so reinstalling doesn't reset it; on Android, Android's backup, if it
          is on, restores it when you reinstall ffly.</li>
          <li><strong>App settings:</strong> things like whether you've finished onboarding, your trip defaults and
          your Ad measurement choice.</li>
          <li><strong>Notifications:</strong> ffly can tell you when a search is ready. It asks first, the
          notifications come from your phone itself, and you can turn them off in your phone's settings. Search
          alerts and deal alerts come from us instead (${ref('search-alerts')}, ${ref('deal-alerts')}).</li>
        </ul>
        <p>None of this is sent to us. On iPhone, deleting the app removes it, except the free-search count and the
        installation identifier in ${ref('analytics')}. On Android, deleting the app removes all of it from your phone,
        but if Android's backup is on, your Google account keeps a copy that can come back when you reinstall ffly.</p>
        <p>${QUOTAS}</p>`,
    },
    'booking-links': {
      title: 'Booking Links and Other Websites',
      content: `
        <p>When you tap <strong>Book</strong>, the airline's site or a booking site opens in a browser inside
        ffly. We don't see the passenger or payment details you enter there. That website's own terms and
        privacy policy apply to what you do on it.</p>
        <p>For some fares, <strong>Book</strong> opens a booking partner's site, which may set its own cookies.
        That link carries ffly's partner identifier, so the partner can pay ffly a commission if you book, at no
        extra cost to you. The identifier is the same for every ffly user: it identifies ffly, not you.</p>`,
    },
    'partner-offers': {
      title: 'Partner Offers',
      content: `
        <p>ffly may show offers from partners: a flight booking partner, and hotel, eSIM, travel insurance and airport
        transfer partners. Opening an offer takes you to that partner's site, whose own terms and privacy policy
        apply and which may set its own cookies. If you book or buy through one, ffly may earn a commission, at no
        extra cost to you.</p>
        <p>A partner link may carry an anonymous tag that names only the platform (the app or this website) and the
        place the offer was shown, so we can count clicks. The tag is the same for every ffly user and never includes
        anything that identifies you.</p>`,
    },
    account: {
      title: 'Signing In',
      content: `
        <p>You can use ffly without an account. The Android app has no sign-in: there, ffly always uses the random
        identifier for your installation (${ref('app-user-id')}). If you choose to sign in, you do so through our sign-in service, with
        Apple or Google, which confirms who you are under its own privacy policy (${ref('sharing')}). We then
        keep:</p>
        <ul>
          ${list([
            'your email address, which with Sign in with Apple may be a private relay address that Apple forwards to you',
            'an account identifier',
          ])}
        </ul>
        <p>We use them only to apply your plan and limits wherever you sign in, in the app and on this website. We
        keep them while your account exists and delete them when you delete it, except what the law requires us to
        keep. ${DELETE_ACCOUNT}</p>
        <p>On this website, ${WEB_SIGN_IN} sign-in tools load only when you choose to sign in, and signing out
        removes the website's sign-in cookie.</p>`,
    },
    'web-search': {
      title: `Web Search on ${siteHosts()}`,
      content: `
        <p>You can search on the home page and on the <a href="${pathFor('search')}">web search</a> page. A web
        search sends us your places, dates and nights. It sends no app identifier, and your search isn't stored
        with your IP address. We use your IP address only to count your free web searches for the day.</p>
        <p>Your browser remembers your latest search until you close the tab, so reloading the page keeps it. The
        page's address carries the places, dates and nights of your search, so you can share it.</p>
        <p>When a web search finishes, we keep its result without anything that identifies you, so anyone who opens
        the link to the same search sees that result until the trip's first day. Searches from the app are still
        deleted within ${SERVICE.searchRetentionHours} hours, unless you follow them (${ref('search-alerts')}).</p>
        <p>If you choose <strong>Notify me</strong>, your browser asks whether this website may send you
        notifications, and tells you when your routes are ready while the tab is open. Nothing is asked until you
        choose it, the notification comes from your browser itself, and you can turn it off in your browser's
        settings.</p>
        <p>Results show <strong>Book</strong> links, which open the airline's site or a booking site in a new tab.
        A booking partner's site may set its own cookies, and its link carries ffly's partner identifier, the same
        for every ffly user, so the partner can pay ffly a commission if you book, at no extra cost to you
        (${ref('booking-links')}).</p>`,
    },
    website: {
      title: 'This Website and Cookies',
      content: `
        <p>This website remembers your search choices in small cookies that only this website reads, so the search
        is filled in next time:</p>
        <ul>
          ${list([
            `${cookie(PREFS.from.cookie)} and ${cookie(PREFS.back.cookie)}: where you start and come back to, for ${PREFS.from.days} days`,
            `${cookie(PREFS.cities.cookie)}: the cities you picked, for ${PREFS.cities.days} days`,
            `${cookie(PREFS.nudge.cookie)}: which tip about the app it showed you last, for ${PREFS.nudge.days} days`,
            ...(CONSENT_NEEDED ? [`${cookie(CONSENT.cookie)}: your answer to the cookie banner, for about ${CONSENT_MONTHS} months`] : []),
            ...(SIGN_IN ? [`${cookie(AUTH.cookie)}: keeps you signed in, if you sign in, until you sign out, for up to ${AUTH.days} days`] : []),
          ])}
        </ul>
        <p>Its cookies never remember your travel dates. It also keeps the list of cities in your browser's storage, so the
        search opens quickly; that list is the same for everyone. Once you pick a language or close the note offering
        this page in your language, it remembers that there too, so the note does not come back.${SIGNED_IN_NOTE} ${LIBRARY_NOTE} ${DEALS_NOTE} You can delete these
        cookies and this storage in your browser at any time.</p>
        ${ADS
          ? `<p>This website shows ads from Google AdSense. Before any AdSense ad loads, Google's consent message asks whether
        you agree to personalised ads, and remembers your choice. If you don't agree, you may still see ads that are
        not personalised, which Google may still measure and limit where the law allows. You can change your choice
        at any time from the link the consent message adds to the page. Google receives your IP address and details
        of your browser and device, and may set its own cookies.</p>`
          : ''}
        ${ADS ? '' : `<p>This website shows no ads, apart from the partner offers ffly may show for your trip (${ref('partner-offers')}).</p>`}
        ${PARTNER
          ? `<p>${PARTNER_ON_CONSENT ? `On ${PARTNER_ON_CONSENT}, this website loads our flight booking partner's script only if you
        choose <strong>Accept</strong> in the banner. ` : ''}${PARTNER_ALWAYS ? `On ${PARTNER_ALWAYS}, this website loads our flight
        booking partner's script on every visit, whatever you choose in the banner and whether or not your browser sends
        the Global Privacy Control signal. ` : ''}The partner can pay ffly a commission when you book with it, at no extra cost to you. Loading the
        script sends the partner your IP address and details of your browser and device, and it keeps a small note in
        your browser's storage. It sets no cookies.</p>`
          : ''}
        ${ANALYTICS
          ? `<p>${GA_WHERE} you agree, this website uses Google Analytics, from Google, to measure visits, so we can see what
        helps and improve the site. It measures the pages you visit, how you use the site, your device and browser
        type, and your approximate location, worked out from your IP address. Google receives your IP address and
        details of your browser and device, and sets the cookies ${GA_COOKIES} to tell
        visits apart, for about 2 years. We have turned off Google's advertising features and signals, so this is not
        used for advertising and builds no profile of you across other websites. Nothing is measured until you choose
        <strong>Accept</strong> in the banner.
        ${externalLink(EXTERNAL.googlePartnerSites, 'How Google uses data from sites that use its services')}.</p>`
          : '<p>This website runs no analytics.</p>'}
        ${CONSENT_NEEDED
          ? `<p>If you choose <strong>Reject</strong>, nothing that needs your consent loads. If your browser sends the
        Global Privacy Control signal, this website treats it as <strong>Reject</strong> and doesn't show the banner.
        To change your choice or withdraw your consent, choose <strong>Cookie settings</strong> at the bottom of any
        page.${ANALYTICS ? ' Withdrawing removes the analytics cookies.' : ''}</p>`
          : ''}
        <p>Our hosting provider receives your IP address and basic details of each visit to deliver the page and
        protect the site.</p>`,
    },
    'legal-bases': {
      title: 'Why We Process This Data',
      content: `
        <p>Where the GDPR, the UK GDPR or similar laws apply, we rely on:</p>
        <ul>
          <li><strong>Performance of a contract</strong>, to provide ffly: running your searches, the installation
          identifier, checking and restoring your purchases, the free-search count, the push token that updates a
          Live Activity, the search alerts, deal alerts and alert emails you ask for, and your account, if you sign in.</li>
          <li><strong>Your consent</strong>: ${CONSENT_BASES.join('; ')}. You can withdraw consent at any time, as
          ${ref('attribution')} and ${ref('website')} describe, without affecting what happened before.</li>
          <li><strong>Our legitimate interests</strong>: usage analytics, crash and performance data, to improve ffly
          and fix faults; your IP address and search limits, to keep ffly fair and protect it from abuse; the Apple
          Search Ads campaign report, and attribution with Google's advertising ID on Android outside the EEA, the UK
          and Switzerland, to learn which ads work; feedback and any email address you add, to answer you
          and fix what you report; ${PARTNER_ALWAYS ? '' : 'and '}remembering your search choices on this website${PARTNER_ALWAYS ? `; and loading our
          flight booking partner's script on ${PARTNER_ALWAYS}, which helps fund ffly` : ''}. We have weighed these against your interests, and you can object at any time (${ref('rights')}).</li>
          <li><strong>Legal obligations</strong>: keeping the records the law requires and answering lawful requests
          from authorities.</li>
        </ul>`,
    },
    sharing: {
      title: 'Who Receives Data',
      content: `
        <p>These are the companies that handle personal data from the app or this website. Each receives only what
        its part of ffly needs.</p>
        <ul>
          <li><strong>Apple Inc.</strong> sells ${APP.proName} on the App Store and handles payments and refunds,
          delivers Live Activity updates and search alerts through its push notification service, provides the Apple Search Ads
          campaign report and SKAdNetwork, and, if you choose to sign in with Apple, confirms who you are
          (${ref('account')}). Apple does this as an independent company, under
          ${externalLink(EXTERNAL.applePrivacy, "Apple's Privacy Policy")}.</li>
          <li><strong>RevenueCat, Inc.</strong>, our subscription provider, confirms and restores your
          ${APP.proName} purchases and passes subscription events to AppsFlyer (${ref('purchases')}).
          ${externalLink(EXTERNAL.revenuecatPrivacy, "RevenueCat's Privacy Policy")}.</li>
          <li><strong>AppsFlyer Ltd.</strong> measures which ads and links bring people to ffly (${ref('attribution')}).
          ${externalLink(EXTERNAL.appsflyerPrivacy, "AppsFlyer's Privacy Policy")}.</li>
          <li><strong>Google LLC</strong> sells ${APP.proName} on Google Play and handles payments and refunds for the
          Android app, as an independent company (${ref('purchases')}); delivers our alerts to Android phones
          (${ref('search-alerts')});${GOOGLE ? ` ${GOOGLE_ROLES.join(' and ')}, only if you agree (${ref('website')});` : ''} and, if
          you choose to sign in with Google, confirms who you are as an independent company (${ref('account')}).
          ${externalLink(EXTERNAL.googlePrivacy, "Google's Privacy Policy")}.</li>
          <li><strong>Our hosting providers</strong> run ffly and this website for us.</li>
          <li><strong>A messaging service our team uses to read feedback</strong> receives a copy of each message
          (${ref('feedback')}).</li>
          <li><strong>Our partners</strong>, a flight booking partner and hotel, eSIM, travel insurance and airport
          transfer partners, receive what you do on their sites once you open a partner link or offer
          (${ref('booking-links')}, ${ref('partner-offers')})${PARTNER ? `, and the flight booking partner receives your
          IP address and browser details through its script on this website, as ${ref('website')} describes` : ''}.</li>
          <li><strong>Airline and fare-search websites</strong> receive the airports and dates of your search, never
          anything that identifies you (${ref('searches')}).</li>
        </ul>
        <p>RevenueCat, AppsFlyer, ${GOOGLE ? 'Google and ' : ''}our hosting providers handle personal data on our
        behalf, under contracts that require them to protect it at least as well as this policy does. We may also
        disclose data when the law requires it. We don't sell personal data for money or pass it to data
        brokers.</p>`,
    },
    transfers: {
      title: 'International Transfers',
      content: `
        <p>We are based in ${OPERATOR_COUNTRY}, outside the European Economic Area and the United Kingdom, and
        ${OPERATOR_COUNTRY} has no adequacy decision from either. When you use ffly from the EEA, the UK or
        Switzerland, your data therefore reaches us outside them, and some of the companies in ${ref('sharing')}
        handle it in the United States or other countries.</p>
        <p>Where the law requires a safeguard for such a transfer, we and our providers rely on the European
        Commission's Standard Contractual Clauses, with the UK International Data Transfer Addendum for data from the
        UK and the Swiss amendments for data from Switzerland, together with encryption in transit. You can ask us
        for a copy of these safeguards at ${mailto(CONTACT_EMAIL)}.</p>`,
    },
    security: {
      title: 'Security',
      content: `
        <p>Everything ffly sends is encrypted in transit, and access to your data is limited to us and to the
        companies in ${ref('sharing')}, for their part of ffly. No system is perfectly secure: if a breach of your
        personal data is likely to put you at risk, we will tell you and the authorities as the law requires.</p>`,
    },
    retention: {
      title: 'How Long We Keep Data',
      content: `
        <ul>
          <li>Searches in the app are deleted within ${SERVICE.searchRetentionHours} hours, with the push token of
          their Live Activity. A search you follow stays until you stop following it, you delete your account, or its last
          date passes; its push token is deleted 30 days after ffly stops using it, at most 120 days after ffly last sent it
          to us (${ref('search-alerts')}). A web search's result is kept, without anything that identifies you, until the trip's
          first day, then deleted.</li>
          <li>${QUOTAS} The web search's free-search count resets daily, and so does the ${APP.proName} fair-use
          count. We keep your in-app free-search count only as long as the Free limit needs it.</li>
          <li>If you sign in, your email address and account identifier are kept while your account exists and
          deleted when you delete it, except what the law requires us to keep.</li>
          <li>Deal alerts, their email settings and the record of deals already sent are kept until you delete the
          alert or your account (${ref('deal-alerts')}).</li>
          <li>Feedback is kept to answer it and prevent abuse. You can ask us to delete it at any time.</li>
          <li>Usage analytics, crash and performance data and the device identifiers are kept only as long as we need
          them to understand how ffly is used and to fix faults, then combined into totals or deleted.</li>
          <li>AppsFlyer keeps attribution data only as long as our contract with it allows, to measure our campaigns,
          then deletes it.</li>
          <li>Apple, Google and RevenueCat keep purchase records as needed for refunds, accounting and fraud prevention, and
          as tax law requires.</li>
          <li>Our hosting provider keeps visit logs for this website briefly.</li>${ANALYTICS ? `
          <li>Website analytics, if you agreed to them, are kept only as long as we need them to understand how
          this website is used, then deleted. The cookies last as long as ${ref('website')} says.</li>` : ''}
        </ul>`,
    },
    rights: {
      title: 'Your Rights',
      content: `
        <p>Depending on where you live, and in the EEA, the UK and Switzerland in any case, you have the right to:</p>
        <ul>
          ${list([
            'access your personal data and get a copy of it',
            'correct it if it is wrong',
            'delete it',
            'receive the data you gave us in a portable, machine-readable form',
            'object to processing based on our legitimate interests',
            'restrict how we use it while a question about it is settled',
            `withdraw your consent at any time, without affecting what happened before (${ref('attribution')}, ${ref('website')})`,
          ])}
        </ul>
        <p>If you haven't signed in, we usually can't tell which records are yours, unless you added your email
        address to feedback. Tell us what you can, such as the email address you used or roughly when you sent
        feedback. We may ask for something that confirms your identity before we act, so we never hand your data to
        someone else. We answer within one month; if a request is complex, we may take up to two more months and will
        tell you why.</p>
        <ul>
          <li>Delete trips in the Trips list, or delete the app to remove the data on your phone.</li>
          <li>${DELETE_ACCOUNT}</li>
          <li>Manage or cancel a ${APP.proName} subscription in your Apple ID account settings, or, if you bought it on
          Android, in ${PLAY_SUBSCRIPTIONS}.</li>
          <li>Ask us to delete feedback you sent (${ref('feedback')}).</li>
          <li>Turn off tracking and Ad measurement, or reset your advertising ID on Android (${ref('attribution')}).</li>
          <li>Turn off ${ANALYTICS_OPT_OUT} (${ref('analytics')}).</li>
        </ul>
        <p>To make a request, email ${mailto(CONTACT_EMAIL)}. You can also complain to the data protection authority
        where you live or work, or where you think the law was broken; we would rather you came to us first. We make no
        decisions about you based solely on automated processing, including profiling, that have legal or similarly
        significant effects on you.</p>`,
    },
    ccpa: {
      title: 'California and Other US State Privacy Rights',
      content: `
        <p>If you live in California, the California Consumer Privacy Act, as amended by the California Privacy Rights
        Act, gives you the rights below, and this section is our notice at collection. We give residents of other US
        states with similar laws the same rights.</p>
        <ul>
          <li><strong>Categories we collect:</strong> identifiers (the installation identifier, device identifiers, a push token if you allow notifications,
          the advertising identifier on iPhone if you allow tracking, Google's advertising ID on Android, your IP address, an email address you add to feedback, and the
          email address and account identifier if you sign in);
          commercial information (your ${APP.proName} purchases); internet or other electronic network activity (usage
          events, crash and performance data, your searches, and website analytics if you agree); and the content of
          feedback you send. We collect them from you and your device, for the purposes in ${ref('legal-bases')}, and
          keep them as ${ref('retention')} says.</li>
          <li><strong>Categories we disclose</strong> for business purposes: identifiers and commercial information to
          RevenueCat and our hosting providers; identifiers and internet activity to AppsFlyer${ANALYTICS ? ', and on this website to Google if you agree' : ''}${PARTNER
            ? `; and identifiers and internet activity to our flight booking partner${PARTNER_ON_CONSENT ? ` on ${PARTNER_ON_CONSENT} if you agree` : ''}${PARTNER_ON_CONSENT && PARTNER_ALWAYS ? ' and' : ''}${PARTNER_ALWAYS ? ` on ${PARTNER_ALWAYS} on every visit` : ''}` : ''}.</li>
          <li><strong>Sharing.</strong> Giving AppsFlyer your advertising identifier and related identifiers to
          measure which ads bring people to ffly counts as "sharing" for cross-context behavioural advertising under
          California law. To opt out, choose <strong>Ask App Not to Track</strong> when ffly asks, turn off tracking
          for ffly in ${ATT_SETTINGS}, or use ${externalLink(EXTERNAL.appsflyerOptout, "AppsFlyer's opt-out page")}.
          On Android, delete your advertising ID in ${ANDROID_AD_ID_SETTINGS}, or use the same opt-out page.
          This website honours the Global Privacy Control signal (${ref('website')}).</li>
          <li><strong>No sale.</strong> We do not sell personal information for money, and have not done so in the
          past 12 months.</li>
          <li><strong>No sensitive personal information.</strong> We don't collect sensitive personal information as
          the law defines it, such as your precise location, and don't use any to infer things about you.</li>
          <li><strong>Your rights:</strong> to know what we collect, use and disclose; to delete it; to correct it;
          and to opt out of sharing. Make a request at ${mailto(CONTACT_EMAIL)}; an authorised agent may act for you
          with your signed permission, and we check requests as ${ref('rights')} describes. We will not treat you
          differently for using these rights.</li>
        </ul>`,
    },
    children: {
      title: "Children's Privacy",
      content: `
        <p>ffly isn't meant for children. We don't knowingly collect personal data from anyone under 13, or under 16
        in the EEA and the UK, unless the law of their country sets a lower age for consenting to online services. If
        you think a child has given us personal data, contact us and we'll delete it.</p>`,
    },
    changes: {
      title: 'Changes to This Policy',
      content: `
        <p>We may update this policy as ffly changes, and we'll post the new version here with a new effective date.
        If a change is material, such as a new kind of data or a new purpose, we'll announce it here at least 30 days
        before it takes effect, and the app asks you to accept the new version before you carry on. If we start
        collecting a new kind of data, the app version that collects it ships with updated App Store and Google Play
        details.</p>`,
    },
    contact: {
      title: 'Contact Us',
      content: `
        <ul>${CONTACT_ROWS}${REPRESENTATIVE_ROWS}
          <li><strong>Support:</strong> <a href="${pathFor('support')}">ffly Support</a></li>
        </ul>`,
    },
  }),
};
