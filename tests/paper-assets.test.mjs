import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { makePaperSlab, makePaperRelief, makePaperTierRoof } from '../src/world/paper-assets.js';

const materialFactory = (color) => new THREE.MeshToonMaterial({ color });

test('paper asset families batch colored layers into one finite, shadowed mesh', () => {
  const meshes = [
    makePaperSlab(materialFactory, { width: 2.24, length: 3.74, color: 0x72c8c5 }),
    makePaperRelief(materialFactory, { template: 'stone', color: 0x9ea6aa }),
    makePaperRelief(materialFactory, { template: 'blossom', color: 0xe99591 }),
    makePaperTierRoof(materialFactory, { radius: 0.72, height: 0.62, color: 0x7f79bd }),
  ];
  for (const mesh of meshes) {
    assert.ok(mesh.isMesh && mesh.children.length === 0);
    assert.equal(mesh.material.vertexColors, true);
    assert.ok(mesh.castShadow && mesh.receiveShadow);
    assert.equal(mesh.geometry.groups.length, 0);
    for (const name of ['position', 'normal', 'color', 'uv']) {
      assert.ok([...mesh.geometry.attributes[name].array].every(Number.isFinite));
    }
    assert.equal(mesh.geometry.attributes.position.count, mesh.geometry.attributes.color.count);
    assert.ok(mesh.geometry.attributes.position.count < 15000);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});

test('creased roofs remain one mesh', () => {
  const plain = makePaperSlab(materialFactory, { width: 2.24, length: 3.74, color: 0x52646b });
  const folded = makePaperSlab(materialFactory, { width: 2.24, length: 3.74, color: 0x52646b, folds: 3 });
  assert.ok(folded.geometry.attributes.position.count > plain.geometry.attributes.position.count);
  assert.equal(folded.children.length, 0);
  assert.equal(folded.geometry.groups.length, 0);
});

test('paper reliefs and roofs preserve thickness and contain distinct face and edge colors', () => {
  for (const mesh of [
    makePaperRelief(materialFactory, { template: 'hull', color: 0x467688 }),
    makePaperSlab(materialFactory, { width: 2, length: 3, color: 0xe8896b }),
  ]) {
    const colors = mesh.geometry.attributes.color;
    const unique = new Set(Array.from({ length: colors.count }, (_, i) => [colors.getX(i), colors.getY(i), colors.getZ(i)].join(',')));
    assert.ok(unique.size >= 3);
    mesh.geometry.computeBoundingBox();
    const size = mesh.geometry.boundingBox.getSize(new THREE.Vector3());
    assert.ok(size.x > 0 && size.y > 0 && size.z > 0);
    assert.ok(mesh.userData.paperLayers >= 3);
  }
});
