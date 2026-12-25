import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { serviceDoors, labRedirect } from '../scripts/home-directory.mjs';
const root = new URL('../', import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('config/services.json', root)));
const html = readFileSync(new URL('index.html', root), 'utf8');

test('the public homepage has usable links before JavaScript begins', () => {
  const doors = serviceDoors(catalog);
  assert.ok(html.includes(doors));
  for (const item of catalog.destinations) {
    assert.ok(catalog.services[item.house]);
    assert.ok(doors.includes(item.url));
  }
  assert.ok(doors.includes(catalog.services.ludwig.url));
  assert.ok(labRedirect(root).html.includes(catalog.services.ludwig.upstream));
  assert.ok(!doors.includes('DEPLOYMENT_NOT_FOUND'));
  assert.ok(!doors.includes('weather-service-kappa'));
});
