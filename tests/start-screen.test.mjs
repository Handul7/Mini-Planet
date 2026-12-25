import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { highestTonight, skyMoment } from '../src/constellations.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const index = read('index.html'), boot = read('src/boot.js'), main = read('src/main.js');
const start = index.match(/<div id="intro">[\s\S]*?<\/nav>[\s\S]*?<\/div>/)[0];

test('the start screen offers three ways in, all of them real links', () => {
  const links = [...start.matchAll(/<a href="([^"]+)"( data-enter="(\w+)")?/g)].map(([, href, , enter]) => [href, enter]);
  assert.deepEqual(links, [['?visit=walk', 'explore'], ['?visit=directory#serviceDirectory', undefined], ['?visit=agents', 'dashboard']]);
  assert.match(start, /<h1>/);
  assert.match(start, /샘플/, 'the agents\' work is a sample, and says so');
});

test('only a visit without a destination meets it, and an early choice is kept', () => {
  assert.match(boot, /if \(worldPage && !visit\) \{[\s\S]*?start-screen/);
  assert.match(boot, /globalThis\.miniPlanetChoice = link\.dataset\.enter/);
  assert.match(main, /if \(globalThis\.miniPlanetChoice\) enterFromStart\(globalThis\.miniPlanetChoice\)/);
});

test('it names a constellation that is really up', () => {
  const over = (time) => highestTonight(skyMoment(Date.parse(`${time}+09:00`)));
  assert.deepEqual(['2026-01-15T21:00', '2026-04-20T21:00', '2026-07-20T21:00', '2026-10-15T00:00'].map(over), ['오리온', '사자', '전갈', '페가수스']);
  assert.equal(highestTonight(skyMoment(Date.parse('2026-12-26T14:00+09:00'))), '오리온', 'by day, tonight\'s');
});
