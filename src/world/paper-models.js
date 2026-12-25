// The planet's paper models. They are built by the scripts in art/ and packed
// into one small file; this module unpacks it and hands out copies.
//
// A model is a set of joints that can turn. A joint carries one mesh per slot:
// `paper` (coloured by its corners), or a slot that takes its own material, such
// as `glass`, `glow`, `snow` or the visitor's `coat`.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { applyPaperSurface } from '../paper-style.js?v=155';
import { onSurfaceChange } from '../seasonal-surfaces.js?v=155';

const FILE = '../../assets/paper/models.bin?v=155';
let models = null;

/** Read the packed models once, before anything is built. Tests pass the bytes themselves. */
export async function loadPaperModels(bytes = null) {
  if (models) return models;
  const packed = bytes ? new Response(bytes) : await fetch(new URL(FILE, import.meta.url));
  if (!packed.ok) throw new Error(`models.bin → HTTP ${packed.status}`);
  const data = 'DecompressionStream' in globalThis
    ? new Uint8Array(await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : (await import('./inflate.js?v=155')).gunzip(new Uint8Array(await packed.arrayBuffer()));
  const headLength = new DataView(data.buffer).getUint32(0, true);
  const table = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + headLength)));
  models = new Map(Object.entries(table).map(([name, { from, parts }]) => {
    let at = 4 + headLength + from;
    return [name, parts.map((part) => {
      const start = at;
      at += part.rows * 13 + part.corners * 3;   // three stepped axes, a colour and a role per row; a step per corner
      return { ...part, data: data.subarray(start, at), geometry: null };
    })];
  }));
  return models;
}

// Numbers are stored as steps from the one before, low bytes first, then high bytes, then the odd top bit.
function steps(data, at, count) {
  const out = new Int32Array(count);
  for (let i = 0, value = 0; i < count; i++) {
    const step = data[at + i] | (data[at + count + i] << 8) | (data[at + count * 2 + i] << 16);
    out[i] = value += (step & 1) ? -(step + 1) / 2 : step / 2;
  }
  return out;
}

function unpack(part) {
  if (part.geometry) return part.geometry;
  const { data, rows, corners, size } = part, geometry = new THREE.BufferGeometry();
  const position = new Float32Array(rows * 3), color = new Float32Array(rows * 3), role = new Float32Array(rows);
  for (let axis = 0; axis < 3; axis++) {
    const values = steps(data, axis * rows * 3, rows);
    for (let i = 0; i < rows; i++) position[i * 3 + axis] = values[i] / 32767 * size;
    for (let i = 0, value = 0, at = rows * (9 + axis); i < rows; i++) {
      value = (value + data[at + i]) & 255;
      color[i * 3 + axis] = (value / 255) ** 2;
    }
  }
  for (let i = 0; i < rows; i++) role[i] = data[rows * 12 + i];
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(steps(data, rows * 13, corners)), 1));
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('role', new THREE.BufferAttribute(role, 1));
  geometry.computeVertexNormals();
  geometry.userData.shared = true;   // every copy of the model draws this one
  geometry.userData.solid = part.solid;
  part.data = null;
  return (part.geometry = geometry);
}

const partsOf = (name) => {
  if (!models) throw new Error('Paper models are not loaded yet');
  const parts = models.get(name);
  if (!parts) throw new Error(`Unknown paper model: ${name}`);
  return parts;
};
export const paperModelNames = () => [...(models?.keys() ?? [])];
/** The shared geometry of one part, for instancing. Copy it before changing it. */
export const paperGeometry = (name, joint = null, slot = 'paper') =>
  unpack(partsOf(name).find((part) => part.slot === slot && (!joint || part.name === joint)));

// ---- Materials -------------------------------------------------------------
// Shade is already painted into the corners, so this ramp stays softer than the one for plain shapes.
const ramp = new THREE.DataTexture(new Uint8Array([158, 206, 255]), 3, 1, THREE.RedFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
const common = (material) => { material.userData.shared = true; return material; };   // never disposed with one of its users

export function foldedPaper(options = {}) {
  const material = applyPaperSurface(new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...options }));
  material.flatShading = true;   // three r160 honours this on toon materials but does not declare it
  return material;
}
/** Paper with a light behind it: windows, lanterns, crystals and stars glow in their own colour. */
export function litPaper(options = {}) {
  const material = foldedPaper({ emissive: 0xffffff, emissiveIntensity: 0.42, ...options });
  const surface = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    surface(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n#ifdef USE_COLOR\ntotalEmissiveRadiance *= vColor;\n#endif');
  };
  material.customProgramCacheKey = () => 'handul-paper-lit-v1';
  return material;
}
const paper = common(foldedPaper()), lamp = common(litPaper()), star = common(litPaper({ emissiveIntensity: 0.6 })), snow = common(foldedPaper());
const SLOTS = { glass: lamp, glow: star, snow };
onSurfaceChange((season, weather) => { snow.visible = season === 'winter' || weather === 'snow'; });
/** Lanterns and shared windows burn brighter as `day` falls from 1 to 0. */
export function lightLanterns(day) { lamp.emissiveIntensity = 0.95 - 0.60 * day; }

/** The ink line comes last in a geometry. It casts no shadow: it would only darken the paper it surrounds. */
export function castPaperShadow(mesh) {
  mesh.castShadow = true;
  mesh.onBeforeShadow = (renderer, object, camera, shadowCamera, geometry) => geometry.setDrawRange(0, geometry.userData.solid);
  mesh.onAfterShadow = (renderer, object, camera, shadowCamera, geometry) => geometry.setDrawRange(0, Infinity);
}

// ---- Models ----------------------------------------------------------------
/**
 * A copy of a model. `slots` gives a slot its own material; without one, lights
 * and snow use the shared materials. Joints are found through `userData.joints`.
 */
export function makePaperModel(name, { slots = {}, receiveShadow = true } = {}) {
  const root = new THREE.Group(), joints = {}, meshes = {};
  root.name = name;
  for (const part of partsOf(name)) {
    let joint = joints[part.name];
    if (!joint) {
      joint = joints[part.name] = new THREE.Group();
      joint.name = part.name;
      joint.position.fromArray(part.at);
      (joints[part.parent] ?? root).add(joint);
    }
    const mesh = new THREE.Mesh(unpack(part), slots[part.slot] ?? SLOTS[part.slot] ?? paper);
    mesh.name = `${part.name}:${part.slot}`;
    if (!['glass', 'glow'].includes(part.slot)) castPaperShadow(mesh);
    mesh.receiveShadow = receiveShadow && mesh.castShadow;
    joint.add(mesh);
    (meshes[part.slot] ??= []).push(mesh);
  }
  root.userData = { joints, slots: meshes, paperModel: true };
  return root;
}
