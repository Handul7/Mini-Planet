import test from 'node:test';
import assert from 'node:assert/strict';

import { createWeatherStore } from '../src/weather-store.js';

const SEOUL = { lat: 37.6, lon: 127 }, RIO = { lat: -22.9, lon: -43.2 }, NOWHERE = { lat: null, lon: null };
const CACHE_KEY = 'mini-planet:weather:v2';
const HOUR = 60 * 60 * 1000;
const EPOCH = Date.UTC(2026, 8, 12);
const FALLBACK = { current: null, source: 'fallback', updatedAt: null };
const GOOD = {
  temperature_2m: 23.5,
  weather_code: 3,
  wind_speed_10m: 14,
  precipitation: 0.4,
  cloud_cover: 70,
  snowfall: 0,
};
const response = (current = GOOD) => ({ ok: true, json: async () => ({ current }) });
const flush = () => new Promise((resolve) => setImmediate(resolve));

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function memoryStorage(value) {
  const values = new Map(value === undefined ? [] : [[CACHE_KEY, value]]);
  const writes = [];
  return {
    values,
    writes,
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, next) { writes.push([key, next]); values.set(key, next); },
  };
}

const seed = (overrides = {}) => JSON.stringify({ key: '37.6,127.0', current: GOOD, updatedAt: EPOCH, ...overrides });

function makeStore(t, options = {}) {
  const store = createWeatherStore({ now: () => EPOCH, ...options });
  t.after(() => store.dispose());
  return store;
}

test('starts without DOM, timers, network, storage, or invented weather', (t) => {
  let calls = 0;
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const timer = t.mock.method(globalThis, 'setTimeout');
  const store = makeStore(t, { fetchImpl: () => { calls += 1; } });
  for (const place of [SEOUL, RIO, NOWHERE, undefined, null, '__proto__']) {
    assert.deepEqual(store.get(place), FALLBACK);
  }
  assert.equal(calls, 0);
  assert.equal(timer.mock.callCount(), 0);
});

test('asks once for overlapping refreshes, then permits another', async (t) => {
  const calls = [], pending = deferred();
  const store = makeStore(t, { fetchImpl: (url, options) => { calls.push({ url: new URL(url), ...options }); return pending.promise; } });
  const first = store.refresh(SEOUL);
  assert.strictEqual(store.refresh({ lat: 37.61, lon: 126.98 }), first, 'the same place within ten kilometres');
  await flush();
  assert.equal(calls.length, 1);
  const { url, signal, cache } = calls[0];
  assert.equal(url.origin + url.pathname, 'https://api.open-meteo.com/v1/forecast');
  assert.deepEqual(['latitude', 'longitude', 'timezone'].map((key) => url.searchParams.get(key)), ['37.6', '127.0', 'UTC']);
  assert.deepEqual(url.searchParams.get('current').split(','), [
    'temperature_2m', 'weather_code', 'wind_speed_10m', 'precipitation', 'cloud_cover', 'snowfall',
  ]);
  assert.deepEqual([...url.searchParams.keys()].sort(), ['current', 'latitude', 'longitude', 'timezone'], 'and nothing else about the visitor');
  assert.ok(signal instanceof AbortSignal);
  assert.equal(cache, 'no-store');
  pending.resolve(response());
  await first;
  assert.deepEqual(store.get(SEOUL), { current: GOOD, source: 'live', updatedAt: EPOCH });
  await store.refresh(SEOUL);
  assert.equal(calls.length, 2);
});

test('the weather of one place is never shown for another', async (t) => {
  const first = deferred(), storage = memoryStorage(), signals = [];
  const store = makeStore(t, { storage, fetchImpl: (url, { signal }) => {
    signals.push(signal);
    return new URL(url).searchParams.get('latitude') === '37.6' ? first.promise : Promise.resolve(response({ ...GOOD, temperature_2m: 29 }));
  } });
  const early = store.refresh(SEOUL);
  await flush();
  await store.refresh(RIO);   // the visitor turned out to be elsewhere
  assert.equal(signals[0].aborted, true);
  first.resolve(response());
  await early;
  assert.equal(store.get(RIO).current.temperature_2m, 29);
  assert.deepEqual(store.get(SEOUL), FALLBACK);
  assert.deepEqual(makeStore(t, { storage }).get(SEOUL), FALLBACK);
  assert.equal(makeStore(t, { storage }).get(RIO).source, 'cached');
  await store.refresh(NOWHERE);
  assert.equal(signals.length, 2, 'an unknown place is not asked about');
});

test('a failed refresh keeps the last answer as cached, with its own time', async (t) => {
  let timestamp = EPOCH, failing = false;
  const store = makeStore(t, { now: () => timestamp, fetchImpl: async () => { if (failing) throw new Error('offline'); return response(); } });
  await store.refresh(SEOUL);
  timestamp += HOUR;
  failing = true;
  await store.refresh(SEOUL);
  assert.deepEqual(store.get(SEOUL), { current: GOOD, source: 'cached', updatedAt: EPOCH });
});

test('offline and missing-fetch refreshes settle with cached or fallback entries', async (t) => {
  for (const fetchImpl of [async () => { throw new Error('offline'); }, null, () => { throw new Error('sync failure'); }]) {
    const cached = makeStore(t, { storage: memoryStorage(seed()), fetchImpl });
    const empty = makeStore(t, { fetchImpl });
    await cached.refresh(SEOUL);
    await empty.refresh(SEOUL);
    assert.deepEqual(cached.get(SEOUL), { current: GOOD, source: 'cached', updatedAt: EPOCH });
    assert.deepEqual(empty.get(SEOUL), FALLBACK);
  }
});

test('times out uncooperative fetches, clears timers, retains cache, and ignores late responses', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clear = t.mock.method(globalThis, 'clearTimeout');
  const pending = [deferred()];
  const signals = [];
  const storage = memoryStorage(seed());
  const store = makeStore(t, {
    storage,
    timeoutMs: 20,
    fetchImpl: (_, { signal }) => { signals.push(signal); return pending[signals.length - 1].promise; },
  });
  const refresh = store.refresh(SEOUL);
  await flush();
  t.mock.timers.tick(19);
  assert.ok(signals.every((signal) => !signal.aborted));
  t.mock.timers.tick(1);
  await refresh;
  assert.ok(signals.every((signal) => signal.aborted));
  assert.equal(clear.mock.callCount(), 1);
  assert.equal(store.get(SEOUL).source, 'cached');
  const before = storage.values.get(CACHE_KEY);
  for (const request of pending) request.resolve(response({ ...GOOD, temperature_2m: 50 }));
  await flush();
  assert.equal(storage.values.get(CACHE_KEY), before);
  assert.equal(storage.writes.length, 0);
  assert.equal(store.get(SEOUL).current.temperature_2m, GOOD.temperature_2m);
});

test('default timeout is 6000ms and covers stalled JSON bodies', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const signals = [];
  const body = deferred();
  const store = makeStore(t, {
    fetchImpl: async (_, { signal }) => {
      signals.push(signal);
      return { ok: true, json: () => body.promise };
    },
  });
  const refresh = store.refresh(SEOUL);
  await flush();
  t.mock.timers.tick(5999);
  assert.ok(signals.every((signal) => !signal.aborted));
  t.mock.timers.tick(1);
  await refresh;
  assert.ok(signals.every((signal) => signal.aborted));
  body.resolve({ current: GOOD });
  await flush();
  assert.deepEqual(store.get(SEOUL), FALLBACK);
});

test('clears successful request timers and creates no polling timers', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const timer = t.mock.method(globalThis, 'setTimeout');
  const interval = t.mock.method(globalThis, 'setInterval');
  const clear = t.mock.method(globalThis, 'clearTimeout');
  const signals = [];
  const store = makeStore(t, {
    fetchImpl: async (_, { signal }) => { signals.push(signal); return response(); },
  });
  await store.refresh(SEOUL);
  assert.equal(timer.mock.callCount(), 1);
  assert.equal(clear.mock.callCount(), 1);
  assert.equal(interval.mock.callCount(), 0);
  t.mock.timers.tick(60000);
  assert.ok(signals.every((signal) => !signal.aborted));
  assert.equal(timer.mock.callCount(), 1);
});

test('enforces three-hour expiration on get after idle, including live entries', async (t) => {
  let timestamp = EPOCH;
  const store = makeStore(t, { now: () => timestamp, storage: memoryStorage(seed()), fetchImpl: async () => response() });
  timestamp += 3 * HOUR - 1;
  assert.equal(store.get(SEOUL).source, 'cached');
  timestamp += 1;
  assert.deepEqual(store.get(SEOUL), FALLBACK);
  await store.refresh(SEOUL);
  assert.equal(store.get(SEOUL).source, 'live');
  timestamp += 3 * HOUR;
  assert.deepEqual(store.get(SEOUL), FALLBACK);
});

test('rejects expired, future, nonnumeric, negative, and missing cache timestamps', (t) => {
  for (const updatedAt of [EPOCH - 3 * HOUR, EPOCH + 1, String(EPOCH), -1, null, undefined]) {
    const store = makeStore(t, { storage: memoryStorage(seed({ updatedAt })) });
    assert.deepEqual(store.get(SEOUL), FALLBACK);
  }
});

test('honors custom maxAge and does not renew expired data on a failed refresh', async (t) => {
  let timestamp = EPOCH;
  const storage = memoryStorage(seed());
  const store = makeStore(t, {
    storage, maxAgeMs: 10, now: () => timestamp,
    fetchImpl: async () => { throw new Error('offline'); },
  });
  timestamp += 10;
  await store.refresh(SEOUL);
  assert.deepEqual(store.get(SEOUL), FALLBACK);
  assert.equal(storage.writes.length, 0);
});

test('default cache timestamps use Date.now, not API time or UTC offsets', async (t) => {
  t.mock.method(Date, 'now', () => EPOCH);
  const store = createWeatherStore({
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({ current: { ...GOOD, time: '2099-01-01T00:00' }, utc_offset_seconds: 32400 }),
    }),
  });
  t.after(() => store.dispose());
  await store.refresh(SEOUL);
  assert.equal(store.get(SEOUL).updatedAt, EPOCH);
  assert.deepEqual(store.get(SEOUL).current, GOOD);
});

test('rejects malformed payloads and HTTP/JSON failures without replacing last good data', async (t) => {
  const badResponses = [
    { ok: false, status: 503, json: async () => ({ current: GOOD }) },
    { ok: true, json: async () => { throw new SyntaxError('broken JSON'); } },
    ...[null, [], {}, { current: null }, { current: [] }, { current: {} }].map((payload) => ({ ok: true, json: async () => payload })),
  ];
  for (const field of Object.keys(GOOD)) {
    for (const invalid of ['1', null, NaN, Infinity, -Infinity, {}, [], true]) {
      badResponses.push(response({ ...GOOD, [field]: invalid }));
    }
    if (field !== 'snowfall') {
      const incomplete = { ...GOOD };
      delete incomplete[field];
      badResponses.push(response(incomplete));
    }
  }
  for (const weather_code of [-1, 4, 50, 99.5, 100]) badResponses.push(response({ ...GOOD, weather_code }));
  for (const bad of badResponses) {
    const store = makeStore(t, { storage: memoryStorage(seed()), fetchImpl: async () => bad });
    await store.refresh(SEOUL);
    assert.deepEqual(store.get(SEOUL), { current: GOOD, source: 'cached', updatedAt: EPOCH });
    store.dispose();
  }
  const empty = makeStore(t, { fetchImpl: async () => response({ ...GOOD, temperature_2m: 'hot' }) });
  await empty.refresh(SEOUL);
  assert.deepEqual(empty.get(SEOUL), FALLBACK);
});

test('clamps finite measurements, strips extra data, and does not expose mutable entries', async (t) => {
  const storage = memoryStorage(seed({ extra: 1 }));
  const input = { ...GOOD, temperature_2m: 90, precipitation: -2, cloud_cover: 500, wind_speed_10m: 900, snowfall: 500, extra: 'ignored' };
  const store = makeStore(t, { storage, fetchImpl: async () => response(input) });
  await store.refresh(SEOUL);
  const expected = { ...GOOD, temperature_2m: 60, precipitation: 0, cloud_cover: 100, wind_speed_10m: 300, snowfall: 100 };
  assert.deepEqual(store.get(SEOUL).current, expected);
  const exposed = store.get(SEOUL);
  exposed.current.temperature_2m = 500;
  exposed.updatedAt = 0;
  input.cloud_cover = 0;
  assert.deepEqual(store.get(SEOUL), { current: expected, source: 'live', updatedAt: EPOCH });
  const cached = JSON.parse(storage.values.get(CACHE_KEY));
  assert.deepEqual(Object.keys(cached), ['key', 'current', 'updatedAt']);
  assert.deepEqual(cached.current, expected);
  assert.ok(storage.values.get(CACHE_KEY).length < 4096);
  assert.ok(storage.writes.every(([key]) => key === CACHE_KEY));
});

test('also clamps lower and upper bounds and accepts missing optional snowfall', async (t) => {
  const store = makeStore(t, {
    fetchImpl: async () => response({ temperature_2m: -100, weather_code: 71, precipitation: 500, cloud_cover: -5, wind_speed_10m: -1 }),
  });
  await store.refresh(SEOUL);
  assert.deepEqual(store.get(SEOUL).current, {
    temperature_2m: -90, weather_code: 71, precipitation: 200, cloud_cover: 0, wind_speed_10m: 0, snowfall: 0,
  });
});

test('validates stored current data with the same rules as live data', (t) => {
  const store = (current) => makeStore(t, { storage: memoryStorage(seed({ current })) });
  assert.deepEqual(store({ ...GOOD, weather_code: '3' }).get(SEOUL), FALLBACK);
  assert.deepEqual(store({ ...GOOD, cloud_cover: 120, extra: 'ignored' }).get(SEOUL).current, { ...GOOD, cloud_cover: 100 });
});

test('swallows corrupt, wrong-shape, oversized cache and storage access failures', async (t) => {
  const throwing = () => { throw new Error('Storage unavailable'); };
  const storages = [
    memoryStorage('{'), memoryStorage('null'), memoryStorage('[]'), memoryStorage('1'),
    memoryStorage(' '.repeat(4097) + seed()),
    { getItem: throwing, setItem: throwing },
    { get getItem() { return throwing(); }, get setItem() { return throwing(); } },
    { getItem: () => seed(), setItem: throwing },
    {},
  ];
  for (const storage of storages) {
    const store = makeStore(t, { storage, fetchImpl: async () => response() });
    await store.refresh(SEOUL);
    assert.equal(store.get(SEOUL).source, 'live');
    assert.deepEqual(store.get(SEOUL).current, GOOD);
  }
  const unrelated = memoryStorage();
  unrelated.values.set('mini-planet:weather:v1', seed());
  assert.deepEqual(makeStore(t, { storage: unrelated }).get(SEOUL), FALLBACK);
});

test('dispose aborts active requests, settles refresh, blocks late writes, and is terminal/idempotent', async (t) => {
  const pending = [deferred()];
  const signals = [];
  const storage = memoryStorage(seed());
  const store = makeStore(t, {
    storage,
    fetchImpl: (_, { signal }) => { signals.push(signal); return pending[signals.length - 1].promise; },
  });
  const refresh = store.refresh(SEOUL);
  await flush();
  store.dispose();
  store.dispose();
  assert.equal(signals.length, 1);
  assert.ok(signals.every((signal) => signal.aborted));
  await refresh;
  for (const request of pending) request.resolve(response({ ...GOOD, temperature_2m: 40 }));
  await flush();
  await store.refresh(SEOUL);
  assert.equal(signals.length, 1);
  assert.equal(storage.writes.length, 0);
  assert.equal(storage.values.get(CACHE_KEY), seed());
  assert.deepEqual(store.get(SEOUL), { current: GOOD, source: 'cached', updatedAt: EPOCH });
});

test('dispose prevents startup before the refresh microtask and prevents pending JSON writes', async (t) => {
  let calls = 0;
  const immediate = makeStore(t, { fetchImpl: async () => { calls += 1; return response(); } });
  const queued = immediate.refresh(SEOUL);
  immediate.dispose();
  await queued;
  assert.equal(calls, 0);

  const body = deferred();
  const storage = memoryStorage();
  const store = makeStore(t, { storage, fetchImpl: async () => ({ ok: true, json: () => body.promise }) });
  const refresh = store.refresh(SEOUL);
  await flush();
  store.dispose();
  await refresh;
  body.resolve({ current: GOOD });
  await flush();
  assert.deepEqual(store.get(SEOUL), FALLBACK);
  assert.equal(storage.writes.length, 0);
});
