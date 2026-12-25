import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { CONSTELLATIONS, siderealTime, skyMoment, seoulSky, starVector, gatherStar, gatherFor } from '../src/constellations.js';

const DEG = Math.PI / 180, seoul = (text) => Date.parse(`${text}+09:00`);
// Height above Seoul's horizon and bearing clockwise from north.
function overSeoul([hours, declination], when) {
  const { x: east, y: north, z: up } = starVector(hours, declination).applyMatrix3(seoulSky(siderealTime(when)));
  return { height: Math.asin(up) / DEG, bearing: (Math.atan2(east, north) / DEG + 360) % 360 };
}
const [dubhe, merak, , , , , alkaid] = CONSTELLATIONS['큰곰'];
const [betelgeuse] = CONSTELLATIONS['오리온'], antares = CONSTELLATIONS['전갈'][4], vega = CONSTELLATIONS['거문고'][0], regulus = CONSTELLATIONS['사자'][0];
const alpheratz = CONSTELLATIONS['페가수스'][0];

test('the pole stands due north, as high as Seoul is far north, at any hour', () => {
  for (const hour of ['00', '07', '15']) {
    const pole = overSeoul([0, 90], seoul(`2026-04-02T${hour}:00`));
    assert.ok(Math.abs(pole.height - 37.57) < 0.01 && Math.min(pole.bearing, 360 - pole.bearing) < 0.01);
  }
});

test('each season brings its own constellations to Seoul\'s evening', () => {
  const evening = { spring: seoul('2026-04-15T22:00'), summer: seoul('2026-07-15T22:00'), autumn: seoul('2026-10-15T22:00'), winter: seoul('2026-01-15T22:00') };
  const high = (star, season) => overSeoul(star, evening[season]).height;
  for (const [star, season, gone] of [[regulus, 'spring', 'autumn'], [vega, 'summer', 'winter'], [antares, 'summer', 'winter'], [alpheratz, 'autumn', 'spring'], [betelgeuse, 'winter', 'summer']]) {
    assert.ok(high(star, season) > 20, `${season}: ${high(star, season).toFixed(0)}`);
    assert.ok(high(star, gone) < 12, `${gone}: ${high(star, gone).toFixed(0)}`);
    // The season a visitor picks shows the same sky, whatever today is.
    const picked = overSeoul(star, skyMoment(seoul('2026-12-26T22:00'), season));
    assert.ok(Math.abs(picked.height - high(star, season)) < 1.5);
  }
  assert.ok(Math.abs(overSeoul(betelgeuse, seoul('2026-01-15T22:40')).bearing - 180) < 12, 'Orion is in the south');
});

test('the Bear turns about the pole: right of it in winter nights, above in spring, left in summer', () => {
  const bearing = (when) => (overSeoul(dubhe, seoul(when)).bearing + 180) % 360 - 180;
  assert.ok(bearing('2026-12-26T01:00') > 25 && bearing('2026-07-15T21:00') < -25);
  assert.ok(overSeoul(dubhe, seoul('2026-05-01T21:00')).height > 60);
});

test('by night the hour is the real one; by day the stars are tonight\'s', () => {
  for (const night of ['2026-12-25T18:01', '2026-12-26T00:51', '2026-12-26T05:59']) assert.equal(skyMoment(seoul(night)), seoul(night));
  assert.ok(overSeoul(betelgeuse, skyMoment(seoul('2026-12-26T14:00'))).height > 20, 'Orion is there for an afternoon visitor in winter');
  let last = skyMoment(seoul('2026-12-26T00:00'));
  for (let minute = 5; minute <= 1440; minute += 5) {   // no jump at dawn, noon or dusk, but for the day that passes
    const next = skyMoment(seoul('2026-12-26T00:00') + minute * 60000);
    const turned = Math.abs(((siderealTime(next) - siderealTime(last) + 36) % 24) - 12);
    assert.ok(turned < 0.17, `${minute}: ${turned}`);
    last = next;
  }
});

test('gathered around the planet, bearings and shapes stay true and the pole meets Polaris', () => {
  for (const angle of [0.19, 0.6, 1.2]) {
    const gather = gatherFor(angle), turn = seoulSky(siderealTime(seoul('2026-12-26T01:00')));
    const at = (star) => gatherStar(starVector(star[0], star[1]).applyMatrix3(turn), gather);
    assert.ok(at([0, 90]).distanceTo(new THREE.Vector3(0, Math.sin(angle), -Math.cos(angle))) < 1e-6);
    for (const star of [dubhe, merak, alkaid, betelgeuse]) {
      const real = starVector(star[0], star[1]).applyMatrix3(turn), drawn = at(star);
      assert.ok(Math.abs(drawn.length() - 1) < 1e-9);
      assert.ok(Math.abs(Math.atan2(real.x, real.y) - Math.atan2(drawn.x, drawn.y)) < 1e-9, 'the bearing is kept');
    }
    // A small right angle in the sky is still one on screen, and turns the same way.
    const [a, b, c] = [[5, 20], [5, 20.2], [5 + 0.2 / 15 / Math.cos(20 * DEG), 20]].map(at);
    const north = b.sub(a).normalize(), east = c.sub(a).normalize();
    assert.ok(Math.abs(north.dot(east)) < 0.01);
    assert.ok(east.cross(north).dot(a) > 0, 'not mirrored: east is to the left with north up');
  }
});

test('the end of the Dipper points to Polaris', () => {
  const [a, b, pole] = [merak, dubhe, [0, 90]].map((star) => starVector(star[0], star[1]));
  const aside = Math.abs(Math.asin(a.clone().cross(b).normalize().dot(pole))) / DEG;
  assert.ok(aside < 4, `the line passes ${aside.toFixed(1)} degrees from the pole`);
  assert.ok(Math.abs(b.angleTo(pole) / a.angleTo(b) - 5.3) < 0.5);
});

test('every constellation is a sensible picture', () => {
  for (const [name, stars] of Object.entries(CONSTELLATIONS)) {
    assert.ok(stars.length >= 3 && stars.length <= 20, name);
    const middle = stars.reduce((sum, star) => sum.add(starVector(star[0], star[1])), new THREE.Vector3()).normalize();
    for (const [hours, declination, magnitude] of stars) {
      assert.ok(hours >= 0 && hours < 24 && Math.abs(declination) <= 90 && magnitude < 5, name);
      assert.ok(starVector(hours, declination).angleTo(middle) < 30 * DEG, `${name}: a star far from the rest`);
    }
  }
});
