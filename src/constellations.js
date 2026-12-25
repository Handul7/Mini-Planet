// A few well-known constellations, drawn from the real places of their stars.
//
// The Big Dipper and Cassiopeia stand on either side of Polaris, as they do in
// the sky, and travel with her: the two stars at the end of the Dipper's bowl
// point to Polaris, and Polaris to the rose. The other six keep their real
// place around the planet's axis and come into view as the visitor walks.
import * as THREE from '../vendor/three/build/three.module.min.js';

const DEG = Math.PI / 180;
const chain = (...stars) => stars.slice(1).map((star, i) => [stars[i], star]);

// Stars are [right ascension in hours, declination in degrees, magnitude, tint].
const WARM = 0xffc09a, BLUE = 0xc4d8ff;
export const NORTHERN = Object.freeze([
  { name: '북두칠성', label: [12.55, 62.5],
    stars: [[11.062, 61.75, 1.8, WARM], [11.031, 56.38, 2.4], [11.897, 53.69, 2.4], [12.257, 57.03, 3.3], [12.900, 55.96, 1.8], [13.399, 54.93, 2.2], [13.792, 49.31, 1.9, BLUE]],
    lines: [...chain(0, 1, 2, 3, 0), ...chain(3, 4, 5, 6)] },
  { name: '카시오페이아', label: [1.55, 55.5],
    stars: [[0.153, 59.15, 2.3], [0.675, 56.54, 2.2, WARM], [0.945, 60.72, 2.2, BLUE], [1.430, 60.24, 2.7], [1.907, 63.67, 3.4]],
    lines: chain(0, 1, 2, 3, 4) },
]);
// `size` draws a constellation smaller or larger than life around its middle.
export const AROUND = Object.freeze([
  { name: '오리온', size: 0.75,
    stars: [[5.919, 7.41, 0.5, WARM], [5.242, -8.20, 0.1, BLUE], [5.419, 6.35, 1.6, BLUE], [5.533, -0.30, 2.2], [5.604, -1.20, 1.7], [5.679, -1.94, 1.8], [5.796, -9.67, 2.1], [5.585, 9.93, 3.4]],
    lines: [...chain(0, 7, 2, 3, 4, 5, 0), ...chain(3, 1, 6, 5)] },
  { name: '사자', size: 0.65,
    stars: [[10.139, 11.97, 1.4, BLUE], [10.122, 16.76, 3.5], [10.333, 19.84, 2.2, WARM], [10.278, 23.42, 3.4], [9.879, 26.01, 3.9], [9.764, 23.77, 3.0], [11.235, 20.52, 2.6], [11.237, 15.43, 3.3], [11.818, 14.57, 2.1]],
    lines: [...chain(0, 1, 2, 3, 4, 5), ...chain(2, 6, 8, 7, 0), ...chain(6, 7)] },
  { name: '남십자', size: 1.3,
    stars: [[12.443, -63.10, 0.8, BLUE], [12.795, -59.69, 1.3, BLUE], [12.519, -57.11, 1.6, WARM], [12.252, -58.75, 2.8]],
    lines: [[0, 2], [1, 3]] },
  { name: '전갈', size: 0.65,
    stars: [[16.091, -19.81, 2.6], [16.006, -22.62, 2.3], [15.981, -26.11, 2.9], [16.353, -25.59, 2.9], [16.490, -26.43, 1.0, WARM], [16.598, -28.22, 2.8], [16.836, -34.29, 2.3], [16.864, -38.05, 3.0], [16.910, -42.36, 3.6], [17.203, -43.24, 3.3], [17.622, -43.00, 1.9], [17.793, -40.13, 3.0], [17.708, -39.03, 2.4], [17.560, -37.10, 1.6, BLUE]],
    lines: [...chain(0, 1, 2), ...chain(1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13)] },
  { name: '백조', size: 0.7,
    stars: [[20.690, 45.28, 1.3], [20.370, 40.26, 2.2], [19.938, 35.08, 3.9], [19.512, 27.96, 3.1, WARM], [20.770, 33.97, 2.5], [19.750, 45.13, 2.9]],
    lines: [...chain(0, 1, 2, 3), ...chain(5, 1, 4)] },
  { name: '페가수스', size: 0.6,
    stars: [[0.140, 29.09, 2.1, BLUE], [23.063, 28.08, 2.4, WARM], [23.079, 15.21, 2.5], [0.221, 15.18, 2.8], [22.691, 10.83, 3.4], [22.170, 6.20, 3.5], [21.736, 9.88, 2.4, WARM], [22.717, 30.22, 2.9]],
    lines: [...chain(0, 1, 2, 3, 0), ...chain(2, 4, 5, 6), ...chain(1, 7)] },
]);

/** Unit direction of a place in the sky, its pole on the planet's axis. */
export function skyDirection(hours, declination) {
  const a = hours * 15 * DEG, d = declination * DEG;
  return new THREE.Vector3(Math.cos(d) * Math.sin(a), Math.sin(d), Math.cos(d) * Math.cos(a));
}

// Turned so the Dipper stands to the left of Polaris and Cassiopeia to the right.
const HOUR_ABOVE = 19.0;
/** Degrees to the right of and above Polaris, facing north: hours run clockwise. */
export function besidePolaris(hours, declination) {
  const a = (hours - HOUR_ABOVE) * 15 * DEG, r = 90 - declination;
  return new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, 0);
}

const DISTANCE = 245;
const NORTHERN_SCALE = 0.52;          // of life size through the walking lens
const middle = (stars) => stars.reduce((sum, [h, d]) => sum.add(skyDirection(h, d)), new THREE.Vector3()).normalize();

function around({ stars, size }) {
  const center = middle(stars);
  const at = ([h, d]) => {
    const star = skyDirection(h, d), angle = star.angleTo(center);
    const aside = star.addScaledVector(center, -star.dot(center)).normalize();
    return aside.multiplyScalar(Math.sin(angle * size)).addScaledVector(center, Math.cos(angle * size)).multiplyScalar(DISTANCE);
  };
  const places = stars.map(at), low = places.reduce((a, b) => (b.y < a.y ? b : a));
  return { center, places, label: center.clone().multiplyScalar(DISTANCE).setY(low.y - 9) };
}

/** Points, lines and names of a set of constellations, in three draws. */
function draw(set, layout, uniforms) {
  const shared = { transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending };
  const fade = `uniform float fade[${set.length}]; attribute float which; float seen(){ return fade[int(which + 0.5)]; }`;
  const attribute = (geometry, name, values, n) => geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, n));
  const star = { position: [], look: [], color: [], which: [] }, line = { position: [], which: [] };
  const name = { position: [], corner: [], uv: [], which: [], index: [] }, tint = new THREE.Color();
  set.forEach((one, k) => {
    const { places, label } = layout[k];
    one.stars.forEach(([hours, , magnitude, color = 0xffffff], i) => {
      star.position.push(...places[i]);
      star.look.push(THREE.MathUtils.clamp(19 - magnitude * 2.3, 9.5, 17), hours * 7.3 + i);   // pixels, twinkle phase
      star.color.push(...tint.set(color));
      star.which.push(k);
    });
    for (const [a, b] of one.lines) {   // each line stops short of its stars
      for (const [from, to] of [[a, b], [b, a]]) line.position.push(...places[from].clone().lerp(places[to], 0.13));
      line.which.push(k, k);
    }
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      name.position.push(...label);
      name.corner.push(x, y);
      name.uv.push((x + 1) / 2, 1 - (k + (1 - y) / 2) / set.length);
      name.which.push(k);
    }
    name.index.push(...[0, 1, 2, 0, 2, 3].map((i) => k * 4 + i));
  });

  const points = new THREE.BufferGeometry();
  attribute(points, 'position', star.position, 3);
  attribute(points, 'look', star.look, 2);
  attribute(points, 'color', star.color, 3);
  attribute(points, 'which', star.which, 1);
  const segments = new THREE.BufferGeometry();
  attribute(segments, 'position', line.position, 3);
  attribute(segments, 'which', line.which, 1);
  const cards = new THREE.BufferGeometry();
  attribute(cards, 'position', name.position, 3);
  attribute(cards, 'corner', name.corner, 2);
  attribute(cards, 'uv', name.uv, 2);
  attribute(cards, 'which', name.which, 1);
  cards.setIndex(name.index);

  const group = new THREE.Group();
  const meshes = [
    new THREE.LineSegments(segments, new THREE.ShaderMaterial({ ...shared, uniforms,
      vertexShader: `${fade} varying float vSeen;
        void main(){ vSeen = seen(); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float glow; varying float vSeen;
        void main(){ gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * glow, 0.30 * vSeen); }` })),
    new THREE.Points(points, new THREE.ShaderMaterial({ ...shared, uniforms, vertexColors: true,
      vertexShader: `${fade} attribute vec2 look; uniform float time, pixels; varying vec4 vLight;
        void main(){
          vLight = vec4(color * (0.88 + 0.12 * sin(time * 1.1 + look.y)), seen());
          gl_PointSize = look.x * pixels;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `uniform float glow; varying vec4 vLight;
        void main(){
          float d = length(gl_PointCoord - 0.5) * 2.0;
          gl_FragColor = vec4(vLight.rgb * glow, vLight.a * (smoothstep(0.48, 0.18, d) + 0.32 * exp(-d * 3.0) * smoothstep(1.0, 0.7, d)));
        }` })),
    new THREE.Mesh(cards, new THREE.ShaderMaterial({ ...shared, uniforms: { ...uniforms, words: { value: nameSheet(set) } },
      vertexShader: `${fade} attribute vec2 corner; uniform float names; uniform vec2 screen; varying vec2 vUv; varying float vSeen;
        void main(){
          vUv = uv; vSeen = seen() * names;
          vec4 at = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          at.xy += corner * vec2(128.0, 24.0) / screen * at.w;   // 128 x 24 pixels, whatever the lens
          gl_Position = vSeen > 0.01 ? at : vec4(2.0, 2.0, 2.0, 1.0);
        }`,
      fragmentShader: `uniform sampler2D words; uniform float glow; varying vec2 vUv; varying float vSeen;
        void main(){ gl_FragColor = vec4(vec3(0.80, 0.87, 1.0) * glow, texture2D(words, vUv).a * vSeen * 0.72); }` })),
  ];
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    group.add(mesh);
  }
  return { group, names: meshes[2] };
}

function nameSheet(set) {
  const canvas = document.createElement('canvas'), row = 48;
  canvas.width = 256;
  canvas.height = row * set.length;
  const context = canvas.getContext('2d');
  context.font = '600 24px Nunito, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#fff';
  set.forEach(({ name }, k) => context.fillText(name, 128, row * (k + 0.5)));
  return new THREE.CanvasTexture(canvas);
}

export function createConstellations(scene) {
  const common = { glow: { value: 1 }, time: { value: 0 }, pixels: { value: 1 }, names: { value: 0 }, screen: { value: new THREE.Vector2(1, 1) } };
  const northFade = { value: NORTHERN.map(() => 1) }, fades = { value: AROUND.map(() => 1) };
  const places = AROUND.map(around);
  const north = draw(NORTHERN, NORTHERN.map(({ stars, label }) => ({
    places: stars.map(([h, d]) => besidePolaris(h, d)), label: besidePolaris(...label) })), { ...common, fade: northFade });
  const sky = draw(AROUND, places, { ...common, fade: fades });
  north.group.name = 'constellations-north';
  sky.group.name = 'constellations';
  scene.add(north.group, sky.group);

  /** `lens` is 1 through the walking lens; `names` shows what each one is called. */
  function update({ camera, polaris, lens, glow, time, pixels, names }) {
    common.glow.value = glow;
    common.time.value = time;
    common.pixels.value = pixels;
    common.names.value = names;
    common.screen.value.set(innerWidth, innerHeight);
    // Beside Polaris, the same size on screen through either lens, and inside a narrow phone screen.
    const scale = NORTHERN_SCALE * lens * Math.min(1, camera.aspect / 0.95);
    north.group.position.copy(camera.position).addScaledVector(polaris.direction, DISTANCE);
    north.group.quaternion.copy(camera.quaternion);
    north.group.scale.setScalar(DISTANCE * DEG * scale);
    northFade.value.fill(Math.min(1, polaris.strength));
    // One picture at a time: the others give way where these two stand.
    sky.group.position.copy(camera.position);
    const near = 42 * scale * DEG;
    places.forEach(({ center }, k) => {
      fades.value[k] = THREE.MathUtils.smoothstep(center.angleTo(polaris.direction), near, near + 16 * DEG);
    });
  }
  return { update, fades: () => [...fades.value] };
}
