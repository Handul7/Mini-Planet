import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { makePaperPublicSpace } from '../src/world/public-spaces.js';

// The app measures angles in old-planet units; at scale 1 they are plain angles.
THREE.Vector3.prototype.arcTo ??= THREE.Vector3.prototype.angleTo;

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
function fn(name) {
  const start = source.indexOf(`function ${name}(`);
  return source.slice(start, source.indexOf('\n}', start) + 2);
}

for (const kind of ['garden', 'harbor']) {
  test(`${kind} shelter uses finite paper geometry with an open entrance and a small draw budget`, () => {
    const mesh = makePaperPublicSpace((color) => new THREE.MeshToonMaterial({ color }), kind);
    mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(mesh);
    assert.ok(box.max.y > 2 && box.max.y < 2.5);
    assert.ok(box.max.x - box.min.x < 3.1);
    assert.equal(mesh.userData.publicSpaceKind, kind);
    assert.equal(mesh.userData.doorOffset.z, 1.03);
    let meshes = 0;
    mesh.traverse((node) => {
      assert.equal(!!node.isLight, false);
      if (!node.isMesh) return;
      meshes++;
      assert.ok([...node.geometry.attributes.position.array].every(Number.isFinite));
    });
    assert.ok(meshes <= 5);
  });
}

test('the boat is drawn twelve percent larger than its paper pattern', () => {
  const registry = source.slice(source.indexOf('const PROP_DEFS ='), source.indexOf('\n};', source.indexOf('const PROP_DEFS =')) + 3);
  const local = vm.createContext({ PETAL_TONES: [0xffffff] });
  vm.runInContext(`${registry}\nthis.boat = PROP_DEFS.fishingBoat;`, local);
  assert.equal(local.boat.baseScale, 1.12);
});

test('public entrances may connect to a pier while private homes keep street connections', () => {
  const p = new THREE.Vector3(0, 1, 0), end = new THREE.Vector3(0.15, 1, 0).normalize();
  const local = vm.createContext({ THREE, rad: (angle) => angle, WORLD_SCALE: 1, PUBLIC_SPACE_TYPES: new Set(['harborShelter']),
    propFacing: () => end.clone().sub(p),
    editablePaths: [{ data: { type: 'deck', dirs: [p, end] } }],
    splineDirs: (dirs) => ({ dirs }),
  });
  vm.runInContext(fn('nearestStreetConnection'), local);
  assert.equal(local.nearestStreetConnection({ data: { type: 'cottage', dir: p } }, p), null);
  assert.equal(local.nearestStreetConnection({ data: { type: 'harborShelter', dir: p } }, p).type, 'deck');
});
