import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { composePlanet, BRIDGES } from '../src/world/planet-plan.js';
import { landField } from '../src/world/terrain.js';
import { PLANET_RADIUS, WORLD_SCALE } from '../src/world/world-scale.js';
import { streetNetworkState } from '../src/world/spatial-structure.js';

// The app measures angles in old-planet units; at scale 1 they are plain angles.
THREE.Vector3.prototype.arcTo ??= THREE.Vector3.prototype.angleTo;

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const fn = (name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};
const context = vm.createContext({ THREE, rad: (angle) => angle, WORLD_SCALE: 1, PETAL_TONES: [0xffffff], R: 7.47, PLAYER_CLEARANCE_RADIUS: 0.026,
  PLANET_R: PLANET_RADIUS, planDir: (n) => new THREE.Vector3(...n) });
const propStart = source.indexOf('const PROP_DEFS =');
vm.runInContext([
  ...['tangentBasis', 'offsetSurfaceDir', 'shiftSurfaceDir', 'normalizePathDirs', 'splineDirs', 'slerpDir', 'roadClearanceState'].map(fn),
  source.slice(propStart, source.indexOf('\n};', propStart) + 3),
  'this.api = { PROP_DEFS, normalizePathDirs, splineDirs, roadClearanceState };',
].join('\n'), context);
const api = context.api;
const layout = composePlanet();
const paths = layout.filter((p) => p.kind === 'path' && ['road', 'lane'].includes(p.type))
  .map((p) => ({ data: { type: p.type, dirs: api.normalizePathDirs(p) } }));
const colliders = layout.filter((p) => p.kind !== 'path' && api.PROP_DEFS[p.type]?.collider > 0).map((p) => ({
  label: p.ownerKey || p.type,
  dir: new THREE.Vector3(...p.n),
  radius: api.PROP_DEFS[p.type].collider * (api.PROP_DEFS[p.type].baseScale ?? 1) * (p.scale ?? 1) / WORLD_SCALE,
}));
const water = (dir) => landField(dir) <= 0;

function audit({ streets = paths, wet = water, obstacles = colliders, bridges = BRIDGES } = {}) {
  context.editablePaths = streets;
  context.getSurfaceColliders = () => obstacles;
  context.isWaterSurfaceDir = wet;
  context.BRIDGES = bridges;
  return api.roadClearanceState();
}

test('every street clears the props and is wet only under a bridge', () => {
  const result = audit();
  assert.deepEqual(JSON.parse(JSON.stringify(result.issues)), []);
  assert.equal(result.pass, true);
  assert.equal(result.paths, paths.length);
  assert.ok(result.samples > 500);
  assert.ok(audit({ bridges: [] }).wetSamples > 0, 'the stream does cross a street');
});

test('a prop standing on a street fails the gate', () => {
  const { dirs } = paths[0].data;
  const result = audit({ obstacles: [...colliders, { label: 'parked', dir: dirs[1], radius: 0.05 }] });
  assert.equal(result.pass, false);
  assert.ok(result.issues.some((p) => p.obstacle === 'parked'));
});

test('water on a road fails the gate even when every collider is clear', () => {
  const result = audit({ wet: () => true, bridges: [] });
  assert.equal(result.pass, false);
  assert.equal(result.blockedSamples, 0);
  assert.equal(result.wetSamples, result.samples);
});

test('all streets form one connected network', () => {
  const streets = paths.map((p) => api.splineDirs(p.data.dirs, { step: 0.012 }).dirs);
  assert.equal(streetNetworkState(streets).connected, true);
});

test('newly drawn roads refresh their dependents before saving', () => {
  const calls = [];
  const local = vm.createContext({ drawingType: 'road', drawPoints: [1, 2], PATH_DEFS: { road: {} },
    cancelDrawing: () => calls.push('cancel'), spawnEditorPath: () => (calls.push('spawn'), {}),
    syncCottageExtras: (type) => calls.push(`rebuild:${type}`), saveLayout: () => calls.push('save'),
  });
  vm.runInContext(`${fn('finishDrawing')}\nfinishDrawing();`, local);
  assert.deepEqual(calls, ['cancel', 'spawn', 'rebuild:road', 'save']);
});

test('street and house edits regenerate dependents but unrelated props do not', () => {
  let rebuilds = 0;
  const local = vm.createContext({ HOME_PROP_TYPES: new Set(['cottage', 'lighthouse']), PUBLIC_SPACE_TYPES: new Set(['civicPavilion', 'harborShelter']), rebuildDriveways: () => rebuilds++ });
  vm.runInContext(`${fn('syncCottageExtras')}\nthis.sync = syncCottageExtras;`, local);
  for (const type of ['cottage', 'road', 'lane', 'streetEdge', 'laneEdge', 'deck', 'market']) local.sync(type);
  assert.equal(rebuilds, 7);
  local.sync('flower');
  assert.equal(rebuilds, 7);
});
