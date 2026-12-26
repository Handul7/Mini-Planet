// Service worker — caches the complete local app shell for offline / fast repeat loads.
// Same-origin code is network-first so releases do not stick.
const CACHE_PREFIX = 'handul-planet-';
// scripts/release.mjs fills in both lines when the site is built: the release, and every file of the planet.
const RELEASE = '';
const SHELL = [];
const CACHE = CACHE_PREFIX + RELEASE;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(
      // A file with its release in the address never changes; the others are checked against the server.
      SHELL.map((file) => new Request(file, { cache: file.includes('?v=') ? 'default' : 'no-cache' }))
    )).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      // only touch OUR caches — Cache Storage is origin-wide, and on shared
      // hosts (e.g. username.github.io) other apps' caches live beside ours
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE)
            .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  // ?dev=... assets intentionally bypass every cache, including an older
  // service worker that still controls the current tab.
  if (url.searchParams.has('dev')) return;

  if (url.origin !== self.location.origin) return;
  // A root-scoped installation must leave private APIs and sibling services alone.
  if (request.headers.has('Authorization') || url.searchParams.has('owner') || url.searchParams.get('visit') === 'studio') return;
  const scope = new URL(self.registration.scope);
  const relative = url.pathname.slice(scope.pathname.length);
  if (!url.pathname.startsWith(scope.pathname) || !(
    ['', 'index.html', 'en/', 'en/index.html', 'en/manifest.json', 'manifest.json', 'favicon.ico', 'agent-status.json', 'agent-results.json'].includes(relative)
    || /^(?:src|assets|config|vendor)\//.test(relative))) return;
  // Public dashboard snapshots are live data — never serve them from cache.
  if (url.pathname.endsWith('agent-status.json') || url.pathname.endsWith('agent-results.json')) return;

  // Navigations, source, and config are network-first so deployments and
  // user edits appear immediately, with the cache only as offline fallback.
  const networkFirst = request.mode === 'navigate'
    || url.pathname.endsWith('.html')
    || url.pathname.endsWith('.js')
    || url.pathname.endsWith('.css')
    || url.pathname.includes('/config/');
  if (networkFirst) {
    event.respondWith(
      fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(request))
    );
    return;
  }

  // Cache-first for immutable local models/images and the remaining shell.
  event.respondWith(
    caches.match(request).then((cached) =>
      cached ||
      fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached)
    )
  );
});
