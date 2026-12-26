// The night sky over the visitor's own city, wrapped around a small planet.
//
// Every star stands where it really is for the date and hour: Polaris over the
// rose, the Bears and Cassiopeia turning about her, Orion in the south in
// winter and Scorpius in summer. No lines and no names: now and then the stars
// of one constellation grow a little brighter together, and fade again.
import * as THREE from '../vendor/three/build/three.module.min.js';
import { SEOUL } from './place.js?v=164';

const DEG = Math.PI / 180;
const DAY = 86400000, HOUR = 3600000;

// Stars are [right ascension in hours, declination in degrees, magnitude, tint].
const WARM = 0xffc09a, GOLD = 0xffe2b8, BLUE = 0xc4d8ff;
export const CONSTELLATIONS = Object.freeze({
  '큰곰': [[11.062, 61.75, 1.8, GOLD], [11.031, 56.38, 2.4], [11.897, 53.69, 2.4], [12.257, 57.03, 3.3], [12.900, 55.96, 1.8], [13.399, 54.93, 2.2], [13.792, 49.31, 1.9, BLUE],
    [8.504, 60.72, 3.4], [9.525, 63.06, 3.7], [9.850, 59.04, 3.8], [9.548, 51.68, 3.2], [8.987, 48.04, 3.1], [9.060, 47.16, 3.6],
    [11.768, 47.78, 3.7], [11.161, 44.50, 3.0], [10.285, 42.91, 3.5], [10.372, 41.50, 3.1, WARM], [11.308, 33.09, 3.5], [11.303, 31.53, 3.8]],
  // The end of her tail is Polaris, whom src/sky.js draws.
  '작은곰': [[17.537, 86.59, 4.3], [16.766, 82.04, 4.2], [15.734, 77.79, 4.3], [16.292, 75.76, 4.9], [15.346, 71.83, 3.0], [14.845, 74.16, 2.1, WARM]],
  '카시오페이아': [[0.153, 59.15, 2.3], [0.675, 56.54, 2.2, GOLD], [0.945, 60.72, 2.2, BLUE], [1.430, 60.24, 2.7], [1.907, 63.67, 3.4]],
  // Spring
  '사자': [[10.139, 11.97, 1.4, BLUE], [10.122, 16.76, 3.5], [10.333, 19.84, 2.2, GOLD], [10.278, 23.42, 3.4], [9.879, 26.01, 3.9], [9.764, 23.77, 3.0], [11.235, 20.52, 2.6], [11.237, 15.43, 3.3], [11.818, 14.57, 2.1]],
  '목동': [[14.261, 19.18, 0.0, WARM], [14.750, 27.07, 2.4], [15.258, 33.31, 3.5], [15.032, 40.39, 3.5], [14.535, 38.31, 3.0], [14.531, 30.37, 3.6], [13.911, 18.40, 2.7]],
  '처녀': [[13.420, -11.16, 1.0, BLUE], [13.166, -5.54, 4.4], [12.694, -1.45, 2.7], [12.927, 3.40, 3.4], [13.036, 10.96, 2.8], [13.578, -0.60, 3.4], [11.845, 1.76, 3.6]],
  // Summer
  '백조': [[20.690, 45.28, 1.3], [20.370, 40.26, 2.2], [19.938, 35.08, 3.9], [19.512, 27.96, 3.1, GOLD], [20.770, 33.97, 2.5], [19.750, 45.13, 2.9]],
  '거문고': [[18.616, 38.78, 0.0, BLUE], [18.746, 37.61, 4.3], [18.835, 33.36, 3.5], [18.982, 32.69, 3.2], [18.908, 36.90, 4.3]],
  '독수리': [[19.846, 8.87, 0.8], [19.771, 10.61, 2.7, WARM], [19.922, 6.41, 3.7], [19.425, 3.11, 3.4], [19.090, 13.86, 3.0], [19.104, -4.88, 3.4], [20.188, -0.82, 3.2]],
  '전갈': [[16.091, -19.81, 2.6], [16.006, -22.62, 2.3], [15.981, -26.11, 2.9], [16.353, -25.59, 2.9], [16.490, -26.43, 1.0, WARM], [16.598, -28.22, 2.8], [16.836, -34.29, 2.3], [16.864, -38.05, 3.0], [17.203, -43.24, 3.3], [17.622, -43.00, 1.9], [17.793, -40.13, 3.0], [17.708, -39.03, 2.4], [17.560, -37.10, 1.6, BLUE]],
  // Autumn
  '페가수스': [[0.140, 29.09, 2.1, BLUE], [23.063, 28.08, 2.4, WARM], [23.079, 15.21, 2.5], [0.221, 15.18, 2.8], [22.691, 10.83, 3.4], [22.170, 6.20, 3.5], [21.736, 9.88, 2.4, GOLD], [22.717, 30.22, 2.9]],
  '안드로메다': [[0.655, 30.86, 3.3], [1.162, 35.62, 2.1, WARM], [2.065, 42.33, 2.1, GOLD]],
  '페르세우스': [[3.405, 49.86, 1.8], [3.080, 53.51, 2.9], [3.136, 40.96, 2.1], [3.715, 47.79, 3.0], [3.964, 40.01, 2.9], [3.902, 31.88, 2.9]],
  // Winter
  '오리온': [[5.919, 7.41, 0.5, WARM], [5.242, -8.20, 0.1, BLUE], [5.419, 6.35, 1.6, BLUE], [5.533, -0.30, 2.2], [5.604, -1.20, 1.7], [5.679, -1.94, 1.8], [5.796, -9.67, 2.1], [5.585, 9.93, 3.4]],
  '황소': [[4.599, 16.51, 0.9, WARM], [4.478, 15.87, 3.4], [4.330, 15.63, 3.6], [4.382, 17.54, 3.8], [4.477, 19.18, 3.5], [5.438, 28.61, 1.7, BLUE], [5.627, 21.14, 3.0], [3.791, 24.11, 2.9, BLUE], [3.819, 24.05, 3.6, BLUE], [3.747, 24.11, 3.7, BLUE], [3.763, 24.37, 3.9, BLUE]],
  '쌍둥이': [[7.577, 31.89, 1.6], [7.755, 28.03, 1.1, WARM], [6.629, 16.40, 1.9], [6.732, 25.13, 3.0], [6.383, 22.51, 2.9, WARM], [7.335, 21.98, 3.5], [7.068, 20.57, 3.9]],
  '마차부': [[5.278, 46.00, 0.1, GOLD], [5.992, 44.95, 1.9], [5.995, 37.21, 2.6], [4.950, 33.17, 2.7, WARM], [5.108, 41.23, 3.2]],
  '큰개': [[6.752, -16.72, -1.4, BLUE], [6.378, -17.96, 2.0], [7.140, -26.39, 1.8], [6.977, -28.97, 1.5], [7.402, -29.30, 2.4]],
});
// Bright stars between them, so that the pictures do not stand alone.
const OTHERS = [[7.655, 5.22, 0.4], [7.453, 8.29, 2.9], [2.120, 23.46, 2.0, WARM], [1.911, 20.81, 2.6], [15.578, 26.71, 2.2], [17.943, 51.49, 2.2, WARM], [17.507, 52.30, 2.8],
  [21.310, 62.59, 2.4], [22.961, -29.62, 1.2], [0.726, -17.99, 2.0], [3.038, 4.09, 2.5, WARM], [9.460, -8.66, 2.0, WARM], [17.582, 12.56, 2.1], [16.504, 21.49, 2.8], [15.738, 6.43, 2.6], [18.403, -34.38, 1.8], [18.921, -26.30, 2.0], [12.934, 38.32, 2.9]];

/**
 * Whose sky is shown: the visitor's own, where Polaris stands high enough to lead the way.
 * In the far south she never rises, and in the far north nothing sets; there it is Seoul's.
 */
export const skyPlace = (place) => place?.lat >= 15 && place.lat <= 65 && Number.isFinite(place.lon) ? place : SEOUL;

/** A place's sidereal time in hours: the right ascension now due south. */
export function siderealTime(timestamp, { lon } = SEOUL) {
  const days = timestamp / DAY + 2440587.5 - 2451545;
  return THREE.MathUtils.euclideanModulo(18.697374558 + 24.06570982441908 * days + lon / 15, 24);
}

const MIDDLE_OF = Object.freeze({ spring: 3, summer: 6, autumn: 9, winter: 0 });
/**
 * The moment whose sky is shown. From six in the evening to six in the morning
 * it is the real one. By day it drifts back from dawn to dusk, so a visitor at
 * noon sees tonight's stars and not those hidden behind the sun. A season the
 * visitor chose shows the sky in the middle of it, at the same hour. `ahead` is how
 * many hours the clocks there are ahead of UTC.
 */
export function skyMoment(timestamp, chosenSeason = '', ahead = 9) {
  const local = timestamp + ahead * HOUR;
  let midnight = Math.round(local / DAY) * DAY, hours = (local - midnight) / HOUR;
  if (Math.abs(hours) > 6) hours = Math.sign(hours) * (12 - Math.abs(hours));
  if (Object.prototype.hasOwnProperty.call(MIDDLE_OF, chosenSeason)) midnight = Date.UTC(new Date(local).getUTCFullYear(), MIDDLE_OF[chosenSeason], 15);
  return midnight + (hours - ahead) * HOUR;
}

/** Turns the stars' own frame (right ascension 0, 6 h, pole) into a place's east, north and up. */
export function skyOver(sidereal, target = new THREE.Matrix3(), { lat } = SEOUL) {
  const l = sidereal * 15 * DEG, p = lat * DEG, cl = Math.cos(l), sl = Math.sin(l), cp = Math.cos(p), sp = Math.sin(p);
  return target.set(-sl, cl, 0, -sp * cl, -sp * sl, cp, cp * cl, cp * sl, sp);
}
export function starVector(hours, declination, target = new THREE.Vector3()) {
  const a = hours * 15 * DEG, d = declination * DEG;
  return target.set(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d));
}

// The best known first, each with the height in degrees from which it is well seen.
const FAMOUS = [['오리온', 20], ['전갈', 12], ['사자', 40], ['백조', 40], ['페가수스', 40], ['목동', 30]];
/** The best known constellation well up at a moment; the Bear never sets. */
export function highestTonight(moment, place = SEOUL) {
  const turn = skyOver(siderealTime(moment, place), undefined, place), star = new THREE.Vector3();
  const height = (name) => CONSTELLATIONS[name].reduce((sum, [h, d]) => sum + starVector(h, d, star).applyMatrix3(turn).z, 0) / CONSTELLATIONS[name].length;
  return FAMOUS.find(([name, least]) => height(name) > Math.sin(least * DEG))?.[0] ?? '큰곰';
}

// A horizon is a great circle; a small planet covers only a small disc of
// the sky. This gathers the one around the other and keeps every shape: the
// zenith stays overhead, each bearing stays its own, and angles between stars
// are true. `gather` is what brings the pole to where Polaris shines.
export const gatherFor = (polarisFromBelow, { lat } = SEOUL) => Math.tan(Math.min(polarisFromBelow, 1.9) / 2) / Math.tan((90 + lat) / 2 * DEG);
export function gatherStar(star, gather) {   // east, north, up
  const x = star.x * gather / (1 - star.z), y = star.y * gather / (1 - star.z), q = x * x + y * y;
  return star.set(2 * x, 2 * y, q - 1).divideScalar(1 + q);
}

const DISTANCE = 250, FAINT = 5200, MILKY = 3600, HAZE = 1100;
const SHOWN_EVERY = 11;   // seconds from one constellation to the next

function starField(names) {
  let seed = 20431;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const position = [], look = [], color = [], kind = [];
  const tint = new THREE.Color(), v = new THREE.Vector3();
  // look: size, twinkle phase, rank among the crowd. kind: 0 star, 1 milky way, 2 its haze, 3+ a constellation.
  const add = (at, size, rank, light, hex, k) => {
    position.push(at.x, at.y, at.z);
    look.push(size, random() * Math.PI * 2, rank);
    tint.set(hex).multiplyScalar(light);
    color.push(tint.r, tint.g, tint.b);
    kind.push(k);
  };
  const bright = ([hours, declination, magnitude, hex = 0xffffff], k) =>
    add(starVector(hours, declination, v), THREE.MathUtils.clamp(19 - magnitude * 2.7, 6.5, 21), 0, THREE.MathUtils.clamp(1.12 - magnitude * 0.09, 0.72, 1.1), hex, k);
  names.forEach((name, i) => CONSTELLATIONS[name].forEach((star) => bright(star, 3 + i)));
  OTHERS.forEach((star) => bright(star, 0));
  const tints = [0xffffff, 0xfff1d0, 0xcfe0ff, 0xffdcc8];
  for (let i = 0; i < FAINT; i++) {
    const z = random() * 2 - 1, a = random() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    add(v.set(r * Math.cos(a), r * Math.sin(a), z), 1.4 + random() * 1.3 + Math.pow(random(), 9) * 2.4, (i + 0.5) / FAINT,
      0.42 + 0.50 * random(), tints[Math.floor(random() * tints.length)], 0);
  }
  // The Milky Way along the galaxy's real plane, fuller towards its middle in Sagittarius.
  const pole = starVector(12.857, 27.13), heart = starVector(17.76, -28.94), side = pole.clone().cross(heart);
  const along = (spread) => {
    let a = random() * Math.PI * 2;
    if (random() < 0.35) a = (random() + random() - 1) * 1.3;
    const b = (random() + random() + random() - 1.5) * spread * (1 + 0.5 * Math.max(0, Math.cos(a)));
    return v.copy(heart).multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a)).multiplyScalar(Math.cos(b)).addScaledVector(pole, Math.sin(b));
  };
  for (let i = 0; i < MILKY; i++) add(along(0.24), 1.1 + random() * 1.0, (i + 0.5) / MILKY, 0.30 + 0.35 * random(), 0xc9d6ff, 1);
  for (let i = 0; i < HAZE; i++) add(along(0.20), 0.20 + random() * 0.16, 0, 0.012 + 0.010 * random(), i % 4 ? 0x9fb4f0 : 0xd9c2e6, 2);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('look', new THREE.Float32BufferAttribute(look, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 1));
  return geometry;
}

export function createConstellations(scene) {
  const names = Object.keys(CONSTELLATIONS);
  const uniforms = {
    turn: { value: new THREE.Matrix3() }, place: { value: new THREE.Matrix3() }, gather: { value: 0.1 },
    night: { value: 1 }, time: { value: 0 }, pixels: { value: 1 }, lens: { value: 1 }, perRadian: { value: 900 },
    shown: { value: -1 }, shine: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 look;
      attribute float kind;
      uniform mat3 turn, place;
      uniform float gather, night, time, pixels, lens, perRadian, shown, shine;
      varying vec4 vLight;
      varying float vSoft;
      void main(){
        // gatherStar() above, and how much smaller the sky is drawn here than life.
        vec3 star = turn * position;
        float open = max(1e-4, 1.0 - star.z);
        vec2 q = star.xy * gather / open;
        float qq = dot(q, q), scale = 2.0 * gather / (open * (1.0 + qq));
        vec3 at = place * (vec3(2.0 * q, qq - 1.0) / (1.0 + qq));
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + at * ${DISTANCE.toFixed(1)}, 1.0);

        bool haze = kind > 1.5 && kind < 2.5, milky = kind > 0.5 && kind < 1.5, real = look.z == 0.0 && !haze;
        // The crowd of faint stars stays equally dense on screen wherever the sky is gathered.
        float crowd = scale * scale / (lens * lens) * (milky ? 1.8 : 1.1);
        float seen = haze || real ? 1.0 : smoothstep(0.0, 0.05, crowd - look.z);
        // By day only the brighter ones are left.
        seen *= real ? mix(0.62, 1.0, night) : milky || haze ? mix(0.10, 1.0, night) : mix(0.32, 1.0, night);
        float lit = abs(kind - shown) < 0.5 ? shine : 0.0;
        vec3 light = mix(color, vec3(1.0, 0.90, 0.68), lit * 0.55) * (1.0 + lit * 0.5);
        // Where the sky is drawn large its haze thins out, so it never breaks into single clouds.
        if (haze) seen *= 1.0 - smoothstep(0.30, 0.95, scale / lens);
        vLight = vec4(light * (haze ? 1.0 : 0.86 + 0.14 * sin(time * 1.0 + look.y)), seen);
        vSoft = haze ? 1.0 : 0.0;
        gl_PointSize = haze ? look.x * scale * perRadian * pixels : look.x * (1.0 + lit * 0.75) * pixels;
      }
    `,
    fragmentShader: `
      varying vec4 vLight;
      varying float vSoft;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float point = min(1.0, 1.5 * exp(-d * d * 13.0)) + 0.26 * exp(-d * 3.2) * smoothstep(1.0, 0.6, d);
        float cloud = pow(max(0.0, 1.0 - d * d), 2.0);
        gl_FragColor = vec4(vLight.rgb, vLight.a * mix(point, cloud, vSoft));
      }
    `,
  });
  const points = new THREE.Points(starField(names), material);
  points.name = 'stars';
  points.frustumCulled = false;
  scene.add(points);

  const up = new THREE.Vector3(), north = new THREE.Vector3(0, 0, -1), east = new THREE.Vector3(), spot = new THREE.Vector3();
  let sidereal = null, elapsed = 0, turnAt = 2.5, showing = -1;

  /** Where a star of the list stands in the world, seen from the camera. */
  function direction([hours, declination], target = new THREE.Vector3()) {
    return gatherStar(starVector(hours, declination, target).applyMatrix3(uniforms.turn.value), uniforms.gather.value).applyMatrix3(uniforms.place.value);
  }

  // The next constellation that stands whole on this screen, clear of the planet.
  function choose(camera, horizon) {
    for (let step = 1; step <= names.length; step++) {
      const k = (showing + step + names.length) % names.length, stars = CONSTELLATIONS[names[k]];
      const inView = stars.filter((star) => {
        direction(star, spot);
        if (-spot.dot(up) > horizon) return false;
        spot.multiplyScalar(DISTANCE).add(camera.position).project(camera);
        return spot.z < 1 && Math.abs(spot.x) < 0.94 && Math.abs(spot.y) < 0.92;
      }).length;
      if (inView >= stars.length * 0.8) return k;
    }
    return -1;
  }

  /** `lens` is 1 through the walking lens; `night` runs from 0 at noon to 1. */
  function update({ camera, polaris, lens, night, time, pixels, moment, place = SEOUL, dt, planet, calm }) {
    const target = siderealTime(moment, place);
    if (sidereal === null || calm) sidereal = target;
    // Choosing another season wheels the whole sky around Polaris.
    const apart = THREE.MathUtils.euclideanModulo(target - sidereal + 12, 24) - 12;
    sidereal += apart * (1 - Math.exp(-dt * 1.4));
    skyOver(sidereal, uniforms.turn.value, place);

    const away = camera.position.length();
    up.copy(camera.position).divideScalar(away);
    spot.copy(polaris.direction).addScaledVector(up, -polaris.direction.dot(up));
    if (spot.lengthSq() > 1e-6) north.copy(spot).normalize();
    east.crossVectors(north, up);
    uniforms.place.value.set(east.x, north.x, up.x, east.y, north.y, up.y, east.z, north.z, up.z);
    uniforms.gather.value = gatherFor(Math.acos(THREE.MathUtils.clamp(-polaris.direction.dot(up), -1, 1)), place);
    uniforms.night.value = night;
    uniforms.time.value = time;
    uniforms.pixels.value = pixels;
    uniforms.lens.value = lens;
    uniforms.perRadian.value = innerHeight / 2 / Math.tan(camera.fov / 2 * DEG);

    // One constellation at a time, only once it is dark.
    elapsed += dt;
    if (elapsed > turnAt) {
      showing = choose(camera, Math.sqrt(Math.max(0, 1 - (planet * 1.04 / away) ** 2)));
      turnAt = elapsed + (showing < 0 ? 2 : SHOWN_EVERY);
    }
    const left = turnAt - elapsed, since = SHOWN_EVERY - left;
    uniforms.shown.value = showing < 0 ? -1 : 3 + showing;
    uniforms.shine.value = showing < 0 || calm ? 0
      : THREE.MathUtils.smoothstep(since, 0, 2.8) * THREE.MathUtils.smoothstep(left, 1.2, 4.2) * THREE.MathUtils.smoothstep(night, 0.45, 0.8);
  }
  return {
    update, direction,
    state: () => ({ sidereal, showing: names[showing] ?? null, shine: uniforms.shine.value }),
  };
}
