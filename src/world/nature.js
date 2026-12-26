// The planet's scenery. Trees, rocks, mushrooms, flowers and grass are paper
// models from the pack; mountains, mesas and the places of the story are folded
// here. Every species is drawn as a single instanced mesh, so a thousand plants
// cost about a dozen draw calls.
//
// Where things grow comes from the plan: each region has its own mix, and
// nothing is planted on roads, yards, water or props.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { PEAKS, MESAS, VOLCANOES, BAOBABS, WINDMILL, BRIDGES, ISLETS, STORY_PLACES, CRYSTALS, AVENUE, ROAD_STARS } from './planet-plan.js?v=162';
import { randomFrom, ROLE, fold, join, inked, ball, drum } from './folding.js?v=162';
import { paperGeometry, foldedPaper, makePaperModel, castPaperShadow } from './paper-models.js?v=162';
import { dimensionGate, sleepingMachine, resonanceCrystals, moonstone, paperStars, roadStar } from './story-places.js?v=162';
import { landField, regionAt, fbm } from './terrain.js?v=162';
import { onSurfaceChange } from '../seasonal-surfaces.js?v=162';

/**
 * One species from the model pack, ready for instancing. Facets are taken apart so
 * that a season can give each its own colour and snow can find the ones facing up.
 */
function species(name) {
  const packed = paperGeometry(name), g = packed.toNonIndexed();
  g.computeVertexNormals();
  g.userData.solid = packed.userData.solid;
  return g;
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
  const floor = (hex) => fold(new THREE.CircleGeometry(1, sides).toNonIndexed(), hex, { at: [0, height - 0.40, 0], rot: [-Math.PI / 2, 0, 0], size: [radius * 0.27, radius * 0.27, 1] });
  if (!awake) return { rock: join([rock, floor(0x4b434c)]), lava: null };   // the sleeping one keeps a cold crater of ash
  const lava = [];
  for (let i = 0; i < 3; i++) {   // folded lava tongues down the ridges
    const a = (i * 4 + 1) / sides * Math.PI * 2;
    for (const [t, w] of [[0.90, 0.10], [0.74, 0.085], [0.58, 0.065]]) {
      const r = radius * (t > 0.72 ? 0.31 + (1 - t) / 0.28 * 0.11 : 0.42 + (0.72 - t) / 0.37 * 0.26) * 1.04;
      lava.push(fold(new THREE.OctahedronGeometry(1, 0), 0xff8a3c, { at: [Math.cos(a) * r, t * height - 0.12, Math.sin(a) * r],
        rot: [0, -a, 0.42], size: [0.055, 0.26, w * radius * 0.8] }));
    }
  }
  lava.push(floor(0xff8a3c));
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
  const cover = weather === 'snow' ? 0.95 : season === 'winter' ? 0.80 : 0, own = new THREE.Color();
  let brightest = 0;
  for (let i = 0; i < color.count; i++) if (role.getX(i) === ROLE.leaf) brightest = Math.max(brightest, original[i * 3 + 1]);
  for (let i = 0; i < color.count; i++) {
    c.fromArray(original, i * 3);
    const kind = role.getX(i);
    // The new colour keeps the light and shade of the old one.
    if (kind === ROLE.leaf) c.lerp(own.copy(season === 'autumn' ? AUTUMN[Math.floor(i / 3) % 3] : tint).multiplyScalar(0.45 + 0.55 * c.g / brightest), leaf.amount);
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
// species: size range, ground it needs and the solid trunk (world units)
const SPECIES = {
  pine: { scale: [0.95, 1.65], room: 0.42, trunk: 0.13 },
  bluePine: { scale: [0.85, 1.40], room: 0.42, trunk: 0.13 },
  round: { scale: [0.95, 1.50], room: 0.46, trunk: 0.12 },
  poplar: { scale: [0.95, 1.40], room: 0.34, trunk: 0.11 },
  blossom: { scale: [1.0, 1.55], room: 0.46, trunk: 0.12 },
  cream: { scale: [0.9, 1.25], room: 0.44, trunk: 0.12 },
  palm: { scale: [0.90, 1.30], room: 0.40, trunk: 0.10 },
  cactus: { scale: [0.75, 1.30], room: 0.36, trunk: 0.13 },
  redRock: { scale: [0.8, 1.7], room: 0.36, trunk: 0.20 },
  greyRock: { scale: [0.7, 1.5], room: 0.34, trunk: 0.19 },
  darkRock: { scale: [0.7, 1.5], room: 0.34, trunk: 0.19 },
  mushroom: { scale: [0.9, 2.3], room: 0.40, trunk: 0.12 },
  goldMushroom: { scale: [0.6, 1.3], room: 0.30, trunk: 0.10 },
  bush: { scale: [0.8, 1.35], room: 0.26 },
  berryBush: { scale: [0.8, 1.2], room: 0.26 },
  pinkFlowers: { scale: [0.85, 1.35], room: 0.14 },
  warmFlowers: { scale: [0.85, 1.25], room: 0.14 },
  whiteFlowers: { scale: [0.85, 1.25], room: 0.14 },
  tuft: { scale: [0.9, 1.6], room: 0.10 },
  dryTuft: { scale: [0.8, 1.4], room: 0.10 },
};
const HARD = new Set(['redRock', 'greyRock', 'darkRock', 'cactus']);   // solid all over, not only at the trunk
const SETBACK = 0.30;   // world units
// Per region: `grove`, how rare groves are (0.5 = half of the land), then
// [tall things, chance inside a grove] and [low things, chance anywhere].
const GROWTH = {
  meadow: { grove: 0.58, tall: [['round', 0.34], ['poplar', 0.20], ['greyRock', 0.05]],
    low: [['tuft', 0.18], ['whiteFlowers', 0.08], ['warmFlowers', 0.10], ['bush', 0.025]] },
  rose: { grove: 1, tall: [], low: [['pinkFlowers', 0.20], ['whiteFlowers', 0.18], ['tuft', 0.15]] },
  canyon: { grove: 0.45, tall: [['cactus', 0.22], ['redRock', 0.18]], low: [['dryTuft', 0.24], ['redRock', 0.03]] },
  forest: { grove: 0.42, tall: [['pine', 0.66]], low: [['berryBush', 0.06], ['goldMushroom', 0.05], ['tuft', 0.22], ['whiteFlowers', 0.08]] },
  snow: { grove: 0.40, tall: [['bluePine', 0.40], ['greyRock', 0.08]], low: [['greyRock', 0.05]] },
  blossom: { grove: 0.52, tall: [['blossom', 0.30]], low: [['pinkFlowers', 0.40], ['warmFlowers', 0.08], ['whiteFlowers', 0.08], ['tuft', 0.12]] },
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
 * Build the scenery. `terrainRadius(dir)` gives the standing height.
 * Call `plant(obstacles)` whenever the layout changes; obstacles are
 * `{ dir, room }` in world units.
 */
export function createNature({ radius, terrainRadius }) {
  const group = new THREE.Group();
  group.name = 'nature';
  const paper = foldedPaper();
  const colliders = [];          // { dir, radius } in world units; refilled by plant()
  const planted = new Map();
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
    settle(still, inked(geometry, 0.022), spot);
    return spot;
  };
  // A place from the story: its paper, its light, and how much of it is solid.
  const storyPlace = ({ at, faces, room }, { still: matte, glow }, solid) => {
    const spot = face(new THREE.Group(), at, faces);
    landmarks.push({ dir: new THREE.Vector3(...at), room, solid });
    settle(still, inked(matte, 0.014), spot);
    settle(glows, glow, spot);
    return spot;
  };

  const nightLights = [];   // what shines on the ground around it once it is dark (see night-lights.js)
  const shine = (spot, height, light) => nightLights.push({ at: spot.localToWorld(new THREE.Vector3(0, height, 0)), ...light });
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
    shine(crater, spec.height + 0.1, { reach: spec.radius * 1.8, color: 0xff8a4a, power: 0.55, flicker: 0.16 });
    group.add(crater);
    for (let k = 0; k < 5; k++) {
      const puff = new THREE.Mesh(ball(1), smokeMaterial.clone());
      puff.userData = { phase: (k + i * 0.4) / 5, height: spec.height, size: spec.radius / 1.75 };
      crater.add(puff);
      smoke.push(puff);
    }
  });
  for (const [n, towards, length] of BRIDGES) {
    const spot = face(new THREE.Group(), n, towards), { stone, lanterns } = bridge(length, radius);
    settle(still, inked(stone, 0.012), spot);
    settle(glows, lanterns, spot);
    for (const end of length > 2.2 ? [-1, 1] : [0]) {
      nightLights.push({ at: spot.localToWorld(new THREE.Vector3(0, 0.75, end * length * 0.42)), reach: 1.9, color: 0xffb765, power: 0.95 });
    }
  }
  const mill = makePaperModel('windmill'), { sails } = mill.userData.joints;
  mill.scale.setScalar(1.15);
  landmarks.push({ dir: new THREE.Vector3(...WINDMILL.at), room: 0.75, solid: 0.75 });
  group.add(face(mill, WINDMILL.at, WINDMILL.faces));

  const { veil, ...ring } = dimensionGate(), gate = storyPlace(STORY_PLACES.gate, ring, 0);
  for (const side of [-1, 1]) {   // only the feet of the ring are solid; the road runs through it
    const dir = gate.localToWorld(new THREE.Vector3(side * 1.12, 0, 0)).normalize();
    landmarks.push({ dir, room: 0.3, solid: 0.26 });
  }
  const night = new THREE.Mesh(veil, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.74, depthWrite: false }));
  gate.add(night);
  group.add(gate);
  storyPlace(STORY_PLACES.machine, sleepingMachine(), 0.78);
  shine(storyPlace(STORY_PLACES.crystals, resonanceCrystals(), 0.55), 0.8, { reach: 1.7, color: 0x6fe6d2, power: 0.6 });
  shine(storyPlace(STORY_PLACES.moonstone, moonstone(), 0.52), 0.8, { reach: 1.7, color: 0xa9b8ff, power: 0.6 });
  shine(gate, 1.0, { reach: 2.6, color: 0xa58cff, power: 0.7 });
  for (const [i, [at, size]] of CRYSTALS.entries()) {
    const { still: rock, glow: shards } = resonanceCrystals(4, i + 11), dir = new THREE.Vector3(...at);
    const spot = stand(new THREE.Group(), dir, i * 1.3);
    landmarks.push({ dir, room: 0.6 * size, solid: 0.45 * size });
    settle(still, inked(rock, 0.012), spot, size);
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
    for (const [n] of ISLETS.filter(([, reach]) => reach < 10)) {   // one palm and nothing else, so a sailor can walk around it
      const dir = new THREE.Vector3(...n), { scale: [, size], trunk } = SPECIES.palm;
      placed.get('palm').push({ dir, size, turn: 0.6, shade: 0.5 });
      taken.push({ dir, room: 1.0 });
      colliders.push({ dir, radius: trunk * size });
    }
    for (const [i, n] of AVENUE.entries()) {   // set by hand, so the rows stay straight
      const dir = new THREE.Vector3(...n), { room, trunk } = SPECIES.cream, size = 0.98 + (i % 3) * 0.06;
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
    const area = radius * radius;   // as many tries for each patch of ground, whatever the size of the planet
    for (const spot of spots(Math.round(22.3 * area), 41)) grow(spot, 'tall', taken, trees);
    const ground = trees.map(({ dir }) => ({ dir, room: 0.12 }));
    for (const spot of spots(Math.round(35.7 * area), 97)) grow(spot, 'low', taken, ground);

    for (const [name, list] of placed) {
      const definition = SPECIES[name];
      let mesh = planted.get(name);
      if (mesh && mesh.instanceMatrix.count < list.length) { group.remove(mesh); mesh.dispose(); mesh = null; }
      if (!mesh && list.length) {
        const known = planted.get(name)?.geometry;
        const geometry = known || species(name);
        if (!known) seasonal(geometry);
        mesh = new THREE.InstancedMesh(geometry, paper, list.length + 24);
        mesh.name = name;
        if (definition.trunk) castPaperShadow(mesh);
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        planted.set(name, mesh);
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
      mesh.boundingSphere = null;   // a ray measures the new places
    }
    return colliders;
  }

  function update(t, { wind = 0, calm = false, day = 1 } = {}) {
    if (!calm) sails.rotation.z = -t * (0.35 + wind * 1.4);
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
  /** What hides the things behind it: landmarks, trees and rocks, but not flowers or grass. */
  const solids = () => [scenery, lights, mill, ...[...planted].filter(([name]) => SPECIES[name].trunk).map(([, mesh]) => mesh)];
  /** What can be climbed. The crown of a tree is soft: only its trunk is in the way. */
  const climbables = () => [{ object: scenery }, { object: lights }, { object: mill, except: sails },
    ...[...planted].filter(([name]) => SPECIES[name].trunk).map(([name, object]) => ({ object, trunk: HARD.has(name) ? 0 : SPECIES[name].trunk }))];
  const census = () => Object.fromEntries([...planted].map(([name, mesh]) => [name, mesh.count]));
  return { group, plant, update, colliders, census, solids, climbables, gate, nightLights, storyMeshes: [scenery, lights, night] };
}

/**
 * A stone bridge under a street: arches standing in the water, parapets rising to
 * the middle of the span, and a lantern on each of the four end posts. Long ones
 * follow the round of the planet.
 */
function bridge(length, radius) {
  const pieces = [], lanterns = [], box = () => new THREE.BoxGeometry(1, 1, 1), count = Math.round(length / 0.26), step = length / count;
  for (const side of [-1, 1]) {
    for (let i = 0; i < count; i++) {
      const along = (i + 0.5) / count * 2 - 1, height = 0.20 + 0.13 * Math.cos(along * Math.PI / 2);
      pieces.push(fold(box(), [0xd9cdb6, 0xcbbfa8, 0xe2d7c2][(i + (side > 0 ? 1 : 0)) % 3], { at: [side * 0.57, height / 2 + 0.06, along * length / 2],
        size: [0.13, height + 0.16, step * 0.97], role: 'stone', tone: 0.05, seed: i + 3 }));
    }
    const arches = Math.max(2, Math.round(length / 0.8)), span = length / arches;
    for (let i = 0; i <= arches; i++) {   // piers down into the water, a keystone lintel between them
      pieces.push(fold(box(), 0xbcae97, { at: [side * 0.57, -0.08, i * span - length / 2], size: [0.20, 0.42, 0.17], role: 'stone', tone: 0.05, seed: i + 11 }));
    }
    for (const end of [-1, 1]) {
      const z = end * (length / 2 + 0.07);
      pieces.push(fold(box(), 0xc4b69c, { at: [side * 0.57, 0.17, z], size: [0.19, 0.46, 0.19], role: 'stone', seed: 5 }));
      lanterns.push(fold(box(), 0xffd27a, { at: [side * 0.57, 0.47, z], size: [0.115, 0.15, 0.115], tone: 0.02, seed: 5 }));
      pieces.push(fold(new THREE.ConeGeometry(1, 1, 4), 0xb5593f, { at: [side * 0.57, 0.60, z], rot: [0, Math.PI / 4, 0], size: [0.15, 0.12, 0.15] }));
    }
  }
  const settled = (list) => {
    const g = join(list), at = g.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) - at.getZ(i) ** 2 / (2 * radius));
    return g;
  };
  return { stone: settled(pieces), lanterns: settled(lanterns) };
}
