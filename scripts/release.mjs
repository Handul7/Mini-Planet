// The last step of a build. Every script, style and model of the planet gets the release in its
// address, so that no browser mixes files of two releases, and the two lists of files are made:
// what src/boot.js asks for at once, and what sw.js keeps for a visit without a connection.
// Nobody keeps a version number or a list of files by hand.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { posix, resolve } from 'node:path';

const VERSIONED = /^(?:src\/.+\.(?:js|css)|assets\/paper\/.+\.bin)$/;
const LEFT_OUT = /\.(?:md|txt)$|LICENSE$|^assets\/social\/|^src\/owner-entry\.js$|^agent-status\.json$|(?:^|\/)404\.html$|^(?:robots\.txt|sitemap\.xml)$/;

/** Every file under `directory`, as sorted paths with forward slashes. */
export function listFiles(directory, base = '') {
  return readdirSync(resolve(directory, base), { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)
    .flatMap((entry) => entry.isDirectory() ? listFiles(directory, posix.join(base, entry.name)) : [posix.join(base, entry.name)]);
}

/** The files a module imports before it runs, by path. */
function imports(file, text) {
  return [...text.matchAll(/^\s*(?:(?:import|export)\b[^'"();]*\bfrom\s*|import\s*)['"](\.[^'"]+)['"]/gm)].map(([, path]) => posix.join(posix.dirname(file), path.split('?')[0]));
}

/** `entry` and everything it imports, nearest first. */
export function moduleGraph(entry, read) {
  const found = new Set([entry]);
  for (const file of found) for (const next of imports(file, read(file))) found.add(next);
  return [...found];
}

export function stampRelease(output) {
  const files = listFiles(output), known = new Set(files), read = (file) => readFileSync(resolve(output, file), 'utf8');
  const hash = createHash('sha256');
  for (const file of files) hash.update(`${file}\0`).update(readFileSync(resolve(output, file)));
  const release = hash.digest('hex').slice(0, 8);
  const address = (file) => VERSIONED.test(file) ? `${file}?v=${release}` : file;

  const texts = new Map();
  for (const file of files.filter((name) => /^src\/.+\.js$/.test(name))) {
    texts.set(file, read(file).replace(/(['"])(\.{1,2}\/[\w./-]+\.(?:js|css|bin))\1/g, (whole, quote, path) => {
      const target = posix.join(posix.dirname(file), path);
      // paper-models.js and boot.js name the models as seen from src/ or src/world/, as URLs do.
      if (!known.has(target)) throw new Error(`${file}: 없는 파일을 가리킵니다 (${path})`);
      return VERSIONED.test(target) ? `${quote}${path}?v=${release}${quote}` : whole;
    }));
  }
  for (const page of ['index.html', 'en/index.html'].filter((name) => known.has(name))) {
    texts.set(page, read(page).replace(/((?:src|href)=")((?:\.\.\/)?src\/[\w./-]+\.(?:js|css))"/g, `$1$2?v=${release}"`));
  }

  const set = (file, name, value) => {
    const text = texts.get(file) ?? read(file), line = new RegExp(`^const ${name} = (?:''|\\[\\]);$`, 'm');
    if (!line.test(text)) throw new Error(`${file}에서 ${name}을(를) 찾지 못했습니다.`);
    texts.set(file, text.replace(line, () => `const ${name} = ${JSON.stringify(value)};`));
  };
  const world = moduleGraph('src/main.js', (file) => texts.get(file) ?? read(file));
  const shell = files.filter((file) => !LEFT_OUT.test(file) && file !== 'sw.js' && !/^(?:_|services\/)/.test(file));
  set('src/boot.js', 'RELEASE', release);
  set('src/boot.js', 'WORLD_MODULES', world.map((file) => { const path = posix.relative('src', address(file)); return path.startsWith('.') ? path : `./${path}`; }));
  set('sw.js', 'RELEASE', release);
  set('sw.js', 'SHELL', ['./', ...shell.map((file) => `./${address(file).replace(/^en\/index\.html$/, 'en/')}`)]);
  for (const [file, text] of texts) writeFileSync(resolve(output, file), text);
  return { release, world, shell };
}

