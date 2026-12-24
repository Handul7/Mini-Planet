import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { makeIslandMooring, makePaperGrove, makeWindLookout } from '../src/world/island-places.js';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const fn = (name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};

test('new paper assets have finite geometry and a physically open boarding center', () => {
  const material = (color) => new THREE.MeshBasicMaterial({ color });
  const assets = [makeIslandMooring(material), makePaperGrove(material), makeWindLookout(material)];
  for (const asset of assets) {
    asset.traverse((mesh) => {
      if (!mesh.isMesh) return;
      assert.ok(Array.from(mesh.geometry.attributes.position.array).every(Number.isFinite));
    });
    const size = new THREE.Box3().setFromObject(asset).getSize(new THREE.Vector3());
    assert.ok(size.x > 0.5 && size.y > 0.5 && size.z > 0.1);
  }
  for (const child of assets[0].children) {
    const box = new THREE.Box3().setFromObject(child);
    assert.ok(box.max.x < -0.3 || box.min.x > 0.3);
  }
});

test('rose scale and collision footprint shrink together while north remains fixed', () => {
  assert.match(source, /const ROSE_LANDMARK_SCALE = 0\.52;/);
  assert.match(source, /g\.scale\.setScalar\(ROSE_LANDMARK_SCALE\)/);
  assert.match(source, /registerSurfaceCollider\(NORTH_POLE, 0\.72 \* ROSE_LANDMARK_SCALE \/ R/);
  assert.match(source, /placeOnSphere\(g, NORTH_POLE, 0\)/);
});

test('paper foundations follow uneven ground and replace geometry when homes move', () => {
  const local = vm.createContext({ THREE, toonMat: (color) => new THREE.MeshToonMaterial({ color }),
    terrainRadius: (dir) => 7.47 + 0.3 * Math.sin(dir.x * 8) });
  vm.runInContext(`${fn('conformCottageFoundation')}\nthis.conform = conformCottageFoundation;`, local);
  const root = new THREE.Group();
  root.position.set(0, 7.55, 0);
  root.scale.setScalar(0.6);
  local.conform({ mesh: root });
  const skirt = root.userData.foundationSkirt;
  assert.ok(skirt.isMesh && skirt.material.vertexColors);
  assert.ok([...skirt.geometry.attributes.position.array].every(Number.isFinite));
  const before = skirt.geometry;
  let disposed = false;
  before.addEventListener('dispose', () => { disposed = true; });
  root.position.x += 0.5;
  local.conform({ mesh: root });
  assert.equal(root.children.length, 1);
  assert.equal(disposed, true);
  assert.notEqual(skirt.geometry, before);
});

test('looking at Polaris and walking on leads to the rose', () => {
  const guide = source.match(/function polarisOverRose\(\) \{[\s\S]*?\n\}/)[0];
  assert.match(guide, /const from = overview \? _eye : playerDir;/, 'the star stands on the visitor\'s own way north');
  assert.match(source, /if \(fwd > 0 && !activeBoatItem\) \{[\s\S]{0,260}playerForward\.applyAxisAngle\(playerDir/, 'walking follows the view');
});
