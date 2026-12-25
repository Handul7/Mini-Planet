// The six companions and the visitor. All share one skeleton, so walking and
// working poses are the same for everybody; what they hold decides how freely
// each arm swings.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { makePaperModel, foldedPaper } from './paper-models.js?v=158';
import { signatureForAgent } from '../agent-signatures.js?v=158';

export const DESIGN_REVISION = 'folded-paper-153';
// How much the left and right arm swing: a raised hand keeps its fork or watch steady.
const SWING = { rodi: [1, 0.30], jarvis: [1, 0.25], yul: [1, 0.25], ludwig: [0.15, 1], anne: [1, 0.30], argos: [0, 0] };
const TALL = { anne: 1.72, argos: 1.76 };
const HAIR = ['crop', 'bob', 'bun'];

function contactShadow(radius = 0.36) {
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({ color: 0x24363f, transparent: true, opacity: 0.16, depthWrite: false }));
  shadow.name = 'contact-shadow';
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  shadow.scale.set(1, 0.62, 1);
  shadow.renderOrder = -2;
  return shadow;
}

/** `agent` comes from config/agents.json. Without a known style the traveller's model stands in, in the agent's colour. */
export function makePerson({ agent = null, label = '', coat = 0xff9e80 } = {}) {
  const name = signatureForAgent(agent)?.model ?? 'visitor', cloth = name === 'visitor' ? foldedPaper({ color: coat }) : null;
  // Faces shade themselves; the shadow of a fringe across the eyes would only look dirty.
  const root = makePaperModel(name, { slots: cloth ? { coat: cloth } : {}, receiveShadow: false });
  const { body, head, armL, armR, legL, legR, orbs, scarf } = root.userData.joints;
  Object.assign(root.userData, {
    characterType: agent?.character || 'person',
    visualStyle: agent?.visual?.style || '',
    designRevision: DESIGN_REVISION,
    modelHeight: 1.35,
    labelHeight: TALL[name] ?? 1.62,
    activityHeight: (TALL[name] ?? 1.62) - 0.12,
    labelText: label,
    body, headRig: head, limbs: { armL, armR, legL, legR },
    armSwing: SWING[name] ?? [1, 1],
    orbs, scarf, coat: cloth,
    contactShadow: contactShadow(),
  });
  root.add(root.userData.contactShadow);
  if (cloth) dressVisitor(root, agent ? HAIR[[...agent.key].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 3] : 'crop', 'jacket');
  return root;
}

/** Hair: crop, bob or bun. Outfit: jacket, cape or vest. */
export function dressVisitor(person, hair, outfit) {
  for (const [name, joint] of Object.entries(person.userData.joints)) {
    const [kind, style] = name.split('-');
    if (kind === 'hair') joint.visible = style === hair;
    if (kind === 'outfit') joint.visible = style === outfit;
  }
}
export function dyeCoat(person, color) { person.userData.coat?.color.setHex(color); }

/** move01 runs from 0 (standing) to 1 (full stride); standing relaxes into a slow breath. */
export function animateWalk(person, move01, t) {
  const { limbs, armSwing: [left, right], body, headRig, orbs, scarf } = person.userData;
  const swing = Math.sin(t * 8.5) * 0.58 * move01, rest = 1 - move01, breath = Math.sin(t * 1.55), idle = rest * (0.02 + breath * 0.022);
  limbs.legL.rotation.x = -swing * 0.92;
  limbs.legR.rotation.x = swing * 0.92;
  limbs.armL.rotation.set(swing * left, 0, (0.04 + idle) * left);
  limbs.armR.rotation.set(-swing * right, 0, -(0.04 + idle) * right);
  body.scale.set(1 - rest * breath * 0.004, 1 + rest * breath * 0.008, 1);
  body.rotation.set(0, 0, Math.sin(t * 8.5) * 0.025 * move01);
  headRig.rotation.set(0, Math.sin(t * 0.58) * 0.12 * rest, Math.sin(t * 0.81 + 0.7) * 0.018 * rest);
  if (scarf) scarf.rotation.set(0.06 + move01 * 0.50 + Math.sin(t * (2.1 + move01 * 5)) * (0.05 + move01 * 0.09), 0, Math.sin(t * 1.3) * 0.05);
  if (orbs) {   // the watching eyes drift round their warden
    orbs.position.y = Math.sin(t * 1.1) * 0.035;
    orbs.rotation.y = Math.sin(t * 0.37) * 0.22;
  }
}
