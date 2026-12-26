import { SEOUL } from './place.js?v=163';

export const WEATHER_PRESETS = Object.freeze({
  clear: Object.freeze({ kind: 'clear', precip: 0, snow: 0, cloud: 0.02, wind: 0.14 }),
  cloudy: Object.freeze({ kind: 'cloudy', precip: 0, snow: 0, cloud: 0.72, wind: 0.32 }),
  rain: Object.freeze({ kind: 'rain', precip: 0.62, snow: 0, cloud: 0.86, wind: 0.52 }),
  snow: Object.freeze({ kind: 'snow', precip: 0, snow: 0.62, cloud: 0.82, wind: 0.32 }),
  storm: Object.freeze({ kind: 'storm', precip: 1, snow: 0, cloud: 1, wind: 0.92 }),
});

const CLOUD_FLOORS = Object.freeze({ cloudy: 0.58, fog: 0.78, rain: 0.68, snow: 0.72, storm: 0.88 });
const HOUR_MS = 3600000;
const MAX_TIMESTAMP_MS = 8640000000000000 - 15 * HOUR_MS;

const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

function finiteNumber(value, fallback = 0) {
  const number = typeof value === 'number'
    ? value
    : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(number) ? number : fallback;
}

// Explicit Open-Meteo WMO codes; unassigned codes do not imply precipitation.
export function weatherKind(code) {
  switch (finiteNumber(code, -1)) {
    case 1: case 2:
      return 'partly-cloudy';
    case 3:
      return 'cloudy';
    case 45: case 48:
      return 'fog';
    case 51: case 53: case 55: case 56: case 57:
    case 61: case 63: case 65: case 66: case 67:
    case 80: case 81: case 82:
      return 'rain';
    case 71: case 73: case 75: case 77: case 85: case 86:
      return 'snow';
    case 95: case 96: case 99:
      return 'storm';
    default:
      return 'clear';
  }
}

/**
 * Open-Meteo current fields in default units: precipitation (mm), snowfall
 * (cm), cloud_cover (%), wind_speed_10m (km/h). All returned strengths are 0..1.
 * Rain saturates at 4 mm, snow at 2 cm, wind at 32 km/h. Missing snowfall uses
 * precipitation / 4 for snow codes only. WMO codes gate both particle types.
 */
export function weatherFactors(current) {
  const kind = weatherKind(current?.weather_code);
  const measuredPrecip = clamp(finiteNumber(current?.precipitation) / 4);
  const measuredSnow = clamp(finiteNumber(current?.snowfall, measuredPrecip * 2) / 2);
  return {
    kind,
    precip: kind === 'storm' ? Math.max(0.62, measuredPrecip)
      : kind === 'rain' ? Math.max(0.16, measuredPrecip) : 0,
    snow: kind === 'snow' ? Math.max(0.16, measuredSnow) : 0,
    cloud: Math.max(CLOUD_FLOORS[kind] || 0, clamp(finiteNumber(current?.cloud_cover) / 100)),
    wind: clamp(finiteNumber(current?.wind_speed_10m) / 32),
  };
}

const formats = new Map(), offsets = new Map();
/** How far a time zone's clocks are ahead of UTC at a moment, summer time included. */
export function zoneOffsetMs(timestampMs, timeZone) {
  const quarter = Math.floor(timestampMs / 900000), key = `${timeZone} ${quarter}`;
  if (offsets.has(key)) return offsets.get(key);
  let offset = 9 * HOUR_MS;
  try {
    if (!formats.has(timeZone)) formats.set(timeZone, new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', era: 'short',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
    const at = quarter * 900000, part = Object.fromEntries(formats.get(timeZone).formatToParts(at).map(({ type, value }) => [type, value]));
    offset = Date.UTC(+part.year, part.month - 1, +part.day, +part.hour, +part.minute, +part.second) - at;
  } catch { /* An unknown zone keeps Seoul's hour. */ }
  if (offsets.size > 64) offsets.clear();
  offsets.set(key, offset);
  return offset;
}

/** The clock on the wall at a place. Invalid timestamps use epoch 0. */
export function localClock(timestampMs, { timeZone } = SEOUL) {
  const timestamp = Number.isFinite(timestampMs) && Math.abs(timestampMs) <= MAX_TIMESTAMP_MS ? timestampMs : 0;
  const local = new Date(timestamp + zoneOffsetMs(timestamp, timeZone));
  const hour = local.getUTCHours();
  const minute = local.getUTCMinutes();
  return {
    hour: hour + minute / 60 + local.getUTCSeconds() / 3600 + local.getUTCMilliseconds() / HOUR_MS,
    time: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`,
    month: local.getUTCMonth() + 1,
  };
}

/** The season there: turned round south of the equator, and always summer between the tropics. */
export function localSeason(timestampMs, place = SEOUL) {
  if (Number.isFinite(place.lat) && Math.abs(place.lat) < 23.4) return 'summer';
  const month = (localClock(timestampMs, place).month + (place.lat < 0 ? 6 : 0)) % 12;
  return ['winter', 'spring', 'summer', 'autumn'][Math.floor(month / 3)];
}

const DEG = Math.PI / 180;
const between = (value, low, high) => { const t = clamp((value - low) / (high - low)); return t * t * (3 - 2 * t); };
/**
 * The light at a place: how far the day has come, from 0 at night to 1, and how far the sun stands
 * from overhead, in radians, negative before noon. It is the same hour all over the small planet.
 * By day the sun is kept from sinking so low that it no longer reaches the ground it lights.
 */
export function solarState(timestampMs, place = SEOUL) {
  const { hour } = localClock(timestampMs, place), angle = (hour - 12) * 15, far = Math.abs(angle);
  const high = Math.min(far, 50 + Math.max(0, far - 50) * 0.4);
  const tilt = Math.sign(angle) * (high + (far - high) * between(far, 72, 104)) * DEG;
  return { hour, day: between(Math.cos(angle * DEG), -0.18, 0.18), tilt };
}
