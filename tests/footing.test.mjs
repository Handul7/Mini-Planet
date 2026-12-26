import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { createFooting, STEP } from '../src/world/footing.js';

const R = 7.6, paper = new THREE.MeshBasicMaterial();
const stand = (geometry, dir = new THREE.Vector3(0, 1, 0), material = paper) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  mesh.position.copy(dir).multiplyScalar(R);
  return mesh;
};
const box = (w, h, d, y = h / 2, x = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0);
const at = (x, z = 0) => new THREE.Vector3(x, R, z).normalize();
const far = new THREE.Vector3(0, -1, 0);
async function press(...solids) {
  const footing = createFooting({ radius: R, groundRadius: () => R });
  assert.equal(footing.ready(), false);
  assert.equal(footing.support(at(0), 0), 0, 'open ground until it is measured');
  await footing.build(solids.map((solid) => solid.isObject3D ? { object: solid } : solid), far, { now: true });
  return footing;
}
const east = new THREE.Vector3(1, 0, 0);

test('a kerb is stepped on, a crate is jumped on, a wall is in the way', async () => {
  const kerb = await press(stand(box(1, 0.2, 1)));
  assert.ok(Math.abs(kerb.support(at(0), 0) - 0.2) < 0.03 && !kerb.blocked(at(0), 0));
  const crate = await press(stand(box(1, 0.9, 1)));
  assert.ok(crate.blocked(at(0.45), 0) && crate.hits(at(-0.6), east, 0) && !crate.hits(at(-0.9), east, 0));
  assert.ok(!crate.hits(at(-0.6), east, 0.9 - STEP + 0.05), 'high enough to climb over the edge');
  assert.ok(Math.abs(crate.support(at(0), 0.7) - 0.9) < 0.04);
  assert.equal(crate.support(at(0.9), 0.9), 0, 'beside it there is only the ground');
});

test('a mountain is walked up in steps no higher than a stride', async () => {
  const hill = await press(stand(new THREE.ConeGeometry(1.5, 3, 12, 6, true).translate(0, 1.5, 0)));
  let height = 0;
  for (let x = -1.7; x < -0.04; x += 0.02) {
    assert.ok(!hill.blocked(at(x), height), `barred at ${x}`);
    const next = hill.support(at(x), height);
    assert.ok(next >= height - 0.05 && next - height <= STEP);
    height = next;
  }
  assert.ok(height > 2.6);
});

test('paper hills and homes are hollow, but nobody ends up inside', async () => {
  const hill = await press(stand(new THREE.CylinderGeometry(1, 1, 2, 24, 1, true).translate(0, 1, 0)), stand(new THREE.ConeGeometry(1.4, 1, 24, 1, true).translate(0, 2.4, 0)));
  assert.ok(hill.blocked(at(0), 0) && hill.support(at(0), 0) > 1.9, 'whoever is put inside stands on the roof');
  assert.ok(!hill.blocked(at(1.12), 0) && hill.support(at(1.12), 0) === 0, 'the eaves are walked under');
  assert.ok(hill.support(at(1.12), 1.9) > 1.9, 'and landed on from above');
});

test('a tree bars the way with its trunk, and its crown carries a jumper', async () => {
  const tree = new THREE.InstancedMesh(box(0.2, 1, 0.2).toNonIndexed(), paper, 2);
  tree.geometry = box(1.2, 0.5, 1.2, 1).toNonIndexed();
  const trunk = box(0.16, 0.8, 0.16).toNonIndexed(), merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute([...trunk.attributes.position.array, ...tree.geometry.attributes.position.array], 3));
  tree.geometry = merged;
  tree.setMatrixAt(0, stand(box(1, 1, 1)).matrix.compose(new THREE.Vector3(0, R, 0), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
  tree.count = 1;
  const footing = await press({ object: tree, trunk: 0.12 });
  assert.ok(footing.blocked(at(0), 0) && !footing.blocked(at(0.4), 0));
  assert.equal(footing.support(at(0.4), 0), 0);
  assert.ok(footing.support(at(0.4), 1.1) > 1.2);
});

test('light, glass and the undersides of outlines are not paper; what is over the horizon is', async () => {
  const glow = stand(box(1, 1, 1), undefined, new THREE.MeshBasicMaterial({ transparent: true }));
  const outline = stand(box(1, 1, 1), undefined, new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
  const hidden = stand(box(1, 1, 1), new THREE.Vector3(1, 0, 0));
  hidden.visible = false;
  const footing = await press(glow, outline, hidden);
  assert.equal(footing.support(at(0), 2), 0);
  assert.ok(footing.blocked(new THREE.Vector3(1, 0, 0), 0));
});

test('it knows when something stands between the camera and the visitor', async () => {
  const wall = await press(stand(box(0.4, 2, 2)));
  const eye = (x, y) => at(x).multiplyScalar(R + y);
  assert.equal(wall.hides(eye(-4, 1), eye(1.2, 0.6)), true);
  assert.equal(wall.hides(eye(-0.8, 8), eye(1.2, 0.6)), false);
  assert.equal(wall.hides(eye(4, 1), eye(1.2, 0.6)), false);
});

test('walled in on all sides, a visitor may still walk out', async () => {
  const pen = await press(...[[0.25, 0], [-0.25, 0]].map(([x]) => stand(box(0.2, 1.5, 0.8, 0.75, x))), stand(box(0.8, 1.5, 0.2).translate(0, 0, 0.25)), stand(box(0.8, 1.5, 0.2).translate(0, 0, -0.25)));
  assert.equal(pen.cornered(at(0), 0), true);
  assert.equal(pen.cornered(at(1.5), 0), false);
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /const inside = footing\.blocked\(playerDir, jumpHeight\) \|\| footing\.cornered\(playerDir, jumpHeight\)/);
  assert.match(main, /if \(!inside && footing\.hits\(/);
});
