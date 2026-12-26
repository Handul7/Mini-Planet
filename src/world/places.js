// Shared places and the things that stand in them, all from the paper model pack.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { makePaperModel, foldedPaper, litPaper } from './paper-models.js?v=162';

const phase = () => Math.random() * Math.PI * 2;
/** A model as it is; `tint` colours its one paintable part. */
export function makePlace(name, tint = null) {
  return makePaperModel(name, tint === null ? {} : { slots: { tint: foldedPaper({ color: tint }) } });
}
/** The compass in the middle of a crossing, stretched to the size of its yard. */
export function makePlaza(rx, rz) {
  const plaza = makePlace('plaza');
  plaza.scale.set(rx, 1, rz);
  return plaza;
}
export function makeShelter(name) {
  const shelter = makePlace(name);
  shelter.userData.doorOffset = new THREE.Vector3(0, 0, 1.03);
  return shelter;
}
export function makeWindLookout() {
  const lookout = makePlace('wind-lookout');
  lookout.userData.spinner = lookout.userData.joints.sails;
  return lookout;
}

/** Anything that floats: the root stays on the sea while the inner body rocks. */
export function makeFloating(name, { kind = 'boat', tint = null, wake = false } = {}) {
  const root = new THREE.Group(), floatBody = makePlace(name, tint);
  root.add(floatBody);
  root.userData = { floatBody, pennant: floatBody.userData.joints.pennant ?? null, motionKind: kind, motionPhase: phase() };
  if (wake) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
      -0.34, 0.03, -0.80, -0.10, 0.03, -1.92, -0.50, 0.03, -1.72, 0.34, 0.03, -0.80, 0.50, 0.03, -1.72, 0.10, 0.03, -1.92]), 3));
    geometry.computeVertexNormals();
    root.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: 0xeaf8f3, transparent: true, opacity: 0.76, side: THREE.DoubleSide })));
  }
  return root;
}

// The broken tuning fork of the old world, joined with gold: what once shook
// the world apart now keeps the six in time. The stone and the fork are a model;
// the light between the tines and the six lamps on the rim show the team's real state.
export function makeBeacon(agents) {
  const root = new THREE.Group();
  root.add(makePlace('beacon'));
  const coreMaterial = litPaper({ color: 0x8bd8d2, emissive: 0x5fa3a0, emissiveIntensity: 0.72, vertexColors: false });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), coreMaterial);
  core.position.y = 1.66;
  core.castShadow = true;
  const rippleMaterial = new THREE.MeshBasicMaterial({ color: 0xb8efea, transparent: true, opacity: 0.74, depthWrite: false });
  const ripple = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.014, 4, 30), rippleMaterial);
  ripple.position.y = 0.29;
  ripple.rotation.x = Math.PI / 2;
  const orbitPivot = new THREE.Group(), orbit = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.013, 4, 24), rippleMaterial.clone());
  orbitPivot.position.y = core.position.y;
  orbit.rotation.y = Math.PI / 2;
  orbitPivot.add(orbit);
  root.add(core, ripple, orbitPivot);

  const nodes = agents.slice(0, 6).map(({ key, color }, i) => {
    const angle = i / 6 * Math.PI * 2, material = litPaper({ color, emissive: color, emissiveIntensity: 0.45, vertexColors: false });
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.012, 0.36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.38 }));
    spoke.position.set(Math.cos(angle) * 0.36, 0.292, Math.sin(angle) * 0.36);
    spoke.rotation.y = -angle + Math.PI / 2;
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), material);
    mesh.position.set(Math.cos(angle) * 0.69, 0.45, Math.sin(angle) * 0.69);
    mesh.castShadow = true;
    root.add(spoke, mesh);
    return { key, color, mesh, material, spoke: spoke.material, baseY: 0.45 };
  });
  root.userData = {
    opsBeacon: { core, coreMaterial, horizontalRing: ripple, orbitPivot, ringMaterials: [rippleMaterial, orbit.material], nodes },
    motionPhase: phase(), colliderRadius: 0.13,
  };
  return root;
}
