import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WEATHER_PRESETS, weatherKind, weatherFactors, localSeason, localClock, solarState, zoneOffsetMs,
} from '../src/climate-model.js';
import { SEOUL } from '../src/place.js';

const HOUR_MS = 3600000;
const NOON = Date.parse('2026-09-12T03:00:00.000Z');
const atHour = hour => NOON + (hour - 12) * HOUR_MS;
function close(actual, expected, tolerance = 1e-12) {
  assert.ok(Number.isFinite(actual), `not finite: ${actual}`);
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}

function bounded(value, min = 0, max = 1) {
  assert.ok(Number.isFinite(value) && value >= min && value <= max, `out of bounds: ${value}`);
}

function weatherBounded(factors) {
  assert.deepEqual(Object.keys(factors).sort(), ['cloud', 'kind', 'precip', 'snow', 'wind']);
  for (const key of ['precip', 'snow', 'cloud', 'wind']) bounded(factors[key]);
}

test('presets are bounded, immutable and separate snowfall from rain', () => {
  assert.deepEqual(Object.keys(WEATHER_PRESETS), ['clear', 'cloudy', 'rain', 'snow', 'storm']);
  assert.ok(Object.isFrozen(WEATHER_PRESETS));
  for (const [kind, preset] of Object.entries(WEATHER_PRESETS)) {
    weatherBounded(preset);
    assert.equal(preset.kind, kind);
    assert.ok(Object.isFrozen(preset));
    assert.equal(preset.snow > 0, kind === 'snow');
    assert.equal(preset.precip > 0, kind === 'rain' || kind === 'storm');
  }
});

const WMO_GROUPS = {
  clear: [0],
  'partly-cloudy': [1, 2],
  cloudy: [3],
  fog: [45, 48],
  rain: [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82],
  snow: [71, 73, 75, 77, 85, 86],
  storm: [95, 96, 99],
};

test('every documented WMO code maps exactly, including freezing drizzle and hail storms', () => {
  for (const [kind, codes] of Object.entries(WMO_GROUPS)) {
    for (const code of codes) {
      assert.equal(weatherKind(code), kind, String(code));
      assert.equal(weatherKind(` ${code} `), kind);
    }
  }
});

test('unassigned and invalid WMO codes remain clear', () => {
  const known = new Set(Object.values(WMO_GROUPS).flat());
  for (let code = -10; code <= 110; code += 1) {
    if (!known.has(code)) assert.equal(weatherKind(code), 'clear', String(code));
  }
  for (const code of [51.5, 71.1, 95.5, 1000, undefined, null, NaN, Infinity,
    -Infinity, '', 'rain', 'NaN', true, false, [], [61], {}, Symbol('code'), 61n]) {
    assert.equal(weatherKind(code), 'clear');
  }
});

test('zero-precipitation WMO rain, snow and storm codes retain visible floors', () => {
  for (const [kind, floor] of [['rain', 0.16], ['snow', 0.16], ['storm', 0.62]]) {
    for (const weather_code of WMO_GROUPS[kind]) {
      for (const precipitation of [undefined, 0, -10, NaN]) {
        const factors = weatherFactors({ weather_code, precipitation, snowfall: 0 });
        weatherBounded(factors);
        assert.equal(factors.kind, kind);
        assert.equal(factors.precip, kind === 'snow' ? 0 : floor);
        assert.equal(factors.snow, kind === 'snow' ? floor : 0);
      }
    }
  }
});

test('snow never drives rain, and other conditions never emit snow particles', () => {
  for (const [kind, codes] of Object.entries(WMO_GROUPS)) {
    for (const weather_code of codes) {
      const factors = weatherFactors({ weather_code, precipitation: 100, snowfall: 100 });
      assert.equal(factors.precip, kind === 'rain' || kind === 'storm' ? 1 : 0);
      assert.equal(factors.snow, kind === 'snow' ? 1 : 0);
    }
  }
  const unknown = weatherFactors({ weather_code: 999, precipitation: 100, snowfall: 100 });
  assert.equal(unknown.kind, 'clear');
  assert.equal(unknown.precip, 0);
  assert.equal(unknown.snow, 0);
});

test('weather measurements normalize in default API units and preserve existing cloud floors', () => {
  assert.deepEqual(weatherFactors({ weather_code: 61, precipitation: 2, cloud_cover: 90, wind_speed_10m: 16 }),
    { kind: 'rain', precip: 0.5, snow: 0, cloud: 0.9, wind: 0.5 });
  assert.equal(weatherFactors({ weather_code: 73, snowfall: 1, precipitation: 4 }).snow, 0.5);
  assert.equal(weatherFactors({ weather_code: 73, precipitation: 2 }).snow, 0.5);
  assert.equal(weatherFactors({ weather_code: 73, snowfall: 0, precipitation: 4 }).snow, 0.16);
  for (const [weather_code, cloud] of [[0, 0], [2, 0], [3, 0.58], [45, 0.78], [61, 0.68], [71, 0.72], [95, 0.88]]) {
    assert.equal(weatherFactors({ weather_code, cloud_cover: -10 }).cloud, cloud);
  }
  assert.deepEqual(weatherFactors({ weather_code: '61', precipitation: '2', cloud_cover: '90', wind_speed_10m: '16' }),
    weatherFactors({ weather_code: 61, precipitation: 2, cloud_cover: 90, wind_speed_10m: 16 }));
});

test('missing, malformed and extreme measurements always return finite clamped strengths', () => {
  const zero = { kind: 'clear', precip: 0, snow: 0, cloud: 0, wind: 0 };
  for (const current of [undefined, null, false, '', 42, [], Symbol('current')]) {
    assert.deepEqual(weatherFactors(current), zero);
  }
  const values = [-Number.MAX_VALUE, -1, 0, 0.1, 1, 4, 100, Number.MAX_VALUE,
    NaN, Infinity, -Infinity, undefined, null, '', 'bad', true, {}, [], Symbol('value')];
  for (const weather_code of Object.values(WMO_GROUPS).flat()) {
    for (const value of values) {
      weatherBounded(weatherFactors({ weather_code, precipitation: value, snowfall: value,
        cloud_cover: value, wind_speed_10m: value }));
    }
  }
  for (const value of [NaN, Infinity, -Infinity, 'bad', null, true, {}, Symbol('value')]) {
    assert.deepEqual(weatherFactors({ weather_code: 0, precipitation: value, snowfall: value,
      cloud_cover: value, wind_speed_10m: value }), zero);
  }
  assert.deepEqual(weatherFactors({ weather_code: 61, precipitation: Number.MAX_VALUE,
    cloud_cover: Number.MAX_VALUE, wind_speed_10m: Number.MAX_VALUE }),
  { kind: 'rain', precip: 1, snow: 0, cloud: 1, wind: 1 });
});

test('weather normalization does not mutate its input or share mutable results', () => {
  const input = Object.freeze({ weather_code: 71, precipitation: 2, cloud_cover: 80, wind_speed_10m: 16 });
  const before = { ...input };
  const result = weatherFactors(input);
  result.snow = 0;
  assert.deepEqual(input, before);
  assert.equal(weatherFactors(input).snow, 0.5);
});

const place = (timeZone, lat = 40) => ({ name: '', lat, lon: 0, timeZone });

test('clocks show the hour of the place, summer time and half hours included', () => {
  assert.deepEqual(localClock(NOON), { hour: 12, time: '12:00', month: 9 });
  assert.equal(localClock(NOON, place('Europe/London')).time, '04:00');
  assert.equal(localClock(Date.parse('2026-01-12T03:00:00Z'), place('Europe/London')).time, '03:00');
  assert.equal(localClock(NOON, place('Asia/Kolkata')).time, '08:30');
  assert.deepEqual(localClock(Date.parse('2026-08-31T15:05:00Z')), { hour: 5 / 60, time: '00:05', month: 9 });
  const fractional = NOON + 34 * 60000 + 56 * 1000 + 789;
  close(localClock(fractional).hour, 12 + 34 / 60 + 56 / 3600 + 789 / HOUR_MS);
  // The night New York's clocks go back: 05:59 UTC is 01:59, and a minute later it is 01:00 again.
  const back = Date.parse('2026-11-01T06:00:00Z');
  assert.equal(localClock(back - 60000, place('America/New_York')).time, '01:59');
  assert.equal(localClock(back, place('America/New_York')).time, '01:00');
});

test('an unknown time zone keeps Seoul\'s hour', () => {
  for (const zone of ['', 'Nowhere/City', undefined, null, '__proto__']) assert.equal(localClock(NOON, { timeZone: zone === undefined ? 'x' : zone }).time, '12:00');
  assert.equal(zoneOffsetMs(NOON, 'Asia/Seoul'), 9 * HOUR_MS);
});

test('seasons follow the calendar there, turned round in the south, with no winter in the tropics', () => {
  const seasons = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'];
  seasons.forEach((season, index) => {
    const first = Date.UTC(2026, index, 1) - 9 * HOUR_MS;
    assert.equal(localSeason(first), season);
    assert.equal(localSeason(first - 1), seasons[(index + 11) % 12]);
    assert.equal(localSeason(first, place('Asia/Seoul', -34)), seasons[(index + 6) % 12]);
    assert.equal(localSeason(first, place('Asia/Seoul', 1.3)), 'summer');
    assert.equal(localSeason(first, { ...SEOUL, lat: null }), season, 'where the place is unknown, the northern calendar');
  });
});

test('invalid or out-of-range timestamps deterministically fall back to epoch zero', () => {
  for (const stamp of [undefined, null, NaN, Infinity, -Infinity, Number.MAX_VALUE, 8640000000000000, -8640000000000000, '2026-01-01', {}, 0n, Symbol('time')]) {
    assert.deepEqual(localClock(stamp), localClock(0));
    assert.deepEqual(solarState(stamp), solarState(0));
  }
  assert.deepEqual(localClock(0), { hour: 9, time: '09:00', month: 1 });
});

test('the day comes and goes smoothly with the hour, and the sun moves on without a jump', () => {
  for (const [hour, day, tilt] of [[0, 0, -180], [6, 0.5, null], [9, 1, -45], [12, 1, 0], [15, 1, 45], [18, 0.5, null], [23, 0, 165]]) {
    const state = solarState(atHour(hour));
    close(state.hour, hour);
    close(state.day, day, 1e-9);
    if (tilt !== null) close(state.tilt * 180 / Math.PI, tilt, 1e-9);
  }
  let last = solarState(atHour(0));
  for (let hour = 0.1; hour < 24; hour += 0.1) {
    const next = solarState(atHour(hour)), turned = next.tilt - last.tilt;
    bounded(next.day);
    assert.ok(turned > 0 && turned < 0.1, `${hour}: ${turned}`);
    // As long as it is fully day, the light reaches the ground that is looked at.
    if (next.day > 0.99) assert.ok(Math.cos(next.tilt) > 0.35, `${hour}: ${Math.cos(next.tilt)}`);
    last = next;
  }
});
