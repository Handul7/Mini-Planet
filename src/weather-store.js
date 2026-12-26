const CACHE_KEY = 'mini-planet:weather:v2';
const DEFAULT_MAX_AGE_MS = 3 * 60 * 60 * 1000;
const MAX_CACHE_CHARS = 4096;
const CURRENT_FIELDS = [
  'temperature_2m', 'weather_code', 'wind_speed_10m',
  'precipitation', 'cloud_cover', 'snowfall',
];
const RANGES = {
  temperature_2m: [-90, 60],
  wind_speed_10m: [0, 300],
  precipitation: [0, 200],
  cloud_cover: [0, 100],
  snowfall: [0, 100],
};
const WEATHER_CODES = new Set([
  0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65,
  66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99,
]);

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validateCurrent(value) {
  if (!isRecord(value) || !WEATHER_CODES.has(value.weather_code)) return null;
  const current = { weather_code: value.weather_code };
  for (const [field, [min, max]] of Object.entries(RANGES)) {
    // Older snapshots may omit snowfall; supplied values must still be numeric.
    const number = field === 'snowfall' && !Object.prototype.hasOwnProperty.call(value, field) ? 0 : value[field];
    if (typeof number !== 'number' || !Number.isFinite(number)) return null;
    current[field] = Math.max(min, Math.min(max, number));
  }
  return current;
}

/** One entry for each tenth of a degree, about ten kilometres; '' where the place is unknown. */
const keyOf = (place) => Number.isFinite(place?.lat) && Number.isFinite(place?.lon) ? `${place.lat.toFixed(1)},${place.lon.toFixed(1)}` : '';

/**
 * The weather at one place, fetched on demand. `now` is an injectable wall clock (Date.now
 * in production), never the sky's development time shift or the API's time.
 * Storage holds only the last answer: { key, current, updatedAt }.
 */
export function createWeatherStore({
  fetchImpl = globalThis.fetch,
  storage,
  now = Date.now,
  timeoutMs = 6000,
  maxAgeMs = DEFAULT_MAX_AGE_MS,
} = {}) {
  const timeout = Number.isFinite(timeoutMs) && timeoutMs >= 0
    ? Math.min(timeoutMs, 60000) : 6000;
  const maxAge = Number.isFinite(maxAgeMs) && maxAgeMs >= 0
    ? maxAgeMs : DEFAULT_MAX_AGE_MS;
  let entry = null;       // { key, current, updatedAt, source }
  let inFlight = null;    // { key, promise, controller }
  let disposed = false;

  function isFresh(updatedAt, timestamp = now()) {
    return Number.isFinite(updatedAt) && updatedAt >= 0
      && Number.isFinite(timestamp) && timestamp >= updatedAt
      && timestamp - updatedAt < maxAge;
  }

  try {
    const raw = storage?.getItem(CACHE_KEY);
    const cached = typeof raw === 'string' && raw.length <= MAX_CACHE_CHARS ? JSON.parse(raw) : null;
    const current = isRecord(cached) && typeof cached.key === 'string' && validateCurrent(cached.current);
    if (current && isFresh(cached.updatedAt)) entry = { key: cached.key, current, updatedAt: cached.updatedAt, source: 'cached' };
  } catch (_) {
    // Private browsing, corrupt JSON, and unavailable storage are nonfatal.
  }

  function get(place) {
    if (!entry || entry.key !== keyOf(place) || !isFresh(entry.updatedAt)) return { current: null, source: 'fallback', updatedAt: null };
    return { current: { ...entry.current }, source: entry.source, updatedAt: entry.updatedAt };
  }

  function persist() {
    try {
      const { key, current, updatedAt } = entry;
      storage?.setItem(CACHE_KEY, JSON.stringify({ key, current, updatedAt }));
    } catch (_) {
      // A storage quota/access failure must not discard live in-memory weather.
    }
  }

  async function fetchWeather(key, controller) {
    const { signal } = controller;
    let onAbort;
    const aborted = new Promise((_, reject) => {
      onAbort = () => reject(new Error('Weather request aborted'));
      signal.addEventListener('abort', onAbort, { once: true });
    });
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const [latitude, longitude] = key.split(',');
      const url = new URL('https://api.open-meteo.com/v1/forecast');
      url.search = new URLSearchParams({
        latitude,
        longitude,
        current: CURRENT_FIELDS.join(','),
        timezone: 'UTC',
      }).toString();
      // Race the entire body read as well as fetch: abort alone is not enough
      // for transports/stubs that ignore the signal or never finish JSON.
      const request = (async () => {
        const response = await fetchImpl(url.href, { signal, cache: 'no-store' });
        if (signal.aborted) throw new Error('Weather request aborted');
        if (!response?.ok) throw new Error(`Weather HTTP ${response?.status}`);
        const payload = await response.json();
        if (signal.aborted) throw new Error('Weather request aborted');
        const current = isRecord(payload) && validateCurrent(payload.current);
        if (!current) throw new Error('Invalid current weather');
        return { key, current, updatedAt: now(), source: 'live' };
      })();
      return await Promise.race([request, aborted]);
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', onAbort);
    }
  }

  /** Overlapping calls for one place share a request; another place takes over from the last. */
  function refresh(place) {
    const key = keyOf(place);
    if (disposed || !key) return Promise.resolve();
    if (inFlight?.key === key) return inFlight.promise;
    inFlight?.controller.abort();
    const controller = new AbortController(), mine = { key, controller };
    inFlight = mine;
    mine.promise = Promise.resolve().then(() => {
      if (controller.signal.aborted) throw new Error('Weather request aborted');
      return fetchWeather(key, controller);
    }).then((found) => {
      if (disposed || inFlight !== mine) return;
      entry = found;
      persist();
    }, () => {
      if (entry && inFlight === mine) entry.source = 'cached';
    }).finally(() => {
      if (inFlight === mine) inFlight = null;
    });
    return mine.promise;
  }

  function dispose() {
    disposed = true;
    inFlight?.controller.abort();
  }

  return { get, refresh, dispose };
}
