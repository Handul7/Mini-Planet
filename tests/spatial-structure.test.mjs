import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { streetNetworkState, findSurfaceRoute } from '../src/world/spatial-structure.js';
import { landField, regionAt, sampleTerrain, walkHeight, oceanPercent, SEA_SURFACE_LIFT } from '../src/world/terrain.js';
import { PLANET_RADIUS, WORLD_SCALE, rad } from '../src/world/world-scale.js';
import {
  composePlanet, place, HOMES, PLAZA, STREETS, BRIDGES, HARBOUR, SEAS, RIVER, PEAKS, MESAS, VOLCANOES, BAOBABS, WINDMILL, STORY_PLACES } from '../src/world/planet-plan.js';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const fn = (name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};
const context = vm.createContext({ THREE });
vm.runInContext(fn('pathIdentity'), context);
const plain = (value) => JSON.parse(JSON.stringify(value));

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
  assert.deepEqual(STORY_PLACES.rose.at.map((v) => +v.toFixed(9)), [0, 1, 0]);
  const road = composePlanet().find((entry) => entry.id === 'planet.rose-road').n;
  const gap = arc(road[0], [0, 1, 0]);
  assert.ok(gap > 0.7 && gap < 1.2, 'the road stops a few steps short of her, in the grass');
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

test('streets stay dry except where a bridge carries them over the water', () => {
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

test('seas and rivers shape the land without emptying it', () => {
  const ocean = oceanPercent();
  assert.ok(ocean > 22 && ocean < 30, `water covers ${ocean.toFixed(1)}%`);
  for (const [at] of SEAS) assert.ok(landField(vec(at)) < 0);
  assert.equal(BRIDGES.length, 2, 'one over the great river and one out to the lighthouse');
});

test('the one river is broad and runs unbroken from its lake to the sea', () => {
  for (const [, half] of RIVER) assert.ok(half * 2 * Math.PI / 180 * PLANET_RADIUS > 1.5, 'no brooks');
  for (const [line] of RIVER) {
    for (const [i, b] of line.slice(1).entries()) for (const p of slerp(line[i], b)) assert.ok(landField(vec(p)) < 0, `dry at ${p}`);
  }
});

test('the lighthouse stands on an island that only its bridge and the boat reach', () => {
  const at = HOMES.argos.at, seen = new Set(), key = (lat, lon) => `${lat},${(lon + 540) % 360 - 180}`;
  const queue = [[Math.round(Math.asin(at[1]) * 180 / Math.PI), Math.round(Math.atan2(at[0], at[2]) * 180 / Math.PI)]];
  while (queue.length) {
    const [lat, lon] = queue.pop(), id = key(lat, lon);
    if (seen.has(id) || Math.abs(lat) > 88 || landField(vec(place(lat, lon))) <= 0) continue;
    seen.add(id);
    queue.push([lat + 1, lon], [lat - 1, lon], [lat, lon + 1], [lat, lon - 1]);
  }
  assert.ok(seen.size > 250, 'there is room to walk round the tower');
  assert.ok(seen.size < 900, 'and the shore closes around it');
  const [island, mainland] = [HARBOUR.farPier[0], HARBOUR.pier[0]].map(([x, y, z]) => key(Math.round(Math.asin(y) * 180 / Math.PI), Math.round(Math.atan2(x, z) * 180 / Math.PI)));
  assert.ok(seen.has(island) && !seen.has(mainland), 'the boat joins the two shores');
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

test('the planet has one home per agent and only a handful of shared props', () => {
  const props = composePlanet().filter((entry) => entry.kind !== 'path');
  assert.deepEqual(props.map((p) => p.ownerKey).filter(Boolean).sort(), Object.keys(HOMES).sort());
  assert.ok(props.length <= 25, `${props.length} props`);
  for (const type of ['civicPavilion', 'resultBoard', 'opsBeacon', 'fishingBoat']) {
    assert.equal(props.filter((p) => p.type === type).length, 1, type);
  }
});
