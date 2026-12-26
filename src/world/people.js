// The six companions and the visitor. All share one skeleton, so walking and
// working poses are the same for everybody; what they hold decides how freely
// each arm swings.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { makePaperModel, foldedPaper } from './paper-models.js';
import { signatureForAgent } from '../agent-signatures.js';

export const DESIGN_REVISION = 'folded-paper-153';
// How much the left and right arm swing: a raised hand keeps its fork or watch steady.
const SWING = { rodi: [1, 0.30], jarvis: [1, 0.25], yul: [1, 0.25], ludwig: [0.15, 1], anne: [1, 0.30], argos: [0, 0] };
const TALL = { anne: 1.72, argos: 1.76 };
/** What a visitor can be: a boy or a girl, in one of four outfits. The model names a joint after what it belongs to, as in `girl-pilot-hat`. */
export const FIGURES = ['boy', 'girl'];
export const OUTFITS = ['traveller', 'modern', 'fantasy', 'pilot'];
const CHOICES = [...FIGURES, ...OUTFITS];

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

/** `agent` comes from config/agents.json. One without a look of their own is a traveller in the agent's colour; `visual.figure` and `visual.outfit` choose which. */
export function makePerson({ agent = null, label = '', coat = 0xff9e80 } = {}) {
  const name = signatureForAgent(agent)?.model ?? 'visitor', cloth = name === 'visitor' ? foldedPaper({ color: coat }) : null;
  // Faces shade themselves; the shadow of a fringe across the eyes would only look dirty.
  const root = makePaperModel(name, { slots: cloth ? { coat: cloth } : {}, receiveShadow: false, later: cloth ? isChoice : null });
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
  if (cloth) {
    const { figure, outfit } = agent?.visual ?? {}, either = agent ? [...agent.key].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 2 : 0;
    dressVisitor(root, FIGURES.includes(figure) ? figure : FIGURES[either], OUTFITS.includes(outfit) ? outfit : OUTFITS[0]);
  }
  return root;
}

function isChoice(joint) { return CHOICES.includes(joint.split('-')[0]); }
export function dressVisitor(person, figure, outfit = OUTFITS[0]) {
  const { joints, unfoldJoint } = person.userData;
  for (const [name, joint] of Object.entries(joints)) {
    if (!isChoice(name)) continue;
    joint.visible = name.split('-').slice(0, -1).every((word) => word === figure || word === outfit);
    if (joint.visible) unfoldJoint(name);
  }
  Object.assign(person.userData, { scarf: joints[`${outfit}-scarf`], scarfWeight: outfit === 'fantasy' ? 0.6 : 1 });   // a scarf's ends, or a heavier cloak
}
export function dyeCoat(person, color) { person.userData.coat?.color.setHex(color); }

/** move01 runs from 0 (standing) to 1 (full stride); standing relaxes into a slow breath. */
export function animateWalk(person, move01, t) {
  const { limbs, armSwing: [left, right], body, headRig, orbs, scarf, scarfWeight = 1 } = person.userData;
  const swing = Math.sin(t * 8.5) * 0.58 * move01, rest = 1 - move01, breath = Math.sin(t * 1.55), idle = rest * (0.02 + breath * 0.022);
  limbs.legL.rotation.x = -swing * 0.92;
  limbs.legR.rotation.x = swing * 0.92;
  limbs.armL.rotation.set(swing * left, 0, (0.04 + idle) * left);
  limbs.armR.rotation.set(-swing * right, 0, -(0.04 + idle) * right);
  body.scale.set(1 - rest * breath * 0.004, 1 + rest * breath * 0.008, 1);
  body.rotation.set(0, 0, Math.sin(t * 8.5) * 0.025 * move01);
  headRig.rotation.set(0, Math.sin(t * 0.58) * 0.12 * rest, Math.sin(t * 0.81 + 0.7) * 0.018 * rest);
  if (scarf) scarf.rotation.set((0.06 + move01 * 0.50 + Math.sin(t * (2.1 + move01 * 5)) * (0.05 + move01 * 0.09)) * scarfWeight, 0, Math.sin(t * 1.3) * 0.05);
  if (orbs) {   // the watching eyes drift round their warden
    orbs.position.y = Math.sin(t * 1.1) * 0.035;
    orbs.rotation.y = Math.sin(t * 0.37) * 0.22;
  }
}

/** The greetings, a visitor's and a resident's, and how many seconds each takes. */
export const GESTURES = { wave: 1.9, bow: 1.6, hop: 1.3, spin: 1.3, clap: 1.7, dance: 2.4 };
/**
 * One moment of a greeting, laid over the pose `animateWalk` left. `at` runs from 0 to 1 and
 * ends where it began. Returns how far off the ground and how far round the whole figure is.
 */
export function animateGesture(person, gesture, at) {
  const { limbs: { armL, armR, legL, legR }, body, headRig, armSwing: [left, right] } = person.userData;
  const held = Math.min(1, at * 5, (1 - at) * 5), full = held * held * (3 - 2 * held), turn = at * Math.PI * 2;
  const raise = (arm, to) => { arm.rotation.z += (to - arm.rotation.z) * full; };
  if (gesture === 'wave') {   // with the hand that holds nothing
    const side = right < left ? -1 : 1;
    raise(side < 0 ? armL : armR, (1.92 + Math.sin(turn * 3) * 0.3) * side);
    headRig.rotation.z -= full * 0.12 * side;
  } else if (gesture === 'bow') {   // from the hips, over standing legs
    const lean = full * 0.62;
    body.rotation.x += lean;
    body.position.z -= Math.sin(lean) * 0.42;
    body.position.y += (1 - Math.cos(lean)) * 0.42;
    headRig.rotation.x += full * 0.22;
    armL.rotation.x += full * 0.3;
    armR.rotation.x += full * 0.3;
  } else if (gesture === 'hop') {   // twice, with both arms thrown up
    const up = Math.abs(Math.sin(turn));
    legL.rotation.x = -up * 0.35;
    legR.rotation.x = up * 0.35;
    raise(armL, -2.05);
    raise(armR, 2.05);
    return { lift: up * 0.32, turn: 0 };
  } else if (gesture === 'spin') {
    raise(armL, -1.25);
    raise(armR, 1.25);
    return { lift: Math.sin(at * Math.PI) * 0.08, turn: turn * at * (3 - 2 * at) };
  } else if (gesture === 'clap') {   // both hands held out in front, meeting five times
    const apart = 0.5 + Math.cos(turn * 5) * 0.5;
    armL.rotation.x += (-1.4 - armL.rotation.x) * full;
    armR.rotation.x += (-1.4 - armR.rotation.x) * full;
    raise(armL, 0.52 - apart * 0.62);
    raise(armR, -0.52 + apart * 0.62);
    headRig.rotation.x += full * 0.1;
  } else if (gesture === 'dance') {   // from foot to foot, the arms going up in turn
    const sway = Math.sin(turn * 2);
    raise(armL, -1.55 - sway * 0.65);
    raise(armR, 1.55 - sway * 0.65);
    body.rotation.z += sway * full * 0.13;
    headRig.rotation.z -= sway * full * 0.2;
    legL.rotation.x = -Math.max(0, sway) * full * 0.5;
    legR.rotation.x = -Math.max(0, -sway) * full * 0.5;
    return { lift: Math.abs(sway) * full * 0.07, turn: 0 };
  }
  return { lift: 0, turn: 0 };
}
