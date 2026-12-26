import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { applyPaperSurface } from '../src/paper-style.js';
import { stabilizePaperShadows } from '../src/render-stability.js';
import './paper-fixture.mjs';
import { makePaperModel } from '../src/world/paper-models.js?v=164';
import { createNature } from '../src/world/nature.js';
import { walkHeight } from '../src/world/terrain.js';
import { PLANET_RADIUS } from '../src/world/world-scale.js';
import { PEAKS } from '../src/world/planet-plan.js';

const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const extract = (name) => {
  const start = source.indexOf(`function ${name}(`);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};

test('door projection tracks edited parents without updating decorative descendants', () => {
  const ctx = vm.createContext({});
  vm.runInContext(extract('homeDoorDir'), ctx);
  const parent = new THREE.Group(), mesh = new THREE.Group();
  parent.add(mesh);
  mesh.userData.doorOffset = new THREE.Vector3(0, 0, 1.28);
  const home = { mesh, dir: new THREE.Vector3(0, 1, 0) };
  let descendantUpdates = 0;
  for (let i = 0; i < 100; i++) {
    const child = new THREE.Group();
    const original = child.updateMatrixWorld;
    child.updateMatrixWorld = function (...args) { descendantUpdates++; return original.apply(this, args); };
    mesh.add(child);
  }
  for (let i = 0; i < 60; i++) {
    parent.position.set(i / 10, 4, 1); parent.rotation.y = i / 20;
    mesh.scale.setScalar(0.7 + i / 100); mesh.rotation.x = i / 50;
    const current = ctx.homeDoorDir(home);
    mesh.updateMatrixWorld(true);
    const reference = mesh.localToWorld(mesh.userData.doorOffset.clone()).normalize();
    assert.ok(current.distanceTo(reference) < 1e-10);
  }
  assert.equal(descendantUpdates, 6000, 'only the reference path traverses 100 descendants per call');
  assert.equal(ctx.homeDoorDir(null), null);
});

test('one clearance scan preserves the former recovery predicates', () => {
  const colliders = [{ dir: new THREE.Vector3(0, 1, 0), radius: 0.17 },
    { dir: new THREE.Vector3(1, 0, 0), radius: 0.08 }];
  const ctx = vm.createContext({ getSurfaceColliders: () => colliders, rad: (angle) => angle, WORLD_SCALE: 1 });
  vm.runInContext(extract('hasSurfaceClearance') + '\n' + extract('surfaceColliderClearance'), ctx);
  for (let i = 0; i < 1000; i++) {
    const dir = new THREE.Vector3(Math.sin(i * 0.7), Math.cos(i * 0.43), Math.sin(i * 0.17)).normalize();
    assert.equal(ctx.hasSurfaceClearance(dir, 0.026), ctx.surfaceColliderClearance(dir) >= 0.026);
  }
  const recovery = source.slice(source.indexOf('  const playerClearance ='), source.indexOf('  const needsRecovery ='));
  assert.equal((recovery.match(/surfaceColliderClearance\(/g) || []).length, 1);
  assert.doesNotMatch(recovery, /hasSurfaceClearance\(/);
});

test('label obstacles reuse DOM references and hidden decoration skips visual work only', () => {
  assert.doesNotMatch(extract('addLabelUiObstacles'), /querySelector/);
  const ambient = extract('updateAmbientScene');
  assert.match(ambient, /if \(!marker.parent\?\.visible\) continue/);
  assert.match(ambient, /if \(poleRose.visible\)/);
  assert.match(source, /updateNPCs\(dt\);/);
});

const batching = () => new Function('THREE', 'applyPaperSurface', 'mergeGeometries', 'stabilizePaperShadows',
  `${['makeToonGradient', 'toonMat', 'collectRuntimeReferences', 'materialBatchKey', 'geometryBatchKey', 'isPlainPaper', 'bakePaperColor', 'batchStaticMeshTree'].map(extract).join('\n')}
  const TOON_GRAD = makeToonGradient(3);
  return { batchStaticMeshTree, toonMat };`)(THREE, applyPaperSurface, mergeGeometries, stabilizePaperShadows);

test('batching leaves paper models alone: they are shared and already merged', () => {
  const { batchStaticMeshTree, toonMat } = batching();
  const root = new THREE.Group(), model = makePaperModel('street-lamp'), parts = model.getObjectsByProperty('isMesh', true);
  root.add(model, new THREE.Mesh(new THREE.BoxGeometry(), toonMat(0xff0000)), new THREE.Mesh(new THREE.BoxGeometry(), toonMat(0x00ff00)));
  batchStaticMeshTree(root, { flatten: true });
  assert.ok(root.children.includes(model));
  assert.ok(model.getObjectsByProperty('isMesh', true).every((mesh, i) => mesh === parts[i]));
  assert.equal(root.children.filter((child) => child.isMesh).length, 1);
});

test('the ink line is drawn but casts no shadow', () => {
  const mesh = makePaperModel('street-lamp').getObjectByProperty('isMesh', true), { geometry } = mesh;
  assert.ok(geometry.userData.solid > 0 && geometry.userData.solid < geometry.index.count);
  mesh.onBeforeShadow(null, mesh, null, null, geometry);
  assert.equal(geometry.drawRange.count, geometry.userData.solid);
  mesh.onAfterShadow(null, mesh, null, null, geometry);
  assert.equal(geometry.drawRange.count, Infinity);
});

test('parts that differ only in colour become one batch, while moving, glowing and hooked parts stay apart', () => {
  const { batchStaticMeshTree, toonMat } = batching();
  const paper = toonMat(0xffffff);
  const part = (color, x) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), paper.clone());
    mesh.material.gradientMap = paper.gradientMap;
    mesh.material.color.set(color);
    mesh.position.x = x;
    mesh.castShadow = true;
    return mesh;
  };
  const root = new THREE.Group(), wing = new THREE.Group(), sail = new THREE.Group();
  const lamp = part(0xffffff, 6), hooked = part(0x00ff00, 7);
  lamp.material.emissive.set(0xffaa00);
  hooked.onBeforeRender = () => {};
  wing.position.y = 2;
  wing.add(part(0x0000ff, 1));
  sail.add(part(0x00ffff, 3), part(0xffff00, 4));
  root.userData.sail = sail;
  root.add(part(0xff0000, 0), wing, sail, lamp, hooked);
  const before = new THREE.Box3().setFromObject(root);
  batchStaticMeshTree(root, { flatten: true });
  assert.ok(new THREE.Box3().setFromObject(root).equals(before), 'nothing moves');
  assert.equal(root.children.filter((child) => child.isMesh).length, 3, 'one batch, the lamp and the hooked part');
  assert.equal(sail.children.length, 1);
  const batch = root.children.find((child) => child.name === 'district-static-batch');
  const colors = batch.geometry.attributes.color;
  assert.equal(batch.geometry.index.count, 72);
  assert.equal(batch.castShadow, true);
  assert.deepEqual([colors.getX(0), colors.getY(0), colors.getZ(0)], [1, 0, 0]);
  assert.deepEqual([colors.getX(24), colors.getY(24), colors.getZ(24)], [0, 0, 1]);
});

test('all still scenery is two meshes and plants are instanced', () => {
  const nature = createNature({ radius: PLANET_RADIUS, terrainRadius: (dir) => PLANET_RADIUS + walkHeight(dir) });
  nature.plant();
  let plain = 0;
  nature.group.traverse((part) => { if (part.isMesh && !part.isInstancedMesh && !part.material.transparent) plain++; });
  assert.ok(plain <= 7, `landmarks, lights, the drifting stars and the four parts of the windmill: ${plain}`);
  const { sky, position } = nature.group.getObjectByName('landmarks').geometry.attributes;
  assert.equal(sky.count, position.count, 'snow still knows which facets faced the sky');
});

test('mountains and trees stop a ray, grass and flowers do not', () => {
  const nature = createNature({ radius: PLANET_RADIUS, terrainRadius: (dir) => PLANET_RADIUS + walkHeight(dir) });
  nature.plant();
  nature.group.updateMatrixWorld(true);
  const solids = nature.solids(), names = solids.map((mesh) => mesh.name);
  assert.ok(names.includes('landmarks') && names.includes('pine'));
  for (const low of ['tuft', 'dryTuft', 'bush', 'pinkFlowers']) assert.ok(!names.includes(low), low);
  const ray = (dir) => new THREE.Raycaster(dir.clone().multiplyScalar(60), dir.clone().negate()).intersectObjects(solids, true)[0];
  const peak = new THREE.Vector3(...PEAKS[0][0]).normalize();
  assert.ok(60 - ray(peak).distance > PLANET_RADIUS + 1, 'the mountain is met before the ground');
  const pine = nature.group.getObjectByName('pine'), at = new THREE.Matrix4(), top = new THREE.Vector3();
  assert.equal(ray(top.setFromMatrixPosition((pine.getMatrixAt(0, at), at)).normalize()).object, pine);
  nature.plant([{ dir: top.clone(), room: 1.2 }]);
  assert.equal(pine.boundingSphere, null, 'trees that moved are measured again');
  assert.notEqual(ray(top)?.object, pine);
});

test('a home is hidden only when the planet covers all of it', () => {
  const TALLEST = 4.65, constants = source.match(/const TALLEST_PROP = .*\nconst TALL_REACH = .*\n/)[0];
  const at = (angle, length = 1) => new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle)).multiplyScalar(length);
  const items = Array.from({ length: 181 }, (_, i) => ({ angle: i * Math.PI / 180, dir: at(i * Math.PI / 180), mesh: {} }));
  const camera = { position: new THREE.Vector3() };
  const ctx = vm.createContext({ PLANET_R: PLANET_RADIUS, camera, editables: items, npcs: [], drivewayGroup: { children: [] }, poleRose: {},
    NORTH_POLE: new THREE.Vector3(0, 1, 0), _horizonCameraDir: new THREE.Vector3() });
  vm.runInContext(`${constants}let horizonCulling; ${extract('updateHorizonCulling')}`, ctx);
  for (const away of [11, 16, 24, 59.7, 104]) {
    camera.position.set(0, 0, away);
    ctx.updateHorizonCulling();
    for (const { angle, mesh } of items) {
      const top = at(angle, PLANET_RADIUS + TALLEST), sight = new THREE.Line3(camera.position, top);
      const clear = sight.closestPointToPoint(new THREE.Vector3(), true, new THREE.Vector3()).length() > PLANET_RADIUS;
      if (clear) assert.equal(mesh.visible, true, `${away} away, ${Math.round(angle * 180 / Math.PI)} degrees round`);
    }
    assert.equal(items.at(-1).mesh.visible, false, 'the far side is still left out');
  }
});

test('the opening overview reads its compass from the camera, and a failed frame says so', () => {
  assert.match(source, /origin: overviewActive\(\) \? camera\.position : playerDir,/);
  const lost = source.slice(source.indexOf("addEventListener('webglcontextlost'"), source.indexOf("addEventListener('webglcontextrestored'"));
  assert.ok(lost.indexOf("classList.remove('village-loading')") < lost.indexOf('showAppNotice(') && lost.includes("classList.remove('village-loading')"));
  const frame = source.slice(source.indexOf('const worldLoop = createVisibilityLoop({'), source.indexOf('blocked: () => webglContextLost'));
  assert.match(frame, /catch \(error\) \{[\s\S]*classList\.remove\('village-loading'\)[\s\S]*showAppNotice\([\s\S]*throw error;/);
});
