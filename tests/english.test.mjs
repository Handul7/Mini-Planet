import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { WORDS } from '../src/lang-en.js';
import { isPair, t, localize, residentName, siteFile } from '../src/lang.js';
import { englishPage, englishManifest } from '../scripts/english-page.mjs';
import { readContent } from '../scripts/page-content.mjs';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const KOREAN = /[가-힣]/;
const sources = readdirSync(new URL('../src/', import.meta.url)).filter((name) => name.endsWith('.js') && !name.startsWith('lang'))
  .map((name) => [name, read(`src/${name}`)]);

// Texts looked up in the code: t('…'), t`…${…}…` and the tables given to localize().
const asked = new Set();
for (const [, source] of sources) {
  for (const [, text] of source.matchAll(/\bt\('((?:[^'\\]|\\.)*)'\)/g)) asked.add(text);
  for (const [, text] of source.matchAll(/\bt\(.*? \? '([^']*)' : '[^']*'\)/g)) asked.add(text);
  for (const [, text] of source.matchAll(/\bt\(.*? \? '[^']*' : '([^']*)'\)/g)) asked.add(text);
  for (const at of source.matchAll(/\bt`/g)) {
    let i = at.index + 2, key = '';
    for (; source[i] !== '`'; i++) {
      if (source.startsWith('${', i)) {
        for (let depth = 0; ; i++) {
          if (source[i] === '{') depth++;
          else if (source[i] === '}' && !--depth) break;
        }
        key += '{}';
      } else key += source[i];
    }
    asked.add(key);
  }
  for (const at of source.matchAll(/\blocalize\(\{/g)) {
    const table = source.slice(at.index, source.indexOf('\n})', at.index) > 0 ? source.indexOf('\n})', at.index) : source.indexOf('\n  })', at.index));
    for (const [, text] of table.slice(0, table.search(/\n\s*\}\)/) > 0 ? table.search(/\n\s*\}\)/) : undefined).matchAll(/'([^'\n]*[가-힣][^'\n]*)'/g)) asked.add(text);
  }
}
for (const name of ['오리온', '전갈', '사자', '백조', '페가수스', '목동', '큰곰']) asked.add(name);
// …and a word of the samples that the planet knows itself, such as a state.
const NOTES = new Set([...read('scripts/build-site.mjs').match(/const NOTES = new Set\(\[([\s\S]*?)\]\)/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]));
const collect = (value) => {
  if (isPair(value)) return;   // it holds its own English
  if (typeof value === 'string') asked.add(value);
  else if (value && typeof value === 'object') for (const [key, part] of Object.entries(value)) if (!key.startsWith('_') && !NOTES.has(key)) collect(part);
};
for (const file of ['agent-results.json', 'agent-status.json']) collect(JSON.parse(read(file)));
for (const text of asked) if (!KOREAN.test(text)) asked.delete(text);

test('every Korean text a visitor can meet has its English, and no English is left over', () => {
  assert.ok(asked.size > 200, `${asked.size} texts`);
  assert.deepEqual([...asked].filter((text) => !Object.prototype.hasOwnProperty.call(WORDS, text.replace(/\\n/g, '\n'))), []);
  assert.deepEqual(Object.keys(WORDS).filter((text) => !asked.has(text) && !asked.has(text.replace(/\n/g, '\\n'))), []);
  for (const [korean, english] of Object.entries(WORDS)) {
    assert.doesNotMatch(english, KOREAN, korean);
    const values = (korean.match(/\{\}/g) ?? []).length, given = english.match(/\{\d?\}/g) ?? [];
    assert.equal(given.length, values, `${korean}: a value is lost or made up`);
    if (given.some((slot) => slot !== '{}')) assert.deepEqual([...given].sort(), Array.from({ length: values }, (_, i) => `{${i + 1}}`), korean);
  }
});

test('no visitor text in the planet itself goes round the language helper', () => {
  let main = read('src/main.js').replace(/\/\/ <dev-only>[\s\S]*\/\/ <\/dev-only>/, '');
  main = main.slice(main.indexOf('(function wireAgentDashboard() {'));
  main.split('\n').forEach((line) => {
    const code = line.replace(/\/\/.*$/, '').replace(/\/[^/]*\/[a-z]*\.test\(/g, '').replace(/console\.\w+\(.*$/, '').replace(/`[^`]*`/g, '');
    for (const found of code.matchAll(/(.{0,2})(['`])[^'`]*[가-힣]/g)) if (found[2] === '\'') assert.match(found[1], /t\($/, line.trim());
  });
});

test('Korean stays the language of the planet, and values find their place', () => {
  assert.equal(t('장미'), '장미');
  assert.equal(t('확인#card'), '확인');
  assert.equal(t`${3}분 전`, '3분 전');
  const table = { a: '봄' };
  assert.deepEqual(localize(table), table);
  const both = { name: { ko: '장미', en: 'Rose' }, lines: { ko: ['하나', '둘'], en: ['one'] }, plain: 'B-612', half: { ko: '봄' } };
  assert.deepEqual(localize(both), { name: '장미', lines: ['하나', '둘'], plain: 'B-612', half: '봄' });
  assert.deepEqual(localize(both, 'en'), { name: 'Rose', lines: ['one'], plain: 'B-612', half: '봄' });
  const rodi = { name: 'Rodi', kor: '로디' };
  assert.deepEqual([residentName(rodi), residentName(rodi, 'en'), residentName({ name: 'Haru' }), residentName({ kor: '하루' }, 'en')], ['로디', 'Rodi', 'Haru', '하루']);
  assert.match(read('src/main.js'), /AGENT_CONFIG = [^\n]*kor: residentName\(agent\)/, 'every name on the planet goes this way');
  assert.match(siteFile('config/site.json'), /\/config\/site\.json$/);
  assert.equal(siteFile('https://example.org/a.json'), 'https://example.org/a.json');
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', `
    globalThis.document = { documentElement: { lang: 'en' } };
    const { t, localize, LANG } = await import(${JSON.stringify(new URL('../src/lang.js', import.meta.url).href)});
    const tools = (await import(${JSON.stringify(new URL('../src/agent-activity.js', import.meta.url).href)})).createAgentActivityTools();
    const place = await import(${JSON.stringify(new URL('../src/place.js', import.meta.url).href)});
    console.log(JSON.stringify([LANG, t('확인#card'), t\`\${3}분 전\`, t\`\${'Now'} \${'Seoul'} 하늘 · \${'Winter'} · \${'Orion'}\`, localize({ a: ['봄', 7, null] }),
      tools.isWorkingStatus(t('작업 중')), tools.isReviewStatus(t('검증 중')), tools.isErrorStatus(t('오류')), tools.isCompletedStatus(t('완료')),
      tools.agentActivityMode({ state: t('대기 중') }), place.guessPlace('Asia/Tokyo').name, place.SEOUL.name]));`], { encoding: 'utf8' });
  assert.equal(run.stderr, '');
  assert.deepEqual(JSON.parse(run.stdout), ['en', 'Done', '3 min ago', 'Now, the sky over Seoul · Winter · Orion', { a: ['Spring', 7, null] },
    true, true, true, true, 'idle', 'Tokyo', 'Seoul']);
});

test('the English page is made from the Korean one, and each leads to the other', () => {
  const content = readContent(new URL('../', import.meta.url)), home = new URL(content.site.publicUrl).href;
  const korean = read('index.html'), english = englishPage(korean, content);
  if (content.site.english !== false) {
    for (const page of ['index.html', '404.html']) assert.equal(read(`en/${page}`), englishPage(read(page), content), 'run npm run sync');
    assert.deepEqual(JSON.parse(read('en/manifest.json')), englishManifest(JSON.parse(read('manifest.json')), content.site));
  }
  assert.match(english, /<html lang="en">/);
  if (content.site.english !== false) {
    assert.ok(english.includes(`rel="canonical" href="${home}en/"`));
    for (const page of [korean, english]) for (const [language, url] of [['ko', ''], ['en', 'en/'], ['x-default', '']]) {
      assert.ok(page.includes(`hreflang="${language}" href="${home}${url}"`), language);
    }
  }
  assert.match(korean, /class="start-language" data-language href="en\/"[^>]*>English</);
  assert.match(english, /class="start-language" data-language href="\.\.\/"[^>]*>한국어</);
  assert.match(english, /id="ownerEntrance" href="\.\.\/\?owner=1"/);
  // Only the owner's layout tools stay Korean, and the word that leads back.
  const shown = english.replace(/<div class="editor" id="editorBar"[\s\S]*?(?=<div class="agentbar card")/, '').replace(/>한국어</g, '');
  assert.doesNotMatch(shown, KOREAN);
  for (const sheet of ['src/style.css', 'src/home.css']) for (const [, rule] of read(sheet).matchAll(/([^{}\n]+\{[^{}]*content *: *['"][^'"]*[가-힣])/g)) assert.match(rule, /:lang\(ko\)/, rule);
  const ids = (page) => [...page.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids(english), ids(korean));
  for (const [, path] of english.matchAll(/(?:src|href)="(\.\.\/[^"?#]+)/g)) assert.ok(readFileSync(new URL(path, new URL('../en/', import.meta.url))), path);
});
