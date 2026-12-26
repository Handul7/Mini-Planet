import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The planet asks for a browser of 2021 or later (Chrome 89, Safari 15, Firefox 89: the first with a
// top-level await). What came after that is either left alone or has something older beside it.
const root = fileURLToPath(new URL('..', import.meta.url));
const walk = (path) => statSync(path).isDirectory() ? readdirSync(path).filter((name) => name !== '.DS_Store').flatMap((name) => walk(join(path, name))) : [path];
const files = ['index.html', '404.html', 'src', 'assets', 'vendor', 'config', 'agent-status.json', 'agent-results.json', 'manifest.json', 'sw.js', 'favicon.ico']
  .flatMap((entry) => walk(resolve(root, entry))).map((path) => relative(root, path));
const own = (type) => files.filter((path) => extname(path) === type && !path.startsWith('vendor/'));
const read = (path) => readFileSync(resolve(root, path), 'utf8');

test('every file has a short, plain name that no system or server reads differently', () => {
  for (const path of files) {
    assert.match(path, /^[A-Za-z0-9._/-]+$/, path);
    assert.ok(path.length <= 64, `${path} is long`);
    assert.ok(path.split('/').every((part) => part.length <= 40 && !part.startsWith('.') && !part.endsWith('.')), path);
    if (!path.endsWith('LICENSE')) assert.match(path, /\.(html|js|css|json|bin|jpg|png|webp|ico|woff2|md|txt)$/, `${path}: a type every server knows`);
  }
  assert.equal(new Set(files.map((path) => path.toLowerCase())).size, files.length, 'names that differ only in case are one file on Windows and macOS');
});

test('no script leans on what a browser of 2021 does not know', () => {
  const later = /\.at\(-|Object\.hasOwn\(|Object\.groupBy|structuredClone|\.findLast|\.toSorted|\.toReversed|\.toSpliced|\.replaceAll\(|AbortSignal\.(timeout|any)\(|Promise\.withResolvers|\(\?<[=!]|static \{/;
  for (const path of [...own('.js')]) {
    read(path).split('\n').forEach((line, i) => assert.doesNotMatch(line, later, `${path}:${i + 1}`));
  }
  // Safari only got this one in 2022: always asked for before it is used.
  assert.match(read('src/main.js'), /typeof window\.requestIdleCallback === 'function'/);
});

test('newer style values stand behind a plain one', () => {
  for (const path of own('.css')) {
    const css = read(path).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [block] of css.matchAll(/\{[^{}]*\}/g)) {
      const lines = block.slice(1, -1).split(';').map((line) => line.trim()).filter(Boolean);
      lines.forEach((line, i) => {
        if (/\d(dvh|svh|lvh)\b/.test(line)) assert.equal(lines[i - 1]?.replace(/\s/g, ''), line.replace(/(\d)[dsl]vh/g, '$1vh').replace(/\s/g, ''), `${path}: ${line}`);
        if (/color-mix\(|oklch\(/.test(line)) assert.match(lines[i - 1] ?? '', new RegExp(`^(${line.split(':')[0]}|border)\\s*:`), `${path}: ${line}`);
      });
    }
  }
});

test('what is published leaves the review tools at home', async () => {
  const main = read('src/main.js');
  assert.equal(main.split('// <dev-only>').length, 2);
  assert.equal(main.split('// </dev-only>').length, 2);
  assert.ok(main.indexOf('window.devPlanet = {') > main.indexOf('// <dev-only>') && main.indexOf('window.devPlanet = {') < main.indexOf('// </dev-only>'));
  assert.doesNotMatch(main.replace(/\/\/ <dev-only>[\s\S]*\/\/ <\/dev-only>/, ''), /window\.devPlanet/);
});
