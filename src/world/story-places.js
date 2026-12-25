// The places that come from the story of "별의 공명자들": the gate the six arrived
// through, the sleeping machine, the resonance crystals, the moonstone and the
// paper stars. One per region, each folded from the same paper as the scenery.
//
// A builder returns `still` (matte paper that takes snow and seasons) and/or
// `glow` (paper that keeps its own light at night). Fronts look along local z.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { fold, join, ball, cone, drum, randomFrom } from './folding.js?v=153';

const box = () => new THREE.BoxGeometry(1, 1, 1);
const gem = () => new THREE.OctahedronGeometry(1, 0);
const GOLD = 0xe7bd62;            // what was broken is joined with gold

/** A folded four-pointed star lying in the x-y plane. */
const star = (at, size, color = 0xffe39a, rot = [0, 0, 0]) => [
  fold(gem(), color, { at, rot, size: [size * 0.36, size, size * 0.26] }),
  fold(gem(), color, { at, rot: [rot[0], rot[1], rot[2] + Math.PI / 2], size: [size * 0.36, size, size * 0.26] }),
];

/** A ring of old stone over the road; walkers pass through its night sky. */
export function dimensionGate() {
  const still = [], glow = [], ring = 1.25, middle = 0.80, blocks = 16, random = randomFrom(77);
  const tones = [0xcfc8da, 0xbcb6cc, 0xddd6e2, 0xaaa5c0];
  for (let i = 0; i < blocks; i++) {
    const a = ((i + 0.5) / blocks) * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
    if (y * ring + middle < -0.25) continue;      // buried under the road
    const thick = 0.27 + random() * 0.07;
    still.push(fold(box(), tones[i % 4], { at: [x * ring, middle + y * ring, 0], rot: [0, 0, a],
      size: [thick, ring * Math.PI * 2 / blocks * 0.95, 0.34 + random() * 0.06], crumple: 0.02, role: 'stone', tone: 0.06, seed: i + 2 }));
    if ([1, 4, 6].includes(i)) {
      const seam = ((i + 1) / blocks) * Math.PI * 2;
      glow.push(fold(box(), GOLD, { at: [Math.cos(seam) * ring, middle + Math.sin(seam) * ring, 0], rot: [0, 0, seam], size: [0.35, 0.035, 0.42] }));
    }
  }
  for (const side of [-1, 1]) {
    still.push(fold(box(), 0x9d97b4, { at: [side * 1.06, 0.12, 0], size: [0.52, 0.34, 0.66], crumple: 0.02, role: 'stone', seed: 5 + side }));
    still.push(fold(box(), 0xb7b1c8, { at: [side * 1.06, 0.33, 0], size: [0.42, 0.12, 0.54], role: 'stone', seed: 8 + side }));
  }
  glow.push(...star([0, middle + ring + 0.36, 0], 0.25));
  // The sky inside the ring: a dark veil and the stars that came back.
  const veil = fold(ball(2), 0x35357a, { at: [0, middle, 0], size: [1.15, 1.15, 0.012], tone: 0.05, seed: 6 });
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, r = 0.16 + 0.86 * Math.sqrt(random()), size = 0.016 + random() * 0.020;
    if (middle + Math.sin(a) * r < 0.22) continue;
    glow.push(fold(gem(), i % 4 ? 0xf4f0ff : 0xffe39a, { at: [Math.cos(a) * r, middle + Math.sin(a) * r, 0], size: [size, size * 1.5, size] }));
  }
  return { still: join(still), glow: join(glow), veil };
}

/** A war machine of the old civilisation, asleep with its head on its chest. */
export function sleepingMachine() {
  const bronze = 0xa98a63, dark = 0x82694d, pale = 0xc2a57c, patina = 0x74a596, moss = 0x7fae62;
  const p = [], glow = [];
  const add = (geometry, color, options) => p.push(fold(geometry, color, { role: 'stone', crumple: 0.015, tone: 0.08, seed: p.length + 3, ...options }));
  add(box(), dark, { at: [0, 0.20, -0.10], size: [0.96, 0.50, 0.70] });                                    // hips
  add(drum(0.56, 0.44, 8), bronze, { at: [0, 0.84, -0.06], rot: [0.17, 0.39, 0], size: [1.08, 0.90, 0.80] });  // chest
  add(drum(0.36, 0.52, 8), patina, { at: [0, 1.31, 0.02], rot: [0.17, 0.39, 0], size: [1.02, 0.14, 0.78] });
  for (const side of [-1, 1]) {
    add(ball(1), side > 0 ? patina : pale, { at: [side * 0.66, 1.12, 0.00], size: [0.31, 0.29, 0.31], crumple: 0.05 });
    add(drum(0.14, 0.17, 7), dark, { at: [side * 0.79, 0.78, 0.08], rot: [-0.24, 0, side * 0.13], size: [1, 0.52, 1] });
    add(drum(0.21, 0.15, 7), bronze, { at: [side * 0.80, 0.42, 0.36], rot: [-0.95, 0, 0], size: [1, 0.62, 1] });
    add(box(), pale, { at: [side * 0.78, 0.13, 0.66], size: [0.36, 0.30, 0.40], crumple: 0.03 });           // fist on the ground
    add(box(), bronze, { at: [side * 0.32, 0.44, 0.42], rot: [-0.34, 0, 0], size: [0.34, 0.32, 0.78] });
    add(box(), dark, { at: [side * 0.33, 0.28, 0.84], rot: [0.10, 0, 0], size: [0.28, 0.66, 0.28] });
    add(box(), pale, { at: [side * 0.33, 0.04, 0.98], size: [0.34, 0.20, 0.50] });
  }
  add(drum(0.27, 0.31, 8), pale, { at: [0, 1.46, 0.22], rot: [0.50, 0.39, 0], size: [1, 0.46, 0.96] });     // bowed head
  add(box(), dark, { at: [0, 1.42, 0.49], rot: [0.50, 0, 0], size: [0.40, 0.11, 0.05], crumple: 0 });
  for (const side of [-1, 1]) add(box(), 0x3b3a44, { at: [side * 0.10, 1.425, 0.522], rot: [0.50, 0, side * -0.12], size: [0.11, 0.025, 0.02], crumple: 0 });
  add(cone(4), patina, { at: [0, 1.76, 0.10], rot: [0.34, 0.78, 0], size: [0.11, 0.26, 0.11] });
  // The dial over its heart, stopped, one crack closed with gold.
  p.push(fold(drum(0.23, 0.23, 14), dark, { at: [0, 0.96, 0.37], rot: [Math.PI / 2 + 0.17, 0, 0], size: [1, 0.07, 1], role: 'stone' }));
  p.push(fold(drum(0.17, 0.17, 14), patina, { at: [0, 0.955, 0.40], rot: [Math.PI / 2 + 0.17, 0, 0], size: [1, 0.06, 1], role: 'stone' }));
  glow.push(fold(box(), GOLD, { at: [0.05, 0.97, 0.437], rot: [0.17, 0, 0.7], size: [0.025, 0.36, 0.02] }));
  // Seven hundred years of moss, and one flower.
  for (const [at, size] of [[[0.62, 1.36, 0.02], [0.24, 0.07, 0.22]], [[-0.18, 1.66, 0.04], [0.17, 0.06, 0.15]], [[-0.72, 0.31, 0.62], [0.17, 0.05, 0.18]]]) {
    p.push(fold(ball(1), moss, { at, size, crumple: 0.10, role: 'leaf', seed: 4 }));
  }
  p.push(fold(cone(3), 0x5f9b57, { at: [0.64, 1.50, 0.03], size: [0.014, 0.20, 0.014] }));
  p.push(fold(cone(6), 0xf6a9bd, { at: [0.64, 1.62, 0.03], rot: [Math.PI, 0, 0], size: [0.075, 0.075, 0.075], role: 'bloom' }));
  // A gear half sunk in the sand beside it.
  const gear = { at: [-1.12, 0.10, 0.62], rot: [0.34, 0.5, 0.42] };
  p.push(fold(drum(0.33, 0.33, 12), bronze, { ...gear, size: [1, 0.12, 1], role: 'stone', seed: 9 }));
  p.push(fold(drum(0.13, 0.13, 8), dark, { ...gear, size: [1, 0.15, 1], role: 'stone', seed: 9 }));
  const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...gear.rot, 'YXZ')), v = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    v.set(Math.cos(a) * 0.37, 0, Math.sin(a) * 0.37).applyMatrix4(turn);
    p.push(fold(box(), pale, { at: [gear.at[0] + v.x, gear.at[1] + v.y, gear.at[2] + v.z], rot: gear.rot, size: [0.11, 0.11, 0.11], role: 'stone', seed: i }));
  }
  return { still: join(p), glow: join(glow) };
}

/** Teal crystals that hum with what is left of the first sound. */
export function resonanceCrystals(count = 7, seed = 3) {
  const random = randomFrom(seed * 41), still = [], glow = [], teal = [0x5cc3b8, 0x3f9f9c, 0x86dccf, 0x4fb0b4];
  for (let i = 0; i < count; i++) {
    const a = i * 2.4, out = i ? 0.17 + random() * 0.26 : 0, lean = out * 0.85;
    const height = (i ? 0.46 + random() * 0.50 : 1.28), wide = 0.10 + height * 0.075;
    const rot = [Math.sin(a) * lean, 0, -Math.cos(a) * lean], up = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...rot, 'YXZ'));
    const at = (h) => [Math.cos(a) * out + up.x * h, up.y * h - 0.05, Math.sin(a) * out + up.z * h];
    glow.push(fold(drum(1, 0.80, 6), teal[i % 4], { at: at(height * 0.37), rot, size: [wide, height * 0.74, wide], tone: 0.20, seed: seed + i }));
    glow.push(fold(cone(6), teal[(i + 2) % 4], { at: at(height * 0.87), rot, size: [wide, height * 0.27, wide], tone: 0.20, seed: seed + i + 9 }));
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.4;
    still.push(fold(ball(1), [0x7d8a92, 0x6c7a84][i % 2], { at: [Math.cos(a) * 0.46, 0.05, Math.sin(a) * 0.46], size: [0.25, 0.15, 0.22], crumple: 0.16, role: 'stone', tone: 0.10, seed: seed + i }));
  }
  return { still: join(still), glow: join(glow) };
}

/** A dark round stone with a silver crescent, and the book that rests before it. */
export function moonstone() {
  const still = [
    fold(box(), 0x7e88a0, { at: [0, 0.08, 0], size: [1.30, 0.26, 0.62], crumple: 0.02, role: 'stone', seed: 2 }),
    fold(box(), 0x939db3, { at: [0, 0.26, -0.04], size: [1.00, 0.14, 0.46], role: 'stone', seed: 3 }),
    fold(drum(0.74, 0.74, 14), 0x46507a, { at: [0, 1.00, -0.06], rot: [Math.PI / 2, 0, 0], size: [1, 0.20, 1], role: 'stone', tone: 0.05, seed: 4 }),
    fold(drum(0.66, 0.66, 14), 0x39426a, { at: [0, 1.00, 0.00], rot: [Math.PI / 2, 0, 0], size: [1, 0.13, 1], role: 'stone', tone: 0.04, seed: 5 }),
    fold(box(), 0x5b4a40, { at: [0, 0.36, 0.20], rot: [0.34, 0, 0], size: [0.42, 0.035, 0.28] }),
  ];
  for (const side of [-1, 1]) still.push(fold(box(), 0xfbf5e6, { at: [side * 0.095, 0.392, 0.20], rot: [0.34, 0, side * 0.16], size: [0.18, 0.03, 0.25], tone: 0.02 }));
  const crescent = new THREE.Shape();
  crescent.absarc(0, 0, 0.48, 0.80, Math.PI * 2 - 0.80, false);
  crescent.absarc(0.17, 0, 0.382, Math.PI * 2 - 1.127, 1.127, true);
  const glow = [fold(new THREE.ExtrudeGeometry(crescent, { depth: 0.06, bevelEnabled: false, curveSegments: 14 }), 0xe6eaf8, { at: [-0.03, 1.00, 0.055], rot: [0, 0, 0.45], tone: 0.03 })];
  for (const [x, y, size] of [[0.26, 1.20, 0.075], [0.36, 0.92, 0.045], [0.13, 0.98, 0.035]]) glow.push(...star([x, y, 0.09], size, 0xf6e2a2));
  return { still: join(still), glow: join(glow) };
}

/** Folded paper stars that hang over the white road. `spots` are local [x, y, z]. */
export const paperStars = (spots) => join(spots.flatMap((at, i) =>
  star(at, 0.13 + (i % 3) * 0.025, [0xffe7a6, 0xffd9e2, 0xe4f3d2][i % 3], [0, i * 0.9, i * 0.4])));

/** A gold star set flat into the paving. */
export const roadStar = (size) => join(star([0, 0, 0], size, GOLD).map((piece) => piece.rotateX(-Math.PI / 2).scale(1, 0.12, 1)));
