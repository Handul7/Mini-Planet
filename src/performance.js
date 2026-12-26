const QUALITY_ORDER = ['performance', 'balanced', 'high'];

const QUALITY_PROFILES = Object.freeze({
  high: Object.freeze({
    maxPixelRatio: 1.6,
    maxPixels: 4.0e6,      // a little over 2560x1440: a 4K screen is drawn at this and stretched
    bloomStrength: 0.10,
    bloomScale: 1,
    shadowMapSize: 1536,
    shadowFps: 60,
    rainSegments: 460,
  }),
  balanced: Object.freeze({
    maxPixelRatio: 1.35,
    maxPixels: 2.4e6,
    bloomStrength: 0.08,
    bloomScale: 0.65,
    shadowMapSize: 1024,
    shadowFps: 30,
    rainSegments: 380,
  }),
  performance: Object.freeze({
    maxPixelRatio: 1,
    maxPixels: 1.5e6,
    bloomStrength: 0,
    bloomScale: 0,
    shadowMapSize: 1024,
    shadowFps: 20,
    rainSegments: 300,
  }),
});

function normalizeTier(value) {
  const tier = String(value || '').toLowerCase();
  if (tier === 'low') return 'performance';
  return Object.prototype.hasOwnProperty.call(QUALITY_PROFILES, tier) ? tier : '';
}

const SETTLE_MS = 800;        // the first frames after a start or a change are not a fair sample
const SLOW_MS = 800;          // this much slow drawing in a row steps the quality down
const STEADY_MS = 14000;      // this much smooth drawing in a row steps it back up
const VERY_SLOW_FRAME = 40;   // under 25 FPS one step is not enough

/** The graphics chip as the browser names it; an empty string where it will not say. */
function graphicsChip(renderer) {
  try {
    const gl = renderer.getContext?.();
    if (!gl) return '';
    const named = gl.getExtension('WEBGL_debug_renderer_info');
    return String(gl.getParameter(named ? named.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
  } catch (_) {
    return '';
  }
}

/**
 * 'software' has no graphics chip at work, 'basic' is an older chip built into the processor,
 * 'shared' a newer one. '' is a graphics card, a chip judged by the other rules, or an unknown name.
 */
function chipClass(name) {
  if (/swiftshader|basic render|llvmpipe|softpipe|software/i.test(name)) return 'software';
  if (/nvidia|geforce|quadro|\bRTX\b|radeon.*\b(RX|pro|VII)\b|\barc\b.*\b[AB]\d{3}M?\b/i.test(name)) return '';
  if (/intel/i.test(name)) return /iris.*xe|\barc\b/i.test(name) ? 'shared' : 'basic';
  if (/radeon.*(graphics|vega)|adreno|mali|powervr/i.test(name)) return 'shared';
  return '';
}

/** Where the quality starts, and the best it may climb to on its own. */
function chooseTiers(nativePixelRatio, chip) {
  const cores = Number(navigator.hardwareConcurrency) || 0;
  const memory = Number(navigator.deviceMemory) || 0;
  const touchFirst = window.matchMedia?.('(pointer: coarse)').matches === true;
  const kind = chipClass(chip);
  if (kind === 'software') return { start: 'performance', best: 'performance' };
  if (touchFirst && ((memory > 0 && memory <= 2) || (cores > 0 && cores <= 4))) return { start: 'performance', best: 'performance' };
  if (kind === 'basic') return { start: 'performance', best: 'balanced' };
  const retinaLaptop = nativePixelRatio > 1.45 && (!cores || cores <= 8);
  const compactRetina = nativePixelRatio > 1.45 && innerWidth <= 900;
  const lowMemory = memory > 0 && memory <= 4;
  const tier = kind === 'shared' || touchFirst || retinaLaptop || compactRetina || lowMemory ? 'balanced' : 'high';
  return { start: tier, best: tier };
}

/**
 * Keeps the diorama smooth without visibly flattening its art direction.
 *
 * The expensive work is fill-rate (Retina + bloom) and shadow rendering, not
 * the small JavaScript rain loop. The start is therefore chosen by the graphics
 * chip, and each tier limits how many pixels it draws however large the screen.
 * Sampling steps down within two seconds of sustained jank and recovers only after
 * a long stable window; a tier that failed twice is not tried again.
 */
export function createPerformanceGovernor({
  renderer,
  composer,
  bloom,
  qualityOverride = '',
} = {}) {
  const requestedTier = normalizeTier(qualityOverride);
  let nativePixelRatio = Math.max(1, Number(window.devicePixelRatio) || 1);
  const chip = graphicsChip(renderer);
  const chosen = chooseTiers(nativePixelRatio, chip);
  let tier = requestedTier || chosen.start;
  let locked = !!requestedTier;
  let automaticCeiling = QUALITY_ORDER.indexOf(requestedTier || chosen.best);
  const failures = QUALITY_ORDER.map(() => 0);
  let viewWidth = Math.max(1, innerWidth), viewHeight = Math.max(1, innerHeight);
  let skySystem = null;
  let effectivePixelRatio = 1;
  let shadowAccumulator = 1;

  let lastFrameAt = 0;
  let frameMs = 16.7;
  let jankRate = 0;
  let sampleCount = 0;
  let slowBudget = 0;
  let slowFrames = 0;
  let fastBudget = 0;
  let lastTierChangeAt = performance.now();

  // EffectComposer invokes renderer.render() for several passes. Prevent the
  // default per-pass reset so diagnostics describe the whole composed frame.
  renderer.info.autoReset = false;

  function currentProfile() {
    return QUALITY_PROFILES[tier];
  }

  function wantedPixelRatio() {
    const { maxPixelRatio, maxPixels } = currentProfile();
    return Math.min(nativePixelRatio, maxPixelRatio, Math.sqrt(maxPixels / (viewWidth * viewHeight)));
  }

  function setPixelRatio(ratio) {
    effectivePixelRatio = ratio;
    renderer.setPixelRatio(ratio);
    composer.setPixelRatio(ratio);
  }

  // Composer resizes every pass, even disabled ones. Keep the five bloom mips
  // tiny in performance mode and restore their resolution when quality recovers.
  const setBloomSize = bloom.setSize.bind(bloom);
  bloom.setSize = (width, height) => {
    const scale = currentProfile().bloomScale;
    setBloomSize(Math.max(32, Math.round(width * scale)), Math.max(32, Math.round(height * scale)));
  };

  function syncSkyProfile() {
    const profile = currentProfile();
    skySystem?.setPerformanceProfile?.({
      tier,
      shadowMapSize: profile.shadowMapSize,
      rainSegments: profile.rainSegments,
    });
  }

  function applyTier(nextTier, force = false) {
    const normalized = normalizeTier(nextTier);
    if (!normalized || (!force && normalized === tier)) return false;
    tier = normalized;
    const profile = currentProfile();
    bloom.enabled = profile.bloomScale > 0;
    bloom.strength = profile.bloomStrength;

    setPixelRatio(wantedPixelRatio());

    renderer.shadowMap.autoUpdate = profile.shadowFps >= 55;
    renderer.shadowMap.needsUpdate = true;
    shadowAccumulator = 1 / profile.shadowFps;
    syncSkyProfile();

    startSampling();
    if (document.body) document.body.dataset.renderQuality = tier;
    return true;
  }

  // What was measured before a change says nothing about the frames after it.
  function startSampling(now = performance.now()) {
    frameMs = 16.7;
    jankRate = 0;
    slowBudget = 0;
    slowFrames = 0;
    fastBudget = 0;
    lastTierChangeAt = now;
  }

  function stepDown(index) {
    // Loading or another program can slow a good computer once; twice is the computer.
    if (++failures[index] >= 2) automaticCeiling = Math.min(automaticCeiling, index - 1);
    applyTier(QUALITY_ORDER[slowBudget / slowFrames > VERY_SLOW_FRAME ? 0 : index - 1]);
  }

  function sample(now = performance.now()) {
    if (!lastFrameAt) {
      lastFrameAt = now;
      return;
    }
    const rawFrameMs = now - lastFrameAt;
    lastFrameAt = now;
    if (document.hidden || rawFrameMs <= 0 || rawFrameMs > 1000) {
      slowBudget = 0;
      slowFrames = 0;
      fastBudget = 0;
      return;
    }
    if (!sampleCount++) lastTierChangeAt = now;   // the planet took its time to load: count from its first frames
    if (now - lastTierChangeAt < SETTLE_MS) return;

    // Sustained sub-8-FPS rendering must still trigger a quality reduction.
    // Only long suspension/debugger gaps are excluded from the sample.
    const boundedFrameMs = Math.min(rawFrameMs, 120);
    frameMs += (boundedFrameMs - frameMs) * 0.055;
    jankRate += ((rawFrameMs > 24 ? 1 : 0) - jankRate) * 0.045;
    if (locked) return;

    const runningSlow = frameMs > 20.5 || jankRate > 0.20;
    if (runningSlow) {
      slowBudget += boundedFrameMs;
      slowFrames++;
      fastBudget = 0;
    } else {
      slowBudget = Math.max(0, slowBudget - rawFrameMs * 1.5);
      if (!slowBudget) slowFrames = 0;
      fastBudget = frameMs < 17.8 && jankRate < 0.07
        ? fastBudget + rawFrameMs
        : 0;
    }

    const tierIndex = QUALITY_ORDER.indexOf(tier);
    if (slowBudget >= SLOW_MS && tierIndex > 0) {
      stepDown(tierIndex);
    } else if (fastBudget >= STEADY_MS && tierIndex < automaticCeiling) {
      applyTier(QUALITY_ORDER[tierIndex + 1]);
    }
  }

  function beforeRender(dt) {
    const profile = currentProfile();
    renderer.info.reset();
    if (profile.shadowFps >= 55) return;
    const interval = 1 / profile.shadowFps;
    shadowAccumulator += Math.max(0, Math.min(0.05, Number(dt) || 0));
    renderer.shadowMap.needsUpdate = false;
    if (shadowAccumulator >= interval) {
      shadowAccumulator %= interval;
      renderer.shadowMap.needsUpdate = true;
    }
  }

  function resize(width, height) {
    const nextNativePixelRatio = Math.max(1, Number(window.devicePixelRatio) || 1);
    nativePixelRatio = nextNativePixelRatio;
    viewWidth = Math.max(1, width);
    viewHeight = Math.max(1, height);
    renderer.setSize(width, height);
    composer.setSize(width, height);
    const ratio = wantedPixelRatio();
    if (Math.abs(ratio - effectivePixelRatio) > 0.01) setPixelRatio(ratio);
    renderer.shadowMap.needsUpdate = true;
  }

  function attachSkySystem(system) {
    skySystem = system;
    syncSkyProfile();
  }

  function setTier(nextTier) {
    const normalized = normalizeTier(nextTier);
    if (!normalized) return state();
    locked = true;
    automaticCeiling = QUALITY_ORDER.indexOf(normalized);
    applyTier(normalized, true);
    return state();
  }

  function state() {
    const profile = currentProfile();
    const render = renderer.info?.render || {};
    return {
      tier,
      locked,
      chip,
      best: QUALITY_ORDER[automaticCeiling],
      nativePixelRatio: +nativePixelRatio.toFixed(2),
      pixelRatio: +effectivePixelRatio.toFixed(2),
      frameMs: +frameMs.toFixed(2),
      fps: +(1000 / Math.max(1, frameMs)).toFixed(1),
      jankPercent: +(jankRate * 100).toFixed(1),
      samples: sampleCount,
      slowBudgetMs: +slowBudget.toFixed(0),
      shadowMapSize: profile.shadowMapSize,
      shadowFps: profile.shadowFps,
      bloomStrength: profile.bloomStrength,
      bloomEnabled: bloom.enabled,
      bloomScale: profile.bloomScale,
      rainSegments: profile.rainSegments,
      drawCalls: render.calls || 0,
      triangles: render.triangles || 0,
      lines: render.lines || 0,
    };
  }

  document.addEventListener('visibilitychange', () => {
    lastFrameAt = performance.now();
    startSampling(lastFrameAt);
  });

  // The renderer starts at DPR 1 so the composer never allocates a wasteful
  // DPR-2 target before the selected profile is known.
  applyTier(tier, true);

  return {
    sample,
    beforeRender,
    resize,
    attachSkySystem,
    setTier,
    state,
  };
}
