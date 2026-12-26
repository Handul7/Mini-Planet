import * as THREE from '../../vendor/three/build/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

// Broad, low-contrast paper stones. One vertex-colored mesh per surface keeps
// the pattern inexpensive and avoids tiny shadow-casting details that shimmer.
function pavingBuilder(materialFactory, terrainRadius, lift, color) {
  const positions = [], normals = [], colors = [], uvs = [];
  const base = new THREE.Color(color);
  let tiles = 0;
  function tile(project, tone) {
    const tint = base.clone().lerp(new THREE.Color(0xffffff), tone);
    const point = (x, z) => project(x, z).normalize();
    for (let x = 0; x < 2; x++) for (let z = 0; z < 2; z++) {
      const corners = [point(x / 2, z / 2), point((x + 1) / 2, z / 2),
        point((x + 1) / 2, (z + 1) / 2), point(x / 2, (z + 1) / 2)];
      const outward = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).dot(corners[0]) > 0;
      for (const index of outward ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        const n = corners[index];
        positions.push(...n.clone().multiplyScalar(terrainRadius(n) + lift).toArray());
        normals.push(...n.toArray()); colors.push(...tint.toArray());
        uvs.push((x + (index === 1 || index === 2 ? 1 : 0)) * .19, (z + (index >= 2 ? 1 : 0)) * .16);
      }
    }
    tiles++;
  }
  function finish(role) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.computeBoundingSphere();
    const material = materialFactory(0xffffff);
    material.vertexColors = true;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;    // like the ground around it, or shadows would show in the seams only
    mesh.castShadow = false;
    mesh.userData.paving = { role, tiles };
    return mesh;
  }
  return { tile, finish };
}

/** Stones laid along a path: `rows` side by side, each `length` long. One row of short ones makes a boardwalk. */
export function makeStreetPavers(points, { radius, terrainRadius, splineDirs, materialFactory,
  width = 0.86, lift = 0.162, color = 0xffedc9, rows = 2, length = 0.42, gap = 0.04, contrast = 0.028 } = {}) {
  const { dirs } = splineDirs(points, { step: 0.012 });
  const builder = pavingBuilder(materialFactory, terrainRadius, lift, color);
  if (dirs.length < 2) return builder.finish('street');
  const distances = [0];
  for (let i = 1; i < dirs.length; i++) distances.push(distances[i - 1] + dirs[i - 1].angleTo(dirs[i]) * radius);
  const total = distances[distances.length - 1];
  // Very long imported paths retain their base surface without excessive detail.
  if (total > 80) return builder.finish('street');
  const sample = (distance) => {
    let i = 1;
    while (i < distances.length - 1 && distances[i] < distance) i++;
    const fraction = (distance - distances[i - 1]) / Math.max(1e-8, distances[i] - distances[i - 1]);
    return dirs[i - 1].clone().lerp(dirs[i], THREE.MathUtils.clamp(fraction, 0, 1)).normalize();
  };
  for (let row = 0; row < rows; row++) {
    const start = length / 3 + row * (length + gap) / rows;
    for (let at = start, i = row; at + length < total - length / 4; at += length + gap, i++) {
      const a = sample(at), b = sample(at + length);
      const forward = b.clone().sub(a).normalize();
      const side = new THREE.Vector3().crossVectors(a, forward).normalize();
      const left = -width / 2 + row * width / rows + 0.015;
      const right = left + width / rows - 0.03;
      builder.tile((u, v) => a.clone().lerp(b, v)
        .addScaledVector(side, (left + (right - left) * u) / radius), (i * 7 % 3) * contrast);
    }
  }
  return builder.finish('street');
}

/** Rings of stones that follow the rim of a square, with a clear middle for whatever stands there. */
export function makePlazaPavers(center, rim, { radius, terrainRadius, materialFactory, tangentBasis,
  lift = 0.163, color = 0xffefce, cell = 0.30, middle = 0.36 } = {}) {
  cell = Number.isFinite(cell) ? Math.max(0.2, Math.min(1, cell)) : 0.30;
  const { east, north } = tangentBasis(center);
  const polygon = rim.map((n) => {
    const depth = Math.max(0.1, n.dot(center));
    return [n.dot(east) / depth * radius, n.dot(north) / depth * radius];
  });
  const builder = pavingBuilder(materialFactory, terrainRadius, lift, color);
  if (polygon.length < 3) return builder.finish('plaza');
  // How far the rim lies in a direction; the rings are smaller copies of it.
  const reach = (angle) => {
    const dx = Math.sin(angle), dz = Math.cos(angle);
    let far = 0;
    polygon.forEach(([ax, az], i) => {
      const [bx, bz] = polygon[(i + 1) % polygon.length], ex = bx - ax, ez = bz - az, cross = dx * ez - dz * ex;
      if (Math.abs(cross) < 1e-9) return;
      const t = (ax * ez - az * ex) / cross, along = (ax * dz - az * dx) / cross;
      if (t > 0 && along >= -1e-6 && along <= 1 + 1e-6) far = Math.max(far, t);
    });
    return Math.min(far, 8);
  };
  const size = Math.max(...polygon.map(([x, z]) => Math.hypot(x, z)));
  const rings = Math.max(1, Math.min(6, Math.round(size * (1 - middle) / cell))), deep = (0.985 - middle) / rings;
  for (let ring = 0; ring < rings; ring++) {
    const inner = middle + ring * deep, outer = inner + deep, stones = Math.min(64, Math.max(8, Math.round(Math.PI * (inner + outer) * size / (cell * 1.35))));
    const wide = Math.PI * 2 / stones, seam = 0.014 / size;
    for (let i = 0; i < stones; i++) {
      const from = (i + (ring % 2) / 2) * wide;
      builder.tile((u, v) => {
        const k = inner + seam + (outer - inner - seam * 2) * v, angle = from + wide * u + (u ? -1 : 1) * seam / k * (u === 0.5 ? 0 : 1);
        const far = reach(angle) * k;
        return center.clone().addScaledVector(east, Math.sin(angle) * far / radius).addScaledVector(north, Math.cos(angle) * far / radius);
      }, (ring % 2 ? 0.05 : 0) + ((i * 5 + ring) % 3) * 0.022);
    }
  }
  return builder.finish('plaza');
}

// ---- Kerbs along both sides of a street ----
function offsetPath(points, worldOffset, radius, closed = false) {
  return points.map((dir, index) => {
    const last = points.length - 1;
    const previous = points[closed && index === 0 ? last - 1 : Math.max(0, index - 1)];
    const next = points[closed && index === last ? 1 : Math.min(last, index + 1)];
    const forward = next.clone().sub(previous);
    forward.sub(dir.clone().multiplyScalar(forward.dot(dir))).normalize();
    const side = new THREE.Vector3().crossVectors(dir, forward).normalize();
    return dir.clone().add(side.multiplyScalar(worldOffset / radius)).normalize();
  });
}

export function splitBoundaryRuns(points, isOpening) {
  const runs = [];
  let run = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i], b = points[i + 1];
    const midpoint = a.clone().add(b).normalize();
    if (isOpening(a) || isOpening(b) || isOpening(midpoint)) {
      if (run.length >= 2) runs.push(run);
      run = [];
    } else {
      if (!run.length) run.push(a);
      run.push(b);
    }
  }
  if (run.length >= 2) runs.push(run);
  return runs;
}

export function makeStreetEdges(points, {
  radius,
  roadWidth,
  splineDirs,
  makeSurfaceRibbon,
  materialFactory,
  isOpening = () => false,
}) {
  const { dirs: curve, closed } = splineDirs(points, { step: 0.012 });
  if (closed && curve.length) curve.push(curve[0].clone());
  const edgeOffset = roadWidth * 0.57;
  const left = offsetPath(curve, edgeOffset, radius, closed);
  const right = offsetPath(curve, -edgeOffset, radius, closed);
  const runs = [...splitBoundaryRuns(left, isOpening), ...splitBoundaryRuns(right, isOpening)];
  const baseMaterial = materialFactory(0xa8b3ac);
  const topMaterial = materialFactory(0xe8e1cf);
  const group = new THREE.Group();
  for (const [material, width, lift] of [[baseMaterial, 0.11, 0.171], [topMaterial, 0.055, 0.186]]) {
    const geometries = runs.map((run) => makeSurfaceRibbon(run, { width, lift, material }).geometry);
    if (!geometries.length) { material.dispose(); continue; }
    const mesh = new THREE.Mesh(mergeGeometries(geometries, false), material);
    geometries.forEach((geometry) => geometry.dispose());
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
