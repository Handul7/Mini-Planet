import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { composePlanet } from '../src/world/planet-plan.js';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const fn = (name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};
const line = (start) => {
  const at = source.indexOf(start);
  assert.ok(at >= 0, start);
  return source.slice(at, source.indexOf('\n', at));
};
const plain = (value) => JSON.parse(JSON.stringify(value));
const defs = (types) => Object.fromEntries([...types].map((type) => [type, { minPoints: 2 }]));
const planet = composePlanet();
const context = vm.createContext({
  PROP_DEFS: defs(planet.filter((p) => p.kind !== 'path').map((p) => p.type)),
  PATH_DEFS: defs(planet.filter((p) => p.kind === 'path').map((p) => p.type)),
});
vm.runInContext(['pathIdentity', 'sanitizeLayout', 'loadPlanetLayout'].map(fn).concat(line('const LAYOUT_KEY =')).join('\n'), context);

test('the planet plan passes the saved-layout check without losing or moving anything', () => {
  const clean = plain(context.sanitizeLayout(plain(planet)));
  assert.equal(clean.length, planet.length);
  clean.forEach((entry, i) => {
    assert.equal(entry.type, planet[i].type);
    assert.equal(entry.ownerKey, planet[i].ownerKey);
    entry.n.flat().forEach((v, k) => assert.ok(Math.abs(v - planet[i].n.flat()[k]) < 1e-9));
  });
});

test('unknown types, missing places and broken numbers are dropped, sizes are clamped', () => {
  const at = [0, 1, 0];
  assert.equal(context.sanitizeLayout(null), null);
  assert.equal(context.sanitizeLayout([{ type: 'nope', n: at }, null, 4]), null);
  assert.equal(context.sanitizeLayout([{ type: 'cottage', x: 0, z: 0 }, { type: 'cottage', n: [0, NaN, 0] }]), null);
  assert.equal(context.sanitizeLayout([{ kind: 'path', type: 'road', n: [at, [0, 0]] }]), null);
  const [home] = plain(context.sanitizeLayout([{ type: 'cottage', n: [0, 1.2, 0], scale: 99, ownerKey: '<b>', wall: 'red' }]));
  assert.deepEqual(home, { type: 'cottage', n: at, yaw: 0, scale: 3 });
});

test('only a layout saved for this planet is loaded; earlier ones stay untouched', () => {
  const stored = new Map([['HandulPlanet_layout_harbor_v27', JSON.stringify(planet)]]);
  context.localStorage = { getItem: (key) => stored.get(key) ?? null };
  assert.equal(context.loadPlanetLayout(), null);
  assert.equal(stored.size, 1);
  stored.set('HandulPlanet_layout_world_v30', JSON.stringify(planet));
  assert.equal(context.loadPlanetLayout().length, planet.length);
  stored.set('HandulPlanet_layout_world_v30', '{broken');
  assert.equal(context.loadPlanetLayout(), null);
});

test('undo and redo walk the same history in both directions', () => {
  const local = vm.createContext({ serializeLayout: () => [], restoreLayoutSnapshot(snap) { local.lastLayoutSnap = snap; } });
  vm.runInContext([
    'const undoStack = ["a", "b"], redoStack = []; var lastLayoutSnap = "c";',
    fn('stepLayoutHistory'), line('const undoLayout ='), line('const redoLayout ='),
    'this.api = { undoLayout, redoLayout, undoStack, redoStack };',
  ].join('\n'), local);
  const { undoLayout, redoLayout, undoStack, redoStack } = local.api;
  assert.equal(undoLayout() && undoLayout(), true);
  assert.equal(local.lastLayoutSnap, 'a');
  assert.deepEqual(plain(redoStack), ['c', 'b']);
  assert.equal(undoLayout(), false);
  assert.equal(redoLayout() && redoLayout(), true);
  assert.equal(local.lastLayoutSnap, 'c');
  assert.deepEqual(plain(undoStack), ['a', 'b']);
  assert.equal(redoLayout(), false);
});
