import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { composePlanet } from '../src/world/planet-plan.js';

const mainSource = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const world = composePlanet();

test('every kind of thing on the planet is known to the editor, and nothing else is kept', () => {
  const block = (name) => mainSource.slice(mainSource.indexOf(`const ${name} = {`), mainSource.indexOf('\n};', mainSource.indexOf(`const ${name} = {`)));
  const known = (name) => [...block(name).matchAll(/^  (\w+): \{/gm)].map((m) => m[1]);
  const props = known('PROP_DEFS'), paths = known('PATH_DEFS');
  const placed = new Set(world.map((p) => p.type)), garden = ['tree', 'rock', 'flower'];
  for (const type of placed) assert.ok(props.includes(type) || paths.includes(type), type);
  assert.deepEqual(props.filter((type) => !placed.has(type) && !garden.includes(type)), []);
  assert.deepEqual(paths.filter((type) => !placed.has(type)), []);
});

test('exploration starts clear and includes player recovery contracts', () => {
  assert.match(mainSource, /const DEFAULT_PLAYER_SPAWN_DIR = planDir\(SPAWN\)/);
  assert.match(mainSource, /function tryMovePlayerOnSurface\(/);
  assert.match(mainSource, /function recoverPlayerToSafeSurface\(/);
  assert.match(mainSource, /playerEscapeOptionCount\(/);
  assert.match(mainSource, /spawnN: DEFAULT_PLAYER_SPAWN_DIR\.toArray\(\)/);
  const startingDistance = Number(mainSource.match(/const EXPLORE_CAM_DIST = ([\d.]+)/)[1]);
  assert.ok(startingDistance >= 8 && startingDistance <= 11, 'near enough to follow the visitor, far enough to see the way');
});

test('streets have curbs and homes keep distinct architecture', () => {
  for (const type of ['streetEdge', 'laneEdge']) assert.ok(world.some((p) => p.type === type), type);
  assert.match(mainSource, /makeHome\(/);
  assert.match(mainSource, /architectureProfiles/);
  assert.match(mainSource, /worldScaleState\(\)/);
});

test('agent focus camera follows the globe instead of crossing its center', () => {
  assert.match(mainSource, /function moveCameraAroundPlanet\(target, alpha\)/);
  assert.match(mainSource, /_focusArcRotation\.setFromUnitVectors/);
  assert.match(mainSource, /_focusTransitLookTarget/);
  assert.match(mainSource, /destinationVisibility/);
  assert.match(mainSource, /planetClearance/);
});

test('release roads and homes keep a human-readable scale hierarchy', () => {
  assert.match(mainSource, /width: 0\.98, color: 0xb9a684/);
  assert.match(mainSource, /width: 0\.90, color: THEME\.world\.roadAsphalt/);
  assert.match(mainSource, /width: 0\.78, color: 0x9ca18e/);
  assert.match(mainSource, /width: 0\.70, color: 0xc5c8b0/);
  const scales = world.filter((p) => p.type === 'cottage').map((p) => p.scale);
  assert.equal(scales.length, 5);
  assert.ok(Math.min(...scales) >= 0.62);
});

test('home approaches connect actual doors to the nearest street', () => {
  assert.match(mainSource, /function nearestStreetConnection\(home, doorDir\)/);
  assert.match(mainSource, /const start = homeDoorDir\(it\)/);
  assert.match(mainSource, /const streetTypes = PUBLIC_SPACE_TYPES\.has\(home\.data\.type\) \? \['road', 'lane', 'market', 'deck'\] : \['road', 'lane'\]/);
  assert.match(mainSource, /homeStreetAccessState\(\)/);
  assert.match(mainSource, /dataset\.qaHomeStreetAccess/);
  assert.match(mainSource, /homeStreetAccess\.pass/);
});

test('planet scale and ocean coverage stay within the compact release target', () => {
  assert.match(mainSource, /const R = 7\.47/);
  assert.match(mainSource, /import \{ sampleTerrain, walkHeight, landField, regionAt, fbm, SEA_SURFACE_LIFT \} from '\.\/world\/terrain\.js\?v=\d+'/);
  assert.match(mainSource, /function terrainCoverageSummary\(sampleCount = 4096\)/);
  assert.match(mainSource, /coverage\.waterPercent >= 6/);
  assert.match(mainSource, /coverage\.waterPercent <= 30/);
  assert.match(mainSource, /planet:\s+0x8fc070/);
  assert.match(mainSource, /emissive: THEME\.world\.landDeep/);
});

test('water is blocked on foot and navigable only while aboard a boat', () => {
  assert.match(mainSource, /function playerSurfaceAllowed\(dir, aboard = !!activeBoatItem\)/);
  assert.match(mainSource, /return aboard \? isWaterSurfaceDir\(dir\) : !isInWaterDir\(dir\)/);
  assert.match(mainSource, /function boardBoat\(item\)/);
  assert.match(mainSource, /function disembarkBoat\(/);
  assert.match(mainSource, /const SAIL = 0\.62/);
  assert.match(mainSource, /waterAccess\.pass/);
  assert.match(mainSource, /testBoatLifecycle\(\)/);
  assert.match(mainSource, /dataset\.qaBoatLifecycle/);
  assert.match(mainSource, /boatLifecycle\.pass/);
  for (const type of ['fishingBoat', 'channelBeacon', 'cargoFerry', 'harborBuoy']) assert.ok(world.some((p) => p.type === type), type);
  assert.match(mainSource, /marineEnvironmentState\(\)/);
  assert.match(mainSource, /dataset\.qaMarineEnvironment/);
  assert.match(mainSource, /marineEnvironment\.pass/);
});
