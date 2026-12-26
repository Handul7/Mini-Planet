import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { onSurfaceChange, regionGround, setSurfaceSeason, setSurfaceWeather, SEASON_SURFACES } from '../src/seasonal-surfaces.js';
import { createSnow } from '../src/snow.js';

test('weather shows on the ground: snow whitens it, rain darkens it, clear weather restores the season', () => {
  const brightness = (c) => c.r + c.g + c.b;
  const planet = { color: new THREE.Color() }, summer = new THREE.Color(SEASON_SURFACES.summer.ground);
  const heard = [];
  onSurfaceChange((season, weather) => heard.push(season + '/' + weather));
  setSurfaceSeason('summer', planet);
  assert.equal(planet.color.getHex(), SEASON_SURFACES.summer.ground);
  const canyon = brightness(regionGround('canyon'));

  setSurfaceWeather('snow', planet);
  assert.ok(brightness(planet.color) > brightness(summer) * 1.5, 'snow settles on the planet');
  assert.ok(brightness(regionGround('canyon')) > canyon, 'and on every region');
  setSurfaceWeather('rain', planet);
  assert.ok(brightness(planet.color) < brightness(summer), 'rain darkens');
  setSurfaceWeather('cloudy', planet);
  assert.equal(planet.color.getHex(), SEASON_SURFACES.summer.ground);
  setSurfaceSeason('monsoon', planet);
  assert.equal(planet.color.getHex(), SEASON_SURFACES.summer.ground, 'an unknown season changes nothing');
  assert.deepEqual(heard, ['summer/clear', 'summer/snow', 'summer/rain', 'summer/clear']);

  // The four seasons are told apart at a glance.
  const grounds = Object.values(SEASON_SURFACES).map((s) => new THREE.Color(s.ground));
  for (let i = 0; i < grounds.length; i++) for (let j = i + 1; j < grounds.length; j++) {
    const d = Math.hypot(grounds[i].r - grounds[j].r, grounds[i].g - grounds[j].g, grounds[i].b - grounds[j].b);
    assert.ok(d > 0.08, 'season ground colours differ');
  }
});

test('snow remains one bounded draw pool, moves finite vertices, and rebases on the opposite side', () => {
  const scene = new THREE.Scene();
  const snow = createSnow(scene, 7.47);
  assert.equal(scene.children.length, 1);
  assert.equal(snow.count, 240);
  assert.equal(snow.points.visible, false);
  snow.setActiveCount(96);
  assert.equal(snow.geometry.drawRange.count, 96);
  const attribute = snow.geometry.getAttribute('position'), array = attribute.array;
  const front = new THREE.Vector3(0, 1, 0);
  snow.step(1 / 30, 0.5, front, 0);
  const first = array.slice();
  for (let i = 1; i < 400; i++) snow.step(1 / 30, 0.5, front, i / 30);
  assert.notDeepEqual(array, first);
  assert.ok(array.every(Number.isFinite));
  assert.equal(attribute.array, array);
  assert.equal(scene.children.length, 1);
  front.negate(); snow.step(1 / 30, 0.5, front, 15);
  for (let i = 0; i < 96; i++) assert.ok(array[i * 3 + 1] < 0);
  snow.setActiveCount(100000);
  assert.equal(snow.activeCount, 240);
  snow.setActiveCount(-1);
  assert.equal(snow.activeCount, 0);
  snow.dispose();
  assert.equal(scene.children.length, 0);
});
