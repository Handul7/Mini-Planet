// Everything that is checked before a release, in one command: npm run check.
import { spawn, spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), node = process.execPath;
const run = (command, args) => new Promise((done) => {
  let text = '';
  const child = spawn(command, args, { cwd: root });
  child.stdout.on('data', (data) => { text += data; });
  child.stderr.on('data', (data) => { text += data; });
  child.on('error', (error) => done({ ok: false, text: error.message }));
  child.on('close', (code) => done({ ok: code === 0, text }));
});
const inOrder = async (...steps) => {
  let text = '';
  for (const step of steps) { const result = await run(node, step); text += result.text; if (!result.ok) return { ok: false, text }; }
  return { ok: true, text };
};

const synced = await run(node, ['scripts/sync-site-metadata.mjs']);
if (!synced.ok) { console.error(synced.text); process.exit(1); }
const tests = readdirSync(resolve(root, 'tests'));
const jobs = [
  ['설정과 화면', inOrder(['scripts/validate-predeploy.mjs'])],
  ['코드 검사', inOrder(['--test', ...tests.filter((name) => name.endsWith('.test.mjs')).map((name) => `tests/${name}`)])],
  ['배포본', inOrder(['scripts/build-site.mjs'], ['scripts/validate-site-artifact.mjs', '_site'])],
];
// The owner's feed for a home server is written in Python; without Python it is simply not used.
const python = ['python3', 'python'].find((name) => spawnSync(name, ['--version']).status === 0);
if (python && tests.includes('test_owner_feed.py')) jobs.push(['관리자 피드', run(python, ['-m', 'unittest', 'tests/test_owner_feed.py'])]);

let failed = 0;
for (const [name, job] of jobs) {
  const { ok, text } = await job;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) { failed++; console.log(text.slice(Math.max(0, text.indexOf('✖ failing tests:'))).trim()); continue; }
  for (const line of text.split('\n')) if (/^(?:⚠|!|공개 파일)|경고/.test(line)) console.log(`  ${line}`);
}
console.log(failed ? '\n고칠 곳이 있습니다.' : '\n배포할 준비가 됐습니다.');
process.exitCode = failed ? 1 : 0;
