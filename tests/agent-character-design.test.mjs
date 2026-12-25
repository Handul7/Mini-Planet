import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { agents, agentOf, measure } from './paper-fixture.mjs';
import { DESIGN_REVISION, animateWalk, dressVisitor, dyeCoat, makePerson } from '../src/world/people.js?v=154';

test('six companions share one walking skeleton and leave room for their labels', () => {
  for (const agent of agents) {
    const person = makePerson({ agent, label: agent.name }), data = person.userData;
    assert.equal(data.designRevision, DESIGN_REVISION);
    assert.equal(data.visualStyle, agent.visual.style);
    assert.equal(data.characterType, agent.character);
    assert.deepEqual(Object.keys(data.limbs), ['armL', 'armR', 'legL', 'legR']);
    for (const joint of [data.body, data.headRig, ...Object.values(data.limbs)]) assert.ok(joint.parent, agent.key);
    assert.ok(data.limbs.armL.parent === data.body, 'arms breathe with the body');
    const { box, size, meshes, triangles } = measure(person);
    assert.ok(box.max.y < data.labelHeight, `${agent.key}: ${box.max.y}`);
    assert.ok(box.min.y > -0.05 && box.min.y < 0.03, `${agent.key} stands on the ground`);
    assert.ok(size.x < 1.35 && size.y > 1.2, agent.key);
    assert.ok(meshes <= 12, `${agent.key}: ${meshes} draw meshes`);
    assert.ok(triangles <= 11000, `${agent.key}: ${triangles} triangles`);
  }
});

test('every companion has an own model, and copies share its geometry but not its pose', () => {
  const geometries = agents.map((agent) => makePerson({ agent }).userData.body.children.find((child) => child.isMesh).geometry);
  assert.equal(new Set(geometries).size, 6);
  const first = makePerson({ agent: agentOf('rodi') }), second = makePerson({ agent: agentOf('rodi') });
  first.userData.limbs.legL.rotation.x = 1;
  assert.equal(second.userData.limbs.legL.rotation.x, 0);
  assert.ok(geometries[0] === first.userData.body.children.find((child) => child.isMesh).geometry);
});

test('the paper has finite geometry, shares its material and never shades faces with a fringe', () => {
  const materials = new Set();
  for (const agent of agents) {
    makePerson({ agent }).traverse((part) => {
      if (!part.isMesh || part.name === 'contact-shadow') return;
      for (const name of ['position', 'normal', 'color']) assert.ok([...part.geometry.attributes[name].array].every(Number.isFinite), `${agent.key}: ${name}`);
      assert.equal(part.material.userData.paperSurface, true);
      assert.equal(part.receiveShadow, false);
      materials.add(part.material);
    });
  }
  assert.ok(materials.size <= 2, 'paper and the light of eyes and crystals');
});

test('walking and idle motion stay finite; held tools stay steady and Argos keeps folded sleeves', () => {
  for (const agent of agents) {
    const person = makePerson({ agent }), { limbs } = person.userData;
    let stride = 0, left = 0, right = 0;
    for (let frame = 0; frame < 120; frame++) {
      animateWalk(person, frame < 60 ? 1 : 0, frame / 30);
      person.updateMatrixWorld(true);
      stride = Math.max(stride, Math.abs(limbs.legL.rotation.x));
      left = Math.max(left, Math.abs(limbs.armL.rotation.x)); right = Math.max(right, Math.abs(limbs.armR.rotation.x));
      person.traverse((part) => assert.ok(part.matrixWorld.elements.every(Number.isFinite)));
    }
    assert.ok(stride > 0.4, agent.key);
    if (agent.key === 'argos') assert.deepEqual([left, right], [0, 0]);
    else if (agent.key === 'ludwig') assert.ok(left < right / 3, 'the book stays under the arm');
    else assert.ok(right < left / 2, `${agent.key} keeps the raised hand up`);
  }
});

test('the visitor can change hair, outfit and colour', () => {
  const visitor = makePerson({ label: '여행자', coat: 0xcf7954 }), { joints } = visitor.userData;
  const seen = () => Object.entries(joints).filter(([name, joint]) => /^(hair|outfit)-/.test(name) && joint.visible).map(([name]) => name).sort();
  assert.deepEqual(seen(), ['hair-crop', 'outfit-jacket']);
  const looks = new Set();
  for (const hair of ['crop', 'bob', 'bun']) for (const outfit of ['jacket', 'cape', 'vest']) {
    dressVisitor(visitor, hair, outfit);
    assert.deepEqual(seen(), [`hair-${hair}`, `outfit-${outfit}`]);
    looks.add(measure(visitor).triangles);
  }
  assert.ok(looks.size > 6, 'the choices really change the figure');
  dyeCoat(visitor, 0x336699);
  assert.equal(visitor.userData.coat.color.getHex(), 0x336699);
  assert.equal(visitor.userData.modelHeight, 1.35);
  assert.equal(visitor.userData.labelHeight, 1.62);
});

test('an agent without a known style still gets a figure in the agent\'s own colour', () => {
  const guest = makePerson({ agent: { key: 'guest', character: 'person', visual: { style: 'unknown' } }, coat: 0x123456 });
  assert.equal(guest.userData.coat.color.getHex(), 0x123456);
  assert.ok(guest.userData.limbs.legL instanceof THREE.Object3D);
});
