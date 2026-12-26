import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { applyPaperSurface } from '../src/paper-style.js';

test('paper surface keeps emissive and atlas settings and installs once', () => {
  const map = new THREE.Texture();
  const material = new THREE.MeshToonMaterial({ color: 0x579575, map, emissive: 0x334455, emissiveIntensity: 0.4 });
  applyPaperSurface(material);
  const compile = material.onBeforeCompile;
  applyPaperSurface(material);
  assert.equal(material.onBeforeCompile, compile);
  assert.equal(material.map, map);
  assert.equal(material.emissiveIntensity, 0.4);
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <color_fragment>' };
  compile(shader);
  assert.equal(shader.uniforms.paperGrain.value.image.width, 128);
  assert.match(shader.vertexShader, /vPaperPosition = position/);
  assert.match(shader.fragmentShader, /diffuseColor.rgb/);
});
