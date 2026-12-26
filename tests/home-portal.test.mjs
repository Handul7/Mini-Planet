import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readContent, redirects, serviceDoors } from '../scripts/page-content.mjs';
import { serviceDetails } from '../src/service-catalog.js';
const root = new URL('../', import.meta.url);
const content = readContent(root), { catalog } = content;
const html = readFileSync(new URL('index.html', root), 'utf8');

test('the public homepage has usable links before JavaScript begins', () => {
  const doors = serviceDoors(content);
  assert.ok(html.includes(doors));
  for (const item of [...catalog.destinations ?? [], ...Object.values(catalog.services)]) {
    const { url, status } = serviceDetails(item);
    if (url && status === 'public') assert.ok(doors.includes(`href="${url}"`), url);
  }
  assert.ok(doors.includes('href="?visit=agents"'));
});

test('an address of this site can pass a visitor on to a service somewhere else', () => {
  const site = { publicUrl: 'https://planet.example/' }, service = { name: { ko: '실험실', en: 'Lab' }, url: 'https://planet.example/services/lab/', upstream: 'https://lab.example.org/' };
  const [lab] = redirects({ site, catalog: { services: { rodi: service, yul: { name: 'none' } } } });
  assert.deepEqual([lab.path, lab.from, lab.upstream], ['services/lab/', '/services/lab/', 'https://lab.example.org/']);
  assert.match(lab.html, /url=https:\/\/lab\.example\.org\//);
  assert.throws(() => redirects({ site, catalog: { services: { rodi: { ...service, url: 'https://elsewhere.example/lab/' } } } }), /upstream/);
  assert.deepEqual(redirects({ site, catalog: {} }), []);
});
