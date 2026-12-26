// What a visitor can stand on. Homes, mountains, trees and furniture are pressed into a
// fine grid around the planet, and each cell remembers how high its paper reaches. A step
// up is walked, a wall is not, and whoever jumps high enough lands on top of it.
//
// Heights are measured from the ground of the cell, in world units.
import * as THREE from '../../vendor/three/build/three.module.min.js';

export const STEP = 0.34;         // walked up without a jump: kerbs, stairs, mountain sides, roofs
const HEADROOM = 0.75;            // paper that starts higher than this can be walked under
const CELL = 0.08;
const BODY = 0.13;                // how close a wall may come to the middle of the visitor
const SLICE_MS = 5;

export function createFooting({ radius, groundRadius }) {
  const side = Math.ceil(Math.PI / 2 * radius / CELL), cells = side * side * 6;
  // floor: low things anyone steps on. wall: how high and how low solid paper reaches. leaf: tree crowns,
  // which are passed through from below and held on to from above.
  const layers = () => ({ ground: new Float32Array(cells).fill(NaN), floor: new Float32Array(cells),
    wall: new Float32Array(cells), under: new Float32Array(cells).fill(Infinity), leaf: new Float32Array(cells) });
  let grid = null, job = 0;

  const line = (a) => Math.min(side - 1, Math.max(0, Math.floor((Math.atan(a) / (Math.PI / 2) + 0.5) * side)));
  /** The cell a direction (of any length) falls in: a cube's six faces, evened out by angle. */
  function cellOf(x, y, z) {
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
    if (ax >= ay && ax >= az) return ((x > 0 ? 0 : 1) * side + line(y / ax)) * side + line(z / ax);
    if (ay >= az) return ((y > 0 ? 2 : 3) * side + line(x / ay)) * side + line(z / ay);
    return ((z > 0 ? 4 : 5) * side + line(x / az)) * side + line(y / az);
  }

  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), foot = new THREE.Vector3();
  const matrix = new THREE.Matrix4(), instance = new THREE.Matrix4();
  function press(into, soft) {
    const cell = cellOf(p.x, p.y, p.z);
    if (Number.isNaN(into.ground[cell])) into.ground[cell] = groundRadius(p);
    const height = p.length() - into.ground[cell];
    if (height <= 0.02) return;
    if (height <= STEP) { if (height > into.floor[cell]) into.floor[cell] = height; return; }
    if (soft && p.angleTo(foot) * radius > soft) {   // beyond the trunk
      if (height > into.leaf[cell]) into.leaf[cell] = height;
      return;
    }
    if (height > into.wall[cell]) into.wall[cell] = height;
    if (height < into.under[cell]) into.under[cell] = height;
  }
  /** Every triangle as a net of points closer together than a cell is wide. */
  function* pressMesh(into, mesh, trunk) {
    const { position } = mesh.geometry.attributes, { index, drawRange } = mesh.geometry;
    const count = Math.min(index ? index.count : position.count, drawRange.count), at = (i) => index ? index.getX(i) : i;
    mesh.updateWorldMatrix(true, false);
    for (let k = 0; k < (mesh.isInstancedMesh ? mesh.count : 1); k++) {
      matrix.copy(mesh.matrixWorld);
      if (mesh.isInstancedMesh) { mesh.getMatrixAt(k, instance); matrix.multiply(instance); }
      foot.setFromMatrixPosition(matrix);
      const soft = trunk && trunk * a.setFromMatrixColumn(matrix, 0).length();
      for (let i = 0; i + 2 < count; i += 3) {
        a.fromBufferAttribute(position, at(i)).applyMatrix4(matrix);
        b.fromBufferAttribute(position, at(i + 1)).applyMatrix4(matrix).sub(a);
        c.fromBufferAttribute(position, at(i + 2)).applyMatrix4(matrix).sub(a);
        const n = Math.max(1, Math.ceil(Math.sqrt(Math.max(b.lengthSq(), c.lengthSq(), p.copy(b).sub(c).lengthSq())) / (CELL * 0.6)));
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
          press(into, (p.copy(a).addScaledVector(b, u / n).addScaledVector(c, v / n), soft));
        }
        yield;
      }
    }
  }
  function* pressAll(into, solids, outside) {
    for (const { object, trunk = 0, except } of solids) {
      const meshes = [];
      (function gather(node) {
        // What lies behind the horizon is hidden, but still there.
        if (node === except || !node.visible && node !== object) return;
        const { material } = node;
        if (node.isMesh && node.geometry?.attributes.position && !material.transparent && material.side !== THREE.BackSide) meshes.push(node);
        node.children.forEach(gather);
      })(object);
      for (const mesh of meshes) yield* pressMesh(into, mesh, trunk);
    }
    yield* fillHollows(into, outside);
  }

  /** Mountains and homes are hollow paper. What nobody can walk into from `outside` is filled up. */
  const reached = new Uint8Array(cells), queue = new Int32Array(cells), beside = new THREE.Vector3(), east = new THREE.Vector3(), north = new THREE.Vector3();
  const middle = (cell, out) => {
    const face = Math.floor(cell / (side * side)), at = (i) => Math.tan(((i + 0.5) / side - 0.5) * Math.PI / 2);
    const u = at(Math.floor(cell / side) % side), v = at(cell % side), sign = face % 2 ? -1 : 1;
    return (face < 2 ? out.set(sign, u, v) : face < 4 ? out.set(u, sign, v) : out.set(u, v, sign)).normalize();
  };
  function* fillHollows(into, outside) {
    const closed = (cell) => into.wall[cell] > STEP && into.under[cell] - into.floor[cell] < HEADROOM;
    reached.fill(0);
    let head = 0, tail = 0;
    const reach = (cell) => { if (!reached[cell] && !closed(cell)) { reached[cell] = 1; queue[tail++] = cell; } };
    reach(cellOf(outside.x, outside.y, outside.z));
    while (head < tail) {
      middle(queue[head++], p);
      east.set(p.z, 0, -p.x);
      if (east.lengthSq() < 1e-6) east.set(1, 0, 0);
      north.crossVectors(p, east.normalize());
      for (const [way, by] of [[east, 1], [east, -1], [north, 1], [north, -1]]) {
        beside.copy(p).addScaledVector(way, by * CELL / radius);
        reach(cellOf(beside.x, beside.y, beside.z));
      }
      if (head % 64 === 0) yield;
    }
    for (let cell = 0; cell < cells; cell++) {
      if (!reached[cell] && into.wall[cell]) into.under[cell] = 0;
      if (cell % 4096 === 0) yield;
    }
  }

  /** Press `solids()` into a new grid, a little at a time; the old one serves until it is done. */
  function build(solids, outside, { now = false } = {}) {
    const mine = ++job, into = layers(), work = pressAll(into, solids, outside);
    return new Promise((done) => {
      const slice = () => {
        if (mine !== job) return done(false);
        const until = performance.now() + (now ? Infinity : SLICE_MS);
        do { if (work.next().done) { grid = into; return done(true); } } while (performance.now() < until);
        setTimeout(slice, 12);
      };
      if (now) slice(); else setTimeout(slice, 12);
    });
  }

  const solid = (cell, height) => grid.wall[cell] - STEP > height && grid.under[cell] - grid.floor[cell] < HEADROOM;
  /** How high feet that are at `height` stand here. Whoever ends up inside solid paper stands on top of it. */
  function support(dir, height) {
    if (!grid) return 0;
    const cell = cellOf(dir.x, dir.y, dir.z), reach = height + STEP;
    let best = grid.floor[cell];
    if ((grid.wall[cell] <= reach || solid(cell, height)) && grid.wall[cell] > best) best = grid.wall[cell];
    if (grid.leaf[cell] <= reach && grid.leaf[cell] > best) best = grid.leaf[cell];
    return best;
  }
  const blocked = (dir, height) => !!grid && solid(cellOf(dir.x, dir.y, dir.z), height);
  const probe = new THREE.Vector3(), ahead = new THREE.Vector3(), way = new THREE.Vector3(), right = new THREE.Vector3(), forth = new THREE.Vector3(), aside = new THREE.Vector3();
  /** Whether a body at `height` runs into a wall at `dir` when it moves along `tangent`. */
  function hits(dir, tangent, height) {
    if (blocked(dir, height)) return true;
    aside.crossVectors(dir, tangent);
    for (const [front, across] of [[1, 0], [0.7, 0.7], [0.7, -0.7]]) {
      probe.copy(dir).addScaledVector(tangent, front * BODY / radius).addScaledVector(aside, across * BODY / radius);
      if (blocked(probe, height)) return true;
    }
    return false;
  }
  /** Walled in on every side. */
  function cornered(dir, height) {
    right.set(dir.z, 0, -dir.x);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    forth.crossVectors(dir, right.normalize());
    for (let i = 0; i < 12; i++) {
      way.copy(right).multiplyScalar(Math.cos(i / 6 * Math.PI)).addScaledVector(forth, Math.sin(i / 6 * Math.PI));
      ahead.copy(dir).addScaledVector(way, 0.05 / radius);
      if (!hits(ahead, way, height)) return false;
    }
    return true;
  }
  /** Whether paper stands between two points of the world, but for the last stretch before `to`. */
  function hides(from, to, spare = 0.5) {
    if (!grid) return false;
    const length = from.distanceTo(to), steps = Math.ceil(length / 0.12);
    for (let i = 1; i < steps; i++) {
      const left = length * (1 - i / steps);
      if (left < spare) return false;
      probe.lerpVectors(from, to, i / steps);
      const cell = cellOf(probe.x, probe.y, probe.z), ground = grid.ground[cell];
      if (Number.isNaN(ground)) continue;
      const height = probe.length() - ground;
      if (height < grid.leaf[cell] && height > 0.5 || height < grid.wall[cell] && height > grid.under[cell]) return true;
    }
    return false;
  }
  return { build, support, blocked, hits, cornered, hides, ready: () => !!grid,
    at: (dir) => { const i = cellOf(dir.x, dir.y, dir.z); return grid && { floor: grid.floor[i], wall: grid.wall[i], under: grid.under[i], leaf: grid.leaf[i] }; } };
}
