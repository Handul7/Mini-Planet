import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import * as THREE from '../vendor/three/build/three.module.min.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = await readFile(resolve(root, 'src/main.js'), 'utf8');
const extract = (name) => {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, name);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};

test('every model is folded by this project: no downloaded ones and no loader for them', async () => {
  assert.doesNotMatch(source, /gltf|assets\/models/i);
  const files = await readdir(resolve(root, 'assets'), { recursive: true });
  assert.deepEqual(files.filter((name) => /\.(gltf|glb)$/i.test(name)), []);
});

test('static module graph does not load the same source under different versions', async () => {
  const versions = new Map(), seen = new Set();
  async function visit(path) {
    if (seen.has(path)) return;
    seen.add(path);
    const text = await readFile(path, 'utf8');
    for (const [, specifier] of text.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
      if (!specifier.startsWith('.')) continue;
      const url = new URL(specifier, `file://${path}`);
      const target = fileURLToPath(url);
      if (!target.endsWith('.js')) continue;
      if (versions.has(target)) assert.equal(versions.get(target), url.search, `duplicate module: ${relative(root, target)}`);
      versions.set(target, url.search);
      await visit(target);
    }
  }
  await visit(resolve(root, 'src/main.js'));
  assert.ok(versions.size > 20);
});

test('the first page asks at once for every module the planet imports, and for its models', async () => {
  const boot = await readFile(resolve(root, 'src/boot.js'), 'utf8');
  const asked = [...boot.slice(boot.indexOf('const WORLD_MODULES = ['), boot.indexOf('];', boot.indexOf('const WORLD_MODULES = ['))).matchAll(/'([^']+)'/g)].map((match) => match[1]);
  const imported = new Map([[resolve(root, 'src/main.js'), boot.match(/main\.js\?\$\{dev \? `dev=\$\{Date\.now\(\)\}` : '(v=\d+)'\}/)[1]]]);
  async function visit(path) {
    for (const [, specifier] of (await readFile(path, 'utf8')).matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) {
      const url = new URL(specifier, `file://${path}`), target = fileURLToPath(url);
      if (imported.has(target)) continue;
      imported.set(target, url.search.slice(1));
      await visit(target);
    }
  }
  await visit(resolve(root, 'src/main.js'));
  const expected = [...imported].map(([path, version]) => relative(root, path).replaceAll('\\', '/') + (version ? `?${version}` : ''));
  assert.deepEqual([...asked].sort(), expected.sort());   // a wrong version here is a second download of the same file
  assert.equal(new Set(asked).size, asked.length);

  // The models are the largest download: boot.js starts it, and the reader takes that answer over.
  const reader = await readFile(resolve(root, 'src/world/paper-models.js'), 'utf8');
  const file = reader.match(/const FILE = '\.\.\/\.\.\/(assets\/paper\/models\.bin\?v=\d+)'/)[1];
  assert.ok(boot.includes(`globalThis.miniPlanetModels = fetch(new URL('../${file}', import.meta.url))`));
  assert.match(reader, /const early = globalThis\.miniPlanetModels;[\s\S]*?await \(early \? early\.catch\(ask\) : ask\(\)\)/);
  assert.match(boot, /if \(!dev\) askForTheWorldAtOnce\(\);/);
  assert.ok((await readFile(resolve(root, 'sw.js'), 'utf8')).includes(`'./${file}'`));

  // Nothing waits in line behind the notice board: the models and both lists are asked for before it.
  assert.ok(source.indexOf('const startupFiles = [') < source.indexOf('const villageBoard = await createVillageBoard();'));
});
