import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, relative } from 'node:path';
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

test('the build finds every module the planet imports, and gives each file one address', async () => {
  const output = mkdtempSync(join(tmpdir(), 'mini-planet-release-'));
  try {
    const run = spawnSync(process.execPath, [resolve(root, 'scripts/build-site.mjs'), '--out', output], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const built = (path) => readFileSync(join(output, path), 'utf8'), list = (path, name) => JSON.parse(built(path).match(new RegExp(`const ${name} = (.*);`))[1]);
    const release = list('src/boot.js', 'RELEASE');
    assert.match(release, /^[0-9a-f]{8}$/);
    assert.equal(list('sw.js', 'RELEASE'), release);

    const asked = list('src/boot.js', 'WORLD_MODULES').map((path) => new URL(path, 'https://a.b/src/boot.js').href), found = new Set(['https://a.b/src/main.js?v=' + release]);
    for (const url of found) for (const [, path] of built(new URL(url).pathname.slice(1)).matchAll(/\bfrom\s+['"](\.[^'"]+)['"]/g)) found.add(new URL(path, url).href);
    assert.deepEqual([...asked].sort(), [...found].sort());   // a wrong address here is a second download of the same file
    assert.ok(asked.length > 40 && asked.filter((url) => url.includes('/src/')).every((url) => url.endsWith(`?v=${release}`)));

    const shell = list('sw.js', 'SHELL');
    assert.equal(new Set(shell).size, shell.length);
    for (const url of asked) assert.ok(shell.includes('.' + url.slice('https://a.b'.length)), url);
    for (const path of ['./', './index.html', `./assets/paper/models.bin?v=${release}`, './config/agents.json', './config/stories.json', './manifest.json']) assert.ok(shell.includes(path), path);
    for (const file of ['main.js', 'boot.js']) assert.ok(!/['"]\.\.?\/(?!sw\.js|\.\.\/vendor|vendor)[\w./-]+\.(?:js|bin)['"]/.test(built(`src/${file}`).replace(/'\.\.\/vendor[^']*'/g, '')), `${file}: an address without its release`);
    assert.match(built('index.html'), new RegExp(`src="src/boot\\.js\\?v=${release}"`));

    const again = spawnSync(process.execPath, [resolve(root, 'scripts/build-site.mjs'), '--out', output], { encoding: 'utf8' });
    assert.ok(again.stdout.includes(release), 'the same files are the same release');
  } finally { rmSync(output, { recursive: true, force: true }); }
});

test('the first page asks for the models early, and only a built site keeps files', async () => {
  const boot = await readFile(resolve(root, 'src/boot.js'), 'utf8');
  // The models are the largest download: boot.js starts it, and the reader takes that answer over.
  const reader = await readFile(resolve(root, 'src/world/paper-models.js'), 'utf8');
  const file = reader.match(/const FILE = '\.\.\/\.\.\/(assets\/paper\/models\.bin)'/)[1];
  assert.ok(boot.includes(`globalThis.miniPlanetModels = fetch(new URL('../${file}', import.meta.url))`));
  assert.match(reader, /const early = globalThis\.miniPlanetModels;[\s\S]*?await \(early \? early\.catch\(ask\) : ask\(\)\)/);
  assert.match(boot, /if \(!dev && RELEASE\) askForTheWorldAtOnce\(\);/);
  assert.match(boot, /if \(dev \|\| !RELEASE\) \{\s*navigator\.serviceWorker\.getRegistrations/);

  // Nothing waits in line behind the notice board: the models and both lists are asked for before it.
  assert.ok(source.indexOf('const startupFiles = [') < source.indexOf('const villageBoard = await createVillageBoard();'));
});
