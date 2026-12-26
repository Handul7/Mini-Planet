const params = new URLSearchParams(location.search);
const dev = params.has('dev');
const english = document.documentElement.lang === 'en';

function showHomeNotice(text) {
  const notice = document.createElement('p');
  notice.className = 'world-fallback';
  notice.setAttribute('role', 'alert');
  notice.textContent = text;
  document.querySelector('.home-mast')?.after(notice);
}
if (dev) {
  const styles = document.getElementById('appStyles');
  if (styles) styles.href = new URL(`./style.css?dev=${Date.now()}`, import.meta.url).href;
}

// Every module the planet imports, and its models, are asked for at once. Left to itself the browser
// finds the modules one layer of imports at a time, and starts on the models, the largest file, last of all.
// scripts/release.mjs fills in both lines when the site is built; in the source they stay empty.
const RELEASE = '';
const WORLD_MODULES = [];
function askForTheWorldAtOnce() {
  for (const file of english ? [...WORLD_MODULES, './lang-en.js'] : WORLD_MODULES) {
    const link = document.createElement('link');
    link.rel = 'modulepreload';
    link.href = new URL(file, import.meta.url).href;
    document.head.append(link);
  }
  // src/world/paper-models.js takes this answer instead of asking again.
  globalThis.miniPlanetModels = fetch(new URL('../assets/paper/models.bin', import.meta.url));
  globalThis.miniPlanetModels.catch(() => {});   // whoever reads the models reports a failure
}

const visit = params.get('visit');
const ownerPage = params.get('owner') === '1';
const directoryPage = visit === 'directory';
const worldPage = !ownerPage && !directoryPage;
function showDirectory() {
  document.body.classList.remove('village-loading');
  document.body.classList.add('home-active');
  document.getElementById('planetHome').hidden = false;
  if (location.hash === '#serviceDirectory') document.getElementById('serviceDirectory')?.scrollIntoView();
}
if (!worldPage) showDirectory();
if (ownerPage) {
  import('./owner-entry.js').then(module => module.openOwner())
    .catch(() => showHomeNotice(english ? 'The workshop could not be loaded. Check your connection, then reload.' : '작업실을 불러오지 못했어요. 연결을 확인한 뒤 새로고침해 주세요.'));
}
if (worldPage && !visit) {
  // No page asked for: the start screen, ready before the planet is.
  document.body.classList.add('start-screen');
  document.getElementById('intro').addEventListener('click', (event) => {
    const link = event.target.closest('[data-enter]');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (globalThis.miniPlanetEnter) { globalThis.miniPlanetEnter(link.dataset.enter); return; }
    globalThis.miniPlanetChoice = link.dataset.enter;
    for (const other of document.querySelectorAll('[data-enter]')) other.toggleAttribute('aria-current', other === link);
  });
}
if (worldPage) {
  document.body.classList.remove('home-active');
  document.getElementById('planetHome').hidden = true;
  // A start that never finishes still leaves a way out. Once the cover is gone this shows nothing.
  setTimeout(() => { document.getElementById('loadingHelp').hidden = false; }, 12000);
  if (!dev && RELEASE) askForTheWorldAtOnce();   // a developer's files change under the same address, so those are asked for afresh
  import(dev ? `./main.js?dev=${Date.now()}` : './main.js').catch((error) => {
    console.error('Mini Planet boot failed', error);
    showDirectory();
    showHomeNotice(english ? 'This device cannot open the 3D planet, so here is the list of services.' : '이 기기에서 3D 행성을 열 수 없어 서비스 목록을 표시했어요.');
    document.getElementById('serviceDirectory')?.scrollIntoView();
  });
}

// Service-worker caching is progressive enhancement, and only for a built site. The source, and
// ?dev=1, unregister this app's scope so that changes always load immediately.
if (!ownerPage && worldPage && visit !== 'studio' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const appScope = new URL('../', import.meta.url).href;
    if (dev || !RELEASE) {
      navigator.serviceWorker.getRegistrations().then((registrations) =>
        Promise.all(registrations
          .filter((registration) => registration.scope === appScope)
          .map((registration) => registration.unregister()))
      ).catch(() => {});
      return;
    }
    navigator.serviceWorker.register(new URL('../sw.js', import.meta.url), {
      updateViaCache: 'none',
    }).then((registration) => {
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            window.dispatchEvent(new Event('mini-planet-update-ready'));
          }
        });
      });
    }).catch(() => {});
  });
}
