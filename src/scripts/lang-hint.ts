import { LANG_HINT } from '../app';
import { hintLang, isSettled, settle, type LangHintEntry } from './lang-hint-state';

const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
})();

// A browser without popovers keeps the links in the bar, and throws on this selector.
const POPOVERS = CSS.supports('selector(:popover-open)');

const openMenu = () => document.querySelector<HTMLDetailsElement>('.lang-menu[open]');

const targetElement = (event: Event) => (event.target instanceof Element ? event.target : null);

const closeMenuOutside = (target: EventTarget | null) => {
  const menu = openMenu();
  if (menu && target instanceof Node && !menu.contains(target)) menu.open = false;
};

// The same page in another language keeps its query (a deals board's cities, a search), read at the click because the
// page rewrites its address as it goes.
function keepQuery(target: Element | null) {
  const link = target?.closest<HTMLAnchorElement>('a[data-same-page]');
  if (link) link.search = location.search;
}

document.addEventListener('auxclick', (event) => keepQuery(targetElement(event)));
document.addEventListener('click', (event) => {
  const target = targetElement(event);
  keepQuery(target);
  const pick = target?.closest<HTMLElement>('[data-lang-pick]');
  if (pick?.dataset.langPick) settle(storage, pick.dataset.langPick);
  closeMenuOutside(target);
  // The menu's fragment links glide within the page, which would leave the popover over the target.
  if (POPOVERS && target?.closest('#site-menu a')) document.querySelector<HTMLElement>('#site-menu:popover-open')?.hidePopover();
});

// Tabbing past the open menu would leave its panel over the next focused control.
document.addEventListener('focusin', (event) => closeMenuOutside(event.target));

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const menu = openMenu();
  if (!menu) return;
  const hadFocus = menu.contains(document.activeElement);
  menu.open = false;
  if (hadFocus) menu.querySelector('summary')?.focus();
});

function showHint(card: HTMLElement) {
  const hints: LangHintEntry[] = JSON.parse(card.dataset.hints ?? '[]');
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  const codes = hints.map((h) => h.code);
  const code = hintLang(languages, card.dataset.lang, codes, isSettled(storage));
  const hint = hints.find((h) => h.code === code);
  const text = card.querySelector<HTMLElement>('[data-hint-text]');
  const open = card.querySelector<HTMLAnchorElement>('[data-hint-open]');
  const close = card.querySelector<HTMLButtonElement>('[data-hint-close]');
  if (!hint || !text || !open || !close) return;
  card.lang = hint.tag;
  card.classList.toggle('other-script', hint.system);
  text.textContent = hint.text;
  open.textContent = hint.open;
  open.href = hint.href;
  open.hreflang = hint.hreflang;
  open.dataset.langPick = hint.code;
  close.setAttribute('aria-label', hint.close);
  close.addEventListener('click', () => {
    settle(storage, LANG_HINT.dismissed);
    const hadFocus = card.contains(document.activeElement);
    card.hidden = true;
    if (hadFocus) document.querySelector<HTMLElement>('.lang-menu summary')?.focus();
  });
  card.hidden = false;
}

const card = document.getElementById('lang-hint');
if (card) showHint(card);
