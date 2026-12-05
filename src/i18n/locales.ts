// Each host's first language lives at its root (en on ffly.app, ru on ffly.by); every other under its prefix (/de/search).
// `tag` drives <html lang>, every Intl format and the "Searched" date; `hreflang` the alternates; `host` the canonical
// domain (spec 025). The editions (src/site.ts) are derived from it.
export const LANGS = [
  { code: 'en', prefix: '', hreflang: 'en', tag: 'en-GB', og: 'en_GB', host: 'ffly.app', name: 'English' },
  { code: 'de', prefix: 'de', hreflang: 'de', tag: 'de', og: 'de_DE', host: 'ffly.app', name: 'Deutsch' },
  { code: 'fr', prefix: 'fr', hreflang: 'fr', tag: 'fr', og: 'fr_FR', host: 'ffly.app', name: 'Français' },
  { code: 'es', prefix: 'es', hreflang: 'es', tag: 'es', og: 'es_ES', host: 'ffly.app', name: 'Español' },
  { code: 'it', prefix: 'it', hreflang: 'it', tag: 'it', og: 'it_IT', host: 'ffly.app', name: 'Italiano' },
  { code: 'nl', prefix: 'nl', hreflang: 'nl', tag: 'nl', og: 'nl_NL', host: 'ffly.app', name: 'Nederlands' },
  { code: 'pl', prefix: 'pl', hreflang: 'pl', tag: 'pl', og: 'pl_PL', host: 'ffly.app', name: 'Polski' },
  { code: 'pt', prefix: 'pt', hreflang: 'pt-PT', tag: 'pt-PT', og: 'pt_PT', host: 'ffly.app', name: 'Português' },
  { code: 'ru', prefix: 'ru', hreflang: 'ru', tag: 'ru', og: 'ru_RU', host: 'ffly.by', name: 'Русский' },
  { code: 'sv', prefix: 'sv', hreflang: 'sv', tag: 'sv', og: 'sv_SE', host: 'ffly.app', name: 'Svenska' },
  { code: 'da', prefix: 'da', hreflang: 'da', tag: 'da', og: 'da_DK', host: 'ffly.app', name: 'Dansk' },
  { code: 'nb', prefix: 'no', hreflang: 'nb', tag: 'nb', og: 'nb_NO', host: 'ffly.app', name: 'Norsk' },
  { code: 'fi', prefix: 'fi', hreflang: 'fi', tag: 'fi', og: 'fi_FI', host: 'ffly.app', name: 'Suomi' },
] as const;

export type Locale = (typeof LANGS)[number];
export type Lang = Locale['code'];
export type Host = Locale['host'];

// English: the language of the English-only pages (support, legal, English guides) and of x-default, on every edition.
// The language at a build's root is ROOT_LANG (src/site.ts).
export const DEFAULT_LANG: Lang = 'en';

export const X_DEFAULT = 'x-default';

export const localeOf = (lang: Lang): Locale => LANGS.find((l) => l.code === lang)!;

// Another language's words in another script (Русский on a Latin page) take the system font, so the page never
// downloads a font for them.
const LATIN = /^[\p{Script=Latin}\s]+$/u;
export const otherScript = (other: Locale, page: Lang) => other.code !== page && !LATIN.test(other.name);

export const shortCode = (l: Locale) => (l.prefix || l.code).toUpperCase();
