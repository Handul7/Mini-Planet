import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');

test('rose scale and collision footprint shrink together while north remains fixed', () => {
  assert.match(source, /const ROSE_LANDMARK_SCALE = 0\.52;/);
  assert.match(source, /g\.scale\.setScalar\(ROSE_LANDMARK_SCALE\)/);
  assert.match(source, /registerSurfaceCollider\(NORTH_POLE, 0\.72 \* ROSE_LANDMARK_SCALE \/ R/);
  assert.match(source, /placeOnSphere\(g, NORTH_POLE, 0\)/);
});

test('looking at Polaris and walking on leads to the rose', () => {
  const guide = source.match(/function polarisOverRose\(dt = 0\) \{[\s\S]*?\n\}/)[0];
  assert.match(guide, /const from = overview \? _eye : playerDir;/, 'the star stands on the visitor\'s own way north');
  assert.match(source, /if \(fwd > 0 && !activeBoatItem\) \{[\s\S]{0,260}playerForward\.applyAxisAngle\(playerDir/, 'walking follows the view');
});
