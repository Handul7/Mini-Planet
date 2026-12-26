// Draws the app icon and the guide's small portrait from the planet's own paper models.
//   art/icon.html?shot=planet            the app icon: a small world, her rose, Polaris above
//   art/icon.html?shot=mark              the same without house and trees, for a browser tab
//   art/icon.html?shot=guide             the guide's face for the first page
//   &size=1024                           pixels along the longer side
import * as THREE from '../vendor/three/build/three.module.min.js';
import { loadPaperModels, makePaperModel, foldedPaper, litPaper } from '../src/world/paper-models.js';
import { makePaperRose } from '../src/world/paper-assets.js';
import { makePerson } from '../src/world/people.js';

const query = new URLSearchParams(location.search), shot = query.get('shot') || 'planet', size = Number(query.get('size') || 1024);
await loadPaperModels();
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(18, 1, 0.1, 100);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true; renderer.setPixelRatio(1); document.body.append(renderer.domElement);
const sun = new THREE.DirectionalLight(0xfffbf2, 1.5);
sun.position.set(-3, 4.5, 5); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4 });
scene.add(sun, new THREE.HemisphereLight(0xeaf7ff, 0x7f95a8, 1.0));

/** A flat backdrop painted on a canvas, so tone mapping leaves its colours alone. */
function backdrop(width, height, paint) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  paint(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  scene.background = texture;
}

/** The ink line round a model: its own shape, a little larger, seen from inside. */
function inkRound(geometry, width) {
  const hull = geometry.clone(), at = hull.attributes.position, p = new THREE.Vector3();
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i); p.setLength(p.length() + width).toArray(at.array, i * 3); }
  return new THREE.Mesh(hull, new THREE.MeshBasicMaterial({ color: 0x2b2536, side: THREE.BackSide, toneMapped: false }));
}

const toward = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
const LIGHT = toward(-0.45, 0.72, 0.55);
/** Sea below, land laid over it like a second sheet, with the cream cut showing along the coast. */
function world(detail, lift) {
  const ball = new THREE.IcosahedronGeometry(1, detail).toNonIndexed().attributes.position;
  const seas = [[toward(0.66, -0.30, 0.70), 0.60], [toward(0.20, -0.72, 0.66), 0.34], [toward(-0.86, -0.50, 0.28), 0.46]];
  const chance = (v, salt) => { const h = Math.sin(v.x * 91.7 + v.y * 57.3 + v.z * 33.1 + salt) * 43758.5; return h - Math.floor(h) - 0.5; };
  const loose = 0.42 / (detail + 1), corners = [], position = [], color = [], coast = new Map();
  for (let i = 0; i < ball.count; i++) {   // the same corner moves the same way in every face that shares it
    const v = new THREE.Vector3().fromBufferAttribute(ball, i).normalize(), at = v.clone().multiplyScalar(500).round().divideScalar(500);
    corners.push(v.add(new THREE.Vector3(chance(at, 1), chance(at, 2), chance(at, 3)).multiplyScalar(loose)).normalize());
  }
  const put = (points, tint) => { for (const p of points) { position.push(p.x, p.y, p.z); color.push(tint.r, tint.g, tint.b); } };
  const key = (v) => v.toArray().map((n) => Math.round(n * 1000)).join();
  for (let i = 0; i < corners.length; i += 3) {
    const face = corners.slice(i, i + 3), mid = face[0].clone().add(face[1]).add(face[2]).normalize();
    const shore = Math.min(...seas.map(([centre, reach]) => mid.angleTo(centre) - reach)), land = shore > 0;
    const tint = new THREE.Color(land ? (shore < 0.12 ? 0xffe6ac : 0x8cc66c) : 0x43a9c8);
    tint.multiplyScalar((0.78 + 0.30 * Math.max(0, mid.dot(LIGHT))) * (1 + chance(mid, 9) * (land ? 0.16 : 0.12)));
    put(face.map((v) => v.clone().multiplyScalar(land ? 1 + lift : 1)), tint);
    for (let k = 0; k < 3; k++) {
      const from = face[k], to = face[(k + 1) % 3], edge = [key(from), key(to)].sort().join('|');
      if (coast.has(edge)) { if (coast.get(edge).land !== land) coast.get(edge).cut = true; } else coast.set(edge, { from, to, land });
    }
  }
  const card = new THREE.Color(0xf6eeda);
  for (const { from, to, land, cut } of coast.values()) if (cut) {
    const [p, q] = land ? [from, to] : [to, from], [P, Q] = [p, q].map((v) => v.clone().multiplyScalar(1 + lift));
    put([p, q, Q, p, Q, P], card);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, foldedPaper()); mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh, inkRound(geometry, lift * 0.75));
}
function stand(model, x, y, z, scale, turn = 0) {
  const up = toward(x, y, z);
  model.scale.setScalar(scale); model.position.copy(up).multiplyScalar(0.985);
  model.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn));
  scene.add(model); return model;
}

function drawPlanet(simple) {
  // Star positions and sizes are parts of the picture's side; Polaris stands on the planet's axis.
  const polaris = simple ? [0.81, 0.20, 0.14] : [0.5, 0.160, 0.064];
  backdrop(size, size, (pen, w) => {
    const sky = pen.createRadialGradient(w * 0.5, w * 0.56, w * 0.10, w * 0.5, w * 0.50, w * 0.78);
    sky.addColorStop(0, '#3c5c9c'); sky.addColorStop(0.45, '#22366f'); sky.addColorStop(1, '#0d1536');
    pen.fillStyle = sky; pen.fillRect(0, 0, w, w);
    const spark = (x, y, r, waist, fill) => {
      pen.fillStyle = fill; pen.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, d = (i % 2 ? waist : 1) * r * w; pen.lineTo(x * w + Math.cos(a) * d, y * w + Math.sin(a) * d); }
      pen.fill();
    };
    if (!simple) for (const [x, y, r] of [[0.16, 0.30, 0.012], [0.25, 0.14, 0.009], [0.80, 0.20, 0.013], [0.90, 0.42, 0.009], [0.09, 0.56, 0.009], [0.86, 0.78, 0.010], [0.13, 0.82, 0.011], [0.69, 0.09, 0.007]]) spark(x, y, r, 0.38, '#f6eeda');
    const [x, y, r] = polaris, halo = pen.createRadialGradient(x * w, y * w, 0, x * w, y * w, r * 2.1 * w);
    halo.addColorStop(0, 'rgba(255,240,190,.75)'); halo.addColorStop(0.35, 'rgba(255,240,190,.22)'); halo.addColorStop(1, 'rgba(255,240,190,0)');
    pen.fillStyle = halo; pen.fillRect(0, 0, w, w);
    spark(x, y, r, 0.27, '#fff3c4');
  });
  const lift = simple ? 0.06 : 0.036;
  world(simple ? 3 : 5, lift);
  const rose = makePaperRose((color) => foldedPaper({ color, vertexColors: false }), { petal: 0xee2a55, core: 0xb01240, leaf: 0x6fb873, stem: 0x4e8f56 });
  rose.traverse((part) => { if (part.isMesh) { part.castShadow = true; part.material.vertexColors = !!part.geometry.attributes.color; } });
  // Drawn small, she needs a stouter stem and a face turned to us.
  const { roseHead } = rose.userData, stem = rose.getObjectByName('rose-stem');
  stem.scale.set(simple ? 2.6 : 1.7, simple ? 0.62 : 0.72, simple ? 2.6 : 1.7); roseHead.position.y *= stem.scale.y;
  roseHead.scale.setScalar(simple ? 1.75 : 1.55); roseHead.rotation.x = 0.55;
  stand(rose, 0, 1, 0.12, simple ? 0.55 : 0.48, 0.5);
  if (!simple) {
    const lit = litPaper({ emissiveIntensity: 0.6 }), roof = foldedPaper({ color: 0xf0b45e });
    const house = makePaperModel('cottage', { slots: { glass: lit, roof, wall: foldedPaper({ color: 0xffefbf }) } });
    for (const mesh of house.userData.slots.snow ?? []) mesh.visible = false;
    stand(house, -0.56, 0.74, 0.44, 0.17, 0.35);
    for (const [name, x, y, z, scale] of [['pine', 0.54, 0.76, 0.24, 0.30], ['pine', 0.70, 0.60, 0.30, 0.24], ['round', 0.36, 0.78, 0.56, 0.20], ['bush', -0.22, 0.72, 0.72, 0.20]]) stand(makePaperModel(name), x, y, z, scale, x * 5);
  }
  frame(size, size, simple ? 0.35 : 0.57, simple ? 2.95 : 4.0, 11);
}

async function drawGuide() {
  renderer.toneMappingExposure = 1.4;
  const height = size, width = Math.round(size * 39 / 42);   // the shape of .guide-portrait
  backdrop(width, height, (pen, w, h) => { pen.fillStyle = '#a9cbd6'; pen.fillRect(0, 0, w, h); });
  const { agents, team } = await (await fetch('../config/agents.json')).json(), owner = agents.find(({ key }) => key === team?.orchestrator) ?? agents[0], guide = makePerson({ agent: owner, coat: parseInt(owner.color.slice(1), 16) });
  guide.rotation.y = 14 * Math.PI / 180; scene.add(guide);
  const box = new THREE.Box3().setFromObject(guide.userData.joints.head), y = (box.min.y + box.max.y) / 2 - 0.01;
  frame(width, height, y, 0.74, 6);
}

/** Looks at a height straight ahead; `view` is how many metres fit in the picture from top to bottom. */
function frame(width, height, look, view, away) {
  camera.position.set(0, look + away * 0.09, away); camera.lookAt(0, look, 0);
  camera.fov = 2 * Math.atan(view / 2 / away) * 180 / Math.PI;
  camera.aspect = width / height; camera.updateProjectionMatrix(); renderer.setSize(width, height);
}

if (shot === 'guide') await drawGuide(); else drawPlanet(shot === 'mark');
renderer.render(scene, camera);
document.documentElement.dataset.ready = 'yes';
