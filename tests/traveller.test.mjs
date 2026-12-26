import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanName, readTraveller, createTravellerCard, COATS, NAME_LENGTH } from '../src/traveller.js';
import { FIGURES, OUTFITS, GESTURES } from '../src/world/people.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const index = read('index.html'), main = read('src/main.js');
const card = index.match(/<form id="travellerCard"[\s\S]*?<\/form>/)[0];

test('a name fits its tag, whatever is typed', () => {
  assert.equal(cleanName('  한들  님 '), '한들 님');
  assert.equal(cleanName('가\u0000나\u200b다\u202e라\n마'), '가나다라마');
  assert.equal([...cleanName('😀'.repeat(30))].length, NAME_LENGTH, 'no half characters');
  for (const nothing of ['', '   ', null, undefined, 7, {}]) assert.equal(cleanName(nothing), '');
});

test('without any choice there is a traveller all the same', () => {
  const plain = { name: '', figure: 'boy', outfit: 'traveller', coat: COATS[0], gesture: 'wave', met: false };
  for (const saved of [undefined, null, 'x', 3, {}, { figure: '__proto__', outfit: 'girl', coat: '#fff', gesture: 'toString', met: 'yes', name: [] }]) assert.deepEqual(readTraveller(saved), plain);
  const chosen = { name: '한들', figure: 'girl', outfit: 'pilot', coat: COATS[2], gesture: 'spin', met: true };
  assert.deepEqual(readTraveller(JSON.parse(JSON.stringify(chosen))), chosen);
  assert.deepEqual(readTraveller(undefined, { base: 0x8e78b5, hair: 'bun', outfit: 'cape' }), { ...plain, figure: 'girl', outfit: 'fantasy', coat: 0x8e78b5 }, 'an older wardrobe carries over, and still meets the card once');
});

test('the card offers exactly what a traveller can be, and little of it', () => {
  const values = (name) => [...card.matchAll(new RegExp(`name="${name}" value="(\\w+)"`, 'g'))].map(([, value]) => value);
  assert.deepEqual(values('figure'), FIGURES);
  assert.deepEqual(values('outfit'), OUTFITS);
  assert.deepEqual(values('gesture'), Object.keys(GESTURES));
  assert.deepEqual(values('coat').map((value) => parseInt(value, 16)), COATS);
  assert.match(card, new RegExp(`maxlength="${NAME_LENGTH}"`));
  assert.doesNotMatch(card, /required|action=/, 'nothing has to be filled in, and nothing is sent');
  assert.match(card, /이 브라우저에만 저장/);
});

function harness(saved) {
  const listeners = {}, field = (name, value = '') => ({ name, value });
  const fields = { name: field('name'), figure: field('figure'), outfit: field('outfit'), coat: field('coat'), gesture: field('gesture') };
  const button = { textContent: '', focus() { this.focused = true; } }, seen = [];
  globalThis.document ??= { activeElement: null };
  const form = { hidden: true, classList: { toggle() {} }, elements: { namedItem: (name) => fields[name] }, querySelector: () => button, contains: () => false,
    addEventListener: (type, listener) => { listeners[type] = listener; } };
  const traveller = readTraveller(saved);
  const made = createTravellerCard({ form, traveller, onChange: (what) => seen.push(what), onDone: () => seen.push('done') });
  const fire = (type, event) => listeners[type]({ preventDefault() {}, stopPropagation() {}, ...event });
  return { form, fields, button, traveller, seen, fire, card: made };
}

test('each choice shows at once, and Enter, the button or Escape is enough to go', () => {
  const h = harness();
  h.card.show({ first: true });
  assert.ok(h.card.isOpen() && !h.form.hidden && h.button.focused);
  assert.equal(h.button.textContent, '이대로 산책하기');
  h.fields.name.value = ' 한들 ';
  h.fire('input', { target: h.fields.name });
  h.fire('input', { target: { name: 'coat', value: '62a69a' } });
  h.fire('input', { target: { name: 'outfit', value: 'modern' } });
  h.fire('input', { target: { name: 'gesture', value: 'bow' } });
  assert.deepEqual(h.traveller, { name: '한들', figure: 'boy', outfit: 'modern', coat: 0x62a69a, gesture: 'bow', met: false });
  h.fire('submit', {}); h.fire('submit', {});
  assert.deepEqual(h.seen, ['name', 'coat', 'outfit', 'gesture', 'done']);
  assert.ok(h.form.hidden && !h.card.isOpen());
  h.card.show();
  assert.equal(h.button.textContent, '확인');
  assert.equal(h.fields.coat.value, '62a69a');
  h.fire('keydown', { key: 'Escape', isComposing: true });
  assert.ok(h.card.isOpen(), 'Escape first ends the syllable being typed');
  h.fire('keydown', { key: 'Escape' });
  assert.ok(!h.card.isOpen());
});

test('the traveller can be turned round, and that is nothing to save', () => {
  assert.match(card, /<button type="button" name="turn"/);
  const h = harness(), before = JSON.stringify(h.traveller);
  h.card.show();
  h.fire('click', { target: { name: 'turn' } });
  assert.deepEqual(h.seen, ['turn']);
  assert.equal(JSON.stringify(h.traveller), before);
  assert.match(main, /else if \(mirror && !mirror\.leaving\) \{\s*turnInMirror\(delta\.dx/, 'dragging turns the traveller, not the camera');
});

test('it comes up once before the first walk, and again only when asked for', () => {
  assert.match(main, /if \(mode === 'explore'\) meetTraveller\(\)/);
  assert.match(main, /if \(traveller\.met\) setTimeout\(greetVisitor, 1600\);\s*else openTravellerCard\(\{ first: true \}\)/);
  assert.match(main, /getElementById\('appearanceToggle'\)\?\.addEventListener\('click', \(\) => openTravellerCard\(\)\)/);
  assert.match(main, /textContent = player\.userData\.labelText = traveller\.name \|\| NAMELESS/, 'a name is text, never markup');
  assert.doesNotMatch(main, /fetch\([^)]*traveller/);
});
