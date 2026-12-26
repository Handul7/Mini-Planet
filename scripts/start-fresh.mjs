// Clears the planet for a new owner: the example of examples/starter takes the place of the present
// residents, services and stories. npm run starter shows what would change, npm run starter -- --yes does it.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { listFiles } from './release.mjs';
import { syncSiteMetadata } from './sync-site-metadata.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), starter = resolve(root, 'examples/starter');
const replaced = listFiles(starter), removed = ['tests/my-planet.test.mjs'].filter((file) => existsSync(resolve(root, file)));
if (!process.argv.includes('--yes')) {
  console.log(`예시 행성으로 바꿀 파일:\n${replaced.map((file) => `  ${file}`).join('\n')}`);
  if (removed.length) console.log(`지울 파일 (지금 행성의 내용만 확인하는 검사):\n${removed.map((file) => `  ${file}`).join('\n')}`);
  console.log('\n지금 내용은 사라집니다. 남기려면 먼저 커밋하거나 복사해 두세요.\n바꾸려면: npm run starter -- --yes');
} else {
  cpSync(starter, root, { recursive: true });
  for (const file of removed) rmSync(resolve(root, file));
  syncSiteMetadata({ logger: { log() {} } });
  console.log('예시 행성으로 바꿨습니다. npm start로 열어 보세요.\n다음: config/site.json의 이름과 publicUrl부터 고치면 됩니다. (docs/make-it-yours.md)');
}
