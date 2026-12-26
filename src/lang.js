// The planet speaks Korean. Its English page (en/index.html, made by scripts/english-page.mjs)
// has every text looked up in lang-en.js, by the Korean it stands for.
export const LANG = globalThis.document?.documentElement?.lang === 'en' ? 'en' : 'ko';
const words = new Map(LANG === 'en' ? Object.entries((await import('./lang-en.js')).WORDS) : []);

/**
 * A text in the language of the page: t('장미'), or t`${count}건` with its values. In lang-en.js the
 * values are `{}`, or `{2}` where the order changes. `#where` at the end of a text tells two uses of
 * one Korean word apart, and is never shown.
 */
export function t(text, ...values) {
  const korean = typeof text === 'string' ? text : text.join('{}');
  const found = (words.get(korean) ?? korean).replace(/#[a-z]+$/, '');
  if (!values.length) return found;
  let next = 0;
  return found.replace(/\{(\d?)\}/g, (_, place) => values[place ? place - 1 : next++]);
}

/** `{ "ko": …, "en": … }`, the way the files in config/ hold a text (or a list of them) in both languages. */
export const isPair = (value) => value?.constructor === Object && 'ko' in value && Object.keys(value).every((key) => key === 'ko' || key === 'en');

/** Every text of a loaded file or a table in one language; what has no translation stays as it is. */
export function localize(value, lang = LANG) {
  if (typeof value === 'string') return lang === 'ko' ? value : words.get(value) ?? value;
  if (Array.isArray(value)) return value.map((part) => localize(part, lang));
  if (isPair(value)) return value[lang] ?? localize(value.ko, lang);
  if (value?.constructor === Object) return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, localize(part, lang)]));
  return value;
}

/** A resident is called by `kor` on the Korean page and by `name` on the English one; either is enough. */
export const residentName = (agent, lang = LANG) => (lang === 'en' ? agent?.name || agent?.kor : agent?.kor || agent?.name) ?? '';

/** The address of a file of the site, whichever page asks for it. */
export const siteFile = (path) => new URL(path, new URL('../', import.meta.url)).href;
