// Planet terrain: where the water is, how high the land stands, and which
// region a place belongs to. The shapes come from planet-plan.js.
//
// Land is a signed field over the unit sphere: positive on land, negative in
// water, zero on the shore. Seas, the lake and the stream are cut out of an
// all-land planet, with a little noise so no shore is a perfect circle.
// Everything is deterministic and free of three.js so it can be tested in node.
import { SEAS, ISLETS, STREAMS, REGIONS } from './planet-plan.js?v=162';

export const SEA_SURFACE_LIFT = 0.064;   // water surface above the mean radius
const SHORE_HEIGHT = 0.085;              // land height right at the shoreline
const DEG = Math.PI / 180;

function hash(x, y, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function valueNoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const mix = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
    mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
/** Smooth noise over the sphere: 0..1, centred on 0.5. */
export function fbm(d, scale, seed) {
  let sum = 0, amp = 0.5, f = scale;
  for (let i = 0; i < 3; i++) {
    sum += amp * valueNoise(d.x * f + seed, d.y * f + seed * 1.7, d.z * f - seed * 0.6);
    amp *= 0.5; f *= 2.03;
  }
  return sum / 0.875;
}
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const angleTo = (d, n) => Math.acos(Math.min(1, Math.max(-1, d.x * n[0] + d.y * n[1] + d.z * n[2])));

// Angle from a direction to the nearest point of a polyline of unit vectors.
// The segments are short, so the chord stands in for the great-circle arc.
function angleToLine(d, line) {
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const t = Math.min(1, Math.max(0, ((d.x - a[0]) * ab[0] + (d.y - a[1]) * ab[1] + (d.z - a[2]) * ab[2])
      / (ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2])));
    const p = [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t];
    const l = Math.hypot(p[0], p[1], p[2]);
    best = Math.min(best, angleTo(d, [p[0] / l, p[1] / l, p[2] / l]));
  }
  return best;
}

// Water further away than this changes nothing, so most of it is passed over
// after one dot product: [centre, cosine of its reach, the water itself].
const INLAND = 0.75, BLEND = 0.14;
const within = (n, reach) => [n, Math.cos(Math.min(Math.PI, reach + (INLAND + BLEND) / 2))];
const NEAR_SEAS = SEAS.map(([c, r]) => [...within(c, r * DEG), c, r * DEG]);
const NEAR_ISLETS = ISLETS.map(([c, r]) => [...within(c, r * DEG), c, r * DEG]);
const NEAR_STREAMS = STREAMS.map(([line, w]) => {
  const sum = line.reduce((s, p) => s.map((v, k) => v + p[k]), [0, 0, 0]), l = Math.hypot(...sum), c = sum.map((v) => v / l);
  const reach = Math.max(...line.map(([x, y, z]) => angleTo({ x, y, z }, c)));
  return [...within(c, reach + w * DEG), line, w * DEG];
});
const near = (d, n, cosine) => d.x * n[0] + d.y * n[1] + d.z * n[2] > cosine;

/**
 * Signed land field at a unit direction: > 0 land, < 0 water. Near a shore it
 * grows by about 2 per radian, whatever the size of the water, up to a level
 * that only says "well inland".
 */
export function landField(d) {
  let f = INLAND;
  for (const [n, cosine, c, r] of NEAR_SEAS) if (near(d, n, cosine)) f = smin(f, (angleTo(d, c) - r) * 2, BLEND);
  for (const [n, cosine, line, w] of NEAR_STREAMS) if (near(d, n, cosine)) f = smin(f, (angleToLine(d, line) - w) * 2, 0.05);
  for (const [n, cosine, c, r] of NEAR_ISLETS) if (near(d, n, cosine)) f = -smin(-f, (angleTo(d, c) - r) * 2, 0.05);
  if (f > 0.6) return f;
  return f + (fbm(d, 3.1, 11) - 0.5) * 0.15 + (fbm(d, 8, 51) - 0.5) * 0.05;
}

const MEADOW = 'meadow';
/**
 * The region of a place: its name, the runner-up, and how firmly it belongs
 * (0 on the border between the two, growing inwards).
 */
export function regionAt(d) {
  const wobble = (fbm(d, 3.6, 77) - 0.5) * 0.34;
  let name = MEADOW, score = 1, second = MEADOW, secondScore = Infinity;
  for (const [key, c, reach] of REGIONS) {
    const s = angleTo(d, c) / (reach * DEG) + wobble;
    if (key === name) { score = Math.min(score, s); continue; }
    if (s < score) { second = name; secondScore = score; name = key; score = s; }
    else if (s < secondScore) { second = key; secondScore = s; }
  }
  return { name, second, depth: secondScore - score };
}

/**
 * Full sample for building the planet mesh.
 * `walk` is the height things stand on (never below the mean radius, so boats
 * and piers sit at water level); `ground` is the solid surface, which keeps
 * falling away under the water.
 */
export function sampleTerrain(d) {
  const f = landField(d);
  if (f <= 0) {
    return { f, walk: SHORE_HEIGHT * smooth(-0.04, 0, f), ground: SHORE_HEIGHT - 0.5 * smooth(0, 0.3, -f) };
  }
  // Gentle hills, so the outline of the planet is not a ruled circle.
  const h = SHORE_HEIGHT + 0.06 * smooth(0, 0.12, f) + 0.42 * fbm(d, 2.1, 31) * smooth(0.08, 0.5, f);
  return { f, walk: h, ground: h };
}

/** Height above the mean radius that props, paths and walkers stand on. */
export const walkHeight = (d) => sampleTerrain(d).walk;

/** Share of the sphere covered by water, in percent. */
export function oceanPercent(samples = 4096) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  let water = 0;
  for (let i = 0; i < samples; i++) {
    const y = 1 - (2 * (i + 0.5)) / samples, ring = Math.sqrt(1 - y * y);
    if (landField({ x: Math.cos(i * golden) * ring, y, z: Math.sin(i * golden) * ring }) <= 0) water++;
  }
  return water / samples * 100;
}
