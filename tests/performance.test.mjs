import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../src/performance.js', import.meta.url), 'utf8');

function setup(qualityOverride = '', { dpr = 2, width = 1280, cores = 8, memory = 0, coarse = false, height = 800, chip = '' } = {}) {
  let now = 0, size = [width, height], ratio = 1, resets = 0;
  const listeners = {};
  const ctx = vm.createContext({
    window: { devicePixelRatio: dpr, matchMedia: () => ({ matches: coarse }) },
    navigator: { hardwareConcurrency: cores, deviceMemory: memory }, innerWidth: width, innerHeight: height,
    document: { body: { dataset: {} }, hidden: false, addEventListener: (name, fn) => { listeners[name] = fn; } },
    performance: { now: () => now },
  });
  vm.runInContext(source.replace('export function', 'function'), ctx);
  const bloom = { enabled: true, strength: 0.1, sizes: [], setSize(w, h) { this.sizes.push([w, h]); } };
  const renderer = {
    info: { render: { calls: 10, triangles: 100 }, reset() { resets++; } }, shadowMap: {},
    getContext: () => ({ RENDERER: 1, getExtension: () => ({ UNMASKED_RENDERER_WEBGL: 2 }), getParameter: (name) => (name === 2 ? chip : 'WebKit WebGL') }),
    setPixelRatio(value) { this.pixelRatio = value; }, setSize(w, h) { this.size = [w, h]; },
  };
  const composer = {
    setPixelRatio(value) { ratio = value; this.setSize(...size); },
    setSize(w, h) { size = [w, h]; bloom.setSize(w * ratio, h * ratio); },
  };
  const governor = ctx.createPerformanceGovernor({ renderer, composer, bloom, qualityOverride });
  return { governor, bloom, renderer, ctx, listeners, resets: () => resets,
    advance(step, count) { for (let i = 0; i < count; i++) { now += step; governor.sample(now); } } };
}

test('performance quality skips bloom and keeps all five mip levels nonzero after resize', () => {
  const { governor, bloom, renderer } = setup('low');
  assert.equal(governor.state().tier, 'performance');
  assert.equal(bloom.enabled, false);
  assert.equal(bloom.strength, 0);
  assert.deepEqual(bloom.sizes.at(-1), [32, 32]);
  governor.resize(390, 844);
  assert.deepEqual(bloom.sizes.at(-1), [32, 32]);
  assert.equal(renderer.pixelRatio, 1);
});

test('touch-first devices start conservatively without reducing ordinary desktop quality', () => {
  assert.equal(setup('', { dpr: 1, cores: 16 }).governor.state().tier, 'high');
  assert.equal(setup('', { dpr: 1, cores: 8, coarse: true }).governor.state().tier, 'balanced');
  assert.equal(setup('', { dpr: 3, cores: 4, coarse: true }).governor.state().tier, 'performance');
  assert.equal(setup('', { cores: 8, memory: 2, coarse: true }).governor.state().tier, 'performance');
  assert.equal(setup('high', { cores: 4, coarse: true }).governor.state().tier, 'high');
});

test('sustained very slow rendering reduces quality while long suspension gaps are ignored', () => {
  const slow = setup('', { dpr: 1, cores: 16 });
  slow.advance(160, 200);
  assert.equal(slow.governor.state().tier, 'performance');
  const paused = setup('', { dpr: 1, cores: 16 });
  paused.advance(5000, 100);
  assert.equal(paused.governor.state().tier, 'high');
  assert.equal(paused.governor.state().samples, 0);
});

test('balanced bloom is lower resolution and high quality fully restores it', () => {
  const { governor, bloom, renderer } = setup('balanced');
  assert.deepEqual(bloom.sizes.at(-1), [1123, 702]);
  assert.equal(bloom.enabled, true);
  governor.setTier('performance');
  governor.resize(1000, 600);
  governor.setTier('high');
  assert.deepEqual(bloom.sizes.at(-1), [1600, 960]);
  assert.equal(bloom.strength, 0.1);
  assert.equal(renderer.shadowMap.autoUpdate, true);
});

test('invalid quality names cannot resolve Object prototype entries', () => {
  const { governor } = setup('constructor');
  assert.equal(governor.state().tier, 'balanced');
  assert.equal(governor.state().locked, false);
  for (const name of ['constructor', 'toString', '__proto__', 'unknown']) {
    governor.setTier(name);
    assert.equal(governor.state().tier, 'balanced');
    assert.equal(governor.state().locked, false);
  }
});

test('automatic quality reduces sustained load, recovers slowly, and honors manual locks', () => {
  const auto = setup('', { dpr: 1, cores: 16 });
  auto.advance(30, 67);     // two seconds
  assert.equal(auto.governor.state().tier, 'balanced');
  auto.advance(30, 67);
  assert.equal(auto.governor.state().tier, 'performance');
  auto.advance(16.67, 400);
  assert.equal(auto.governor.state().tier, 'performance');
  auto.advance(16.67, 2300);
  assert.equal(auto.governor.state().tier, 'high');
  auto.governor.setTier('balanced');
  auto.advance(30, 1000);
  assert.equal(auto.governor.state().tier, 'balanced');
});

test('resizing across screens and hidden tabs keeps shadow and sampling budgets bounded', () => {
  const state = setup('performance');
  state.ctx.window.devicePixelRatio = 1;
  state.governor.resize(800, 600);
  assert.equal(state.governor.state().nativePixelRatio, 1);
  const skyProfiles = [];
  state.governor.attachSkySystem({ setPerformanceProfile: p => skyProfiles.push(p) });
  assert.equal(skyProfiles.at(-1).rainSegments, 300);
  for (let i = 0; i < 60; i++) state.governor.beforeRender(1 / 60);
  assert.equal(state.resets(), 60);
  state.advance(16.67, 60);
  const samples = state.governor.state().samples;
  state.ctx.document.hidden = true;
  state.listeners.visibilitychange();
  state.advance(30, 1000);
  assert.equal(state.governor.state().samples, samples);
});

test('the graphics chip decides where the quality starts and how far it may climb', () => {
  const start = (chip, more = {}) => { const { tier, best } = setup('', { dpr: 1.25, cores: 16, memory: 8, chip, ...more }).governor.state(); return `${tier}/${best}`; };
  const angle = (vendor, name) => `ANGLE (${vendor}, ${name} (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)`;
  assert.equal(start(angle('Intel', 'Intel(R) UHD Graphics 620')), 'performance/balanced');
  assert.equal(start(angle('Intel', 'Intel(R) Iris(R) Xe Graphics')), 'balanced/balanced');
  assert.equal(start(angle('Intel', 'Intel(R) Arc(TM) Graphics')), 'balanced/balanced');
  assert.equal(start(angle('AMD', 'AMD Radeon(TM) Graphics')), 'balanced/balanced');
  assert.equal(start(angle('Qualcomm', 'Qualcomm(R) Adreno(TM) X1-85 GPU')), 'balanced/balanced');
  assert.equal(start(angle('NVIDIA', 'NVIDIA GeForce RTX 3060')), 'high/high');
  assert.equal(start(angle('AMD', 'AMD Radeon RX 6600')), 'high/high');
  assert.equal(start(angle('Intel', 'Intel(R) Arc(TM) A770 Graphics')), 'high/high');
  assert.equal(start(angle('Microsoft', 'Microsoft Basic Render Driver')), 'performance/performance');
  assert.equal(start('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)'), 'performance/performance');
  assert.equal(start('ANGLE (Apple, ANGLE Metal Renderer: Apple M4, Unspecified Version)', { dpr: 1 }), 'high/high');
  assert.equal(start(''), 'high/high');
});

test('a large screen is not drawn pixel for pixel, an ordinary one is', () => {
  const drawn = (quality, dpr, width, height) => { const { governor } = setup(quality, { dpr, width, height, cores: 16 }); return governor.state().pixelRatio ** 2 * width * height / 1e6; };
  assert.ok(drawn('high', 1.5, 2560, 1300) < 4.1);
  assert.ok(drawn('balanced', 1.5, 2560, 1300) < 2.5);
  assert.ok(drawn('performance', 1, 2560, 1300) < 1.6);
  assert.equal(setup('high', { dpr: 1, width: 1920, height: 950 }).governor.state().pixelRatio, 1);
  assert.equal(setup('balanced', { dpr: 2, width: 1440, height: 790 }).governor.state().pixelRatio, 1.35);
  const grown = setup('high', { dpr: 1, width: 1280, height: 700 });
  grown.governor.resize(3840, 2000);
  assert.ok(grown.renderer.pixelRatio < 0.75);
  grown.governor.resize(1280, 700);
  assert.equal(grown.renderer.pixelRatio, 1);
});

test('very slow drawing goes straight to the lightest quality, and a short hitch changes nothing', () => {
  const crawl = setup('', { dpr: 1, cores: 16 });
  crawl.advance(60, 34);    // two seconds at 16 FPS
  assert.equal(crawl.governor.state().tier, 'performance');
  const hitch = setup('', { dpr: 1, cores: 16 });
  hitch.advance(90, 8); hitch.advance(16.67, 200); hitch.advance(90, 4); hitch.advance(16.67, 200);
  assert.equal(hitch.governor.state().tier, 'high');
});

test('a quality that failed twice is not tried a third time', () => {
  const pc = setup('', { dpr: 1, cores: 16 });
  for (let turn = 0; turn < 2; turn++) {
    pc.advance(30, 67);
    assert.equal(pc.governor.state().tier, 'balanced');
    pc.advance(16.67, 950);
  }
  assert.equal(pc.governor.state().best, 'balanced');
  pc.advance(16.67, 4000);
  assert.equal(pc.governor.state().tier, 'balanced');
});
