import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three/build/three.module.min.js';
import { createSkySystem } from '../src/sky.js';
import { SEOUL } from '../src/place.js';

const FRONT = new THREE.Vector3(0, 0.5774647206268071, 0.8164156395068652).normalize();
const BACK = FRONT.clone().negate();
const NOON = Date.parse('2026-09-12T03:00:00.000Z');
const HOUR_MS = 3600000;
const flush = () => new Promise(resolve => setImmediate(resolve));
const noop = () => {};

function close(actual, expected, tolerance = 0.002) {
  assert.ok(Number.isFinite(actual), `not finite: ${actual}`);
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}

function finiteState(value) {
  if (typeof value === 'number') assert.ok(Number.isFinite(value), `not finite: ${value}`);
  else if (value && typeof value === 'object') Object.values(value).forEach(finiteState);
}

function canvasStub() {
  const canvas = { width: 0, height: 0 };
  const context = new Proxy({
    canvas,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
  }, { get: (target, key) => Reflect.has(target, key) ? Reflect.get(target, key) : noop });
  canvas.getContext = kind => {
    assert.equal(kind, '2d');
    return context;
  };
  return canvas;
}

function disposeScene(scene) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
    object.shadow?.dispose();
  });
  textures.forEach(texture => texture.dispose());
  materials.forEach(material => material.dispose());
  geometries.forEach(geometry => geometry.dispose());
  scene.clear();
}

// Visits come from Seoul, whatever clock the computer running this keeps.
function fixture(t, { devPlace = SEOUL, timestamp = NOON, storage = 'absent', transport, ...options } = {}) {
  let wallTime = timestamp;
  let elapsed = 0;
  let nextTimer = 1;
  const timers = new Map();
  const restore = [];
  const requests = [];
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 1000);
  const player = FRONT.clone();
  const motion = { matches: false, media: '(prefers-reduced-motion: reduce)',
    addEventListener: noop, removeEventListener: noop };
  const doc = {
    hidden: false,
    getElementById: () => null,
    createElement(tag) { assert.equal(tag, 'canvas'); return canvasStub(); },
    addEventListener: noop,
    removeEventListener: noop,
  };

  function replace(owner, key, descriptor) {
    const original = Object.getOwnPropertyDescriptor(owner, key);
    restore.push(() => {
      if (original) Object.defineProperty(owner, key, original);
      else Reflect.deleteProperty(owner, key);
    });
    if (descriptor) Object.defineProperty(owner, key, { configurable: true, ...descriptor });
    else Reflect.deleteProperty(owner, key);
  }
  const globalValue = (key, value) => replace(globalThis, key, { writable: true, value });

  function schedule(callback, delay, repeat, args) {
    assert.equal(typeof callback, 'function');
    assert.ok(Number.isFinite(delay) && delay > 0, `invalid timer delay: ${delay}`);
    const id = nextTimer++;
    timers.set(id, { callback, delay, repeat, args, due: wallTime + delay });
    return id;
  }

  // No real timers or transports: hourly texture work and request deadlines are
  // advanced explicitly, so tests can detect hidden polling without waiting.
  globalValue('setTimeout', (callback, delay, ...args) => schedule(callback, delay, false, args));
  globalValue('setInterval', (callback, delay, ...args) => schedule(callback, delay, true, args));
  globalValue('clearTimeout', id => timers.delete(id));
  globalValue('clearInterval', id => timers.delete(id));
  globalValue('document', doc);
  globalValue('innerWidth', 1600);
  globalValue('innerHeight', 900);
  globalValue('matchMedia', query => {
    assert.equal(query, motion.media);
    return motion;
  });
  replace(Date, 'now', { writable: true, value: () => wallTime });
  replace(globalThis, 'localStorage', storage === 'denied'
    ? { get() { throw new Error('Storage access denied'); } } : null);
  globalValue('fetch', async (url, init) => {
    requests.push({ url: new URL(url), init });
    if (!transport) throw new Error('Offline test transport');
    return transport(url, init);
  });

  t.after(async () => {
    try {
      // Abort any request left by a failed assertion before restoring globals.
      for (const timer of [...timers.values()]) if (!timer.repeat) timer.callback(...timer.args);
      await flush();
      disposeScene(scene);
      timers.clear();
    } finally {
      restore.reverse().forEach(reset => reset());
    }
  });

  const weatherElements = {
    icon: { textContent: '' }, temp: { textContent: '' }, time: { textContent: '', title: '' },
  };
  const renderer = { toneMappingExposure: 1, shadowMap: { needsUpdate: false } };
  const vignettePass = { uniforms: {
    tint: { value: new THREE.Color() }, tintAmount: { value: 0 }, darkness: { value: 0 },
  } };
  const theme = { world: {
    space: { top: 0x060818, mid: 0x0d1330, bottom: 0x1a1a40 },
    spaceDay: { top: 0x0a0f28, mid: 0x141d42, bottom: 0x272556 },
    air: { day: 0x8fd0ff, twilight: 0xffb58a, night: 0x5a6fd0 },
  } };

  function orbit(direction) {
    camera.position.copy(direction).normalize().multiplyScalar(25);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);
  }
  orbit(FRONT);
  const sky = createSkySystem({ scene, camera, renderer, vignettePass, theme,
    radius: 8, weatherElements, devPlace, ...options });

  function frame({ edit = false, dt = 0.1 } = {}) {
    elapsed += dt;
    if (edit) sky.updateEdit(dt, elapsed);
    else sky.update({ dt, elapsed, playerDirection: player, viewDirection: camera.position });
  }

  function settle(direction = FRONT, options = {}) {
    orbit(direction);
    for (let i = 0; i < 120; i++) frame(options);
    finiteState(sky.dayState());
    finiteState(sky.weatherState());
    finiteState(sky.ambientState());
  }

  function advance(ms) {
    const target = wallTime + ms;
    let steps = 0;
    while (true) {
      const next = [...timers.entries()].filter(([, timer]) => timer.due <= target)
        .sort((a, b) => a[1].due - b[1].due)[0];
      if (!next) break;
      assert.ok(++steps < 1000, 'unexpected runaway timer scheduling');
      const [id, timer] = next;
      wallTime = timer.due;
      if (timer.repeat) timer.due += timer.delay;
      else timers.delete(id);
      timer.callback(...timer.args);
    }
    wallTime = target;
  }

  return { sky, scene, camera, player, renderer, motion, doc, requests, weatherElements,
    timers, orbit, frame, settle, advance };
}

function particles(f) {
  const snow = f.scene.getObjectByName('weather-snow');
  const rain = f.scene.children.find(object => object.isLineSegments);
  assert.ok(snow?.isPoints);
  assert.ok(rain?.isLineSegments);
  return { snow, rain };
}

function current(overrides = {}) {
  return { temperature_2m: 23, weather_code: 0, wind_speed_10m: 16,
    precipitation: 0, snowfall: 0, cloud_cover: 20, ...overrides };
}

const LONDON = { name: '런던', lat: 51.5, lon: -0.1, timeZone: 'Europe/London' };

function response(weather, utc_offset_seconds = 43200) {
  return { ok: true, json: async () => ({ current: weather, utc_offset_seconds }) };
}

// Fixtures temporarily replace browser globals, so these real-module tests run serially.
describe('integrated sky climate', { concurrency: false }, () => {
  for (const [label, timestamp, day, time] of [
    ['noon', NOON, 1, '12:00'], ['midnight', NOON + 12 * HOUR_MS, 0, '00:00'],
  ]) {
    test(`initial Seoul ${label} shows the hour of the place`, t => {
      const f = fixture(t, { timestamp, devWeatherPreset: 'clear' });
      close(f.sky.dayState().visibleDayFactor, day);
      f.settle();
      const state = f.sky.dayState();
      assert.equal(state.city, '서울');
      close(state.targetDayFactor, day);
      close(state.visibleDayFactor, day);
      assert.equal(f.weatherElements.time.textContent, time);
      assert.equal(f.requests.length, 0);
    });
  }

  test('it is one hour all over the planet, and the sun keeps to the side that is looked at', t => {
    const f = fixture(t, { devWeatherPreset: 'clear', devPlace: SEOUL });
    f.settle();
    const sun = () => new THREE.Vector3(...f.sky.dayState().sunDirection);
    assert.ok(sun().dot(FRONT) > 0.999);
    // A few steps leave the shadows where they are.
    f.settle(FRONT.clone().applyAxisAngle(new THREE.Vector3(1, 0, 0), 0.3));
    assert.ok(sun().dot(FRONT) > 0.999);
    f.settle(BACK);
    const state = f.sky.dayState();
    close(state.visibleDayFactor, 1);
    assert.equal(state.city, '서울');
    assert.equal(f.weatherElements.time.textContent, '12:00');
    assert.ok(sun().dot(BACK) > 0.88, 'the far side is as bright');
    close(sun().length(), 1);
    assert.deepEqual(f.player.toArray(), FRONT.toArray());
  });

  test('a visitor elsewhere has the hour, the season and the sky of that place', t => {
    const f = fixture(t, { devWeatherPreset: 'clear', devPlace: LONDON });   // noon in Seoul, four in the morning there
    f.settle();
    close(f.sky.dayState().visibleDayFactor, 0);
    assert.equal(f.weatherElements.time.textContent, '04:00');
    assert.equal(f.weatherElements.time.title, '런던 시각');
    assert.equal(f.sky.tonight().city, '런던');
    const south = fixture(t, { devWeatherPreset: 'clear', devPlace: { name: '시드니', lat: -33.9, lon: 151.2, timeZone: 'Australia/Sydney' } });
    south.settle();
    assert.equal(south.sky.weatherState().season, 'spring');
    assert.equal(south.sky.tonight().city, '서울', 'Polaris never rises there, so the sky is Seoul\'s');
  });

  for (const preset of ['clear', 'cloudy']) {
    test(`${preset} has neither rain nor snow in rendering and ambient audio state`, t => {
      const f = fixture(t, { devWeatherPreset: preset });
      f.settle();
      const state = f.sky.weatherState();
      const { snow, rain } = particles(f);
      assert.equal(state.kind, preset);
      assert.equal(state.source, 'preview');
      assert.equal(state.precip, 0);
      assert.equal(state.snow, 0);
      assert.equal(state.raining, false);
      assert.equal(state.snowing, false);
      assert.equal(rain.visible, false);
      assert.equal(snow.visible, false);
      assert.equal(f.sky.ambientState().precip, 0);
      if (preset === 'cloudy') assert.ok(state.visibleClouds > 0);
      assert.equal(f.requests.length, 0);
    });
  }

  for (const preset of ['rain', 'storm']) {
    test(`${preset} updates the real rain buffer and feeds rain-only ambient strength`, t => {
      const f = fixture(t, { devWeatherPreset: preset });
      f.settle();
      const state = f.sky.weatherState();
      const { rain } = particles(f);
      const positions = rain.geometry.getAttribute('position');
      const before = positions.array.slice();
      const version = positions.version;
      f.frame();
      assert.equal(state.raining, true);
      assert.ok(state.precip > 0 && state.rainOpacity > 0);
      assert.equal(state.snowing, false);
      assert.equal(state.snow, 0);
      assert.ok(f.sky.ambientState().precip > 0);
      assert.ok(positions.version > version);
      assert.notDeepEqual(positions.array, before);
      assert.equal(f.requests.length, 0);
    });
  }

  test('snow emits actual snow particles with zero rain and zero rain-audio strength', t => {
    const f = fixture(t, { devWeatherPreset: 'snow' });
    f.settle();
    const state = f.sky.weatherState();
    const { snow, rain } = particles(f);
    const positions = snow.geometry.getAttribute('position');
    const version = positions.version;
    const before = positions.array.slice();
    f.frame();
    assert.equal(state.kind, 'snow');
    assert.equal(state.snowing, true);
    assert.ok(state.snow > 0);
    assert.equal(state.precip, 0);
    assert.equal(state.raining, false);
    assert.equal(state.rainOpacity, 0);
    assert.equal(rain.visible, false);
    assert.equal(snow.visible, true);
    assert.equal(f.sky.ambientState().kind, 'snow');
    assert.equal(f.sky.ambientState().precip, 0);
    assert.ok(positions.version > version);
    assert.notDeepEqual(positions.array, before);
    assert.ok(positions.array.every(Number.isFinite));
  });

  test('performance tiers draw 240/160/96 snowflakes from stable pooled geometry', t => {
    const f = fixture(t, { devWeatherPreset: 'snow' });
    f.settle();
    const { snow, rain } = particles(f);
    const snowGeometry = snow.geometry;
    const rainGeometry = rain.geometry;
    const snowBuffer = snow.geometry.getAttribute('position').array;
    const rainBuffer = rain.geometry.getAttribute('position').array;
    const childCount = f.scene.children.length;
    for (const [tier, snowCount, rainSegments] of [
      ['high', 240, 460], ['balanced', 160, 300], ['performance', 96, 160], ['high', 240, 460],
    ]) {
      f.sky.setPerformanceProfile({ tier, rainSegments, shadowMapSize: 512 });
      f.frame();
      const state = f.sky.weatherState();
      assert.equal(state.qualityTier, tier);
      assert.equal(state.snowCount, snowCount);
      assert.equal(state.snowPool, 240);
      assert.equal(state.rainPool, 460);
      assert.equal(state.rainSegments, rainSegments);
      assert.equal(snow.geometry.drawRange.count, snowCount);
      assert.equal(rain.geometry.drawRange.count, rainSegments * 2);
      assert.strictEqual(snow.geometry, snowGeometry);
      assert.strictEqual(rain.geometry, rainGeometry);
      assert.strictEqual(snow.geometry.getAttribute('position').array, snowBuffer);
      assert.strictEqual(rain.geometry.getAttribute('position').array, rainBuffer);
      assert.equal(f.scene.children.length, childCount);
    }
    assert.equal(snowBuffer.length, 240 * 3);
    assert.equal(rainBuffer.length, 460 * 6);
    assert.equal(f.renderer.shadowMap.needsUpdate, true);
  });

  for (const preset of ['snow', 'rain']) {
    test(`changing reduced-motion preference stops and resumes ${preset} without advancing particles`, t => {
      const f = fixture(t, { devWeatherPreset: preset });
      f.settle();
      const object = particles(f)[preset];
      const attribute = object.geometry.getAttribute('position');
      const before = attribute.array.slice();
      const version = attribute.version;
      f.motion.matches = true;
      for (let i = 0; i < 12; i++) f.frame();
      const stopped = f.sky.weatherState();
      assert.equal(stopped.reducedMotion, true);
      assert.equal(stopped.raining, false);
      assert.equal(stopped.snowing, false);
      assert.equal(object.visible, false);
      assert.equal(object.material.opacity, 0);
      assert.equal(attribute.version, version);
      assert.deepEqual(attribute.array, before);
      f.motion.matches = false;
      f.frame();
      assert.equal(f.sky.weatherState().reducedMotion, false);
      assert.equal(object.visible, true);
      assert.ok(attribute.version > version);
      assert.notDeepEqual(attribute.array, before);
    });
  }

  test('edit updates follow the camera and rebase snow independently of the player', t => {
    const f = fixture(t, { devWeatherPreset: 'snow' });
    f.settle();
    f.settle(BACK, { edit: true });
    const camera = f.camera.position.clone();
    close(f.sky.dayState().visibleDayFactor, 1);
    const positions = particles(f).snow.geometry.getAttribute('position');
    const mean = new THREE.Vector3();
    const position = new THREE.Vector3();
    for (let i = 0; i < positions.count; i++) mean.add(position.fromBufferAttribute(positions, i));
    assert.ok(mean.normalize().dot(BACK) > 0.9);
    assert.deepEqual(f.player.toArray(), FRONT.toArray());
    assert.deepEqual(f.camera.position.toArray(), camera.toArray());
  });

  test('live weather blends code floors, separates snow/rain and ignores API clock offsets', async t => {
    const f = fixture(t, { storage: 'denied', transport: async () => response(current({ weather_code: 73, temperature_2m: -2.4, cloud_cover: 80 }), -43200) });
    assert.equal(f.requests.length, 0);
    assert.equal(f.sky.weatherState().source, 'fallback');
    await flush();
    f.frame();
    await flush();
    assert.equal(f.requests.length, 1);
    assert.equal(f.requests[0].url.searchParams.get('latitude'), '37.6');
    f.settle();
    const snow = f.sky.weatherState();
    assert.equal(snow.source, 'live');
    assert.equal(snow.kind, 'snow');
    assert.equal(snow.snowing, true);
    assert.ok(snow.snow >= 0.15);
    assert.equal(snow.precip, 0);
    assert.equal(snow.raining, false);
    assert.equal(f.sky.ambientState().precip, 0);
    assert.equal(f.weatherElements.time.textContent, '12:00');
    assert.equal(f.weatherElements.temp.textContent, '-2\u00b0');

    assert.equal(f.requests.length, 1);
    assert.equal([...f.timers.values()].filter(timer => !timer.repeat).length, 0);
  });

  test('live fetching is frame-driven, ten-minute bounded and inactive while hidden', async t => {
    const f = fixture(t, { transport: async () => response(current()) });
    f.doc.hidden = true;
    f.settle();
    await flush();
    assert.equal(f.requests.length, 0);
    f.advance(65 * 60000);
    await flush();
    f.frame();
    await flush();
    assert.equal(f.requests.length, 0, 'neither hidden frames nor texture timers should fetch');

    f.doc.hidden = false;
    f.frame();
    await flush();
    assert.equal(f.requests.length, 1);
    for (const { url, init } of f.requests) {
      assert.equal(url.origin, 'https://api.open-meteo.com');
      assert.ok(init.signal instanceof AbortSignal);
    }
    f.settle();
    f.advance(600000 - 1);
    f.frame();
    await flush();
    assert.equal(f.requests.length, 1);
    f.advance(1);
    await flush();
    assert.equal(f.requests.length, 1, 'wall-clock passage alone must not fetch');
    f.frame();
    await flush();
    assert.equal(f.requests.length, 2);

    f.doc.hidden = true;
    f.advance(HOUR_MS);
    f.settle();
    await flush();
    assert.equal(f.requests.length, 2);
    f.doc.hidden = false;
    f.frame();
    await flush();
    assert.equal(f.requests.length, 3);
    f.settle();
    await flush();
    assert.equal(f.requests.length, 3);
    assert.equal([...f.timers.values()].filter(timer => !timer.repeat).length, 0);
  });

  for (const storage of ['absent', 'denied']) {
    test(`offline weather still shows advancing local clocks with ${storage} localStorage`, async t => {
      const f = fixture(t, { storage });
      await flush();
      f.frame();
      await flush();
      f.settle();
      assert.equal(f.sky.weatherState().source, 'fallback');
      assert.equal(f.sky.weatherState().kind, 'clear');
      assert.equal(f.weatherElements.temp.textContent, '--\u00b0');
      assert.equal(f.weatherElements.time.textContent, '12:00');
      f.advance(61000);
      f.settle();
      assert.equal(f.weatherElements.time.textContent, '12:01');
      assert.equal(f.sky.weatherState().precip, 0);
      assert.equal(f.sky.weatherState().snow, 0);
      assert.equal(f.requests.length, 1);
    });
  }

  for (const preset of ['constructor', '__proto__']) {
    test(`prototype-like dev weather and season preset ${preset} is ignored with finite state`, async t => {
      const f = fixture(t, { devWeatherPreset: preset, devSeasonPreset: preset });
      await flush();
      f.frame();
      await flush();
      f.settle();
      const state = f.sky.weatherState();
      assert.equal(state.preset, null);
      assert.equal(state.seasonPreset, null);
      assert.equal(state.kind, 'clear');
      assert.equal(state.season, 'autumn');
      assert.equal(state.source, 'fallback');
      assert.equal(state.precip, 0);
      assert.equal(state.snow, 0);
      assert.equal(state.raining, false);
      assert.equal(state.snowing, false);
      close(f.sky.dayState().visibleDayFactor, 1);
      assert.equal(f.requests.length, 1, 'invalid previews must not disable live refresh');
    });
  }
});
