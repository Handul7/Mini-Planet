// The planet speaks Korean. Its English page (en/index.html, made by scripts/english-page.mjs)
// has every text looked up in lang-en.js, by the Korean it stands for.
export const LANG = globalThis.document?.documentElement?.lang === 'en' ? 'en' : 'ko';
const words = new Map(LANG === 'en' ? Object.entries((await import('./lang-en.js?v=164')).WORDS) : []);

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

/** Every text of a loaded file or a table; what has no translation stays as it is. */
export function localize(value) {
  if (LANG === 'ko') return value;
  if (typeof value === 'string') return words.get(value) ?? value;
  if (Array.isArray(value)) return value.map(localize);
  if (value?.constructor === Object) return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, localize(part)]));
  return value;
}

/** The address of a file of the site, whichever page asks for it. */
export const siteFile = (path) => new URL(path, new URL('../', import.meta.url)).href;
