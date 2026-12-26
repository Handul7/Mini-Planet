// Every paper model side by side, for looking at new work before it goes to the planet.
//   art/review.html?show=rodi@0,rodi@90,jarvis   what stands in the row; @ is the turn in degrees
//   &rows=2 &gap=1.2 &height=1.8 &pitch=8        how it is framed
//   &night &snow &walk &gesture=wave   and visitor-boy or visitor-girl-pilot in the row
import * as THREE from '../vendor/three/build/three.module.min.js';
import { loadPaperModels, makePaperModel, foldedPaper, litPaper, paperModelNames } from '../src/world/paper-models.js?v=164';
import { makePerson, dressVisitor, animateWalk, animateGesture, GESTURES } from '../src/world/people.js?v=164';

const query = new URLSearchParams(location.search), night = query.has('night');
await loadPaperModels(new Uint8Array(await (await fetch(`../assets/paper/models.bin?${Date.now()}`)).arrayBuffer()));
const { agents } = await (await fetch('../config/agents.json')).json(), people = [];
const glow = litPaper({ emissiveIntensity: night ? 0.95 : 0.35 }), tint = foldedPaper({ color: 0xe8896b });
const scene = new THREE.Scene(); scene.background = new THREE.Color(night ? 0x141a30 : 0xdfe8e6);
scene.add(new THREE.HemisphereLight(night ? 0x8fa5d8 : 0xeaf7ff, night ? 0x2c3350 : 0x8aa29a, night ? 0.75 : 1.05));
const sun = new THREE.DirectionalLight(night ? 0xa9bdf0 : 0xfffbf2, night ? 0.55 : 1.35); sun.position.set(-3, 5, 5); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); scene.add(sun);
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true;
renderer.setPixelRatio(devicePixelRatio); document.body.append(renderer.domElement);
const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 40), new THREE.MeshToonMaterial({ color: night ? 0x3c5a55 : 0xa9cf9a }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const wanted = (query.get('show') || paperModelNames().join(',')).split(','), gap = Number(query.get('gap') || 1.2), rows = Number(query.get('rows') || 1), per = Math.ceil(wanted.length / rows);
wanted.forEach((entry, i) => {
  const [name, turn = 0] = entry.split('@'), agent = agents.find(({ key }) => key === name), [, figure, outfit] = name.match(/^visitor-(\w+)(?:-(\w+))?/) ?? [], person = agent || figure;
  const model = person ? makePerson({ agent, coat: 0xe8896b })
    : makePaperModel(name, { slots: { glass: glow, glow, tint, wall: foldedPaper({ color: 0xffefbf }), roof: tint } });
  if (figure) dressVisitor(model, figure, outfit);
  if (person) people.push(model);
  for (const mesh of model.userData.slots.snow ?? []) mesh.material.visible = query.has('snow');
  model.position.set((i % per - (Math.min(per, wanted.length) - 1) / 2) * gap, 0, -Math.floor(i / per) * gap * 1.3); model.rotation.y = Number(turn) * Math.PI / 180;
  scene.add(model);
});
const height = Number(query.get('height') || 1.8), look = Number(query.get('look') || 0.72), pitch = Number(query.get('pitch') || 8) * Math.PI / 180;
const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 400);
function frame() {
  const aspect = innerWidth / innerHeight, d = Math.max(height, (per * gap) / aspect) / 2 / Math.tan(10 * Math.PI / 180);
  camera.aspect = aspect; camera.position.set(0, look + Math.sin(pitch) * d, Math.cos(pitch) * d); camera.lookAt(0, look, 0); camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', frame); frame(); renderer.setAnimationLoop((time) => {
  for (const person of people) {
    const gesture = query.get('gesture');
    person.userData.body.position.set(0, 0, 0);
    animateWalk(person, query.has('walk') ? 1 : 0, time / 1000);
    if (gesture) person.position.y = animateGesture(person, gesture, query.has('at') ? Number(query.get('at')) : time / 1000 / GESTURES[gesture] % 1).lift;
  }
  renderer.render(scene, camera);
});
document.documentElement.dataset.ready = 'yes';
