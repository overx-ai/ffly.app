import { LANGS, localeOf, type Host, type Lang } from './i18n/locales';

// The host that builds every language: ffly.app keeps copies of the languages canonical elsewhere (ru at /ru).
const MAIN_HOST = LANGS[0].host;

export const HOSTS: readonly Host[] = [...new Set(LANGS.map((l) => l.host))];

// The build's `site` (astro.config.mjs, PUBLIC_SITE_URL), with no trailing slash. Astro always sets it; vitest may not.
export const siteOrigin = (import.meta.env.SITE ?? `https://${MAIN_HOST}`).replace(/\/$/, '');

// The edition, and the domain named in copy: the LANGS host the build's `site` is on, else (a preview, localhost)
// the main one.
export const SITE_HOST: Host = LANGS.find((l) => l.host === new URL(siteOrigin).host)?.host ?? MAIN_HOST;

export const BUILD_LANGS = SITE_HOST === MAIN_HOST ? LANGS : LANGS.filter((l) => l.host === SITE_HOST);

const rootLangOf = (host: Host): Lang => LANGS.find((l) => l.host === host)!.code;

export const ROOT_LANG = rootLangOf(SITE_HOST);

// The languages under a prefix in this build: the src/pages/[lang] routes.
export const PREFIXED_LANGS = BUILD_LANGS.filter((l) => l.code !== ROOT_LANG);

export const isBuilt = (lang: Lang) => BUILD_LANGS.some((l) => l.code === lang);

// A language's URL prefix on a host: none for the host's root language (en on ffly.app, ru on ffly.by).
export const prefixOn = (lang: Lang, host: Host = SITE_HOST) => (rootLangOf(host) === lang ? '' : localeOf(lang).prefix);

export const originOf = (host: Host) => (host === SITE_HOST ? siteOrigin : `https://${host}`);
