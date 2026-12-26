import * as THREE from '../vendor/three/build/three.module.min.js';

// Shared by all paper materials, including imported models without UVs.
// Local-space sampling keeps the grain attached to moving and edited objects.
const size = 128;
const pixels = new Uint8Array(size * size * 4);
let seed = 9137;
for (let i = 0; i < size * size; i++) {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  const value = 218 + (seed % 38);
  pixels.set([value, value, value, 255], i * 4);
}
const grain = new THREE.DataTexture(pixels, size, size);
grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
grain.minFilter = THREE.LinearMipmapLinearFilter;
grain.magFilter = THREE.LinearFilter;
grain.generateMipmaps = true;
grain.needsUpdate = true;

export function applyPaperSurface(material) {
  if (!material?.isMeshToonMaterial || material.userData.paperSurface) return material;
  material.userData.paperSurface = true;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.paperGrain = { value: grain };
    shader.vertexShader = 'varying vec3 vPaperPosition;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvPaperPosition = position;');
    shader.fragmentShader = 'uniform sampler2D paperGrain;\nvarying vec3 vPaperPosition;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float paperFiber = texture2D(paperGrain, (vPaperPosition.xy + vPaperPosition.z * vec2(0.37, 0.61)) * 0.85).r;
      float fiberContrast = clamp((paperFiber - 0.855) / 0.145, 0.0, 1.0);
      diffuseColor.rgb *= mix(0.965, 1.025, fiberContrast);
    `);
  };
  material.customProgramCacheKey = () => 'handul-paper-surface-v2';
  return material;
}

export function applyPaperObject(root) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(applyPaperSurface);
  });
  return root;
}
