// The visitor's own traveller: a name, a figure, an outfit, its colour and a greeting. Everything has
// a default, so a visit can start at once, and all of it stays in this browser.
import { t } from './lang.js?v=164';
import { FIGURES, OUTFITS, GESTURES } from './world/people.js?v=164';

export const NAMELESS = t('여행자');
export const NAME_LENGTH = 10;
export const COATS = [0xff9e80, 0xe79fb6, 0x62a69a, 0x5b7c99, 0x8e78b5];

/** A name fit for a tag: one line, no invisible characters, not long. Empty when nothing is left. */
export function cleanName(text) {
  const line = typeof text === 'string' ? text.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}]/gu, '').replace(/\s+/g, ' ').trim() : '';
  return [...line].slice(0, NAME_LENGTH).join('').trim();
}

/** What was saved, with a default for everything missing. `met` is true once the visitor has seen the card. */
export function readTraveller(saved, wardrobe = null) {
  const from = saved && typeof saved === 'object' ? saved : {};
  const pick = (value, choices, fallback) => choices.includes(value) ? value : fallback;
  return {
    name: cleanName(from.name),
    figure: pick(from.figure, FIGURES, ['bob', 'bun'].includes(wardrobe?.hair) ? 'girl' : 'boy'),
    outfit: pick(from.outfit, OUTFITS, wardrobe?.outfit === 'cape' ? 'fantasy' : OUTFITS[0]),
    coat: pick(from.coat ?? wardrobe?.base, COATS, COATS[0]),
    gesture: pick(from.gesture, Object.keys(GESTURES), 'wave'),
    met: from.met === true,
  };
}

/**
 * The card a traveller is set up on. Every choice shows on the traveller at once.
 * `onChange(what)` follows each choice, `onDone()` the button, Enter or Escape.
 */
export function createTravellerCard({ form, traveller, onChange, onDone }) {
  const name = form.elements.namedItem('name'), button = form.querySelector('[type="submit"]');
  let open = false;
  const finish = () => {
    if (!open) return;
    open = false;
    form.hidden = true;
    form.contains(document.activeElement) && document.activeElement.blur();   // a phone puts its keyboard away
    onDone();
  };
  form.addEventListener('input', ({ target }) => {
    if (target === name) traveller.name = cleanName(name.value);
    else traveller[target.name] = target.name === 'coat' ? parseInt(target.value, 16) : target.value;
    onChange(target.name);
  });
  // The same greeting once more, which changes nothing a form would tell of.
  form.addEventListener('click', ({ target }) => {
    if (target.name === 'turn') onChange('turn');
    else if (target.name === 'gesture' && target.value === traveller.gesture) onChange('gesture');
  });
  form.addEventListener('submit', (event) => { event.preventDefault(); finish(); });
  form.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape') { event.preventDefault(); finish(); }
    event.stopPropagation();
  });
  return {
    isOpen: () => open,
    finish,
    show({ first = false } = {}) {
      open = true;
      form.classList.toggle('first', first);
      name.value = traveller.name;
      for (const field of ['figure', 'outfit', 'gesture']) form.elements.namedItem(field).value = traveller[field];
      form.elements.namedItem('coat').value = traveller.coat.toString(16).padStart(6, '0');
      button.textContent = first ? t('이대로 산책하기') : t('확인#card');
      form.hidden = false;
      button.focus({ preventScroll: true });
    },
  };
}
