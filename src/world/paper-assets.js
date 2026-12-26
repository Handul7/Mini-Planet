import * as THREE from '../../vendor/three/build/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

const CUT_EDGE = 0xf4f0e7;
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

function cutPanel(points, { depth = 0.06, color, edge = CUT_EDGE }) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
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
