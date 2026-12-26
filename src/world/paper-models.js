// The planet's paper models. They are built by the scripts in art/ and packed
// into one small file; this module unpacks it and hands out copies.
//
// A model is a set of joints that can turn. A joint carries one mesh per slot:
// `paper` (coloured by its corners), or a slot that takes its own material, such
// as `glass`, `glow`, `snow` or the visitor's `coat`.
import * as THREE from '../../vendor/three/build/three.module.min.js';
import { applyPaperSurface } from '../paper-style.js?v=163';
import { onSurfaceChange } from '../seasonal-surfaces.js?v=163';

const FILE = '../../assets/paper/models.bin?v=163';
let models = null, pack = null;

/** Read the packed models once, before anything is built. Tests pass the bytes themselves. */
export async function loadPaperModels(bytes = null) {
  if (models) return models;
  const ask = () => fetch(new URL(FILE, import.meta.url));
  const early = globalThis.miniPlanetModels;   // boot.js asks for the file before this module has even arrived
  delete globalThis.miniPlanetModels;
  const packed = bytes ? new Response(bytes) : await (early ? early.catch(ask) : ask());
  if (!packed.ok) throw new Error(`models.bin → HTTP ${packed.status}`);
  const data = 'DecompressionStream' in globalThis
    ? new Uint8Array(await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
    : (await import('./inflate.js?v=163')).gunzip(new Uint8Array(await packed.arrayBuffer()));
  const headLength = new DataView(data.buffer, data.byteOffset).getUint32(0, true);
  pack = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + headLength)));
  models = new Map(Object.entries(pack.models).map(([name, { from, parts }]) => {
    let at = 4 + headLength + from;
    return [name, parts.map((part) => {
      const start = at;
      // places, colours, three places per triangle, a colour and a role per cut triangle, then the shade
      at += part.points * 9 + part.colors * 6 + (part.faces + part.hull) * 6 + part.faces * 3 + (part.spots ? part.spots + part.folded - part.rows : 0);
      return { ...part, model: name, data: data.subarray(start, at), geometry: null };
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

/**
 * The file keeps every place once, and every triangle as it was cut: three places, a colour and a role.
 * Two things are worked out here again, in whole numbers and in the order art/kit.py worked them out:
 * the corners (a place seen in one colour, role and facing, so that a fold stays sharp), and the smaller
 * triangles that give shade somewhere to sit. Of those the file keeps only the shade.
 */
function unpack(part) {
  if (part.geometry) return part.geometry;
  const { data, points, faces, hull, colors, ink, longest, size, spots, rows, folded, made } = part;
  const { steps: fine, deepest, shade } = pack;
  const px = steps(data, 0, points), py = steps(data, points * 3, points), pz = steps(data, points * 6, points);
  let at = points * 9;
  const palette = new Float32Array(colors * 3);
  for (let channel = 0; channel < 3; channel++, at += colors * 2) {
    for (let i = 0; i < colors; i++) palette[i * 3 + channel] = ((data[at + i] | (data[at + colors + i] << 8)) / 65535) ** 2;
  }
  const all = faces + hull, corners = all * 3, toneAt = at + corners * 2, roleAt = toneAt + faces * 2, spotAt = roleAt + faces;
  const x = new Int32Array(folded), y = new Int32Array(folded), z = new Int32Array(folded);
  const tone = new Uint16Array(folded), role = new Uint8Array(folded), dark = new Uint8Array(folded);
  const way = new Uint16Array(rows), next = new Int32Array(rows), first = new Int32Array(points).fill(-1), cut = new Uint16Array(corners);
  const place = [0, 0, 0];
  let count = 0, spot = 0, shadeBefore = 0, high = 0;
  for (let face = 0, corner = 0; face < all; face++) {
    for (let k = 0; k < 3; k++) {                   // a place is named by how far back it was first used; 0 is a new one
      const back = data[at + corner + k] | (data[at + corners + corner + k] << 8);
      place[k] = high - back;
      if (!back) high++;
    }
    let facing = 65535, colour = ink, kind = 0;     // the ink line shares nothing with the paper
    if (face < faces) {
      const [a, b, c] = place;
      const ux = px[b] - px[a], uy = py[b] - py[a], uz = pz[b] - pz[a], vx = px[c] - px[a], vy = py[c] - py[a], vz = pz[c] - pz[a];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, length = Math.sqrt(nx * nx + ny * ny + nz * nz);
      facing = length ? (Math.floor(nx / length * 10 + 0.5) + 10) * 441 + (Math.floor(ny / length * 10 + 0.5) + 10) * 21 + Math.floor(nz / length * 10 + 0.5) + 10 : 9261;
      colour = data[toneAt + face] | (data[toneAt + faces + face] << 8);
      kind = data[roleAt + face];
    }
    for (let k = 0; k < 3; k++, corner++) {
      const p = place[k];
      let row = first[p];
      while (row >= 0 && (tone[row] !== colour || role[row] !== kind || way[row] !== facing)) row = next[row];
      if (row < 0) {
        if (count === rows) throw new Error(`Paper model ${part.model} has more corners than it was packed with`);
        row = count++;
        if (spots && face < faces) {                // every colour of a spot wears the same shade
          let twin = first[p];
          while (twin >= 0 && way[twin] !== facing) twin = next[twin];
          dark[row] = twin >= 0 ? dark[twin] : (shadeBefore = (shadeBefore + data[spotAt + spot++]) & 255);
        }
        next[row] = first[p]; first[p] = row;
        tone[row] = colour; role[row] = kind; way[row] = facing;
        x[row] = px[p] * fine; y[row] = py[p] * fine; z[row] = pz[p] * fine;
      }
      cut[corner] = row;
    }
  }
  // Halve the longest side until none is longer than `longest`. A middle's shade is stored as its distance from the mean of its two ends.
  const index = new Uint16Array((made + hull) * 3), middles = new Map(), stack = [], limit = longest * longest;
  let to = 0, middle = spotAt + spots;
  for (let face = 0; face < faces; face++) {
    stack.push(cut[face * 3], cut[face * 3 + 1], cut[face * 3 + 2]);
    while (stack.length) {
      const c = stack.pop(), b = stack.pop(), a = stack.pop();
      let p = a, q = b, r = c, side = (x[a] - x[b]) * (x[a] - x[b]) + (y[a] - y[b]) * (y[a] - y[b]) + (z[a] - z[b]) * (z[a] - z[b]);
      const bc = (x[b] - x[c]) * (x[b] - x[c]) + (y[b] - y[c]) * (y[b] - y[c]) + (z[b] - z[c]) * (z[b] - z[c]);
      if (bc > side) { side = bc; p = b; q = c; r = a; }
      const ca = (x[c] - x[a]) * (x[c] - x[a]) + (y[c] - y[a]) * (y[c] - y[a]) + (z[c] - z[a]) * (z[c] - z[a]);
      if (ca > side) { side = ca; p = c; q = a; r = b; }
      if (!longest || side <= limit) { index[to++] = a; index[to++] = b; index[to++] = c; continue; }
      const key = p < q ? p * 65536 + q : q * 65536 + p;
      let m = middles.get(key);
      if (m === undefined) {
        if (count === folded) throw new Error(`Paper model ${part.model} unfolds further than it was packed`);
        middles.set(key, m = count++);
        x[m] = (x[p] + x[q]) >> 1; y[m] = (y[p] + y[q]) >> 1; z[m] = (z[p] + z[q]) >> 1;
        tone[m] = tone[p]; role[m] = role[p];
        if (spots) dark[m] = (((dark[p] + dark[q] + 1) >> 1) + data[middle++]) & 255;
      }
      stack.push(p, m, r, m, q, r);
    }
  }
  const solid = to;
  for (let corner = faces * 3; corner < corners; corner++) index[to++] = cut[corner];
  if (count !== folded || spot !== spots || solid !== made * 3) throw new Error(`Paper model ${part.model} did not unfold as it was packed`);

  const position = new Float32Array(folded * 3), color = new Float32Array(folded * 3), roles = new Float32Array(folded), scale = size / (32767 * fine);
  for (let i = 0; i < folded; i++) {
    position[i * 3] = x[i] * scale; position[i * 3 + 1] = y[i] * scale; position[i * 3 + 2] = z[i] * scale;
    const depth = dark[i] / deepest, from = tone[i] * 3;
    for (let channel = 0; channel < 3; channel++) color[i * 3 + channel] = palette[from + channel] * (1 - depth * (1 - shade[channel]));
    roles[i] = role[i];
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geometry.setAttribute('role', new THREE.BufferAttribute(roles, 1));
  geometry.computeVertexNormals();
  geometry.userData.shared = true;   // every copy of the model draws this one
  geometry.userData.solid = solid;   // what casts a shadow: the paper without its ink line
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
 * Joints that `later(name)` picks stay folded until `userData.unfoldJoint(name)`.
 */
export function makePaperModel(name, { slots = {}, receiveShadow = true, later = null } = {}) {
  const root = new THREE.Group(), joints = {}, meshes = {}, folded = {};
  root.name = name;
  for (const part of partsOf(name)) {
    let joint = joints[part.name];
    if (!joint) {
      joint = joints[part.name] = new THREE.Group();
      joint.name = part.name;
      joint.position.fromArray(part.at);
      (joints[part.parent] ?? root).add(joint);
    }
    if (!part.points) continue;   // a joint that only carries others
    if (later?.(part.name)) (folded[part.name] ??= []).push(part);
    else unfold(part, joint);
  }
  function unfold(part, joint) {
    const mesh = new THREE.Mesh(unpack(part), slots[part.slot] ?? SLOTS[part.slot] ?? paper);
    mesh.name = `${part.name}:${part.slot}`;
    if (!['glass', 'glow'].includes(part.slot)) castPaperShadow(mesh);
    mesh.receiveShadow = receiveShadow && mesh.castShadow;
    joint.add(mesh);
    (meshes[part.slot] ??= []).push(mesh);
  }
  const unfoldJoint = (joint) => { folded[joint]?.forEach((part) => unfold(part, joints[joint])); delete folded[joint]; };
  root.userData = { joints, slots: meshes, paperModel: true, unfoldJoint };
  return root;
}
