import { PREFIXED_LANGS } from '../site';

// getStaticPaths for src/pages/[lang]/*: the root language is served at the root.
export const langPaths = () => PREFIXED_LANGS.map((l) => ({ params: { lang: l.prefix }, props: { lang: l.code } }));
