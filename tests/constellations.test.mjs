import test from 'node:test';
import assert from 'node:assert/strict';
import { NORTHERN, AROUND, skyDirection, besidePolaris } from '../src/constellations.js';

const [dipper, queen] = NORTHERN;

test('the end of the Dipper points to Polaris, who stands between her and Cassiopeia', () => {
  const [dubhe, merak] = dipper.stars.map(([h, d]) => besidePolaris(h, d));
  const pointing = dubhe.clone().sub(merak).normalize(), toPolaris = dubhe.clone().negate();
  const along = pointing.dot(toPolaris), aside = pointing.clone().multiplyScalar(along).sub(toPolaris).length();
  assert.ok(along > 25 && along < 32, 'about five times the gap between the two');
  assert.ok(aside < 5, `the line passes ${aside.toFixed(1)} degrees from Polaris`);
  assert.ok(dipper.stars.every(([h, d]) => besidePolaris(h, d).x < 0) && queen.stars.every(([h, d]) => besidePolaris(h, d).x > 0));
});

test('the sky is not mirrored: hours grow to the left when north is up', () => {
  const from = skyDirection(5, 0), east = skyDirection(6, 0), right = from.clone().cross(skyDirection(0, 90));
  assert.ok(east.dot(right) < 0);
  assert.ok(skyDirection(3, 90).distanceTo({ x: 0, y: 1, z: 0 }) < 1e-9, 'the pole is on the planet\'s axis');
});

test('a few famous constellations with whole pictures and names of their own', () => {
  const all = [...NORTHERN, ...AROUND];
  assert.ok(all.length <= 8, 'a handful, not an atlas');
  assert.equal(new Set(all.map(({ name }) => name)).size, all.length);
  for (const { name, stars, lines } of all) {
    const reached = new Set([0]);
    for (let i = 0; i < stars.length; i++) for (const [a, b] of lines) {
      assert.ok(stars[a] && stars[b], name);
      if (reached.has(a)) reached.add(b); else if (reached.has(b)) reached.add(a);
    }
    if (name !== '남십자') assert.equal(reached.size, stars.length, `${name} is one picture`);
    for (const [hours, declination] of stars) assert.ok(hours >= 0 && hours < 24 && Math.abs(declination) <= 90, name);
  }
});
