import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { agents, agentOf, lookAt, measure } from './paper-fixture.mjs';
import { makeHome, moveSignature, settleFoundation } from '../src/world/homes.js?v=158';
import { makeShelter, makePlace, makeFloating, makeWindLookout, makeBeacon } from '../src/world/places.js?v=158';
import { setSurfaceSeason, setSurfaceWeather } from '../src/seasonal-surfaces.js?v=158';

const homeOf = (key) => makeHome({ agent: agentOf(key), tower: key === 'argos' });

test('the six homes differ in outline, height and moving part', () => {
  const homes = agents.map((agent) => homeOf(agent.key));
  assert.equal(new Set(homes.map((home) => home.userData.architectureProfile)).size, 6);
  assert.equal(new Set(homes.map((home) => home.userData.signatureMotion.kind)).size, 6);
  assert.equal(new Set(homes.map((home) => measure(home).size.toArray().map((n) => n.toFixed(2)).join())).size, 6);
  for (const [i, home] of homes.entries()) {
    const { meshes, triangles, box } = measure(home), { key } = agents[i];
    assert.ok(meshes <= 14 && triangles < 16000, `${key}: ${meshes} meshes, ${triangles} triangles`);
    assert.ok(home.userData.homeLabelOffset.y >= box.max.y - 0.15, `${key}: the name stands above the roof (${box.max.y})`);
    assert.equal(home.userData.ownerKey, key);
  }
});

test('each home has a door to walk to and lit windows of its own', () => {
  const homes = agents.map((agent) => homeOf(agent.key));
  for (const home of homes) {
    const { doorOffset, scaleSpec, windowMaterials } = home.userData;
    const step = lookAt(home, 0, scaleSpec.doorHeightLocal * 0.6);
    assert.ok(step && step.point.z < doorOffset.z, 'the visitor stops in front of the door');
    assert.ok(scaleSpec.doorHeightLocal > 1.4 && scaleSpec.doorHeightLocal < 2.2);
    assert.equal(windowMaterials.length, 1);
    let panes = 0;
    home.traverse((part) => { if (part.material === windowMaterials[0]) panes++; });
    assert.ok(panes >= 1);
  }
  assert.equal(new Set(homes.map((home) => home.userData.windowMaterials[0])).size, 6, 'one window lights without the others');
});

test('the clock on the tower tells the time on all four sides', () => {
  const { signatureMotion } = homeOf('jarvis').userData;
  assert.equal(signatureMotion.hands.length, 4);
  moveSignature(signatureMotion, 0, { now: new Date(2026, 0, 1, 15, 30, 0) });
  for (const [hour, minute] of signatureMotion.hands) {
    assert.ok(Math.abs(hour.rotation.z + 3.5 / 12 * Math.PI * 2) < 1e-9);
    assert.ok(Math.abs(minute.rotation.z + Math.PI) < 1e-9);
  }
});

test('signature parts move gently and stay finite', () => {
  for (const { key } of agents) {
    const { signatureMotion } = homeOf(key).userData, { pivot } = signatureMotion;
    if (!pivot) continue;
    const pose = () => [...pivot.position.toArray(), ...pivot.rotation.toArray().slice(0, 3), ...pivot.scale.toArray()];
    const before = pose();
    for (const t of [0.4, 3, 50]) { moveSignature(signatureMotion, t, { wind: 0.5 }); assert.ok(pose().every(Number.isFinite)); }
    assert.notDeepEqual(pose(), before, key);
  }
});

test('snow lies on the roofs in winter and in snowfall only', () => {
  const [snow] = homeOf('rodi').userData.slots.snow;
  for (const [season, weather, lies] of [['summer', 'clear', false], ['winter', 'clear', true], ['summer', 'snow', true], ['autumn', 'rain', false]]) {
    setSurfaceSeason(season);
    setSurfaceWeather(weather);
    assert.equal(snow.material.visible, lies, `${season}, ${weather}`);
  }
});

test('a plain cottage takes the colours chosen in the editor', () => {
  const cottage = makeHome({ wall: 0x336699, roof: 0x993322, scale: 0.5 });
  assert.equal(cottage.userData.slots.wall[0].material.color.getHex(), 0x336699);
  assert.equal(cottage.userData.slots.roof[0].material.color.getHex(), 0x993322);
  assert.equal(cottage.userData.colliderRadius, 0.135);
  assert.ok(!cottage.userData.signatureMotion);
});

test('stone foundations follow uneven ground and are rebuilt when a home moves', () => {
  const ground = (dir) => 7.47 + 0.3 * Math.sin(dir.x * 8);
  for (const key of ['rodi', 'anne', 'argos']) {
    const home = homeOf(key);
    home.position.set(0, 7.55, 0);
    home.scale.setScalar(0.6);
    const children = home.children.length, skirt = settleFoundation(home, ground);
    assert.ok([...skirt.geometry.attributes.position.array].every(Number.isFinite));
    home.updateMatrixWorld(true);
    const { position } = skirt.geometry.attributes, point = new THREE.Vector3();
    let deepest = Infinity;
    for (let i = 0; i < position.count; i++) deepest = Math.min(deepest, home.localToWorld(point.fromBufferAttribute(position, i)).length() - ground(point.clone().normalize()));
    assert.ok(deepest < 0, `${key}: the stones reach into the ground`);
    const before = skirt.geometry;
    let disposed = false;
    before.addEventListener('dispose', () => { disposed = true; });
    home.position.x += 0.5;
    assert.ok(settleFoundation(home, ground) === skirt);
    assert.equal(home.children.length, children + 1);
    assert.ok(disposed && skirt.geometry !== before);
  }
});

test('shelters are open at the front and light on the graphics card', () => {
  for (const name of ['pavilion', 'harbor-shelter']) {
    const shelter = makeShelter(name), { size, meshes } = measure(shelter);
    assert.equal(shelter.userData.doorOffset.z, 1.03);
    assert.ok(size.y > 2 && size.y < 3.1 && size.x < 3.4, `${name}: ${size.toArray()}`);
    assert.ok(meshes <= 5);
    const inside = lookAt(shelter, 0.45, 0.9);
    assert.ok(!inside || inside.point.z < 0.6, `${name}: nothing stands in the entrance`);
  }
});

test('the mooring stays open in the middle, and the sails of the lookout turn', () => {
  const mooring = makePlace('mooring');
  mooring.updateMatrixWorld(true);
  const down = new THREE.Raycaster(new THREE.Vector3(0, 5, 0), new THREE.Vector3(0, -1, 0));
  assert.equal(down.intersectObject(mooring, true).length, 0, 'a boat can be boarded between the posts');
  const lookout = makeWindLookout();
  assert.ok(lookout.userData.spinner && lookout.userData.spinner === lookout.userData.joints.sails);
});

test('boats rock inside a root that stays on the sea', () => {
  const boat = makeFloating('fishing-boat', { tint: 0x8fb0c4 }), ferry = makeFloating('ferry', { tint: 0xd98267, wake: true });
  assert.equal(boat.userData.motionKind, 'boat');
  assert.ok(boat.userData.floatBody.getObjectById(boat.userData.pennant.id));
  assert.equal(boat.userData.floatBody.userData.slots.tint[0].material.color.getHex(), 0x8fb0c4);
  assert.equal(ferry.children.length, 2);
  assert.equal(makeFloating('buoy', { kind: 'buoy' }).userData.motionKind, 'buoy');
});

test('the mended fork shows one lamp for each companion', () => {
  const { opsBeacon, colliderRadius } = makeBeacon(agents.map(({ key }) => ({ key, color: 0x336699 }))).userData;
  assert.deepEqual(opsBeacon.nodes.map((node) => node.key), agents.map((agent) => agent.key));
  assert.equal(new Set(opsBeacon.nodes.map((node) => node.material)).size, 6);
  assert.equal(opsBeacon.ringMaterials.length, 2);
  assert.equal(colliderRadius, 0.13);
});
