// Someone else takes the planet: the example of examples/starter must build, and nothing of the
// present owner may be left on it. This holds for every owner, so the names are read from config/.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listFiles } from '../scripts/release.mjs';
import { createPlanetServer } from '../scripts/serve.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const SKIP = new Set(['.git', '_site', 'node_modules', 'prototypes', '.claude', '__pycache__']);

test('the starter planet builds on its own, with nothing of this one on it', { skip: !existsSync(join(root, 'examples/starter')) }, () => {
  const copy = mkdtempSync(join(tmpdir(), 'mini-planet-starter-'));
  try {
    cpSync(root, copy, { recursive: true, filter: (path) => path === root || !SKIP.has(basename(path)) });
    const run = (...args) => {
      const result = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8' });
      assert.equal(result.status, 0, `${args.join(' ')}\n${result.stdout}\n${result.stderr}`);
      return result.stdout;
    };
    assert.match(run('scripts/start-fresh.mjs'), /--yes/);
    assert.equal(readFileSync(join(copy, 'config/site.json'), 'utf8'), readFileSync(join(root, 'config/site.json'), 'utf8'), 'only shown, not done');
    run('scripts/start-fresh.mjs', '--yes');
    assert.doesNotMatch(run('scripts/validate-predeploy.mjs'), /영어 화면에서도/);
    run('scripts/build-site.mjs');
    run('scripts/validate-site-artifact.mjs', '_site');

    // The characters of this planet are not for others (LICENSE-CHARACTERS.md): the starter has plain residents and pictures of its own.
    const roster = JSON.parse(readFileSync(join(copy, 'config/agents.json'), 'utf8')).agents;
    assert.ok(roster.every(({ visual }) => visual.style === 'villager'));
    for (const picture of ['assets/home/planet-cover.webp', 'assets/home/guide-face.webp', 'assets/social/og-image.png']) assert.ok(existsSync(join(root, 'examples/starter', picture)), picture);

    const { publicUrl } = JSON.parse(readFileSync(join(root, 'config/site.json'), 'utf8'));
    const old = JSON.parse(readFileSync(join(root, 'config/agents.json'), 'utf8')).agents, now = JSON.parse(readFileSync(join(copy, 'config/agents.json'), 'utf8')).agents;
    const names = now.map(({ kor }) => kor), gone = old.map(({ kor }) => kor).filter((name) => name?.length > 1 && !names.includes(name));
    if (new URL(publicUrl).hostname !== 'planet.example') gone.push(new URL(publicUrl).hostname);
    for (const file of listFiles(join(copy, '_site')).filter((name) => /\.(?:html|js|json|xml|txt|css)$/.test(name) && !/^vendor\/|^src\/owner-entry\.js$/.test(name))) {
      const code = file.endsWith('.js'), text = readFileSync(join(copy, '_site', file), 'utf8');
      for (const name of gone) assert.ok(!(code ? text.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '') : text).includes(name), `${file}: ${name}`);
    }
    assert.match(readFileSync(join(copy, '_site/sitemap.xml'), 'utf8'), /https:\/\/planet\.example\/en\//);
  } finally { rmSync(copy, { recursive: true, force: true }); }
});

test('one language is enough, and one resident', () => {
  const copy = mkdtempSync(join(tmpdir(), 'mini-planet-small-'));
  try {
    cpSync(root, copy, { recursive: true, filter: (path) => path === root || !SKIP.has(basename(path)) });
    const edit = `
      import { readFileSync, writeFileSync } from 'node:fs';
      const change = (file, how) => { const value = JSON.parse(readFileSync(file, 'utf8')); how(value); writeFileSync(file, JSON.stringify(value)); };
      change('config/site.json', (site) => { site.english = false; site.publicUrl = 'https://someone.github.io/planet/'; });
      change('config/agents.json', (roster) => { roster.agents.length = 1; });
      change('config/services.json', (catalog) => { catalog.services = {}; catalog.destinations = []; });`;
    for (const args of [['--input-type=module', '-e', edit], ['scripts/sync-site-metadata.mjs'], ['scripts/validate-predeploy.mjs'], ['scripts/build-site.mjs'], ['scripts/validate-site-artifact.mjs', '_site']]) {
      const result = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8' });
      assert.equal(result.status, 0, `${args[0]}\n${result.stdout}\n${result.stderr}`);
    }
    const page = readFileSync(join(copy, '_site/index.html'), 'utf8');
    assert.ok(!existsSync(join(copy, '_site/en')) && !existsSync(join(copy, '_site/_redirects')));
    assert.match(page, /class="start-language"[^>]* hidden>/);
    assert.match(readFileSync(join(copy, '_site/404.html'), 'utf8'), /<base id="siteBase" href="\/planet\/"/);
    assert.doesNotMatch(readFileSync(join(copy, '_site/sw.js'), 'utf8'), /"\.\/en\//);
  } finally { rmSync(copy, { recursive: true, force: true }); }
});

test('the local server answers as the web does, and keeps to its folder', async () => {
  const server = createPlanetServer({ root: join(root, 'examples'), built: true });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    const ask = (path) => fetch(`http://127.0.0.1:${server.address().port}${path}`, { redirect: 'manual' });
    const good = await ask('/starter/config/site.json');
    assert.equal(good.status, 200); assert.match(good.headers.get('content-type'), /application\/json/); assert.equal(good.headers.get('cache-control'), 'no-store');
    for (const path of ['/nothing', '/%2e%2e/package.json', '/..%2fpackage.json', '/starter/.hidden']) assert.equal((await ask(path)).status, 404, path);
    assert.equal((await ask('/%')).status, 400);
    assert.equal((await ask('/starter')).headers.get('location'), '/starter/');
  } finally { server.close(); server.closeAllConnections?.(); }
});
