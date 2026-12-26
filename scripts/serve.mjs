// Opens the planet on this computer: npm start. A change in config/, index.html or src/ shows on the
// next reload. npm run preview serves _site, the files as they will be published.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncSiteMetadata } from './sync-site-metadata.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.bin': 'application/octet-stream',
};

/** `built` serves the finished site in `root`; otherwise `root` is the project, and its pages are refreshed first. */
export function createPlanetServer({ root, built = false, logger = console }) {
  const base = resolve(root);
  const page = (response, status, html, head) => {
    response.writeHead(status, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
    response.end(head ? undefined : html);
  };
  return createServer((request, response) => {
    const head = request.method === 'HEAD';
    if (!head && request.method !== 'GET') { response.writeHead(405).end(); return; }
    let path;
    try { path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); } catch { response.writeHead(400).end(); return; }
    let file = resolve(base, `.${path}`);
    const inside = (file === base || file.startsWith(base + sep)) && !path.split('/').some((part) => part.startsWith('.')) && !path.includes('\0');
    const isPage = path.endsWith('/') || path.endsWith('.html') || path.endsWith('manifest.json');
    if (!built && isPage) {
      try { syncSiteMetadata({ root: base, logger: { log() {} } }); }
      catch (error) {
        logger.error(`설정을 읽지 못했습니다: ${error.message}`);
        page(response, 500, `<!doctype html><meta charset="utf-8"><title>설정 오류</title><p>설정을 읽지 못했습니다.</p><pre>${error.message.replace(/[&<]/g, (c) => c === '&' ? '&amp;' : '&lt;')}</pre>`, head);
        return;
      }
    }
    if (inside && existsSync(file) && statSync(file).isDirectory()) {
      if (!path.endsWith('/')) { response.writeHead(302, { Location: `${encodeURI(path)}/`.replace(/^\/+/, '/') }).end(); return; }
      file = resolve(file, 'index.html');
    }
    if (inside && existsSync(file)) {
      response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Content-Length': statSync(file).size, 'Cache-Control': 'no-store' });
      if (head) response.end(); else createReadStream(file).on('error', () => response.destroy()).pipe(response);
      return;
    }
    // As on the web: the nearest 404 page. Here the planet always lives at the top address.
    const lost = [path.startsWith('/en/') ? 'en/404.html' : '', '404.html'].find((name) => name && existsSync(resolve(base, name)));
    if (!lost) { response.writeHead(404).end(); return; }
    page(response, 404, readFileSync(resolve(base, lost), 'utf8').replace(/(<base id="siteBase" href=")[^"]*/, '$1/'), head);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const built = process.argv.includes('--built'), project = fileURLToPath(new URL('..', import.meta.url));
  const root = built ? resolve(project, '_site') : project, port = Number(process.env.PORT) || 4175;
  if (built && !existsSync(resolve(root, 'index.html'))) { console.error('_site가 없습니다. 먼저 npm run build를 실행하세요.'); process.exit(1); }
  createPlanetServer({ root, built })
    .on('error', (error) => { console.error(error.code === 'EADDRINUSE' ? `${port}번 포트를 이미 쓰고 있습니다. PORT=4176처럼 다른 번호를 주세요.` : error.message); process.exit(1); })
    .listen(port, '127.0.0.1', () => console.log(`${built ? '배포본' : '행성'}: http://localhost:${port}/  (끝내기: Ctrl+C)`));
}
