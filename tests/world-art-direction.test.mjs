import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { composePlanet } from '../src/world/planet-plan.js';

const mainSource = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const report = await readFile(new URL('../docs/world-art-direction-improvement-report.md', import.meta.url), 'utf8');
const world = composePlanet();

test('world art-direction report records the release composition contract', () => {
  assert.match(report, /관제 광장/);
  assert.match(report, /주거 (?:초승달|반원)/);
  assert.match(report, /작업 항구/);
  assert.match(report, /100점/);
});

test('art-direction props remain code-native and editable', () => {
  for (const factory of [
    'makeStreetLamp', 'makeWayfinder', 'makeAgentStation', 'makeHarborCrane',
    'makeDockBollard', 'makeCargoCluster', 'makeCivicPavilion', 'makeClockKiosk',
    'makeRepairShed', 'makeResultBoard', 'makeFerryGate', 'makePlanterCluster',
  ]) {
    assert.match(mainSource, new RegExp(`function ${factory}\\(`));
  }
  assert.match(mainSource, /const LAYOUT_KEY = 'HandulPlanet_layout_world_v30'/);
  assert.match(mainSource, /d\.agentKey = e\.agentKey/);
});

test('advanced world structure tools are backed up before editing', () => {
  assert.match(mainSource, /const STRUCTURAL_PATH_TYPES = new Set\(\[/);
  for (const type of ['island', 'sea', 'deck', 'market', 'breakwater', 'wave', 'camellia']) {
    assert.match(mainSource, new RegExp(`['"]${type}['"]`));
  }
  assert.match(mainSource, /backupCurrentLayout\('before-world-structure'\)/);
});

test('exploration starts clear and includes player recovery contracts', () => {
  assert.match(mainSource, /const DEFAULT_PLAYER_SPAWN_DIR = planDir\(SPAWN\)/);
  assert.match(mainSource, /function tryMovePlayerOnSurface\(/);
  assert.match(mainSource, /function recoverPlayerToSafeSurface\(/);
  assert.match(mainSource, /playerEscapeOptionCount\(/);
  assert.match(mainSource, /spawnN: DEFAULT_PLAYER_SPAWN_DIR\.toArray\(\)/);
  const startingDistance = Number(mainSource.match(/const EXPLORE_CAM_DIST = ([\d.]+)/)[1]);
  assert.ok(startingDistance >= 12 && startingDistance <= 17, 'frame the village and its service doors on arrival');
});

test('streets have curbs, yards are paved and homes keep distinct architecture', () => {
  for (const type of ['streetEdge', 'laneEdge', 'courtyard']) assert.ok(world.some((p) => p.type === type), type);
  assert.match(mainSource, /makeCottageArchitecture\(/);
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
  assert.match(mainSource, /coverage\.waterPercent <= 25/);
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
  assert.match(mainSource, /function makeConvexMirror\(/);
});
