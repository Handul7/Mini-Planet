import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { shineLights, lampStrength, MOST_LIGHTS } from '../src/world/night-lights.js';
import { BRIDGES, VOLCANOES, composePlanet } from '../src/world/planet-plan.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const lamp = (x) => ({ at: new THREE.Vector3(x, 0, 0), reach: 2, color: 0xffffff, power: 1 });

test('lamps are out by day, full at night and never flash on', () => {
  assert.equal(lampStrength(1), 0);
  assert.equal(lampStrength(0), 1);
  for (let day = 0; day < 1; day += 0.05) assert.ok(lampStrength(day) - lampStrength(day + 0.05) < 0.15);
});

test('both paper materials share one list of lights', () => {
  shineLights([lamp(1), lamp(2), { ...lamp(3), always: true }], { day: 0 });
  for (const { uniforms, vertexShader, fragmentShader } of [THREE.ShaderLib.toon, THREE.ShaderLib.lambert]) {
    assert.equal(uniforms.lampCount.value[0], 3);
    assert.deepEqual([...uniforms.lampPlace.value.slice(0, 5)], [1, 0, 0, 2, 2]);
    assert.equal(THREE.UniformsUtils.clone(uniforms).lampHue.value, uniforms.lampHue.value, 'materials do not copy it');
    assert.match(vertexShader, /lampPlace\[i\]/);
    assert.match(fragmentShader, /mix\( 1\.0, \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[\s\S]*?: 1\.0, smoothstep/, 'long shadows fade');
    assert.match(fragmentShader, /outgoingLight \+= diffuseColor\.rgb \* vLampLight;\s*#include <opaque_fragment>/);
  }
  assert.equal(shineLights([lamp(1), { ...lamp(3), always: true }], { day: 1 }), 1, 'by day only the rose keeps her light');
  assert.equal(shineLights(Array.from({ length: 50 }, (_, i) => lamp(i)), { day: 0 }), MOST_LIGHTS);
});

test('the list has room for every light on the planet, and no real point light is left', () => {
  const main = read('src/main.js'), nature = read('src/world/nature.js');
  const kinds = main.slice(main.indexOf('const PROP_LIGHTS = {'), main.indexOf('};', main.indexOf('const PROP_LIGHTS = {')));
  const props = composePlanet().filter(({ type, ownerKey }) => ownerKey || new RegExp(`  ${type}: `).test(kinds)).length;
  const scenery = BRIDGES.reduce((sum, [, , length]) => sum + (length > 2.2 ? 2 : 1), 0) + VOLCANOES.filter(({ awake }) => awake).length + 3;
  assert.ok(props + 1 + scenery + 3 <= MOST_LIGHTS, `${props + 1 + scenery + 3} lights`);   // tower, rose, sweep, visitor
  assert.doesNotMatch(main + nature, /new THREE\.PointLight/);
});
