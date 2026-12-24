// The planet's scenery, folded from code: trees, rocks, mountains, mesas,
// mushrooms, flowers and grass. Every species is one low-poly "folded paper"
// geometry with vertex colours, drawn as a single instanced mesh, so a
// thousand plants cost about a dozen draw calls.
//
// Where things grow comes from the plan: each region has its own mix, and
// nothing is planted on roads, yards, water or props.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { PEAKS, MESAS, VOLCANOES, BAOBABS, WINDMILL, BRIDGES, ISLETS, STORY_PLACES, CRYSTALS, AVENUE, ROAD_STARS } from './planet-plan.js?v=152';
import { randomFrom, ROLE, fold, join, ball, cone, drum } from './folding.js?v=152';
import { dimensionGate, sleepingMachine, resonanceCrystals, moonstone, paperStars, roadStar } from './story-places.js?v=152';
import { landField, regionAt, fbm } from './terrain.js?v=152';
import { onSurfaceChange } from '../seasonal-surfaces.js?v=152';

// ---- Species ---------------------------------------------------------------
const BARK = 0x8a6246;
function pine(greens, seed) {
  const pieces = [fold(drum(0.07, 0.10, 5), BARK, { at: [0, 0.15, 0], size: [1, 0.3, 1], seed })];
  for (let i = 0; i < 4; i++) {
    pieces.push(fold(cone(7), greens[i % greens.length], {
      at: [0, 0.44 + i * 0.27, 0], rot: [0, i * 0.9, 0], size: [0.52 - i * 0.105, 0.50 - i * 0.03, 0.52 - i * 0.105],
      crumple: 0.05, role: 'evergreen', seed: seed + i,
    }));
  }
  return join(pieces);
}
function roundTree(greens, seed, role = 'leaf') {
  return join([
    fold(drum(0.055, 0.10, 5), BARK, { at: [0, 0.28, 0], size: [1, 0.56, 1], seed }),
    fold(ball(1), greens[0], { at: [0, 0.82, 0], size: [0.44, 0.42, 0.44], crumple: 0.09, role, seed }),
    fold(ball(0), greens[1], { at: [0.27, 0.62, 0.12], size: [0.25, 0.22, 0.25], crumple: 0.08, role, seed: seed + 3 }),
    fold(ball(0), greens[2], { at: [-0.22, 0.98, -0.12], size: [0.25, 0.23, 0.25], crumple: 0.08, role, seed: seed + 5 }),
  ]);
}
function poplar(greens, seed) {
  return join([
    fold(drum(0.045, 0.075, 5), 0xe4dccb, { at: [0, 0.22, 0], size: [1, 0.46, 1], seed }),
    fold(ball(1), greens[0], { at: [0, 0.95, 0], size: [0.25, 0.68, 0.25], crumple: 0.08, role: 'leaf', seed }),
  ]);
}
function palm(seed) {
  const pieces = [];
  let x = 0, y = 0;
  for (let i = 0; i < 4; i++) {
    pieces.push(fold(drum(0.055, 0.075, 5), i % 2 ? 0xa67c55 : 0x96704c, { at: [x, y + 0.16, 0], rot: [0, 0, -0.10 - i * 0.05], size: [1, 0.34, 1], seed: seed + i }));
    x += 0.04 + i * 0.022; y += 0.30;
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    pieces.push(fold(new THREE.OctahedronGeometry(1, 0), i % 2 ? 0x5fa765 : 0x76b868, {
      at: [x + Math.cos(a) * 0.27, y + 0.03, -Math.sin(a) * 0.27], rot: [0, a, -0.30], size: [0.33, 0.045, 0.10], role: 'evergreen', seed: seed + i }));
    pieces.push(fold(new THREE.OctahedronGeometry(1, 0), i % 2 ? 0x559a5d : 0x6aad61, {
      at: [x + Math.cos(a) * 0.58, y - 0.15, -Math.sin(a) * 0.58], rot: [0, a, -0.92], size: [0.20, 0.035, 0.075], role: 'evergreen', seed: seed + i + 9 }));
  }
  pieces.push(fold(ball(0), 0x8d5b3b, { at: [x + 0.07, y - 0.06, 0.05], size: [0.075, 0.075, 0.075] }));
  pieces.push(fold(ball(0), 0x8d5b3b, { at: [x - 0.05, y - 0.07, -0.05], size: [0.07, 0.07, 0.07] }));
  return join(pieces);
}
function cactus(seed) {
  const green = 0x5f9b74, light = 0x74ad80, pieces = [];
  const limb = (at, h, r, color) => {
    pieces.push(fold(drum(r, r, 7), color, { at: [at[0], at[1] + h / 2, at[2]], size: [1, h, 1], role: 'stone', seed }));
    pieces.push(fold(new THREE.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2), light, { at: [at[0], at[1] + h, at[2]], size: [r, r * 0.9, r], role: 'stone', seed }));
  };
  limb([0, 0, 0], 0.92, 0.13, green);
  limb([0.29, 0.42, 0], 0.30, 0.085, light);
  limb([-0.27, 0.30, 0.02], 0.36, 0.085, green);
  pieces.push(fold(drum(0.075, 0.075, 6), green, { at: [0.17, 0.44, 0], rot: [0, 0, Math.PI / 2], size: [1, 0.28, 1], seed }));
  pieces.push(fold(drum(0.075, 0.075, 6), light, { at: [-0.16, 0.33, 0.01], rot: [0, 0, Math.PI / 2], size: [1, 0.26, 1], seed }));
  pieces.push(fold(ball(0), 0xf08a9a, { at: [0, 1.06, 0], size: [0.075, 0.06, 0.075] }));
  return join(pieces);
}
const boulder = (color, seed, role = 'stone') => join([
  fold(ball(1), color, { at: [0, 0.16, 0], size: [0.36, 0.27, 0.30], crumple: 0.20, role, tone: 0.10, seed }),
  fold(ball(0), new THREE.Color(color).multiplyScalar(0.92).getHex(), { at: [0.30, 0.08, 0.16], size: [0.17, 0.13, 0.16], crumple: 0.18, role, tone: 0.10, seed: seed + 4 }),
]);
function bush(greens, seed, berry = null) {
  const pieces = [[0, 0.13, 0, 0.24], [0.21, 0.09, 0.05, 0.17], [-0.17, 0.10, 0.10, 0.18]].map(([x, y, z, r], i) =>
    fold(ball(i ? 0 : 1), greens[i % greens.length], { at: [x, y, z], size: [r, r * 0.86, r], crumple: 0.12, role: 'leaf', seed: seed + i }));
  if (berry) for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    pieces.push(fold(new THREE.OctahedronGeometry(1, 0), berry, { at: [Math.cos(a) * 0.19, 0.24 + (i % 2) * 0.07, Math.sin(a) * 0.17], size: [0.036, 0.036, 0.036], role: 'bloom' }));
  }
  return join(pieces);
}
function mushroom(cap, seed) {
  const pieces = [
    fold(drum(0.075, 0.11, 7), 0xf5ead6, { at: [0, 0.23, 0], size: [1, 0.46, 1], crumple: 0.01, seed }),
    fold(new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), cap, { at: [0, 0.42, 0], size: [0.40, 0.34, 0.40], crumple: 0.03, role: 'stone', seed }),
    fold(new THREE.CircleGeometry(1, 9), 0xe9d3b6, { at: [0, 0.425, 0], rot: [Math.PI / 2, 0, 0], size: [0.385, 0.385, 1], seed }),
  ];
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, t = i === 0 ? 0.12 : 0.62 + (i % 2) * 0.26;
    pieces.push(fold(ball(0), 0xfff6e6, { at: [Math.sin(t) * Math.cos(a) * 0.39, 0.42 + Math.cos(t) * 0.335, Math.sin(t) * Math.sin(a) * 0.39], size: [0.055, 0.035, 0.055] }));
  }
  return join(pieces);
}
function flowers(petals, seed) {
  const pieces = [], random = randomFrom(seed);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, r = 0.06 + 0.055 * i, h = 0.17 + random() * 0.11, x = Math.cos(a) * r, z = Math.sin(a) * r;
    pieces.push(fold(cone(3), 0x6da35d, { at: [x, h / 2, z], size: [0.018, h, 0.018], role: 'bloom' }));
    pieces.push(fold(cone(5), petals[i % petals.length], { at: [x, h + 0.02, z], rot: [Math.PI, a, 0], size: [0.075, 0.085, 0.075], role: 'bloom', seed: seed + i }));
    pieces.push(fold(new THREE.OctahedronGeometry(1, 0), 0xffe08a, { at: [x, h + 0.062, z], size: [0.028, 0.018, 0.028], role: 'bloom' }));
  }
  return join(pieces);
}
function tuft(colors, seed) {
  return join(Array.from({ length: 5 }, (_, i) => {
    const a = i * 2.4;
    return fold(cone(3), colors[i % colors.length], { at: [Math.cos(a) * 0.055, 0.09, Math.sin(a) * 0.055],
      rot: [Math.sin(a) * 0.28, 0, -Math.cos(a) * 0.28], size: [0.030, 0.20 + (i % 3) * 0.05, 0.030], role: 'leaf', seed: seed + i });
  }));
}

// ---- Landmarks -------------------------------------------------------------
/** A ridged mountain with a torn-edged snow cap. `height` and `radius` in world units. */
function peak(height, radius, seed) {
  const sides = 10, levels = [[0, 1], [0.22, 0.74], [0.46, 0.46], [0.74, 0.20], [1, 0]];
  const random = randomFrom(seed * 131), ridge = Array.from({ length: sides }, (_, i) => 0.78 + (i % 2 ? 0.34 : 0) + random() * 0.12);
  const lean = [(random() - 0.5) * 0.18, (random() - 0.5) * 0.18];
  const ring = levels.map(([y, r], level) => ridge.map((k, i) => {
    const a = (i / sides) * Math.PI * 2 + level * 0.06, wide = r * (level === 0 ? 1 + (k - 1) * 0.5 : k);
    return new THREE.Vector3(Math.cos(a) * wide * radius + lean[0] * y * radius,
      (y + (level && level < 4 ? (random() - 0.5) * 0.07 : 0)) * height - 0.12, Math.sin(a) * wide * radius + lean[1] * y * radius);
  }));
  const triangles = [];
  for (let l = 0; l < levels.length - 1; l++) for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, a = ring[l][i], b = ring[l][j], c = ring[l + 1][i], d = ring[l + 1][j];
    triangles.push(a, c, b);
    if (l < levels.length - 2) triangles.push(b, c, d);
  }
  const g = new THREE.BufferGeometry().setFromPoints(triangles);
  return fold(g, 0x8f97a8, { tone: 0.10, seed, role: 'stone', paint: (y, up, rnd) => {
    const t = y / height + (rnd() - 0.5) * 0.14;
    return t > 0.42 ? 0xffffff : t > 0.33 ? 0xe2edf6 : t > 0.14 ? 0xa9b8cf : 0x8fa0ba;
  } });
}
/** A layered red-rock table: stacked paper strata, each slightly off the last. */
function mesa(height, radius, seed) {
  const strata = [0xc9704a, 0xdd8c5c, 0xc26746, 0xe39a68, 0xd07b52, 0xe8ab7c];
  const random = randomFrom(seed * 71), pieces = [];
  let y = -0.15;
  for (let i = 0; i < strata.length; i++) {
    const h = height * (0.12 + random() * 0.09) * 1.12, t = i / (strata.length - 1);
    const r = radius * (1 - t * 0.34 + (random() - 0.5) * 0.12);
    pieces.push(fold(drum(r * 0.96, r * 1.03, 9), strata[i], { at: [(random() - 0.5) * radius * 0.12, y + h / 2, (random() - 0.5) * radius * 0.12],
      rot: [0, random() * 2, 0], size: [1, h, 1], crumple: 0.035, role: 'stone', seed: seed + i }));
    y += h;
  }
  return join(pieces);
}
function volcano({ height, radius, awake }, seed) {
  const sides = 12, random = randomFrom(seed), profile = [[0, 1], [0.35, 0.68], [0.72, 0.42], [1, 0.31]];
  const ridge = Array.from({ length: sides }, (_, i) => 0.93 + (i % 2) * 0.10 + random() * 0.08);
  const ring = profile.map(([y, r]) => ridge.map((k, i) => {
    const a = (i / sides) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * r * k * radius, y * height - 0.12 + (y === 1 ? (random() - 0.5) * 0.16 : 0), Math.sin(a) * r * k * radius);
  }));
  const inner = ring[3].map((p) => new THREE.Vector3(p.x * 0.72, p.y - 0.34, p.z * 0.72));
  const triangles = [];
  const band = (low, high) => { for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; triangles.push(low[i], high[i], low[j], low[j], high[i], high[j]); } };
  band(ring[0], ring[1]); band(ring[1], ring[2]); band(ring[2], ring[3]); band(ring[3], inner);
  const rock = fold(new THREE.BufferGeometry().setFromPoints(triangles), 0x6f5d66, { tone: 0.10, seed, role: 'stone', paint: (y, up, rnd) => {
    const t = y / height + (rnd() - 0.5) * 0.1;
    return t > 0.82 ? 0xa8543f : t > 0.55 ? 0x7e5a60 : t > 0.25 ? 0x6b5a68 : 0x5f5462;
  } });
  if (!awake) return { rock, lava: null };   // the sleeping one keeps a cold, empty crater
  const lava = [];
  for (let i = 0; i < 3; i++) {   // folded lava tongues down the ridges
    const a = (i * 4 + 1) / sides * Math.PI * 2;
    for (const [t, w] of [[0.90, 0.10], [0.74, 0.085], [0.58, 0.065]]) {
      const r = radius * (t > 0.72 ? 0.31 + (1 - t) / 0.28 * 0.11 : 0.42 + (0.72 - t) / 0.37 * 0.26) * 1.04;
      lava.push(fold(new THREE.OctahedronGeometry(1, 0), 0xff8a3c, { at: [Math.cos(a) * r, t * height - 0.12, Math.sin(a) * r],
        rot: [0, -a, 0.42], size: [0.055, 0.26, w * radius * 0.8] }));
    }
  }
  const pool = new THREE.CircleGeometry(1, sides).toNonIndexed();
  lava.push(fold(pool, 0xff8a3c, { at: [0, height - 0.40, 0], rot: [-Math.PI / 2, 0, 0], size: [radius * 0.27, radius * 0.27, 1] }));
  return { rock, lava: join(lava) };
}
/** A baobab: a swollen trunk, bare rising branches and small flat crowns. */
function baobab(height, seed) {
  const bark = 0xb08a6c, pieces = [], random = randomFrom(seed * 53);
  const trunk = [[0.00, 0.27, 0.33], [0.16, 0.30, 0.27], [0.34, 0.25, 0.30], [0.50, 0.17, 0.25]];
  for (const [y, top, bottom] of trunk) {
    pieces.push(fold(drum(top, bottom, 9), bark, { at: [0, (y + 0.09) * height, 0], rot: [0, y * 3, 0],
      size: [height, height * 0.185, height], crumple: 0.012, tone: 0.09, seed: seed + y * 10 }));
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4 + random() * 0.4, out = i === 0 ? 0.05 : 0.20 + random() * 0.10, top = 0.86 + (i === 0 ? 0.10 : random() * 0.07);
    const reach = Math.hypot(out, top - 0.60);
    pieces.push(fold(drum(0.022, 0.055, 5), bark, { at: [Math.cos(a) * out * 0.55 * height, (0.60 + top) / 2 * height, Math.sin(a) * out * 0.55 * height],
      rot: [0, -a, -Math.atan2(out, top - 0.60)], size: [height, reach * height, height], seed: seed + i }));
    pieces.push(fold(ball(1), [0x7fb05c, 0x93c06a, 0x6d9f55][i % 3], { at: [Math.cos(a) * out * 1.12 * height, (top + 0.02) * height, Math.sin(a) * out * 1.12 * height],
      size: [0.155 * height, 0.075 * height, 0.155 * height], crumple: 0.10, role: 'leaf', seed: seed + i }));
  }
  return join(pieces);
}

// ---- Seasons ---------------------------------------------------------------
const LEAF_SEASON = {
  spring: { tint: 0xc8dd8a, amount: 0.38 }, summer: { tint: 0xffffff, amount: 0 },
  autumn: { tint: 0xe08a45, amount: 0.86 }, winter: { tint: 0xd7dfdc, amount: 0.62 },
};
const AUTUMN = [0xe39a48, 0xd9703f, 0xe8b95a].map((hex) => new THREE.Color(hex));
/** Recolour one species for the season and the weather; the folds stay as they are. */
function paintSpecies(geometry, original, season, weather) {
  const { color, normal, role, sky } = geometry.attributes;
  const leaf = LEAF_SEASON[season], tint = new THREE.Color(leaf.tint), snow = new THREE.Color(0xf7fafc), c = new THREE.Color();
  const cover = weather === 'snow' ? 0.95 : season === 'winter' ? 0.80 : 0;
  for (let i = 0; i < color.count; i++) {
    c.fromArray(original, i * 3);
    const kind = role.getX(i);
    if (kind === ROLE.leaf) c.lerp(season === 'autumn' ? AUTUMN[Math.floor(i / 3) % 3] : tint, leaf.amount);
    else if (kind === ROLE.evergreen && season === 'spring') c.lerp(tint, 0.12);
    // Snow lies on the facets that face the sky.
    if (cover && kind !== ROLE.fixed) {
      const up = sky ? sky.getX(i) : normal.getY(i);
      const amount = kind === ROLE.bloom ? 0.35 : Math.min(1, Math.max(0, (up - 0.05) / 0.35)) * (kind === ROLE.stone ? 0.75 : 1);
      c.lerp(snow, amount * cover);
    }
    c.toArray(color.array, i * 3);
  }
  color.needsUpdate = true;
}

// ---- What grows where -------------------------------------------------------
// species: [geometry builder, height range, ground it needs (world units), blocks walking]
const LEAF = [0x6fae5f, 0x86c06a, 0x9fce78];
const SPECIES = {
  pine: { make: () => pine([0x3f7f5b, 0x4a8d62, 0x579a6b, 0x67a876], 3), scale: [0.95, 1.65], room: 0.42, trunk: 0.13 },
  bluePine: { make: () => pine([0x5f8f92, 0x6e9e9d, 0x80aea9, 0x95beb6], 8), scale: [0.85, 1.40], room: 0.42, trunk: 0.13, frosted: true },
  round: { make: () => roundTree(LEAF, 5), scale: [0.95, 1.50], room: 0.46, trunk: 0.12 },
  poplar: { make: () => poplar(LEAF, 9), scale: [0.95, 1.40], room: 0.34, trunk: 0.11 },
  blossom: { make: () => roundTree([0xf6a9bd, 0xfbc4cf, 0xffdbe0], 12, 'stone'), scale: [1.0, 1.55], room: 0.46, trunk: 0.12 },
  cream: { make: () => roundTree([0xfffaf0, 0xffffff, 0xffe9ee], 15, 'stone'), scale: [0.9, 1.25], room: 0.44, trunk: 0.12 },
  palm: { make: () => palm(4), scale: [0.90, 1.30], room: 0.40, trunk: 0.10 },
  cactus: { make: () => cactus(6), scale: [0.75, 1.30], room: 0.36, trunk: 0.13 },
  redRock: { make: () => boulder(0xcf7d52, 7), scale: [0.8, 1.7], room: 0.36, trunk: 0.20 },
  greyRock: { make: () => boulder(0xa7aeb8, 11), scale: [0.7, 1.5], room: 0.34, trunk: 0.19 },
  darkRock: { make: () => boulder(0x6d6270, 13), scale: [0.7, 1.5], room: 0.34, trunk: 0.19 },
  mushroom: { make: () => mushroom(0xe0554a, 2), scale: [0.9, 2.3], room: 0.40, trunk: 0.12 },
  goldMushroom: { make: () => mushroom(0xf0ad4e, 5), scale: [0.6, 1.3], room: 0.30, trunk: 0.10 },
  bush: { make: () => bush(LEAF, 6), scale: [0.8, 1.35], room: 0.26 },
  berryBush: { make: () => bush([0x5c9a63, 0x6eab6c, 0x82b975], 9, 0xe25f5f), scale: [0.8, 1.2], room: 0.26 },
  pinkFlowers: { make: () => flowers([0xf47fa5, 0xffa9c0, 0xffd0da], 3), scale: [0.95, 1.5], room: 0.14 },
  warmFlowers: { make: () => flowers([0xffc94d, 0xff9c5b, 0xfff0b8], 4), scale: [0.95, 1.4], room: 0.14 },
  whiteFlowers: { make: () => flowers([0xffffff, 0xcfe0ff, 0xb8a6f0], 5), scale: [0.95, 1.4], room: 0.14 },
  tuft: { make: () => tuft([0x7fb862, 0x94c86f, 0x6ea657], 3), scale: [0.9, 1.6], room: 0.10 },
  dryTuft: { make: () => tuft([0xd9b36a, 0xc99a55, 0xe6c884], 4), scale: [0.8, 1.4], room: 0.10 },
};
const SETBACK = 0.30;   // world units
// Per region: `grove`, how rare groves are (0.5 = half of the land), then
// [tall things, chance inside a grove] and [low things, chance anywhere].
const GROWTH = {
  meadow: { grove: 0.58, tall: [['round', 0.34], ['poplar', 0.20], ['greyRock', 0.05]],
    low: [['tuft', 0.24], ['whiteFlowers', 0.12], ['warmFlowers', 0.15], ['bush', 0.03]] },
  rose: { grove: 1, tall: [], low: [['pinkFlowers', 0.20], ['whiteFlowers', 0.18], ['tuft', 0.15]] },
  canyon: { grove: 0.45, tall: [['cactus', 0.22], ['redRock', 0.18]], low: [['dryTuft', 0.24], ['redRock', 0.03]] },
  forest: { grove: 0.48, tall: [['pine', 0.62]], low: [['berryBush', 0.06], ['goldMushroom', 0.05], ['tuft', 0.22], ['whiteFlowers', 0.08]] },
  snow: { grove: 0.40, tall: [['bluePine', 0.40], ['greyRock', 0.08]], low: [['greyRock', 0.05]] },
  blossom: { grove: 0.52, tall: [['blossom', 0.30]], low: [['pinkFlowers', 0.42], ['warmFlowers', 0.12], ['whiteFlowers', 0.12], ['tuft', 0.12]] },
  volcano: { grove: 0.45, tall: [['darkRock', 0.30]], low: [['darkRock', 0.08], ['dryTuft', 0.12]] },
  mushroom: { grove: 0.48, tall: [['mushroom', 0.34], ['goldMushroom', 0.10]], low: [['goldMushroom', 0.05], ['tuft', 0.24], ['whiteFlowers', 0.12]] },
  shore: { grove: 0.50, tall: [['palm', 0.34], ['greyRock', 0.08]], low: [['tuft', 0.10], ['dryTuft', 0.10]] },
};

/** `count` directions spread evenly over the sphere, each nudged off the lattice. */
function* spots(count, seed) {
  const random = randomFrom(seed), golden = Math.PI * (3 - Math.sqrt(5)), nudge = 1.5 / Math.sqrt(count);
  for (let i = 0; i < count; i++) {
    const y = 1 - (2 * (i + 0.5)) / count, ring = Math.sqrt(1 - y * y), a = i * golden;
    yield { dir: new THREE.Vector3(Math.cos(a) * ring + (random() - 0.5) * nudge, y + (random() - 0.5) * nudge,
      Math.sin(a) * ring + (random() - 0.5) * nudge).normalize(), pick: random(), size: random(), turn: random() * Math.PI * 2, shade: random() };
  }
}
const choose = (mix, pick) => {
  for (const [name, chance] of mix) { if (pick < chance) return name; pick -= chance; }
  return null;
};

/**
 * Build the scenery. `terrainRadius(dir)` gives the standing height and
 * `material(color)` the shared paper material. Call `plant(obstacles)` whenever
 * the layout changes; obstacles are `{ dir, room }` in world units.
 */
export function createNature({ radius, terrainRadius, material }) {
  const group = new THREE.Group();
  group.name = 'nature';
  const paper = material(0xffffff);
  paper.vertexColors = true;
  const colliders = [];          // { dir, radius } in world units; refilled by plant()
  const species = new Map();
  const landmarks = [];          // { dir, room }
  const up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), spin = new THREE.Quaternion();
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3(), position = new THREE.Vector3(), shade = new THREE.Color();

  const seasonal = (geometry) => {
    const original = geometry.attributes.color.array.slice();
    onSurfaceChange((season, weather) => paintSpecies(geometry, original, season, weather));
  };
  // Everything that never moves is built in place and drawn as two meshes:
  // `still` is matte paper, `glows` keeps its own light at night.
  const still = [], glows = [];
  const settle = (list, geometry, { quaternion: turn, position: at }, size = 1) => {
    // Snow asks which facets faced the sky before the piece was put on the globe.
    geometry.setAttribute('sky', new THREE.BufferAttribute(Float32Array.from(
      { length: geometry.attributes.normal.count }, (_, i) => geometry.attributes.normal.getY(i)), 1));
    list.push(geometry.applyMatrix4(matrix.compose(at, turn, scale.setScalar(size))));
  };
  const stand = (object, dir, yaw = 0) => {
    object.quaternion.setFromUnitVectors(up, dir).multiply(spin.setFromAxisAngle(up, yaw));
    object.position.copy(dir).multiplyScalar(terrainRadius(dir));
    return object;
  };
  // Turn a scenery object so its front (local z) looks along the ground towards a point.
  const face = (object, n, towards) => {
    const dir = new THREE.Vector3(...n), front = new THREE.Vector3(...towards);
    front.addScaledVector(dir, -front.dot(dir)).normalize();
    object.quaternion.setFromRotationMatrix(matrix.makeBasis(new THREE.Vector3().crossVectors(dir, front), dir, front));
    object.position.copy(dir).multiplyScalar(terrainRadius(dir));
    return object;
  };
  const landmark = (geometry, n, room, yaw) => {
    const dir = new THREE.Vector3(...n), spot = stand(new THREE.Group(), dir, yaw);
    landmarks.push({ dir, room, solid: room });
    settle(still, geometry, spot);
    return spot;
  };
  // A place from the story: its paper, its light, and how much of it is solid.
  const storyPlace = ({ at, faces, room }, { still: matte, glow }, solid) => {
    const spot = face(new THREE.Group(), at, faces);
    landmarks.push({ dir: new THREE.Vector3(...at), room, solid });
    settle(still, matte, spot);
    settle(glows, glow, spot);
    return spot;
  };

  PEAKS.forEach(([n, height, base], i) => landmark(peak(height, base, i + 2), n, base * 0.94, i * 1.3));
  MESAS.forEach(([n, height, base], i) => landmark(mesa(height, base, i + 3), n, base, i));
  BAOBABS.forEach(([n, height], i) => landmark(baobab(height, i + 5), n, height * 0.33, i * 1.7));
  const smoke = [];
  const smokeMaterial = new THREE.MeshBasicMaterial({ color: 0xe9e3ea, transparent: true, opacity: 0.55, depthWrite: false });
  VOLCANOES.forEach((spec, i) => {
    const { rock, lava } = volcano(spec, i + 7);
    const crater = landmark(rock, spec.at, spec.radius * 0.96, i * 1.1);
    if (!lava) return;
    settle(glows, lava, crater);
    group.add(crater);
    for (let k = 0; k < 5; k++) {
      const puff = new THREE.Mesh(ball(1), smokeMaterial.clone());
      puff.userData = { phase: (k + i * 0.4) / 5, height: spec.height, size: spec.radius / 1.75 };
      crater.add(puff);
      smoke.push(puff);
    }
  });
  for (const [n, towards, length] of BRIDGES) settle(still, bridge(length), face(new THREE.Group(), n, towards));
  const mill = makeWindmill(paper);
  landmarks.push({ dir: new THREE.Vector3(...WINDMILL.at), room: 0.75, solid: 0.75 });
  group.add(face(mill.root, WINDMILL.at, WINDMILL.faces));
  settle(still, mill.body, mill.root, mill.root.scale.x);

  const { veil, ...ring } = dimensionGate(), gate = storyPlace(STORY_PLACES.gate, ring, 0);
  for (const side of [-1, 1]) {   // only the feet of the ring are solid; the road runs through it
    const dir = gate.localToWorld(new THREE.Vector3(side * 1.12, 0, 0)).normalize();
    landmarks.push({ dir, room: 0.3, solid: 0.26 });
  }
  const night = new THREE.Mesh(veil, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.74, depthWrite: false }));
  gate.add(night);
  group.add(gate);
  storyPlace(STORY_PLACES.machine, sleepingMachine(), 0.78);
  storyPlace(STORY_PLACES.crystals, resonanceCrystals(), 0.55);
  storyPlace(STORY_PLACES.moonstone, moonstone(), 0.52);
  for (const [i, [at, size]] of CRYSTALS.entries()) {
    const { still: rock, glow: shards } = resonanceCrystals(4, i + 11), dir = new THREE.Vector3(...at);
    const spot = stand(new THREE.Group(), dir, i * 1.3);
    landmarks.push({ dir, room: 0.6 * size, solid: 0.45 * size });
    settle(still, rock, spot, size);
    settle(glows, shards, spot, size);
  }
  for (const at of ROAD_STARS) {
    const spot = stand(new THREE.Group(), new THREE.Vector3(...at));
    spot.position.setLength(spot.position.length() + 0.178);   // just above the paving
    settle(glows, roadStar(0.19), spot);
  }
  const drift = new THREE.Group();
  face(drift, STORY_PLACES.avenue.at, STORY_PLACES.avenue.faces);
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const stars = new THREE.Mesh(paperStars([[-0.62, 1.42, -1.5], [0.55, 1.62, -0.7], [-0.3, 1.86, 0.1], [0.7, 1.48, 0.9], [-0.7, 1.66, 1.5]]), glow);
  drift.add(stars);
  group.add(drift);

  const scenery = new THREE.Mesh(join(still), paper);
  scenery.name = 'landmarks';
  scenery.castShadow = scenery.receiveShadow = true;
  seasonal(scenery.geometry);
  const lights = new THREE.Mesh(join(glows), glow);
  lights.name = 'lights';
  group.add(scenery, lights);

  function plant(obstacles = []) {
    const placed = new Map(Object.keys(SPECIES).map((name) => [name, []]));
    colliders.length = 0;
    const taken = [...obstacles, ...landmarks].map(({ dir, room }) => ({ dir, room }));
    for (const { dir, solid } of landmarks) if (solid) colliders.push({ dir, radius: solid });
    for (const [n] of ISLETS) {   // one palm and nothing else, so a sailor can walk around it
      const dir = new THREE.Vector3(...n), { scale: [, size], trunk } = SPECIES.palm;
      placed.get('palm').push({ dir, size, turn: 0.6, shade: 0.5 });
      taken.push({ dir, room: 1.0 });
      colliders.push({ dir, radius: trunk * size });
    }
    for (const [i, n] of AVENUE.entries()) {   // set by hand, so the rows stay straight
      const dir = new THREE.Vector3(...n), { room, trunk } = SPECIES.cream, size = 1.22 + (i % 3) * 0.07;
      placed.get('cream').push({ dir, size, turn: i * 1.9, shade: 0.8 });
      taken.push({ dir, room: room * size });
      colliders.push({ dir, radius: trunk * size });
    }
    const fits = (dir, room, list) => list.every((other) => dir.dot(other.dir) < Math.cos((room + other.room) / radius));
    const grow = (spot, kind, own, list) => {
      const f = landField(spot.dir);
      if (f < 0.03) return;
      const place = regionAt(spot.dir);
      // The beach belongs to palms, except where the snow or the canyon meets the water.
      const name = f < 0.16 && !['snow', 'forest'].includes(place.name) ? 'shore' : place.name;
      // Trees keep to a few groves; between them the land stays open to the
      // horizon and only flowers grow, thicker in some places than in others.
      const thick = kind === 'tall' ? fbm(spot.dir, 4.3, 23) > GROWTH[name].grove : 0.35 + 1.3 * fbm(spot.dir, 5.2, 61);
      const type = thick && choose(GROWTH[name][kind], spot.pick / thick);
      if (!type) return;
      const { scale: [low, high], room, trunk } = SPECIES[type];
      const size = low + (high - low) * spot.size * spot.size, ground = room * (kind === 'tall' ? size : 1);
      // Trees also stand back from roads, homes and landmarks.
      if (f < ground / radius * 1.4 || !fits(spot.dir, ground * 0.86 + (trunk ? SETBACK : 0), own) || !fits(spot.dir, ground * 0.72, list)) return;
      placed.get(type).push({ ...spot, size });
      list.push({ dir: spot.dir, room: ground * 0.72 });
      if (trunk) colliders.push({ dir: spot.dir, radius: trunk * size });
    };
    const trees = [];
    for (const spot of spots(1500, 41)) grow(spot, 'tall', taken, trees);
    const ground = trees.map(({ dir }) => ({ dir, room: 0.12 }));
    for (const spot of spots(2400, 97)) grow(spot, 'low', taken, ground);

    for (const [name, list] of placed) {
      const definition = SPECIES[name];
      let mesh = species.get(name);
      if (mesh && mesh.instanceMatrix.count < list.length) { group.remove(mesh); mesh.dispose(); mesh = null; }
      if (!mesh && list.length) {
        const known = species.get(name)?.geometry;
        const geometry = known || definition.make();
        if (!known) seasonal(geometry);
        mesh = new THREE.InstancedMesh(geometry, paper, list.length + 24);
        mesh.name = name;
        mesh.castShadow = !!definition.trunk;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        species.set(name, mesh);
        group.add(mesh);
      }
      if (!mesh) continue;
      list.forEach((item, i) => {
        q.setFromUnitVectors(up, item.dir).multiply(spin.setFromAxisAngle(up, item.turn));
        position.copy(item.dir).multiplyScalar(terrainRadius(item.dir) - 0.015);
        scale.set(item.size, item.size * (0.92 + item.shade * 0.18), item.size);
        mesh.setMatrixAt(i, matrix.compose(position, q, scale));
        mesh.setColorAt(i, shade.setScalar(0.93 + item.shade * 0.12));
      });
      mesh.count = list.length;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    return colliders;
  }

  function update(t, { wind = 0, calm = false, day = 1 } = {}) {
    if (!calm) mill.sails.rotation.z = -t * (0.35 + wind * 1.4);
    glow.color.setScalar(1.12 - 0.20 * day + (calm ? 0 : Math.sin(t * 1.7) * 0.05));
    if (!calm) {
      stars.position.y = Math.sin(t * 0.8) * 0.07;
      stars.rotation.y = Math.sin(t * 0.23) * 0.16;
      night.rotation.z = Math.sin(t * 0.3) * 0.02;
    }
    for (const puff of smoke) {
      const life = calm ? puff.userData.phase : (puff.userData.phase + t * 0.07) % 1;
      const { phase, height, size } = puff.userData;
      puff.position.set((Math.sin(life * 5 + phase * 9) * 0.10 + life * wind * 0.6) * size, height - 0.15 + life * 1.5 * size, life * 0.28 * size);
      puff.scale.setScalar((0.13 + life * 0.30) * size);
      puff.material.opacity = 0.6 * Math.min(1, life * 6) * (1 - life);
    }
  }
  const census = () => Object.fromEntries([...species].map(([name, mesh]) => [name, mesh.count]));
  return { group, plant, update, colliders, census, gate, storyMeshes: [scenery, lights, night] };
}

/** Stone parapets on both sides of a street, rising to the middle of the span. */
function bridge(length) {
  const pieces = [], box = () => new THREE.BoxGeometry(1, 1, 1), count = 7, step = length / count;
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) / count * 2 - 1, height = 0.20 + 0.13 * Math.cos(along * Math.PI / 2);
      pieces.push(fold(box(), [0xd9cdb6, 0xcbbfa8, 0xe2d7c2][(i + (side > 0 ? 1 : 0)) % 3], { at: [side * 0.57, height / 2 + 0.06, along * length / 2],
        size: [0.13, height + 0.16, step * 0.97], role: 'stone', tone: 0.05, seed: i + 3 }));
    }
    for (const end of [-1, 1]) {
      pieces.push(fold(box(), 0xc4b69c, { at: [side * 0.57, 0.17, end * (length / 2 + 0.07)], size: [0.19, 0.46, 0.19], role: 'stone', seed: 5 }));
      pieces.push(fold(new THREE.ConeGeometry(1, 1, 4), 0xb5593f, { at: [side * 0.57, 0.46, end * (length / 2 + 0.07)], rot: [0, Math.PI / 4, 0], size: [0.15, 0.13, 0.15] }));
    }
  }
  return join(pieces);
}

function makeWindmill(paper) {
  const body = join([
    fold(drum(0.36, 0.56, 8), 0xf4ead8, { at: [0, 0.62, 0], size: [1, 1.3, 1], tone: 0.05, seed: 3 }),
    fold(drum(0.60, 0.63, 8), 0xb9a184, { at: [0, 0.05, 0], size: [1, 0.16, 1], role: 'stone', seed: 4 }),
    fold(drum(0.41, 0.43, 8), 0xc9684f, { at: [0, 1.29, 0], size: [1, 0.09, 1], seed: 5 }),
    fold(cone(8), 0xd87a5c, { at: [0, 1.60, 0], size: [0.50, 0.58, 0.50], crumple: 0.015, role: 'stone', seed: 6 }),
    fold(new THREE.BoxGeometry(1, 1, 1), 0x7a5a48, { at: [0, 0.32, 0.485], rot: [-0.12, 0, 0], size: [0.25, 0.46, 0.06] }),
    fold(new THREE.BoxGeometry(1, 1, 1), 0x7fb3c4, { at: [0, 0.92, 0.43], rot: [-0.12, 0, 0], size: [0.17, 0.19, 0.05] }),
    fold(drum(0.055, 0.055, 6), 0x7a5a48, { at: [0, 1.30, 0.48], rot: [Math.PI / 2, 0, 0], size: [1, 0.30, 1] }),
  ]);
  const blades = [fold(ball(0), 0xe7b857, { size: [0.09, 0.09, 0.07] })];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4, turn = (x, y) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), 0];
    blades.push(fold(new THREE.BoxGeometry(1, 1, 1), 0x8a6246, { at: turn(0, 0.46), rot: [0, 0, a], size: [0.045, 0.92, 0.035] }));
    blades.push(fold(new THREE.BoxGeometry(1, 1, 1), 0xfff8ea, { at: turn(0.12, 0.55), rot: [0, 0, a], size: [0.21, 0.66, 0.02], tone: 0.04, seed: i }));
  }
  const root = new THREE.Group(), sails = new THREE.Mesh(join(blades), paper);
  sails.position.set(0, 1.30, 0.62);
  sails.castShadow = sails.receiveShadow = true;
  root.add(sails);
  root.scale.setScalar(1.15);
  return { root, sails, body };
}
