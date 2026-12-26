import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GESTURES } from '../src/world/people.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const main = read('src/main.js'), css = read('src/home.css');
const source = (name) => main.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n?\\}\\n`))[0];

test('every resident answers with a greeting that exists, in both languages', () => {
  for (const path of ['config/agents.json', 'examples/starter/config/agents.json']) {
    for (const { key, greeting } of JSON.parse(read(path)).agents) {
      assert.ok(Object.keys(GESTURES).includes(greeting.gesture), `${path}: ${key}`);
      assert.ok(greeting.lines.ko.length && greeting.lines.ko.length === greeting.lines.en.length, `${path}: ${key}`);
      for (const line of [...greeting.lines.ko, ...greeting.lines.en]) {
        assert.ok(line.length <= 60, `"${line}" fits a speech bubble`);
        assert.doesNotMatch(line.split('{name}').join(''), /[{}]/, 'only the name is filled in');
      }
    }
  }
  const allowed = read('scripts/validate-predeploy.mjs').match(/!\[([^\]]+)\]\.includes\(agent\.greeting\.gesture\)/)[1];
  assert.deepEqual([...allowed.matchAll(/'(\w+)'/g)].map(([, name]) => name), Object.keys(GESTURES));
});

test('greeting again and again shows every greeting, the chosen one first', () => {
  const run = new Function('GESTURES', 'traveller', 'greeted', 'performance', `${source('nextGesture')}; return nextGesture;`);
  let now = 20000;
  const next = run(GESTURES, { gesture: 'hop' }, { at: -Infinity, count: 0 }, { now: () => now });
  const all = Object.keys(GESTURES), seen = all.map(() => (now += 2000, next()));
  assert.equal(seen[0], 'hop');
  assert.deepEqual([...seen].sort(), [...all].sort());
  now += 13000;
  assert.equal(next(), 'hop', 'after a pause it starts with the chosen one');
});

test('in the mirror the traveller keeps turning the same way round', () => {
  const mirror = { turn: 0, shown: 0 };
  const { turnInMirror, faceMirror } = new Function('mirror', `${main.match(/function turnInMirror[\s\S]*?\n\}\n/)[0]}${main.match(/function faceMirror\(\).*\n/)[0]}; return { turnInMirror, faceMirror };`)(mirror);
  turnInMirror(Math.PI);
  turnInMirror(Math.PI);
  assert.equal(mirror.turn, Math.PI * 2, 'the second half goes on from the first');
  faceMirror();
  assert.equal(mirror.turn, Math.PI * 2, 'and facing front does not unwind it');
});

test('the greetings are six boxes of one size', () => {
  assert.doesNotMatch(css, /\.traveller-greetings[^{]*(nth-child|first-child|:has)[^{]*\{[^}]*(flex|width|grid-column)/);
});

test('the loading word dances letter by letter and is read out once', () => {
  for (const [path, words] of [['index.html', '행성을 펼치는 중'], ['en/index.html', 'Unfolding the planet']]) {
    const word = read(path).match(/<p class="loading-word" aria-hidden="true">(.*?)<\/p>/)[1];
    assert.equal(word.replace(/<[^>]+>/g, ''), words);
    assert.match(read(path), /class="loading-said"/);
  }
  assert.match(css, /prefers-reduced-motion/);
});
