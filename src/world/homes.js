// The homes. Each companion's home is one paper model with windows that show
// their status, a roof that gathers snow and one part that moves.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { makePaperModel, foldedPaper, litPaper } from './paper-models.js?v=164';
import { signatureForAgent } from '../agent-signatures.js?v=164';

const octagon = (x, z, cut) => [[-x + cut, z], [x - cut, z], [x, z - cut], [x, -z + cut], [x - cut, -z], [-x + cut, -z], [-x, -z + cut], [-x, z - cut]];
const oval = (rx, rz, n) => Array.from({ length: n }, (_, i) => [Math.sin(i / n * Math.PI * 2) * rx, Math.cos(i / n * Math.PI * 2) * rz]);
// Model units: `door` is the height of the opening, `label` the height of the name plate.
const COTTAGE = { door: 1.90, label: 4.3, ground: octagon(1.77, 1.59, 0.42), arrive: 2.15, flag: [1.35, 0, 2.05], solid: 0.27 };
const HOMES = {
  rodi: { ...COTTAGE, door: 1.98, label: 6.15 },
  jarvis: { ...COTTAGE, door: 2.05, label: 6.60 },
  yul: { ...COTTAGE, door: 1.92, label: 6.10 },
  ludwig: { ...COTTAGE, door: 1.98, label: 5.85 },
  anne: { ...COTTAGE, door: 1.88, label: 5.55 },
  argos: { ...COTTAGE, door: 1.70, label: 6.05, ground: oval(1.23, 1.23, 10), arrive: 1.28, flag: [1.15, 0, 1.15], solid: 0.17 },
  cottage: COTTAGE,
};

/** What moves on a home, and how. The clock shows the visitor's own time on all four faces. */
function movement(kind, root, glowMaterial) {
  const { sign, hour, minute } = root.userData.joints, hands = [];
  if (hour && minute) {
    const middle = -0.10;   // the tower stands a little behind the middle of the house
    for (let side = 0; side < 4; side++) {
      const face = new THREE.Group();
      face.position.z = middle;
      face.rotation.y = side * Math.PI / 2;
      hands.push([hour, minute].map((hand) => {
        const copy = side ? hand.clone() : hand;
        copy.position.set(hand.position.x, hand.position.y, side ? hand.position.z : hand.position.z - middle);
        face.add(copy);
        return copy;
      }));
      root.add(face);
    }
  }
  return { kind, pivot: sign ?? null, hands, glowMaterial, active: false, baseY: sign?.position.y ?? 0, phase: Math.random() * Math.PI * 2 };
}

export function moveSignature(signature, t, { wind = 0, now = new Date() } = {}) {
  const { kind, pivot, hands, baseY } = signature, activity = signature.active ? 1 : 0.42, time = t + signature.phase;
  if (kind === 'clock') {
    const minutes = now.getMinutes() + now.getSeconds() / 60;
    for (const [hour, minute] of hands) {
      hour.rotation.z = -((now.getHours() % 12) + minutes / 60) / 12 * Math.PI * 2;
      minute.rotation.z = -minutes / 60 * Math.PI * 2;
    }
  } else if (!pivot) return;
  else if (kind === 'pulse') pivot.scale.setScalar(1 + Math.sin(time * 1.9) * 0.10 * activity);
  else if (kind === 'scan') pivot.rotation.set(Math.sin(time * 0.52) * 0.30, time * (0.10 + activity * 0.22), 0);
  else if (kind === 'breathe') pivot.position.y = baseY + Math.sin(time * 1.1) * 0.05 * activity;
  else if (kind === 'turn') pivot.rotation.z = -time * (0.30 + activity * 0.20 + wind * 1.2);
  else if (kind === 'observe') pivot.scale.set(1 + Math.sin(time * 0.7) * 0.13 * activity, 1 + Math.sin(time * 0.7) * 0.13 * activity, 1);
}

/** The beam that sweeps the harbour at night, and by day while Argos works. */
function lightBeam() {
  const pivot = new THREE.Group(), cone = new THREE.CylinderGeometry(0.95, 0.07, 5.6, 20, 6, true), at = cone.attributes.position;
  // Added light: fading to black is fading out.
  cone.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: at.count * 3 }, (_, i) => (0.5 - at.getY(Math.floor(i / 3)) / 5.6) ** 1.4), 3));
  const beam = new THREE.Mesh(cone, new THREE.MeshBasicMaterial({
    color: 0xffdc72, vertexColors: true, transparent: true, opacity: 0.27, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  beam.rotation.x = Math.PI / 2;
  beam.position.z = 3.3;
  beam.raycast = () => {};   // light: nothing to tap, and it hides nothing
  pivot.position.y = 3.78;
  pivot.visible = false;
  pivot.add(beam);
  return pivot;
}

/** `agent` is the owner from config/agents.json; without one it is a plain cottage in the given colours. */
export function makeHome({ agent = null, tower = false, wall = 0xf7f5f0, roof = 0xe8896b, scale = 1 } = {}) {
  const spec = signatureForAgent(agent), name = spec?.model ?? (tower ? 'argos' : 'cottage'), shape = HOMES[name];
  const glass = litPaper({ emissive: 0xffe8ad, emissiveIntensity: 0.42 }), glow = litPaper({ emissiveIntensity: 0.44 });
  const root = makePaperModel(name === 'cottage' ? name : `home-${name}`, {
    slots: { glass, glow, ...(name === 'cottage' && { wall: foldedPaper({ color: wall }), roof: foldedPaper({ color: roof }) }) },
  });
  root.scale.setScalar(scale);
  Object.assign(root.userData, {
    windowMaterials: [glass],
    colliderRadius: shape.solid * scale,
    footprint: shape.ground,
    architectureProfile: spec?.id ?? name,
    scaleSpec: { doorHeight: shape.door * scale, doorHeightLocal: shape.door, footprintWidth: shape.ground.reduce((most, [x]) => Math.max(most, x * 2), 0) * scale, profile: spec?.id ?? name },
    homeLabelOffset: new THREE.Vector3(0, shape.label, 0.3),
    homeFlagOffset: new THREE.Vector3(...shape.flag),
    doorOffset: new THREE.Vector3(0, 0, shape.arrive),
    ownerKey: agent?.key ?? '',
  });
  if (spec) root.userData.signatureMotion = movement(spec.motion, root, glow);
  if (spec) root.userData.signatureSpec = spec;
  if (name === 'argos') root.add(root.userData.lighthouseBeam = lightBeam());
  return root;
}

const COURSES = [0x8b8781, 0xa39f98, 0xb8b2a6].map((hex) => new THREE.Color(hex));
/** Fill the gap between a flat floor and the round, uneven ground with courses of stone. */
export function settleFoundation(root, terrainRadius) {
  const ring = root.userData.footprint;
  root.updateMatrixWorld(true);
  const edge = [];
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length], steps = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.6));
    for (let step = 0; step < steps; step++) {
      const t = step / steps, top = new THREE.Vector3(ax + (bx - ax) * t, 0.20, az + (bz - az) * t);
      const dir = root.localToWorld(top.clone()).normalize(), foot = root.worldToLocal(dir.multiplyScalar(terrainRadius(dir) - 0.03));
      foot.y = Math.min(foot.y, top.y - 0.025);   // below the floor even where the ground rises
      edge.push([foot, top]);
    }
  });
  const positions = [], colors = [], corner = new THREE.Vector3();
  edge.forEach(([foot, top], i) => {
    const [nextFoot, nextTop] = edge[(i + 1) % edge.length];
    COURSES.forEach((shade, course) => {
      for (const [low, high, t] of [[foot, top, 0], [nextFoot, nextTop, 0], [nextFoot, nextTop, 1], [foot, top, 0], [nextFoot, nextTop, 1], [foot, top, 1]]) {
        positions.push(...corner.copy(low).lerp(high, (course + t) / COURSES.length).toArray());
        colors.push(...shade.toArray().map((value) => value * (0.94 + ((i + course) % 3) * 0.05)));
      }
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const old = root.userData.foundation;
  if (old) { old.geometry.dispose(); old.geometry = geometry; return old; }
  const skirt = new THREE.Mesh(geometry, foldedPaper({ side: THREE.DoubleSide }));
  skirt.name = 'foundation';
  skirt.castShadow = skirt.receiveShadow = true;
  root.add(skirt);
  return (root.userData.foundation = skirt);
}
