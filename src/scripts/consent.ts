import { AD_NETWORK_SCRIPT, CONSENT_NEEDED, EVENTS, GA_MEASUREMENT_ID, GTAG_SCRIPT, PARTNER_NEEDS_CONSENT } from '../app';
import { CHOICES, analyticsCookies, choiceCookie, expiryCookies, initialChoice, loadsFor, mustReload, readChoice, setAnalytics, shouldShowBanner, type Choice, type Gtag } from './consent-state';
import { loadScript } from './load-script';
import { track } from './track';

declare global {
  interface Window {
    dataLayer: unknown[];
  }
  interface Navigator {
    globalPrivacyControl?: boolean;
  }
}

const appendScript = (src: string, data?: Record<string, string>) => void loadScript(src, data).catch(() => undefined);

// Consent Mode v2, basic: nothing from Google loads before Accept, and then only analytics storage is granted.
function loadAnalytics(id: string) {
  window.dataLayer = window.dataLayer || [];
  // gtag.js only reads Arguments objects from the dataLayer; a pushed array is ignored.
  const gtag: Gtag = function () {
    window.dataLayer.push(arguments);
  };
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
  });
  gtag('consent', 'update', { analytics_storage: 'granted' });
  gtag('js', new Date());
  gtag('config', id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  setAnalytics(gtag);
  appendScript(GTAG_SCRIPT(id));
}

const loaded = { analytics: false, partner: false };

function load(choice: Choice | undefined) {
  const next = loadsFor(choice, PARTNER_NEEDS_CONSENT);
  if (next.analytics && !loaded.analytics && GA_MEASUREMENT_ID) loadAnalytics(GA_MEASUREMENT_ID);
  if (next.partner && !loaded.partner && AD_NETWORK_SCRIPT) appendScript(AD_NETWORK_SCRIPT, { cmpAb: '2' });
  loaded.analytics ||= next.analytics;
  loaded.partner ||= next.partner;
}

function start() {
  const banner = document.getElementById('consent');
  if (!banner) return;
  let choice = initialChoice(readChoice(document.cookie), navigator.globalPrivacyControl === true);
  let opener: HTMLElement | undefined;

  // Hiding the banner drops the focus of a keyboard user: hand it to what opened the banner, or on first load
  // to the page itself, so the next Tab continues in the page rather than leaving it.
  const restoreFocus = () => {
    if (opener) return opener.focus();
    const main = document.getElementById('main');
    if (!main) return;
    main.tabIndex = -1;
    main.focus({ preventScroll: true });
  };

  const choose = (next: Choice) => {
    const previous = choice;
    const hadFocus = banner.contains(document.activeElement);
    document.cookie = choiceCookie(next);
    choice = next;
    banner.hidden = true;
    if (hadFocus) restoreFocus();
    if (mustReload(previous, next)) location.reload();
    else load(next);
  };

  for (const option of CHOICES) {
    banner.querySelector(`[data-consent="${option}"]`)?.addEventListener('click', () => choose(option));
  }
  for (const button of document.querySelectorAll<HTMLElement>('[data-consent-open]')) {
    button.addEventListener('click', () => {
      opener = button;
      banner.hidden = false;
      banner.querySelector<HTMLElement>('button')?.focus();
    });
  }

  // Withdrawal reloads the page: gtag rewrites its cookies as the old page unloads, so they are expired on the new one.
  load(choice);
  if (choice !== 'granted') for (const cookie of expiryCookies(analyticsCookies(document.cookie), location.hostname)) document.cookie = cookie;
  banner.hidden = !shouldShowBanner(CONSENT_NEEDED, choice);
}

if (CONSENT_NEEDED) start();
else load(undefined);

// Delegated, because result rows are cloned in after load.
document.addEventListener('click', (event) => {
  const placement = (event.target as Element).closest<HTMLElement>('[data-store]')?.dataset.store;
  if (placement) track(EVENTS.store, { placement });
});
