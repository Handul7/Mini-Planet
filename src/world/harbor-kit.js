import * as THREE from '../../vendor/three/build/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { makePaperCanopy } from '../paper-style.js?v=162';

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
  group.userData.districtRole = 'street-boundary';
  group.userData.boundaryRuns = runs.length;
  return group;
}

export function makeHedgeLine(points, { radius, terrainRadius, splineDirs, materialFactory }) {
  const curve = splineDirs(points, { step: 0.045 }).dirs;
  const sheet = makePaperCanopy(materialFactory, { color: 0xffffff }).children[0];
  const geometry = sheet.geometry;
  geometry.scale(0.30, 0.28, 0.30);
  const material = sheet.material;
  const hedge = new THREE.InstancedMesh(geometry, material, curve.length);
  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();
  curve.forEach((dir, index) => {
    quaternion.setFromUnitVectors(upAxis, dir);
    const height = 0.82 + (index % 3) * 0.08;
    matrix.compose(
      dir.clone().multiplyScalar(terrainRadius(dir) + 0.19),
      quaternion,
      new THREE.Vector3(1.15 + (index % 2) * 0.10, height, 0.92),
    );
    hedge.setMatrixAt(index, matrix);
    hedge.setColorAt(index, color.setHex(index % 3 === 0 ? 0x5f8369 : 0x78977a));
  });
  hedge.instanceMatrix.needsUpdate = true;
  if (hedge.instanceColor) hedge.instanceColor.needsUpdate = true;
  hedge.castShadow = true;
  hedge.receiveShadow = false;
  hedge.userData.districtRole = 'soft-boundary';
  return hedge;
}

function orientedBoxGeometry(size, position, up, forward) {
  const side = new THREE.Vector3().crossVectors(up, forward).normalize();
  const basis = new THREE.Matrix4().makeBasis(side, up, forward);
  basis.setPosition(position);
  const scale = new THREE.Matrix4().makeScale(...size);
  return new THREE.BoxGeometry(1, 1, 1).applyMatrix4(basis.multiply(scale));
}

export function makeQuayRail(points, { radius, terrainRadius, splineDirs, materialFactory }) {
  const curve = splineDirs(points, { step: 0.052 }).dirs;
  const posts = [];
  const rails = [];
  for (let index = 0; index < curve.length; index++) {
    const dir = curve[index];
    const previous = curve[Math.max(0, index - 1)];
    const next = curve[Math.min(curve.length - 1, index + 1)];
    const forward = next.clone().sub(previous)
      .sub(dir.clone().multiplyScalar(next.clone().sub(previous).dot(dir))).normalize();
    if (index % 3 === 0 || index === curve.length - 1) {
      posts.push(orientedBoxGeometry(
        [0.075, 0.58, 0.075],
        dir.clone().multiplyScalar(terrainRadius(dir) + 0.33),
        dir,
        forward,
      ));
    }
    if (index === curve.length - 1) continue;
    const nextDir = curve[index + 1];
    const mid = dir.clone().add(nextDir).normalize();
    const segmentForward = nextDir.clone().sub(dir)
      .sub(mid.clone().multiplyScalar(nextDir.clone().sub(dir).dot(mid))).normalize();
    const length = dir.angleTo(nextDir) * radius * 1.04;
    for (const height of [0.24, 0.50]) {
      rails.push(orientedBoxGeometry(
        [0.055, 0.055, length],
        mid.clone().multiplyScalar(terrainRadius(mid) + height),
        mid,
        segmentForward,
      ));
    }
  }
  const material = materialFactory(0x53666a);
  const group = new THREE.Group();
  for (const geometries of [posts, rails]) {
    if (!geometries.length) continue;
    const mesh = new THREE.Mesh(mergeGeometries(geometries, false), material);
    geometries.forEach((geometry) => geometry.dispose());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  group.userData.districtRole = 'quay-rail';
  return group;
}
