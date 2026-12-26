import {
  copyFileSync,
  writeFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
import { readContent, redirects } from './page-content.mjs';
import { listFiles, stampRelease } from './release.mjs';
import { syncSiteMetadata } from './sync-site-metadata.mjs';

const publicEntries = [
  'index.html',
  '404.html',
  'src',
  'assets',
  'vendor',
  'config',
  'agent-status.json',
  'agent-results.json',
  'manifest.json',
  'robots.txt',
  'sitemap.xml',
  'sw.js',
  'favicon.ico',
  'LICENSE',
  'LICENSE-CHARACTERS.md',
];
const excludedNames = new Set(['.DS_Store', 'services.local.json', 'site.json', 'README.md']);   // site.json is on the pages already

function outputFromArgs() {
  const index = process.argv.indexOf('--out');
  if (index < 0) return resolve(root, '_site');
  const value = process.argv[index + 1];
  if (!value) throw new Error('--out 뒤에 출력 디렉터리가 필요합니다.');
  return resolve(value);
}

function copyPublicTree(source, destination) {
  const details = lstatSync(source);
  if (details.isSymbolicLink()) throw new Error(`배포 경계에서 심볼릭 링크를 허용하지 않습니다: ${source}`);
  if (details.isDirectory()) {
    mkdirSync(destination, { recursive: true });
    for (const name of readdirSync(source).sort()) {
      if (name.startsWith('.') || excludedNames.has(name)) continue;
      copyPublicTree(join(source, name), join(destination, name));
    }
    return;
  }
  if (!details.isFile()) throw new Error(`지원하지 않는 배포 항목입니다: ${source}`);
  mkdirSync(dirname(destination), { recursive: true });
  const path = relative(root, source).split(sep).join('/');
  if (/^src\/.+\.js$/.test(path)) writeFileSync(destination, forVisitors(readFileSync(source, 'utf8')));
  else if (/^config\/.+\.json$/.test(path)) {
    writeFileSync(destination, JSON.stringify(JSON.parse(readFileSync(source, 'utf8')), (key, value) => key.startsWith('_') || NOTES.has(key) ? undefined : value));
  } else copyFileSync(source, destination);
}

/** What config/agents.json notes about the residents and the planet never shows. */
const NOTES = new Set(['concept', 'vibe', 'archetypeSummary', 'relationshipSummary', 'mannerisms', 'stylisticAvoid', 'finalFeeling',
  'permissions', 'approvalRequiredFor', 'restrictions', 'principles', 'riskLevels', 'resultSpaceStrategy']);

/** What a visitor's browser has no use for: the review tools of `?dev=1`, and lines that are only comment. */
function forVisitors(text) {
  return text
    .replace(/^\/\/ <dev-only>[\s\S]*?^\/\/ <\/dev-only>\n/gm, '')
    .replace(/^[ \t]*\/\*[\s\S]*?\*\/[ \t]*\n/gm, '')
    .replace(/^[ \t]*\/\/.*\n/gm, '');
}

const output = outputFromArgs();
const defaultOutput = resolve(root, '_site');
const temporaryRelative = relative(resolve(tmpdir()), output);
const isTemporaryOutput = temporaryRelative && !temporaryRelative.startsWith('..') && !temporaryRelative.startsWith('/');
if (output !== defaultOutput && !isTemporaryOutput) {
  throw new Error('배포 출력은 저장소의 _site 또는 시스템 임시 디렉터리만 사용할 수 있습니다.');
}
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

for (const entry of publicEntries) {
  const source = resolve(root, entry);
  if (!existsSync(source)) throw new Error(`필수 공개 항목이 없습니다: ${entry}`);
  copyPublicTree(source, resolve(output, entry));
}
syncSiteMetadata({ root, out: output, logger: { log() {} } });
const { release } = stampRelease(output);

const passedOn = redirects(readContent(new URL('../', import.meta.url)));
for (const { path, html } of passedOn) {
  mkdirSync(resolve(output, path), { recursive: true });
  writeFileSync(resolve(output, path, 'index.html'), html);
}
if (passedOn.length) writeFileSync(resolve(output, '_redirects'), passedOn.map(({ from, upstream }) => `${from} ${upstream} 302\n`).join(''));
// Other sites may not put the planet in a frame; browsers only accept this rule as a header.
writeFileSync(resolve(output, '_headers'), "/*\n  Content-Security-Policy: frame-ancestors 'self'\n  X-Frame-Options: SAMEORIGIN\n");

const files = listFiles(output), bytes = files.reduce((sum, file) => sum + lstatSync(resolve(output, file)).size, 0);
console.log(`정적 배포본 생성: ${output} (${release})`);
console.log(`공개 파일 ${files.length}개 · ${(bytes / 1024 / 1024).toFixed(2)} MiB`);
