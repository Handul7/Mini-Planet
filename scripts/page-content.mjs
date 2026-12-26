// What the settings in config/ say on the pages themselves: index.html, 404.html and their English
// twins. An element marked data-site="…" gets its content here, and is never edited by hand.
import { readFileSync } from 'node:fs';
import { localize, residentName } from '../src/lang.js';
import { serviceUrl, serviceDetails } from '../src/service-catalog.js';

const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const say = (lang, ko, en) => lang === 'en' ? en : ko;

/** The settings the pages are made from. `root` is a file URL that ends in a slash. */
export function readContent(root) {
  const json = (name) => JSON.parse(readFileSync(new URL(`config/${name}.json`, root), 'utf8'));
  return { site: json('site'), catalog: json('services'), roster: json('agents'), runtime: json('runtime') };
}

export function publicAddress(value) {
  let url;
  try { url = new URL(String(value || '')); } catch { url = null; }
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error('config/site.json publicUrl은 인증·쿼리·해시가 없는 공개 HTTPS URL이어야 합니다.');
  }
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url.href;
}

/** The list of services, as links that work before any JavaScript. */
export function serviceDoors({ site, catalog }, lang = 'ko') {
  const { services = {}, destinations = [] } = localize(catalog, lang);
  const entries = [...destinations, ...Object.values(services)].flatMap((service) => {
    const { status, url } = serviceDetails(service);
    if (status !== 'public' || !url) return [];
    return [{ name: service.name, desc: service.shortDescription || service.desc || '', href: url, mark: service.mark || '◇', address: new URL(url).hostname }];
  });
  entries.push({ name: say(lang, '에이전트 관제실', 'Agent control room'), desc: localize(site.agentsDoor ?? '', lang), href: '?visit=agents', mark: '✧', address: localize(site.name, lang) });
  return entries.map(({ name, desc, href, mark, address }) =>
    `<a class="service-door" href="${escape(href)}"><span class="door-mark" aria-hidden="true">${escape(mark)}</span><span class="door-copy"><small>${escape(address)}</small><strong>${escape(name)}</strong><span>${escape(desc)}</span></span><b aria-hidden="true">↗</b></a>`
  ).join('\n        ');
}

/** Doors on the cover picture. src/home.css knows where these three houses stand in it (.map-yul …). */
const ON_THE_COVER = ['yul', 'jarvis', 'ludwig'];
function coverDoors({ catalog }, lang) {
  const { services = {}, destinations = [] } = localize(catalog, lang);
  const doors = new Map();
  for (const [house, entry] of [...destinations.map((entry) => [entry.house, entry]), ...Object.entries(services)]) {
    const { url, status } = serviceDetails(entry);
    if (status === 'public' && url && ON_THE_COVER.includes(house) && !doors.has(house)) doors.set(house, { url, name: entry.name });
  }
  return [...doors].map(([house, { url, name }]) =>
    `<a class="map-door map-${house}" href="${escape(url)}" aria-label="${escape(say(lang, `${name} 열기`, `Open ${name}`))}"><span>${escape(name)}</span></a>`).join('\n          ');
}

function links({ site }, lang) {
  const { developer } = localize({ developer: site.developer ?? {} }, lang);
  return [
    [site.homepageUrl, say(lang, '홈페이지 ↗', 'Home page ↗')],
    [developer.url, [say(lang, '개발자', 'Made by'), developer.name].filter(Boolean).join(' ') + ' ↗'],
    [site.githubUrl, say(lang, '소스 코드 ↗', 'Source code ↗')],
  ].flatMap(([value, name]) => {
    const url = serviceUrl(value);
    return url ? [`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(name)}</a>`] : [];
  }).join('');
}

/** The name in large letters, its last word on a line of its own. */
function heading(name, line) {
  const words = String(name).trim().split(/\s+/), last = words.pop();
  return line(words.map(escape).join(' '), escape(last));
}

/** Everything a page takes from the settings: the content of marked elements, and attributes by id. */
function pageValues(content, lang) {
  const site = localize(content.site, lang), { team = {}, agents = [] } = localize(content.roster, lang), { publication } = localize(content.runtime ?? {}, lang);
  const url = publicAddress(site.publicUrl), english = site.english !== false, englishUrl = english ? new URL('en/', url).href : url;
  const here = lang === 'en' ? englishUrl : url, picture = new URL('assets/social/og-image.png', url).href;
  const owner = site.ownerUrl ? new URL(site.ownerUrl) : null;
  if (owner && (owner.protocol !== 'https:' || owner.username || owner.password)) throw new Error('관리자 주소는 공개 가능한 HTTPS 로그인 페이지여야 합니다.');
  const guide = agents.find(({ key }) => key === team.orchestrator) ?? agents[0] ?? {};
  const teamName = team.displayName || team.name || say(lang, '에이전트', 'Agents');
  const texts = {
    documentTitle: escape([site.title, site.subtitle].filter(Boolean).join(' | ')),
    title: escape(site.title),
    lostTitle: escape([say(lang, '없는 페이지', 'Page not found'), site.title].filter(Boolean).join(' | ')),
    host: escape(new URL(url).hostname),
    byline: escape(site.byline ?? ''),
    heading: heading(site.name, (first, last) => `${first} <span>${last}<i aria-hidden="true">.</i></span>`),
    coverHeading: heading(site.name, (first, last) => `${first && `${first}<br>`}<em>${last}</em><span aria-hidden="true">.</span>`),
    brand: `${escape(site.name)}<span>.</span>`,
    welcome: [site.welcome ?? []].flat().map(escape).join('<br>'),
    guide: escape(residentName(guide, lang)),
    team: `✦ ${escape(teamName)}`,
    notice: escape([publication?.label, publication?.notice].filter(Boolean).join(' · ')),
    doors: serviceDoors(content, lang),
    coverDoors: coverDoors(content, lang),
    links: links(content, lang),
    rights: escape(site.rights ?? ''),
  };
  for (const [name, entry] of Object.entries(site.menu ?? {})) {
    texts[`menu.${name}.title`] = escape(entry.title ?? '');
    texts[`menu.${name}.note`] = escape(entry.note ?? '');
  }
  return { texts, english, attributes: {
    siteBase: ['href', new URL(url).pathname],
    appName: ['content', site.title],
    siteDescription: ['content', site.metaDescription], ogDescription: ['content', site.metaDescription], twitterDescription: ['content', site.metaDescription],
    ogSiteName: ['content', site.title], ogTitle: ['content', site.title], twitterTitle: ['content', site.title],
    ogUrl: ['content', here], ogImage: ['content', picture], twitterImage: ['content', picture],
    ogImageAlt: ['content', [site.title, site.shareImageAlt].filter(Boolean).join(' — ')],
    canonicalUrl: ['href', here], koreanUrl: ['href', url], defaultUrl: ['href', url], englishUrl: ['href', englishUrl],
    ownerEntrance: ['href', owner?.href || `${lang === 'en' ? '../' : ''}?owner=1`],
  } };
}

function apply(html, { texts, attributes, english }) {
  let page = html.replace(/(<([a-z][\w-]*)\b[^>]*\bdata-site="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g, (_, open, tag, key, old, close) => {
    if (!(key in texts)) throw new Error(`config/site.json에 없는 문구입니다: ${key}`);
    return open + texts[key] + close;
  });
  page = page.replace(/<[a-z][^>]*\bid="(\w+)"[^>]*>/g, (tag, id) => {
    if (!(id in attributes)) return tag;
    const [name, value] = attributes[id], at = new RegExp(`(\\s${name}=")[^"]*(")`);
    if (!at.test(tag)) throw new Error(`#${id}에 ${name} 속성이 없습니다.`);
    return tag.replace(at, (_, start, end) => start + escape(value ?? '') + end);
  });
  return page.replace(/<a\b[^>]*\bdata-language\b[^>]*>/g, (tag) => tag.replace(/ hidden(?=[ >])/, '').replace(/>$/, english ? '>' : ' hidden>'));
}

export const fillPage = (html, content, lang = 'ko') => apply(html, pageValues(content, lang));

/** The page with nothing of the settings in it, so that only the page's own words are left to translate. */
export function emptyPage(html, content) {
  const values = pageValues(content, 'en'), clear = (object, value) => Object.fromEntries(Object.entries(object).map(([key, old]) => [key, value(old)]));
  return apply(html, { ...values, texts: clear(values.texts, () => ''), attributes: clear(values.attributes, ([name]) => [name, '']) });
}

/** A service with an `upstream` is reached through an address of this site, which passes the visitor on. */
export function redirects({ catalog, site }) {
  const here = publicAddress(site.publicUrl);
  return Object.values(localize(catalog, 'ko').services ?? {}).flatMap((service) => {
    if (!service.upstream) return [];
    const upstream = serviceUrl(service.upstream), from = serviceUrl(service.url);
    if (!upstream || !from || upstream === from || !from.startsWith(here) || !from.endsWith('/')) {
      throw new Error(`config/services.json: ${service.name}의 upstream을 쓰려면 url이 이 사이트 안의 /로 끝나는 주소여야 합니다.`);
    }
    const name = escape(service.name), to = escape(upstream);
    return [{ path: from.slice(here.length), from: new URL(from).pathname, upstream,
      html: `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title><meta http-equiv="refresh" content="0;url=${to}"><p><a href="${to}">${name}</a></p></html>\n` }];
  });
}
