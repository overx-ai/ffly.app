import { DEAL_CITIES, type DealCityCode } from './app';
import { localeOf, type Lang } from './i18n/locales';

export const SEEDED_CITIES: DealCityCode[] = DEAL_CITIES.filter((c) => c.seeded).map((c) => c.code);

// getStaticPaths of /deals/{city} and /{prefix}/deals/{city}: seeded hubs only, the slug the lowercase city code.
export const dealCityPaths = (langs: readonly Lang[]) =>
  langs.flatMap((lang) =>
    SEEDED_CITIES.map((city) => ({
      params: { ...(localeOf(lang).prefix ? { lang: localeOf(lang).prefix } : {}), city: city.toLowerCase() },
      props: { lang, city },
    })),
  );
