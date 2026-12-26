// Pools of warm light on the dark planet: lamps, windows, bridges, lava and the
// lighthouse. Real point lights would cost every pixel of every paper surface;
// these are worked out once per corner instead, from one short shared list, so
// two dozen of them weigh next to nothing and cost nothing at all by day.
import * as THREE from '../../vendor/three/build/three.module.min.js';

export const MOST_LIGHTS = 32;
// Shared by reference: three.js copies colours and vectors for each material, but not typed arrays.
const place = new Float32Array(MOST_LIGHTS * 4), hue = new Float32Array(MOST_LIGHTS * 3), count = new Float32Array(1);

const VERTEX_HEAD = `
uniform vec4 lampPlace[${MOST_LIGHTS}];
uniform vec3 lampHue[${MOST_LIGHTS}];
uniform float lampCount[1];
varying vec3 vLampLight;
`;
const VERTEX_BODY = `#include <project_vertex>
  vLampLight = vec3(0.0);
  if (lampCount[0] > 0.5) {
    vec4 lampAt = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      lampAt = instanceMatrix * lampAt;
    #endif
    lampAt = modelMatrix * lampAt;
    for (int i = 0; i < ${MOST_LIGHTS}; i++) {
      if (float(i) >= lampCount[0]) break;
      vec3 way = (lampAt.xyz - lampPlace[i].xyz) / lampPlace[i].w;
      float near = max(0.0, 1.0 - dot(way, way));
      vLampLight += lampHue[i] * near * near;
    }
  }
`;
// Where the sun only grazes the round ground, a railing would throw its shadow
// across half the planet. Cast shadows fade out there, into the edge of day.
const LONG_SHADOWS = THREE.ShaderChunk.lights_fragment_begin.replace(
  /directLight\.color \*= (\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*);/,
  `directLight.color *= mix( 1.0, $1, smoothstep( 0.08, 0.34,
    dot( normalize( - vViewPosition - ( viewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz ), directLight.direction ) ) );`);
for (const lib of [THREE.ShaderLib.toon, THREE.ShaderLib.lambert]) {
  Object.assign(lib.uniforms, { lampPlace: { value: place }, lampHue: { value: hue }, lampCount: { value: count } });
  lib.vertexShader = VERTEX_HEAD + lib.vertexShader.replace('#include <project_vertex>', VERTEX_BODY);
  lib.fragmentShader = 'varying vec3 vLampLight;\n' + lib.fragmentShader.replace('#include <lights_fragment_begin>', () => LONG_SHADOWS).replace('#include <opaque_fragment>',
    'outgoingLight += diffuseColor.rgb * vLampLight;\n#include <opaque_fragment>');
}

const tone = new THREE.Color();
/** How strongly lamps burn: off by day, coming on through dusk. */
export const lampStrength = (day) => 1 - THREE.MathUtils.smoothstep(day, 0.15, 0.75);

/**
 * Show these lights: { at: Vector3, reach, color, power, flicker?, always? }.
 * `reach` is where the pool ends in world units; `always` keeps one lit by day.
 */
export function shineLights(lights, { day = 0, time = 0, calm = false } = {}) {
  const night = lampStrength(day);
  let n = 0;
  for (const [i, { at, reach, color, power, flicker = 0, always = false }] of lights.entries()) {
    const strength = power * (always ? 1 : night) * (calm ? 1 : 1 + flicker * Math.sin(time * 5.3 + i * 2.1) * Math.sin(time * 2.7 + i));
    if (strength < 0.004 || n >= MOST_LIGHTS) continue;
    place.set([at.x, at.y, at.z, reach], n * 4);
    tone.set(color).multiplyScalar(strength).toArray(hue, n * 3);
    n++;
  }
  count[0] = n;
  return n;
}
