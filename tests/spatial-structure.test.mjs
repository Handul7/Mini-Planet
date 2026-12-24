import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { streetNetworkState, findSurfaceRoute } from '../src/world/spatial-structure.js';
import { landField, regionAt, sampleTerrain, walkHeight, oceanPercent, SEA_SURFACE_LIFT } from '../src/world/terrain.js';
import { PLANET_RADIUS, WORLD_SCALE, rad } from '../src/world/world-scale.js';
import {
  composePlanet, place, HOMES, PLAZA, STREETS, BRIDGES, HARBOUR, SEAS, PEAKS, MESAS, VOLCANOES, BAOBABS, WINDMILL,
} from '../src/world/planet-plan.js';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const fn = (name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};
const context = vm.createContext({ THREE });
vm.runInContext([
  ...['tangentBasis', 'offsetSurfaceDir', 'propFacing', 'canonicalMapYaw', 'wrappedAngle',
    'normalizePathDirs', 'replacePathPoints', 'migratePaperNeighborhoods', 'pathIdentity'].map(fn),
  source.slice(source.indexOf('const MAP_CENTER ='), source.indexOf('const DEFAULT_PLAYER_SPAWN_DIR =')),
  source.slice(source.indexOf('const AGENT_DISTRICT_ANCHORS ='), source.indexOf('const DASHBOARD_VIEW_DIR =')),
  source.slice(source.indexOf('function sphericalRing('), source.indexOf('// Home driveways are terrain')),
  `this.before = migrateVillageBoard(migrateSharedHarbor(migrateRoadJunctions(spreadWorldNeighborhoods([
    ...HARBOR_TERRAIN_LAYOUT, ...HARBOR_DISTRICT_INFRASTRUCTURE, ...HARBOR_FRONT_LAYOUT, ...HARBOR_REAR_LAYOUT]))));`,
].join('\n'), context);
const plain = (value) => JSON.parse(JSON.stringify(value));

test('structure migration preserves six houses, scale, all props except the known ferry gate', () => {
  const before = plain(context.before);
  const result = plain(context.migrateSpatialStructure(before));
  assert.deepEqual(before, plain(context.before));
  for (const prop of before.filter((p) => p.kind !== 'path' && p.type !== 'ferryGate')) {
    assert.ok(result.some((p) => JSON.stringify(p) === JSON.stringify(prop)), prop.type);
  }
  assert.equal(result.filter((p) => p.kind !== 'path').length, before.filter((p) => p.kind !== 'path').length);
  assert.equal(result.filter((p) => p.id?.endsWith('.forecourt')).length, 5);
  assert.equal(result.filter((p) => p.id === 'core.promenade').length, 1);
  assert.deepEqual(plain(context.migrateSpatialStructure(result)), result);
});

test('custom homes, gates and hand-drawn forecourts are not overwritten', () => {
  const before = plain(context.before);
  const house = before.find((p) => p.ownerKey === 'ludwig');
  house.n = [0.1, 0.9, -0.4];
  const gate = before.find((p) => p.type === 'ferryGate');
  gate.n = [0.8, 0.5, 0.2]; delete gate.x; delete gate.z;
  const jarvis = before.find((p) => p.ownerKey === 'jarvis');
  const custom = { kind: 'path', type: 'courtyard', n: [jarvis.n, [-0.8, 0.5, 0.2], [-0.9, 0.4, 0.3]] };
  before.push(custom);
  const result = plain(context.migrateSpatialStructure(before));
  assert.deepEqual(result.find((p) => p.ownerKey === 'ludwig'), house);
  assert.deepEqual(result.find((p) => p.type === 'ferryGate'), gate);
  assert.ok(result.some((p) => JSON.stringify(p) === JSON.stringify(custom)));
  assert.ok(!result.some((p) => ['ludwig.forecourt', 'jarvis.forecourt'].includes(p.id)));
});

test('path IDs are constrained and survive serialization without exposing arbitrary data', () => {
  assert.deepEqual(plain(context.pathIdentity({ id: 'core.promenade', districtId: 'core', html: '<script>' })),
    { id: 'core.promenade', districtId: 'core' });
  assert.deepEqual(plain(context.pathIdentity({ id: '<script>', districtId: 'x'.repeat(65) })), {});
  context.editablePaths = [{ data: { type: 'road', id: 'core.promenade', districtId: 'core', dirs: [new THREE.Vector3(0, 1, 0)] } }];
  context.editables = [];
  context._r4 = (n) => +n.toFixed(4);
  vm.runInContext(fn('serializeLayout'), context);
  assert.deepEqual(plain(context.serializeLayout()), [{ kind: 'path', type: 'road', id: 'core.promenade', districtId: 'core', n: [[0, 1, 0]] }]);
});

const vec = (n) => ({ x: n[0], y: n[1], z: n[2] });
const arc = (a, b) => Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * PLANET_RADIUS;
const slerp = (a, b, count = 16) => Array.from({ length: count + 1 }, (_, i) => {
  const p = a.map((x, k) => x + (b[k] - x) * i / count), l = Math.hypot(...p);
  return p.map((x) => x / l);
});
const streetPoints = STREETS.flatMap(([, n]) => n.slice(1).flatMap((b, i) => slerp(n[i], b)));

test('the rose stands exactly on the north pole and the plaza road leads to her', () => {
  const garden = composePlanet().find((entry) => entry.id === 'rose.quiet-garden');
  const center = garden.n.slice(0, -1).reduce((sum, n) => sum.map((v, k) => v + n[k]), [0, 0, 0]);
  assert.ok(Math.hypot(center[0], center[2]) / center[1] < 1e-9, 'her garden is centred on the pole');
  const road = composePlanet().find((entry) => entry.id === 'planet.rose-road').n;
  assert.ok(arc(road[0], [0, 1, 0]) < 1.7, 'the road starts at her garden');
  assert.ok(Math.abs(arc(road.at(-1), PLAZA.at) - PLAZA.radius) < 1e-6, 'and ends on the plaza edge');
});

test('homes stand on every side of the planet, each in its own region and near a street', () => {
  const homes = Object.entries(HOMES);
  assert.equal(homes.length, 6);
  const balance = homes.reduce((sum, [, home]) => sum.map((v, k) => v + home.at[k] / 6), [0, 0, 0]);
  assert.ok(Math.hypot(...balance) < 0.35, 'homes do not gather on one side');
  homes.forEach(([key, home], i) => {
    assert.ok(landField(vec(home.at)) > 0.1, `${key} stands on dry land`);
    assert.ok(Math.min(...streetPoints.map((p) => arc(p, home.at))) < 3.2, `${key} is near a street`);
    for (const [other, { at }] of homes.slice(i + 1)) assert.ok(arc(home.at, at) > 6, `${key} and ${other} have room`);
  });
  const region = (key) => regionAt(vec(HOMES[key].at)).name;
  assert.deepEqual(['rodi', 'jarvis', 'yul', 'ludwig', 'anne'].map(region), ['meadow', 'canyon', 'forest', 'snow', 'blossom']);
});

test('streets stay dry except where a bridge carries them over a stream', () => {
  for (const point of streetPoints) {
    if (landField(vec(point)) > 0) continue;
    assert.ok(BRIDGES.some(([at, , length]) => arc(at, point) < length / 2), `street in the water at ${point}`);
  }
  for (const [at] of BRIDGES) assert.ok(landField(vec(at)) < 0, 'a bridge spans water');
});

test('scenery landmarks leave the streets, the homes and each other alone', () => {
  const things = [
    ...PEAKS.map(([at, , r]) => ['peak', at, r]), ...MESAS.map(([at, , r]) => ['mesa', at, r]),
    ...VOLCANOES.map(({ at, radius }) => ['volcano', at, radius]), ...BAOBABS.map(([at, height]) => ['baobab', at, height * 0.33]),
    ['windmill', WINDMILL.at, 0.75],
  ];
  things.forEach(([name, at, room], i) => {
    assert.ok(landField(vec(at)) > 0, `${name} stands on land`);
    assert.ok(Math.min(...streetPoints.map((p) => arc(p, at))) > room + 0.45, `${name} keeps off the street`);
    for (const [key, home] of Object.entries(HOMES)) assert.ok(arc(home.at, at) > room + 1, `${name} keeps clear of ${key}`);
    for (const [other, there, reach] of things.slice(i + 1)) {
      if (name !== 'peak' || other !== 'peak') assert.ok(arc(at, there) > (room + reach) * 0.95, `${name} and ${other}`);
    }
  });
});

test('three volcanoes, one of them asleep, and the baobabs recall the planet of the little prince', () => {
  assert.equal(VOLCANOES.length, 3);
  assert.equal(VOLCANOES.filter(({ awake }) => awake).length, 2);
  assert.ok(BAOBABS.length >= 1);
});

test('piers start on land, reach the sea, and the boat waits beside them', () => {
  for (const pier of [HARBOUR.pier, HARBOUR.farPier]) {
    assert.ok(landField(vec(pier[0])) > 0);
    assert.ok(landField(vec(pier.at(-1))) < -0.15);
  }
  for (const spot of [HARBOUR.boat, HARBOUR.mooring, HARBOUR.farMooring]) assert.ok(landField(vec(spot)) < -0.2);
});

test('water stays an accent: a harbour sea, a lake and a pond instead of empty ocean', () => {
  const ocean = oceanPercent();
  assert.ok(ocean > 6 && ocean < 25, `water covers ${ocean.toFixed(1)}%`);
  for (const [at] of SEAS) assert.ok(landField(vec(at)) < 0);
});

test('land stands above the ocean surface and the seabed falls below it', () => {
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 3000; i++) {
    const y = 1 - (2 * (i + 0.5)) / 3000, ring = Math.sqrt(1 - y * y);
    const d = { x: Math.cos(i * golden) * ring, y, z: Math.sin(i * golden) * ring };
    const s = sampleTerrain(d);
    assert.equal(s.walk, walkHeight(d));
    if (s.f > 0) {
      assert.ok(s.ground > SEA_SURFACE_LIFT, 'land is dry');
      assert.equal(s.walk, s.ground);
    } else {
      assert.ok(s.walk >= 0 && s.walk <= s.ground + 0.5, 'boats and piers sit at sea level');
      if (s.f < -0.06) assert.ok(s.ground < SEA_SURFACE_LIFT, 'seabed is under water');
    }
  }
});

test('ocean zone and terrain height both come from the terrain field', () => {
  assert.match(source, /if \(z\.ocean\) return landField\(target\) <= rad\(extraRadius\) \* OCEAN_FIELD_PER_RADIAN;/);
  assert.match(source, /return PLANET_R \+ walkHeight\(_terrainDir\.copy\(dir\)\.normalize\(\)\);/);
  assert.match(source, /const zone = registerOceanZone\('sea-ring'\);/);
  assert.doesNotMatch(source, /makeLatitudeBand|SEA_BAND_/);
});

test('the planet size is one number and ground distances follow it', () => {
  assert.ok(PLANET_RADIUS > 7 && PLANET_RADIUS < 10);
  assert.ok(Math.abs(rad(0.27) * WORLD_SCALE - 0.27) < 1e-12);
  assert.deepEqual(place(90, 0).map((v) => +v.toFixed(12)), [0, 1, 0]);
  assert.match(source, /const WORLD_LAYOUT = composePlanet\(\);/);
  assert.match(source, /const R = 7\.47;/);
  assert.match(source, /const PLANET_R = PLANET_RADIUS;/);
});

test('street graph detects disconnected saved streets, not only blocked road samples', () => {
  const a = new THREE.Vector3(0, 1, 0), b = new THREE.Vector3(0.1, 1, 0).normalize();
  assert.equal(streetNetworkState([[a, b], [b, new THREE.Vector3(0.2, 1, 0).normalize()]]).connected, true);
  assert.equal(streetNetworkState([[a, b], [a.clone().negate()]]).connected, false);
  assert.equal(streetNetworkState([]).connected, false);
});

test('surface route goes around forbidden land and rejects disconnected water', () => {
  const start = new THREE.Vector3(1, 0, 0), end = new THREE.Vector3(-1, 0, 0);
  const allowed = (p) => p.lengthSq() > 0.99 && p.y < 0.25;
  const route = findSurfaceRoute(start, end, allowed);
  assert.ok(route?.length > 2);
  assert.ok(route.every(allowed));
  assert.ok(route[0].distanceTo(start) < 1e-10 && route.at(-1).distanceTo(end) < 1e-10);
  assert.equal(findSurfaceRoute(start, end, (p) => Math.abs(p.x) > 0.8), null);
});

test('boarding QA checks the actual pier and restores the saved state even after failure', () => {
  const start = source.indexOf('    testHarborJourney()');
  const journey = source.slice(start, source.indexOf('    testBoatLifecycle()', start));
  assert.match(journey, /nearestBoardableBoat\(\) === boat/);
  assert.match(journey, /tryMovePlayerOnSurface/);
  assert.match(journey, /finally/);
  assert.match(journey, /boat\.data\.dir\.copy\(original\.boat\)/);
  assert.match(journey, /stages\.walkHome/);
});

test('composition moves one public space, keeps every home, and creates an independent rose approach', () => {
  const before = plain(context.migrateSpatialStructure(plain(context.before)));
  const result = plain(context.migrateVillageComposition(before));
  const dir = (p) => new THREE.Vector3(...p.n).normalize();
  for (const house of before.filter((p) => p.ownerKey)) {
    assert.deepEqual(result.find((p) => p.ownerKey === house.ownerKey), house);
  }
  const pavilion = result.find((p) => p.type === 'civicPavilion');
  assert.ok(dir(pavilion).angleTo(new THREE.Vector3(0.10, 0.52, -0.85).normalize()) < 1e-6);
  for (const key of ['ludwig', 'anne']) {
    assert.ok(dir(pavilion).angleTo(dir(result.find((p) => p.ownerKey === key))) * 7.47 > 3.5);
  }
  assert.equal(result.find((p) => p.id === 'rose.quiet-garden').type, 'courtyard');
  assert.equal(result.filter((p) => p.id === 'rose.approach').length, 1);
  assert.equal(result.filter((p) => p.kind !== 'path').length, before.filter((p) => p.kind !== 'path').length);
  assert.deepEqual(plain(context.migrateVillageComposition(result)), result);
});

test('composition protects moved public spaces, custom gardens, boats, and occupied destinations', () => {
  const before = plain(context.migrateSpatialStructure(plain(context.before)));
  const pavilion = before.find((p) => p.type === 'civicPavilion');
  pavilion.n = [0.4, 0.8, -0.4];
  const rose = before.find((p) => p.id === 'rose.quiet-garden');
  rose.n[0] = [0.2, 0.95, 0.1];
  const boat = before.find((p) => p.type === 'fishingBoat');
  boat.n = [-0.4, -0.2, 0.9]; delete boat.x; delete boat.z;
  const result = plain(context.migrateVillageComposition(before));
  for (const item of [pavilion, rose, boat]) assert.ok(result.some((p) => JSON.stringify(p) === JSON.stringify(item)));
  assert.ok(!result.some((p) => p.id === 'rose.approach'));
  const blocked = plain(context.migrateSpatialStructure(plain(context.before)));
  blocked.push({ type: 'rock', n: [0.10, 0.52, -0.85] });
  assert.deepEqual(plain(context.migrateVillageComposition(blocked)).find((p) => p.type === 'civicPavilion'),
    blocked.find((p) => p.type === 'civicPavilion'));
});

test('only the reviewed offshore boat and obsolete terrace positions are changed', () => {
  const before = plain(context.migrateSpatialStructure(plain(context.before)));
  const boat = before.find((p) => p.type === 'fishingBoat');
  boat.n = [-0.7627984, -0.4034992, 0.5052989]; delete boat.x; delete boat.z;
  before.push({ type: 'terrace', n: [-0.42039, 0.64069, 0.64249] },
    { type: 'terrace', n: [0.41240, 0.64950, 0.63880] }, { type: 'terrace', n: [0.5, 0.8, 0.3] });
  const result = plain(context.migrateVillageComposition(before));
  assert.equal(result.filter((p) => p.type === 'terrace').length, 1);
  const moved = result.find((p) => p.type === 'fishingBoat');
  assert.equal(moved.scale, boat.scale);
  assert.ok(new THREE.Vector3(...moved.n).angleTo(context.mapDir(-0.28, -0.92)) < 1e-6);
  const customPier = before.filter((p) => p.type !== 'deck');
  assert.deepEqual(plain(context.migrateVillageComposition(customPier)).find((p) => p.type === 'fishingBoat'), boat);
});

test('saved composition is backed up before writing, is one-shot, and fails closed without storage', () => {
  const before = plain(context.migrateSpatialStructure(plain(context.before)));
  const data = new Map();
  const writes = [];
  const local = vm.createContext({ console: { warn() {} },
    migrateVillageComposition: (v) => context.migrateVillageComposition(v),
    LAYOUT_KEY: 'layout', LAYOUT_BACKUP_KEY: 'backup', LAYOUT_SCHEMA_VERSION: 1,
    localStorage: { getItem: (k) => data.get(k) ?? null, setItem(k, v) { writes.push(k); data.set(k, v); } },
  });
  vm.runInContext(fn('migrateSavedComposition'), local);
  const raw = JSON.stringify(before);
  const result = plain(local.migrateSavedComposition(before, raw));
  assert.deepEqual(writes, ['backup', 'layout', 'HandulPlanet_composition_v106']);
  assert.deepEqual(JSON.parse(data.get('backup'))[0].layout, before);
  assert.deepEqual(JSON.parse(data.get('layout')), result);
  assert.deepEqual(plain(local.migrateSavedComposition(before, raw)), before);
  assert.equal(writes.length, 3);
  data.clear();
  local.localStorage.setItem = () => { throw new Error('quota'); };
  assert.deepEqual(plain(local.migrateSavedComposition(before, raw)), before);
});

test('marker failure cannot diverge the rendered composition from its saved layout', () => {
  const before = plain(context.migrateSpatialStructure(plain(context.before)));
  const data = new Map();
  const local = vm.createContext({ console: { warn() {} },
    migrateVillageComposition: (v) => context.migrateVillageComposition(v),
    LAYOUT_KEY: 'layout', LAYOUT_BACKUP_KEY: 'backup', LAYOUT_SCHEMA_VERSION: 1,
    localStorage: { getItem: (k) => data.get(k) ?? null, setItem(k, v) {
      if (k === 'HandulPlanet_composition_v106') throw new Error('quota');
      data.set(k, v);
    } },
  });
  vm.runInContext(fn('migrateSavedComposition'), local);
  const result = plain(local.migrateSavedComposition(before, JSON.stringify(before)));
  assert.deepEqual(result, JSON.parse(data.get('layout')));
  assert.deepEqual(plain(local.migrateSavedComposition(result, JSON.stringify(result))), result);
  assert.equal(JSON.parse(data.get('backup')).length, 1);
});

test('rose clearing expands away from Rodi while preserving custom paths and homes', () => {
  const before = plain(context.migrateVillageComposition(context.migrateSpatialStructure(plain(context.before))));
  const result = plain(context.migrateRoseClearing(before));
  const garden = result.find((p) => p.id === 'rose.quiet-garden');
  assert.equal(garden.n.length, 7);
  assert.ok(Math.min(...garden.n.map((n) => n[0])) < -0.25);
  const rodi = result.find((p) => p.ownerKey === 'rodi');
  assert.ok(garden.n.every((n) => new THREE.Vector3(...n).angleTo(new THREE.Vector3(...rodi.n)) > 0.16));
  for (const home of before.filter((p) => p.ownerKey)) assert.deepEqual(result.find((p) => p.ownerKey === home.ownerKey), home);
  assert.deepEqual(plain(context.migrateRoseClearing(result)), result);
  const custom = structuredClone(before);
  custom.find((p) => p.id === 'rose.quiet-garden').n[0] = [0.3, 0.9, 0.1];
  assert.deepEqual(plain(context.migrateRoseClearing(custom)), custom);
});

test('rose upgrade has its own marker and backs up the already migrated village', () => {
  const before = plain(context.migrateVillageComposition(context.migrateSpatialStructure(plain(context.before))));
  const data = new Map([['HandulPlanet_composition_v106', '1']]);
  const writes = [];
  const local = vm.createContext({ console: { warn() {} },
    LAYOUT_KEY: 'layout', LAYOUT_BACKUP_KEY: 'backup', LAYOUT_SCHEMA_VERSION: 1,
    localStorage: { getItem: (k) => data.get(k) ?? null, setItem(k, v) { writes.push(k); data.set(k, v); } },
  });
  vm.runInContext(fn('migrateSavedComposition'), local);
  const result = plain(local.migrateSavedComposition(before, JSON.stringify(before), '107', context.migrateRoseClearing));
  assert.deepEqual(writes, ['backup', 'layout', 'HandulPlanet_composition_v107']);
  assert.deepEqual(JSON.parse(data.get('backup'))[0].layout, before);
  assert.equal(JSON.parse(data.get('backup'))[0].reason, 'before-composition-v107');
  assert.deepEqual(JSON.parse(data.get('layout')), result);
  assert.deepEqual(plain(local.migrateSavedComposition(result, JSON.stringify(result), '107', context.migrateRoseClearing)), result);
  assert.equal(writes.length, 3);
});
