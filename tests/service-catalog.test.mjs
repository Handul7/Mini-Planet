import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { serviceUrl, serviceDetails, renderServiceDetails } from '../src/service-catalog.js';

const LAB = { name: '실험실', url: 'https://lab.example/', repository: 'https://github.com/someone/lab', availability: 'public', features: ['하나'] };
const SOURCE = { name: '사진관', url: '', repository: 'https://github.com/someone/photo', availability: 'source', features: ['하나', '둘', '셋'], checkedAt: '2026-12-05' };

test('public catalog rejects private addresses, credentials and unsafe schemes', () => {
  for (const url of ['http://example.com', 'javascript:alert(1)', 'data:text/html,test',
    '//github.com/Handul7', 'file:///tmp/site.html', 'https://user:pass@example.com',
    'https://localhost', 'https://localhost.', 'https://home.local', 'https://home.internal',
    'https://127.0.0.1', 'https://0x7f000001', 'https://192.168.0.2', 'https://10.0.0.1',
    'https://172.16.0.2', 'https://169.254.169.254', 'https://[::1]', 'https://[fd00::1]']) {
    assert.equal(serviceUrl(url), null, url);
  }
  assert.equal(serviceUrl('https://github.com/Handul7'), 'https://github.com/Handul7');
  assert.equal(serviceUrl('http://192.168.1.2:5173', { allowLocal: true }), 'http://192.168.1.2:5173/');
  assert.equal(serviceUrl('javascript:alert(1)', { allowLocal: true }), null);
});

test('missing and malformed service data fail closed without an online claim', () => {
  assert.equal(serviceDetails().status, 'planned');
  assert.equal(serviceDetails({ availability: 'constructor' }).status, 'planned');
  assert.equal(serviceDetails({ availability: 'public', url: 'https://localhost' }).status, 'planned');
  assert.equal(serviceDetails({ availability: 'public', repository: SOURCE.repository }).status, 'source');
  assert.deepEqual(serviceDetails({ features: ['  one ', null, 42, '', 'x'.repeat(150), 'three', 'four', 'five'] }).features,
    ['one', 'x'.repeat(100), 'three', 'four']);
  assert.equal(serviceDetails({ features: '<img src=x>', checkedAt: 'yesterday' }).checkedAt, '');
  const local = serviceDetails({ url: 'http://127.0.0.1:5173' }, { allowLocal: true });
  assert.equal(local.status, 'private');
});

function elements() {
  const doc = { createElement: () => element() };
  function element() {
    return { ownerDocument: doc, children: [], attrs: {}, textContent: '', hidden: false,
      replaceChildren() { this.children = []; }, appendChild(child) { this.children.push(child); },
      setAttribute(key, value) { this.attrs[key] = value; }, removeAttribute(key) { delete this.attrs[key]; } };
  }
  return { features: element(), repository: element(), open: element(), checked: element() };
}

test('service rendering uses text nodes, safe links and clears old launch URLs when switching', () => {
  const nodes = elements();
  renderServiceDetails(nodes, { ...LAB, features: ['<img src=x onerror=alert(1)>'] });
  assert.equal(nodes.features.children[0].textContent, '<img src=x onerror=alert(1)>');
  assert.equal(nodes.open.attrs.href, LAB.url);
  assert.equal(nodes.open.attrs.rel, 'noopener noreferrer');
  assert.equal(nodes.repository.attrs.target, '_blank');
  renderServiceDetails(nodes, SOURCE);
  assert.equal(nodes.open.hidden, true);
  assert.equal(nodes.open.attrs.href, undefined);
  assert.equal(nodes.repository.hidden, false);
  assert.equal(nodes.repository.attrs.href, SOURCE.repository);
  assert.equal(nodes.features.children.length, 3);
  renderServiceDetails(nodes, {});
  assert.equal(nodes.repository.hidden, true);
  assert.equal(nodes.repository.attrs.href, undefined);
  assert.equal(nodes.checked.hidden, true);
  assert.equal(nodes.features.hidden, true);
});

test('local overrides remain opt-in to localhost and public preview skips them', async () => {
  const source = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(source, /if \(IS_LOCAL_RUNTIME && URL_PARAMS.get\('publicPreview'\) !== '1' && URL_PARAMS.has\('dev'\)\)/);
  assert.match(source, /allowLocal: IS_LOCAL_RUNTIME && URL_PARAMS.get\('publicPreview'\) !== '1'/);
  assert.doesNotMatch(source, /function checkReachable\(/);
  assert.doesNotMatch(source, /mode: 'no-cors'/);
  assert.match(source, /servicePanelOpener = opener/);
});

test('the service panel lets a visitor choose a house and open its source safely', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="serviceSelect" aria-label="집별 프로젝트 선택"/);
  assert.match(html, /<a[^>]+id="serviceRepoBtn"[^>]+rel="noopener noreferrer"/);
});
