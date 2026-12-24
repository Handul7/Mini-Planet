import * as THREE from '../../vendor/three/build/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { paperCutGeometry } from '../paper-style.js?v=152';

const CUT_EDGE = 0xf4f0e7;
const rectangle = (w, h, x = 0, y = 0) => [
  [x - w / 2, y - h / 2], [x + w / 2, y - h / 2],
  [x + w / 2, y + h / 2], [x - w / 2, y + h / 2],
];

function colorPaper(geometry, color, edge = CUT_EDGE) {
  const faceColor = new THREE.Color(color);
  const edgeColor = new THREE.Color(edge);
  const normal = geometry.attributes.normal;
  const colors = new Float32Array(normal.count * 3);
  for (let i = 0; i < normal.count; i++) {
    (Math.abs(normal.getZ(i)) > 0.5 ? faceColor : edgeColor).toArray(colors, i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.clearGroups();
  return geometry;
}

function cutPanel(points, { depth = 0.06, color, edge = CUT_EDGE, holes = [] }) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes = holes.map((points) => new THREE.Path(points.map(([x, y]) => new THREE.Vector2(x, y))));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, steps: 1, curveSegments: 1 });
  geometry.translate(0, 0, -depth / 2);
  return colorPaper(geometry, color, edge);
}

function paperMesh(pieces, materialFactory) {
  const material = materialFactory(0xffffff);
  material.vertexColors = true;
  const geometry = mergeGeometries(pieces, false);
  pieces.forEach((piece) => piece.dispose());
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.paperConstruction = 'layered-cut-card';
  return mesh;
}

// Color is baked into vertices: several cut sheets still cost one draw call.
export function makePaperSlab(materialFactory, { width, length, color, layers = 3, depth = 0.045, gap = 0.022, folds = 0 }) {
  const pieces = [];
  for (let i = 0; i < layers; i++) {
    const inset = 1 - i * 0.065;
    const tint = i === 0 ? CUT_EDGE : i === layers - 1
      ? new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.12)
      : new THREE.Color(color).multiplyScalar(0.64);
    const geometry = cutPanel(rectangle(width * inset, length * inset), { depth, color: tint });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, i * (depth + gap), 0);
    pieces.push(geometry);
  }
  for (let i = 1; i <= folds; i++) {
    const crease = cutPanel(rectangle(width * 0.016, length * 0.82), {
      depth: 0.008, color: new THREE.Color(color).multiplyScalar(0.78),
      edge: new THREE.Color(color).multiplyScalar(0.78),
    });
    crease.rotateX(-Math.PI / 2);
    crease.translate(width * 0.82 * (i / (folds + 1) - 0.5), (layers - 1) * (depth + gap) + depth / 2 + 0.006, 0);
    pieces.push(crease);
  }
  const mesh = paperMesh(pieces, materialFactory);
  mesh.userData.paperLayers = layers;
  return mesh;
}

export function makePaperWindowTrim(materialFactory, { accent, gable = true }) {
  const pieces = [];
  const ink = new THREE.Color(accent).lerp(new THREE.Color(0x52646b), 0.35);
  const windows = [
    { x: -1.12, y: 1.45, z: 1.755, w: 0.75, h: 0.75, angle: 0 },
    { x: 1.12, y: 1.45, z: 1.755, w: 0.75, h: 0.75, angle: 0 },
    { x: 0, y: 1.45, z: -1.755, w: 0.97, h: 0.75, angle: Math.PI },
    { x: -1.865, y: 1.42, z: 0.2, w: 0.83, h: 0.69, angle: -Math.PI / 2 },
    { x: 1.865, y: 1.42, z: 0.2, w: 0.83, h: 0.69, angle: Math.PI / 2 },
  ];
  for (const window of windows) {
    const { w, h } = window;
    const outer = cutPanel(rectangle(w + 0.16, h + 0.16), {
      color: CUT_EDGE, depth: 0.045, holes: [rectangle(w, h)],
    });
    const inner = cutPanel(rectangle(w + 0.025, h + 0.025), {
      color: ink, depth: 0.025, holes: [rectangle(w - 0.05, h - 0.05)],
    });
    inner.translate(0, 0, 0.027);
    const vertical = cutPanel(rectangle(0.035, h), { color: CUT_EDGE, depth: 0.025 });
    const horizontal = cutPanel(rectangle(w, 0.035, 0, h * 0.09), { color: CUT_EDGE, depth: 0.025 });
    vertical.translate(0, 0, 0.023);
    horizontal.translate(0, 0, 0.023);
    for (const part of [outer, inner, vertical, horizontal]) {
      part.rotateY(window.angle);
      part.translate(window.x, window.y, window.z);
      pieces.push(part);
    }
  }
  const vent = cutPanel([[0, 0.21], [-0.21, 0], [0, -0.21], [0.21, 0]], {
    color: CUT_EDGE, depth: 0.035,
    holes: [[[0, 0.125], [0.125, 0], [0, -0.125], [-0.125, 0]]],
  });
  vent.translate(0, 2.87, 1.75);
  if (gable) pieces.push(vent);
  else vent.dispose();
  const mesh = paperMesh(pieces, materialFactory);
  mesh.userData.windowCount = windows.length;
  return mesh;
}

export function makePaperDoor(materialFactory, { width, height, color }) {
  const leaf = new THREE.Color(color).lerp(new THREE.Color(0x63716b), 0.30);
  const pieces = [cutPanel(rectangle(width, height), { depth: 0.08, color: leaf })];
  for (const y of [-height * 0.245, height * 0.24]) {
    const w = width * 0.72;
    const h = height * 0.36;
    const panel = cutPanel(rectangle(w, h, 0, y), { color: leaf.clone().lerp(new THREE.Color(0xffffff), 0.12), depth: 0.018 });
    panel.translate(0, 0, 0.052);
    const frame = cutPanel(rectangle(w + 0.04, h + 0.04, 0, y), {
      color: leaf.clone().lerp(new THREE.Color(CUT_EDGE), 0.42), depth: 0.022,
      holes: [rectangle(w - 0.025, h - 0.025, 0, y)],
    });
    frame.translate(0, 0, 0.068);
    pieces.push(panel, frame);
  }
  const knob = Array.from({ length: 8 }, (_, i) => {
    const a = i / 8 * Math.PI * 2;
    return [width * 0.34 + Math.cos(a) * width * 0.044, -height * 0.045 + Math.sin(a) * width * 0.044];
  });
  const handle = cutPanel(knob, { color: 0xe4ba65, edge: 0xb68b4d, depth: 0.036 });
  handle.translate(0, 0, 0.096);
  pieces.push(handle);
  return paperMesh(pieces, materialFactory);
}

export function makePaperHouseShell(materialFactory, { wall, accent, gable = true }) {
  const pieces = [];
  for (let layer = 0; layer < 3; layer++) {
    const width = 1.83 - layer * 0.09;
    const top = 2.62 - layer * 0.06;
    const peak = gable ? 3.53 - layer * 0.06 : top;
    const bottom = 0.25 + layer * 0.025;
    const color = layer === 0 ? CUT_EDGE : layer === 1
      ? new THREE.Color(wall).lerp(new THREE.Color(accent), 0.38).multiplyScalar(0.67) : wall;
    const windowSize = 0.68 + layer * 0.035;
    const facade = [[-width, bottom], [-0.47, bottom], [-0.47, 2.22], [0.47, 2.22],
      [0.47, bottom], [width, bottom], [width, top], [0, peak], [-width, top]];
    const front = cutPanel(facade, { color, holes: [-1.12, 1.12].map((x) => rectangle(windowSize, windowSize, x, 1.45)) });
    front.translate(0, 0, 1.54 + layer * 0.08);
    pieces.push(front);
    const back = cutPanel([[-width, bottom], [width, bottom], [width, top], [0, peak], [-width, top]], {
      color, holes: [rectangle(0.90 + layer * 0.035, windowSize, 0, 1.45)],
    });
    back.translate(0, 0, -1.54 - layer * 0.08);
    pieces.push(back);
    for (const side of [-1, 1]) {
      const panel = cutPanel(rectangle(3.15 - layer * 0.05, 2.32 - layer * 0.05, 0, 1.43), {
        color, holes: [rectangle(0.76 + layer * 0.035, 0.62 + layer * 0.035, -side * 0.2, 1.42)],
      });
      panel.rotateY(side * Math.PI / 2);
      panel.translate(side * (1.65 + layer * 0.08), 0, 0);
      pieces.push(panel);
    }
  }
  const mesh = paperMesh(pieces, materialFactory);
  mesh.userData.paperLayers = 3;
  mesh.userData.cutWindows = 5;
  return mesh;
}

export function makePaperRelief(materialFactory, { template = 'leaf', color, layers = 5, step = 0.055 }) {
  const pieces = [];
  let contour;
  for (let i = 0; i < layers; i++) {
    const progress = i / Math.max(1, layers - 1);
    const tint = i === 0 ? CUT_EDGE : new THREE.Color(color).lerp(new THREE.Color(0xffffff), progress * 0.24);
    // Extrude once per relief; consume the pristine source on the last layer.
    // BufferGeometry.copy avoids ExtrudeGeometry.clone's extra constructor work.
    contour ??= paperCutGeometry(template, 0.05);
    const geometry = colorPaper(i + 1 >= layers ? contour : new THREE.BufferGeometry().copy(contour), tint);
    geometry.scale(1 - progress * 0.32, 1 - progress * 0.25, 1);
    geometry.translate(0, progress * 0.06, (i - (layers - 1) / 2) * step);
    pieces.push(geometry);
  }
  if (template === 'blossom') {
    const points = Array.from({ length: 10 }, (_, i) => {
      const a = i / 10 * Math.PI * 2;
      return [Math.cos(a) * 0.15, 0.06 + Math.sin(a) * 0.15];
    });
    const center = cutPanel(points, { depth: 0.035, color: 0xf2ca73, edge: CUT_EDGE });
    center.translate(0, 0, (layers - 1) / 2 * step + 0.047);
    pieces.push(center);
  }
  const mesh = paperMesh(pieces, materialFactory);
  mesh.userData.paperLayers = layers;
  return mesh;
}

export function makePaperTierRoof(materialFactory, { radius, height, color, tiers = 5, sides = 8 }) {
  const pieces = [];
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const r = radius * (1 - t * 0.82);
    const points = Array.from({ length: sides }, (_, n) => {
      const angle = n / sides * Math.PI * 2;
      return [Math.cos(angle) * r, Math.sin(angle) * r];
    });
    const tint = i === 0 ? CUT_EDGE : new THREE.Color(color).lerp(new THREE.Color(0xffffff), t * 0.20);
    const geometry = cutPanel(points, { depth: height / tiers * 0.62, color: tint });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, height * t, 0);
    pieces.push(geometry);
  }
  const mesh = paperMesh(pieces, materialFactory);
  mesh.userData.paperLayers = tiers;
  return mesh;
}

export function makePaperTower(materialFactory, { bottomRadius, topRadius, height, color, layers = 16 }) {
  const pieces = [];
  for (let i = 0; i < layers; i++) {
    const t = (i + 0.5) / layers;
    const radius = THREE.MathUtils.lerp(bottomRadius, topRadius, t);
    const points = Array.from({ length: 10 }, (_, n) => {
      const angle = n / 10 * Math.PI * 2;
      return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    });
    const geometry = cutPanel(points, { depth: height / layers * 0.82, color: CUT_EDGE, edge: color });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, (t - 0.5) * height, 0);
    pieces.push(geometry);
  }
  const mesh = paperMesh(pieces, materialFactory);
  mesh.userData.paperLayers = layers;
  return mesh;
}

// One petal: a small cupped sheet, folded back at the lip, with paper on both sides.
function rosePetal({ width, height, cup, curl, color, lip }) {
  const sheet = new THREE.PlaneGeometry(1, 1, 3, 3), p = sheet.attributes.position;
  const breadth = [0.46, 0.92, 1.06, 0.80];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5, fold = Math.max(0, v - 0.6);
    p.setXYZ(i, u * width / 2 * breadth[Math.round(v * 3)], v * height * (1 - 0.14 * u * u * v),
      -cup * u * u + curl * fold * fold * 6);
  }
  const front = sheet.toNonIndexed(), back = front.clone(), q = back.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < q.count; i += 3) {
    a.fromBufferAttribute(q, i + 1); b.fromBufferAttribute(q, i + 2);
    q.setXYZ(i + 1, b.x, b.y, b.z); q.setXYZ(i + 2, a.x, a.y, a.z);
  }
  const petal = mergeGeometries([front, back], false), at = petal.attributes.position;
  const colors = new Float32Array(at.count * 3), tint = new THREE.Color(), edge = new THREE.Color(lip), base = new THREE.Color(color);
  for (let i = 0; i < at.count; i += 3) {
    const v = (at.getY(i) + at.getY(i + 1) + at.getY(i + 2)) / 3 / height;
    tint.copy(base).lerp(edge, Math.max(0, v - 0.45) * 0.9).multiplyScalar(0.90 + (i % 5) * 0.03);
    for (let k = 0; k < 3; k++) tint.toArray(colors, (i + k) * 3);
  }
  petal.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  petal.computeVertexNormals();
  [sheet, front, back].forEach((part) => part.dispose());
  return petal;
}

/** The rose of "The Little Prince": one flower, two small leaves and four thorns. */
export function makePaperRose(materialFactory, { petal, core, leaf, stem }) {
  const group = new THREE.Group(), stemPieces = [], TOP = 0.96;
  for (const angle of [0, Math.PI / 2]) {
    const stalk = cutPanel([[-0.026, 0.04], [0.026, 0.04], [0.019, TOP + 0.03], [-0.019, TOP + 0.03]], { depth: 0.036, color: stem, edge: stem });
    stalk.rotateY(angle); stemPieces.push(stalk);
  }
  const green = new THREE.Color(leaf), vein = green.clone().multiplyScalar(0.72);
  for (const [y, turn, size] of [[0.34, 0.5, 1], [0.54, 3.5, 0.82]]) {
    const blade = cutPanel([[0, -0.012], [0.10, -0.075], [0.23, -0.055], [0.34, 0.03], [0.22, 0.075], [0.09, 0.06], [0, 0.012]],
      { depth: 0.02, color: leaf, edge: vein });
    blade.rotateX(-1.1); blade.rotateZ(0.42); blade.scale(size, size, size); blade.rotateY(turn);
    blade.translate(0, y, 0); stemPieces.push(blade);
  }
  // "She has only four thorns to defend herself against the world."
  [[0.22, 2.2], [0.44, 5.1], [0.66, 1.2], [0.80, 4.0]].forEach(([y, turn]) => {
    const thorn = cutPanel([[0.012, -0.024], [0.085, 0.022], [0.012, 0.026]], { depth: 0.018, color: vein, edge: vein });
    thorn.rotateY(turn); thorn.translate(0, y, 0); stemPieces.push(thorn);
  });
  for (let i = 0; i < 5; i++) {
    const sepal = cutPanel([[-0.035, 0], [0.035, 0], [0, 0.17]], { depth: 0.012, color: leaf, edge: vein });
    sepal.rotateX(1.15); sepal.rotateY(i * Math.PI * 0.4); sepal.translate(0, TOP, 0); stemPieces.push(sepal);
  }
  const stemMesh = paperMesh(stemPieces, materialFactory);
  stemMesh.name = 'rose-stem';
  stemMesh.userData.thorns = 4;
  stemMesh.receiveShadow = false;
  group.add(stemMesh);
  const petals = [], heart = new THREE.Color(core), red = new THREE.Color(petal), lip = red.clone().lerp(new THREE.Color(0xffd9d2), 0.42);
  // Closed at the heart, opening outwards, each ring turned a little further.
  for (const ring of [
    { count: 3, out: 0.034, lean: -0.05, width: 0.24, height: 0.36, cup: 0.085, curl: 0.04, color: heart, turn: 0 },
    { count: 4, out: 0.082, lean: 0.14, width: 0.34, height: 0.35, cup: 0.095, curl: 0.09, color: heart.clone().lerp(red, 0.55), turn: 0.6 },
    { count: 5, out: 0.105, lean: 0.46, width: 0.40, height: 0.33, cup: 0.090, curl: 0.16, color: red, turn: 0.25 },
  ]) {
    for (let i = 0; i < ring.count; i++) {
      const angle = ring.turn + i / ring.count * Math.PI * 2, sheet = rosePetal({ ...ring, lip });
      sheet.rotateX(ring.lean); sheet.rotateY(angle);
      sheet.translate(Math.sin(angle) * ring.out, 0, Math.cos(angle) * ring.out);
      petals.push(sheet);
    }
  }
  const head = paperMesh(petals, materialFactory);
  head.position.y = TOP;
  head.receiveShadow = false;
  head.userData.paperPetals = petals.length;
  group.add(head);
  group.userData.roseHead = head;
  group.userData.paperConstruction = 'folded-paper-rose';
  return group;
}
