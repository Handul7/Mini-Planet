// Folded paper: the few helpers every piece of scenery is built from. A piece is
// a low-poly shape with flat facets, each a slightly different paper tone, so a
// whole landscape can share one material.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { mergeGeometries } from '../../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';

// Deterministic random numbers, so the planet is the same on every visit.
export function randomFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// What a vertex does when the season or the weather changes.
export const ROLE = { fixed: 0, leaf: 1, evergreen: 2, bloom: 3, stone: 4 };

/**
 * One folded piece: flat facets, a slightly different paper tone per facet,
 * and corners nudged by `crumple` so nothing looks machine-made.
 */
export function fold(geometry, color, { at = [0, 0, 0], rot = [0, 0, 0], size = [1, 1, 1], crumple = 0, role = 'fixed',
  tone = 0.07, seed = 1, paint = null } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  for (const name of Object.keys(g.attributes)) if (name !== 'position') g.deleteAttribute(name);
  const pos = g.attributes.position, v = new THREE.Vector3();
  if (crumple) {
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      // The same corner always moves the same way, so facets stay joined.
      const h = (k) => {
        const x = Math.sin(Math.round(v.x * 500) * 12.9898 + Math.round(v.y * 500) * 78.233
          + Math.round(v.z * 500) * 37.719 + k * 11.13 + seed * 5.7) * 43758.5453;
        return (x - Math.floor(x) - 0.5) * 2 * crumple;
      };
      pos.setXYZ(i, v.x + h(1), v.y + h(2), v.z + h(3));
    }
  }
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, 'YXZ')), new THREE.Vector3(...size)));
  g.computeVertexNormals();
  const random = randomFrom(seed * 977 + 13), base = new THREE.Color(color), c = new THREE.Color();
  const colors = new Float32Array(pos.count * 3), roles = new Float32Array(pos.count);
  for (let i = 0; i < pos.count; i += 3) {
    const y = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
    const up = g.attributes.normal.getY(i);
    const own = paint ? paint(y, up, random) : null;
    const facet = own ? c.set(own) : c.copy(base);
    facet.multiplyScalar(1 + (random() - 0.5) * 2 * tone);
    for (let k = 0; k < 3; k++) { facet.toArray(colors, (i + k) * 3); roles[i + k] = ROLE[role]; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('role', new THREE.BufferAttribute(roles, 1));
  return g;
}
export const join = (pieces) => {
  const merged = mergeGeometries(pieces, false);
  pieces.forEach((piece) => piece.dispose());
  return merged;
};
const INK = new THREE.Color(0x2b2536);
/** The same thin ink line the models carry: a slightly larger copy, turned inside out. */
export function inked(geometry, width) {
  const { position, normal } = geometry.attributes, corner = (i) => [0, 1, 2].map((k) => Math.round(position.getComponent(i, k) * 1000)).join();
  const outward = new Map();
  for (let i = 0; i < position.count; i++) {
    const key = corner(i), sum = outward.get(key) ?? outward.set(key, new THREE.Vector3()).get(key);
    sum.x += normal.getX(i); sum.y += normal.getY(i); sum.z += normal.getZ(i);
  }
  outward.forEach((sum) => sum.normalize().multiplyScalar(width));
  const hull = geometry.clone(), v = new THREE.Vector3(), { position: at, normal: up, color, role } = hull.attributes;
  for (let i = 0; i < position.count; i++) {
    const from = i - (i % 3) + 2 - (i % 3);   // the last corner first, so the facet looks inwards
    v.fromBufferAttribute(position, from).add(outward.get(corner(from))).toArray(at.array, i * 3);
    v.fromBufferAttribute(normal, from).negate().toArray(up.array, i * 3);
    INK.toArray(color.array, i * 3);
    role.setX(i, ROLE.fixed);
  }
  return join([geometry, hull]);
}
export const ball = (detail = 1) => new THREE.IcosahedronGeometry(1, detail);
export const cone = (sides = 7, open = false) => new THREE.ConeGeometry(1, 1, sides, 1, open);
export const drum = (top, bottom, sides = 6) => new THREE.CylinderGeometry(top, bottom, 1, sides, 1);
