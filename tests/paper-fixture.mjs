import { readFile } from 'node:fs/promises';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { loadPaperModels } from '../src/world/paper-models.js?v=153';

// Tests read the same model pack that the browser downloads.
await loadPaperModels(await readFile(new URL('../assets/paper/models.bin', import.meta.url)));
export const { agents } = JSON.parse(await readFile(new URL('../config/agents.json', import.meta.url), 'utf8'));
export const agentOf = (key) => agents.find((agent) => agent.key === key);

export function measure(model) {
  let meshes = 0, triangles = 0;
  model.traverseVisible((part) => {
    if (!part.isMesh) return;
    meshes++;
    triangles += (part.geometry.index?.count ?? part.geometry.attributes.position.count) / 3;
  });
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  return { meshes, triangles, box, size: box.getSize(new THREE.Vector3()) };
}
/** What a straight look at the front of a model meets first. */
export const lookAt = (model, x, y) => new THREE.Raycaster(new THREE.Vector3(x, y, 9), new THREE.Vector3(0, 0, -1))
  .intersectObject(model, true).find((hit) => hit.object.isMesh);
