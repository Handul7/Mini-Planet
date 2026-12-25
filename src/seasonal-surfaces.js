import { setStationerySeason } from './world/stationery.js?v=154';
import * as THREE from '../vendor/three/build/three.module.min.js';

export const SEASON_SURFACES = Object.freeze({
  spring: { label: '봄', ground: 0xacd184, leaf: 0xacce98, amount: 0.48 },
  summer: { label: '여름', ground: 0x8fc070, leaf: 0x76ad8c, amount: 0 },
  autumn: { label: '가을', ground: 0xd6b566, leaf: 0xd2a267, amount: 0.86 },
  winter: { label: '겨울', ground: 0xe4eae4, leaf: 0xbec9a1, amount: 0.88 },
});
// Ground of the regions that are not meadow (see world/planet-plan.js).
const REGION_GROUND = Object.freeze({
  rose: { spring: 0xc6e09c, summer: 0xb4da8c, autumn: 0xe3cb86, winter: 0xf1f4ee },
  canyon: { spring: 0xe3a274, summer: 0xe0985f, autumn: 0xd88a52, winter: 0xe8c9ab },
  forest: { spring: 0x7fb673, summer: 0x5f9f66, autumn: 0xb18d4b, winter: 0xcbd9cf },
  snow: { spring: 0xf0f5f8, summer: 0xe8f0f5, autumn: 0xeaf0f3, winter: 0xf7fafc },
  blossom: { spring: 0xd3df93, summer: 0xc3da86, autumn: 0xe8c07e, winter: 0xf3ecec },
  volcano: { spring: 0x86778a, summer: 0x7d6e80, autumn: 0x7f6b74, winter: 0xb5afbb },
  mushroom: { spring: 0x7dbb9f, summer: 0x62a88f, autumn: 0xa39a63, winter: 0xc9dad6 },
});
// What the weather leaves on the ground: snow settles, rain darkens it.
const WEATHER_SURFACES = Object.freeze({
  snow: { tint: 0xf2f4ef, amount: 0.72 },
  rain: { tint: 0x4f6258, amount: 0.24 },
  storm: { tint: 0x46564f, amount: 0.34 },
});
let activeSeason = 'summer';
let activeWeather = 'clear';
let surfaceKey = 'summer/clear';
const weatherTint = new THREE.Color();

/** Tint a ground colour for the current weather; clear weather leaves it untouched. */
function applyWeather(color) {
  const cover = WEATHER_SURFACES[activeWeather];
  return cover ? color.lerp(weatherTint.set(cover.tint), cover.amount) : color;
}
const surfaceListeners = [];
/** Call `listener(season, weather)` now and whenever either of them changes. */
export function onSurfaceChange(listener) {
  surfaceListeners.push(listener);
  listener(activeSeason, activeWeather);
}
/** Ground colour of a region for the current season and weather. */
export function regionGround(region) {
  const hex = REGION_GROUND[region]?.[activeSeason] ?? SEASON_SURFACES[activeSeason].ground;
  return applyWeather(new THREE.Color(hex));
}
function paintGround(groundMaterial) {
  const key = activeSeason + '/' + activeWeather;
  if (key !== surfaceKey) {
    surfaceKey = key;
    for (const listener of surfaceListeners) listener(activeSeason, activeWeather);
  }
  if (groundMaterial) groundMaterial.color.set(applyWeather(new THREE.Color(SEASON_SURFACES[activeSeason].ground)));
}

export function setSurfaceSeason(season, groundMaterial) {
  if (!Object.hasOwn(SEASON_SURFACES, season)) return;
  activeSeason = season;
  setStationerySeason(season);
  paintGround(groundMaterial);
}

/** `kind` is a weather kind from the climate model (clear, cloudy, rain, snow, storm). */
export function setSurfaceWeather(kind, groundMaterial) {
  activeWeather = Object.hasOwn(WEATHER_SURFACES, kind) ? kind : 'clear';
  paintGround(groundMaterial);
}

export function prepareSeasonalGround(mesh, { amount = 1 } = {}) {
  const original = mesh.material.color.clone();
  const target = new THREE.Color();
  let applied = null;
  const previous = mesh.onBeforeRender;
  mesh.onBeforeRender = function (...args) {
    if (applied !== surfaceKey) {
      target.set(SEASON_SURFACES[activeSeason].ground);
      applyWeather(mesh.material.color.copy(original).lerp(target, activeSeason === 'summer' ? 0 : amount));
      applied = surfaceKey;
    }
    previous?.apply(this, args);
  };
  return mesh;
}

export function prepareSeasonalFoliage(mesh, { evergreen = false } = {}) {
  const colors = mesh.geometry.getAttribute('color');
  if (!colors) return;
  const original = colors.array.slice();
  const tint = new THREE.Color();
  let applied = null;
  const previous = mesh.onBeforeRender;
  // Recolor existing vertices only when the season changes. Paper edges and
  // vein highlights stay intact; no new layers, geometry, or draw calls.
  mesh.onBeforeRender = function (...args) {
    if (applied !== activeSeason) {
      const palette = SEASON_SURFACES[activeSeason];
      tint.set(palette.leaf);
      const strength = evergreen && activeSeason === 'autumn' ? 0.06
        : evergreen ? palette.amount * 0.72 : palette.amount;
      for (let i = 0; i < original.length; i += 3) {
        const r = original[i], g = original[i + 1], b = original[i + 2];
        const weight = g > r * 1.08 && g > b * 1.05 ? strength : 0;
        colors.array[i] = r + (tint.r - r) * weight;
        colors.array[i + 1] = g + (tint.g - g) * weight;
        colors.array[i + 2] = b + (tint.b - b) * weight;
      }
      colors.needsUpdate = true;
      applied = activeSeason;
    }
    previous?.apply(this, args);
  };
}
