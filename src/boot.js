const params = new URLSearchParams(location.search);
const dev = params.has('dev');

function showMiniPlanetBootError() {
  for (const id of ['startBtn', 'exploreModeBtn']) {
    const button = document.getElementById(id);
    if (button) {
      button.disabled = true;
      button.textContent = '새로고침 필요';
    }
  }
  const loading = document.getElementById('introLoading');
  if (loading) {
    loading.textContent = '3D 파일을 불러오지 못했습니다. 연결과 배포 파일을 확인한 뒤 새로고침해주세요.';
    loading.classList.add('error');
  }
  const retry = document.getElementById('bootRetryBtn');
  if (retry) retry.hidden = false;
}

document.getElementById('bootRetryBtn')?.addEventListener('click', () => location.reload());
if (dev) {
  const styles = document.getElementById('appStyles');
  if (styles) styles.href = new URL(`./style.css?dev=${Date.now()}`, import.meta.url).href;
}

// Every module the planet imports, and its models, are asked for at once. Left to itself the browser
// finds the modules one layer of imports at a time, and starts on the models, the largest file, last of all.
// tests/resource-efficiency.test.mjs keeps this list equal to what src/main.js really imports.
const WORLD_MODULES = [
  'src/main.js?v=159', 'vendor/three/build/three.module.min.js',
  'vendor/three/examples/jsm/postprocessing/EffectComposer.js', 'vendor/three/examples/jsm/shaders/CopyShader.js',
  'vendor/three/examples/jsm/postprocessing/ShaderPass.js', 'vendor/three/examples/jsm/postprocessing/Pass.js',
  'vendor/three/examples/jsm/postprocessing/MaskPass.js', 'vendor/three/examples/jsm/postprocessing/RenderPass.js',
  'vendor/three/examples/jsm/postprocessing/UnrealBloomPass.js',
  'vendor/three/examples/jsm/shaders/LuminosityHighPassShader.js',
  'vendor/three/examples/jsm/postprocessing/OutputPass.js', 'vendor/three/examples/jsm/shaders/OutputShader.js',
  'vendor/three/examples/jsm/utils/BufferGeometryUtils.js', 'src/paper-style.js?v=159',
  'src/seasonal-surfaces.js?v=159', 'src/world/stationery.js?v=159', 'assets/papercut/contours.js?v=97',
  'src/world/paper-assets.js?v=159', 'src/world/paper-models.js?v=159', 'src/world/homes.js?v=159',
  'src/agent-signatures.js?v=159', 'src/world/people.js?v=159', 'src/world/places.js?v=159',
  'src/world/village-paving.js?v=159', 'src/story-dialog.js?v=159', 'src/stories.js?v=159',
  'src/landmark-compass.js?v=108', 'src/service-catalog.js?v=113', 'src/village-board.js?v=159',
  'src/render-stability.js?v=102', 'src/render-efficiency.js?v=104', 'src/world/spatial-structure.js?v=159',
  'src/world/harbor-kit.js?v=159', 'src/status-source.js?v=70', 'src/world/terrain.js?v=159',
  'src/world/planet-plan.js?v=159', 'src/world/world-scale.js?v=159', 'src/world/nature.js?v=159',
  'src/world/folding.js?v=159', 'src/world/story-places.js?v=159', 'src/sky.js?v=159', 'src/constellations.js?v=159', 'src/climate-model.js?v=114',
  'src/weather-store.js?v=114', 'src/climate-controls.js?v=114', 'src/snow.js?v=114', 'src/ambient-audio.js?v=104',
  'src/agent-activity.js?v=159', 'src/performance.js?v=159', 'src/agent-separation.js?v=115',
  'src/input-controls.js?v=159', 'src/public-dashboard.js?v=70', 'src/release-quality.js?v=159',
  'src/agent-results.js?v=60',
];
function askForTheWorldAtOnce() {
  for (const file of WORLD_MODULES) {
    const link = document.createElement('link');
    link.rel = 'modulepreload';
    link.href = new URL(`../${file}`, import.meta.url).href;
    document.head.append(link);
  }
  // src/world/paper-models.js takes this answer instead of asking again.
  globalThis.miniPlanetModels = fetch(new URL('../assets/paper/models.bin?v=159', import.meta.url));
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
  import('./owner-entry.js').then(module => module.openOwner()).catch(showMiniPlanetBootError);
}
if (worldPage) {
  document.body.classList.remove('home-active');
  document.getElementById('planetHome').hidden = true;
  // A start that never finishes still leaves a way out. Once the cover is gone this shows nothing.
  setTimeout(() => { document.getElementById('loadingHelp').hidden = false; }, 12000);
  if (!dev) askForTheWorldAtOnce();   // a developer's files change under the same address, so those are asked for afresh
  import(`./main.js?${dev ? `dev=${Date.now()}` : 'v=159'}`).catch((error) => {
    console.error('Mini Planet boot failed', error);
    showDirectory();
    const notice = document.createElement('p');
    notice.className = 'world-fallback';
    notice.textContent = '이 기기에서 3D 행성을 열 수 없어 서비스 목록을 표시했어요.';
    document.querySelector('.home-mast')?.after(notice);
    document.getElementById('serviceDirectory')?.scrollIntoView();
  });
}

// Service-worker caching is progressive enhancement. Development unregisters
// only this app's scope so source changes always load immediately.
if (!ownerPage && worldPage && visit !== 'studio' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const appScope = new URL('../', import.meta.url).href;
    if (dev) {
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
