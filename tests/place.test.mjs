import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SEOUL, guessPlace, readPlace, askPlace, placeNamed } from '../src/place.js';
import { onRequestGet } from '../functions/api/place.js';

const answer = { city: 'Seongnam-si', country: 'KR', lat: 37.4, lon: 127.1, timeZone: 'Asia/Seoul' };

test('the time zone alone tells the nearest city we know', () => {
  assert.deepEqual(guessPlace('Asia/Seoul'), SEOUL);
  assert.equal(guessPlace('Europe/London').name, '런던');
  assert.equal(guessPlace('Asia/Calcutta').name, '델리', 'old names of a zone too');
  assert.deepEqual(guessPlace('America/Halifax'), { name: 'Halifax', lat: null, lon: null, timeZone: 'America/Halifax' });
  for (const zone of ['', 'UTC', 'Etc/GMT+3', 'Nowhere/City', null, 7]) assert.deepEqual(guessPlace(zone), SEOUL);
  assert.equal(placeNamed('sao paulo').name, '상파울루');
});

test('a city is called by its Korean name where there is one', () => {
  assert.deepEqual(readPlace(answer), { name: '성남', lat: 37.4, lon: 127.1, timeZone: 'Asia/Seoul' });
  const name = (city, country) => readPlace({ ...answer, city, country }).name;
  assert.equal(name('Seoul', 'KR'), '서울');
  assert.equal(name('Gwangju', 'KR'), '광주');
  assert.equal(name('São Paulo', 'BR'), '상파울루');
  assert.equal(name('Asan', 'NP'), 'Asan', 'a namesake elsewhere keeps its own');
  assert.equal(name('Reykjavík', 'IS'), 'Reykjavík');
  assert.equal(readPlace({ ...answer, city: null, timeZone: 'Europe/Paris' }).name, '파리');
  assert.equal(readPlace({ ...answer, city: '<img src=x>' }).name, '서울');
});

test('an answer that does not say where is no answer', async () => {
  for (const bad of [null, {}, [], { ...answer, lat: null }, { ...answer, lat: 91 }, { ...answer, lon: '127' }, { ...answer, timeZone: 'Mars/Base' }]) assert.equal(readPlace(bad), null);
  const ask = (fetchImpl) => askPlace({ fetchImpl, timeoutMs: 20 });
  assert.equal((await ask(async () => ({ ok: true, json: async () => answer }))).name, '성남');
  assert.equal(await ask(async () => ({ ok: false })), null);
  assert.equal(await ask(async () => ({ ok: true, json: async () => { throw new SyntaxError('a page, not an answer'); } })), null);
  assert.equal(await ask((_, { signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('late'))))), null);
});

test('the server passes on only the city, and keeps nothing', async () => {
  const cf = { city: 'Seoul', country: 'KR', latitude: '37.56630', longitude: '126.99970', timezone: 'Asia/Seoul', postalCode: '03141', asn: 4766 };
  const response = onRequestGet({ request: { cf } });
  assert.deepEqual(await response.json(), { city: 'Seoul', country: 'KR', lat: 37.6, lon: 127, timeZone: 'Asia/Seoul' });
  assert.match(response.headers.get('cache-control'), /private, no-store/);
  assert.deepEqual(await onRequestGet({ request: {} }).json(), { city: null, country: null, lat: null, lon: null, timeZone: null });
  const worker = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.doesNotMatch(worker, /api\/place/, 'nor does the page\'s own cache');
});
