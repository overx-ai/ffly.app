import type { Lang } from './locales';

// Languages whose `deals`, `howItWorks` and `common.nav.deals`/`howItWorks` still hold the English draft as a
// placeholder. Each is written natively (never machine-translated), then leaves this list.
export const NATIVE_PENDING: readonly Lang[] = ['de', 'fr', 'es', 'it', 'nl', 'pl', 'pt', 'ru', 'sv', 'da', 'nb', 'fi'];
