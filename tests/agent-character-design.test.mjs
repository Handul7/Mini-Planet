import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { agents, agentOf, measure } from './paper-fixture.mjs';
import { DESIGN_REVISION, animateWalk, dressVisitor, dyeCoat, makePerson, animateGesture, GESTURES, FIGURES, OUTFITS } from '../src/world/people.js?v=163';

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

test('the visitor is a boy or a girl, in one of four outfits of any colour', () => {
  const visitor = makePerson({ label: '여행자', coat: 0xcf7954 }), { joints } = visitor.userData;
  const seen = () => Object.entries(joints).filter(([name, joint]) => /^(boy|girl)-/.test(name) && joint.visible).map(([name]) => name).sort();
  assert.deepEqual(seen(), ['boy-hair']);
  const boy = measure(visitor).triangles;
  dressVisitor(visitor, 'girl');
  assert.deepEqual(seen(), ['girl-hair', 'girl-traveller-skirt']);
  assert.notEqual(measure(visitor).triangles, boy);
  const looks = new Set();
  for (const figure of FIGURES) for (const outfit of OUTFITS) {
    dressVisitor(visitor, figure, outfit);
    const worn = Object.entries(joints).filter(([, joint]) => joint.visible).map(([name]) => name);
    assert.ok(worn.every((name) => name.split('-').slice(0, -1).every((word) => word === figure || word === outfit)), 'nothing of another outfit');
    for (const part of ['body', 'armL', 'armR']) assert.ok(joints[`${outfit}-${part}`].children.some(({ material }) => material === visitor.userData.coat), `${outfit} ${part} takes the colour`);
    for (const leg of ['legL', 'legR']) assert.equal(worn.filter((name) => name.endsWith(`-${leg}`)).length, 1, `${figure} ${outfit} has both legs`);
    const { box, meshes, triangles } = measure(visitor);
    assert.ok(box.max.y < 1.62 && box.min.y > -0.05, `${figure} ${outfit}: ${box.max.y}`);
    assert.ok(meshes <= 17 && triangles <= 11000, `${figure} ${outfit}: ${meshes} meshes, ${triangles} triangles`);
    looks.add(triangles);
    animateWalk(visitor, 1, 1);
  }
  assert.equal(looks.size, FIGURES.length * OUTFITS.length);
  const fresh = makePerson({ coat: 0xcf7954 }).userData.joints;
  assert.equal(fresh['pilot-body'].children.length, 0, 'an outfit stays folded until it is worn');
  dyeCoat(visitor, 0x336699);
  assert.equal(visitor.userData.coat.color.getHex(), 0x336699);
  assert.equal(visitor.userData.modelHeight, 1.35);
  assert.equal(visitor.userData.labelHeight, 1.62);
});

test('every greeting is a different movement that ends where it began', () => {
  const visitor = makePerson({ coat: 0xcf7954 }), { body, limbs, headRig } = visitor.userData;
  const pose = (gesture, at) => {
    body.position.set(0, 0, 0);
    animateWalk(visitor, 0, 0);
    const moved = gesture ? animateGesture(visitor, gesture, at) : { lift: 0, turn: 0 };
    return [moved.lift, moved.turn % (Math.PI * 2), ...[body, headRig, ...Object.values(limbs)].flatMap((part) => [...part.position.toArray(), part.rotation.x, part.rotation.y, part.rotation.z])];
  };
  const rest = pose(), apart = (a, b) => Math.max(...a.map((value, i) => Math.abs(value - b[i]))), middles = [];
  for (const [gesture, seconds] of Object.entries(GESTURES)) {
    assert.ok(seconds >= 1 && seconds <= 2.5, gesture);
    assert.ok(apart(pose(gesture, 0), rest) < 1e-6 && apart(pose(gesture, 1), rest) < 1e-6, gesture);
    for (let at = 0.01; at <= 1; at += 0.01) {
      const step = pose(gesture, at), before = pose(gesture, at - 0.01);
      assert.ok(step.every(Number.isFinite) && step[0] >= 0);
      assert.ok(apart(step.slice(2), before.slice(2)) < 0.4, `${gesture} jumps at ${at}`);
    }
    middles.push(pose(gesture, 0.3));
    assert.ok(apart(middles.at(-1), rest) > 0.4, gesture);
  }
  middles.forEach((a, i) => middles.slice(i + 1).forEach((b) => assert.ok(apart(a, b) > 0.3)));
});

test('an agent without a known style still gets a figure in the agent\'s own colour', () => {
  const guest = makePerson({ agent: { key: 'guest', character: 'person', visual: { style: 'unknown' } }, coat: 0x123456 });
  assert.equal(guest.userData.coat.color.getHex(), 0x123456);
  assert.ok(guest.userData.limbs.legL instanceof THREE.Object3D);
});
