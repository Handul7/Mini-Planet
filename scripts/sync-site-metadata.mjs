// Puts the settings of config/ on the pages: index.html, 404.html, the English pages, manifest.json,
// robots.txt and sitemap.xml. Run it after changing a setting or a text of a page (npm run sync).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { localize } from '../src/lang.js';
import { englishManifest, englishPage } from './english-page.mjs';
import { fillPage, publicAddress, readContent } from './page-content.mjs';

const scriptFile = fileURLToPath(import.meta.url);
const defaultRoot = resolve(dirname(scriptFile), '..');

/** Reads the pages and settings in `root` and writes the finished pages into `out`. */
export function syncSiteMetadata({ root = defaultRoot, out = root, logger = console } = {}) {
  const read = (file) => readFileSync(resolve(root, file), 'utf8');
  const write = (file, value) => {
    const target = resolve(out, file);
    if (!existsSync(target) || readFileSync(target, 'utf8') !== value) writeFileSync(target, value);
  };
  const content = readContent(pathToFileURL(`${resolve(root)}/`)), site = localize(content.site, 'ko');
  const url = publicAddress(site.publicUrl), english = site.english !== false, englishUrl = new URL('en/', url).href;

  const pages = Object.fromEntries(['index.html', '404.html'].map((name) => [name, fillPage(read(name), content)]));
  const manifest = { ...JSON.parse(read('manifest.json')), name: site.title, short_name: site.name, description: site.metaDescription };
  const json = (value) => JSON.stringify(value, null, 2) + '\n';
  for (const [name, html] of Object.entries(pages)) write(name, html);
  write('manifest.json', json(manifest));

  if (english) {
    mkdirSync(resolve(out, 'en'), { recursive: true });
    for (const [name, html] of Object.entries(pages)) write(`en/${name}`, englishPage(html, content));
    write('en/manifest.json', json(englishManifest(manifest, content.site)));
  } else {
    for (const name of ['index.html', '404.html', 'manifest.json']) rmSync(resolve(out, 'en', name), { force: true });
  }

  const escape = (value) => value.replaceAll('&', '&amp;');
  write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap.xml', url).href}\n`);
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${(english ? [url, englishUrl] : [url]).map((page) => `\n  <url>\n    <loc>${escape(page)}</loc>\n  </url>`).join('')}\n</urlset>\n`);

  logger.log(`설정을 화면에 반영했습니다: ${url}`);
  return { url, socialImageUrl: new URL('assets/social/og-image.png', url).href };
}

if (process.argv[1] && resolve(process.argv[1]) === scriptFile) syncSiteMetadata();
