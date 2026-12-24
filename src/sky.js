import * as THREE from '../vendor/three/build/three.module.min.js';
import { mergeGeometries } from '../vendor/three/examples/jsm/utils/BufferGeometryUtils.js';
import { CITIES, WEATHER_PRESETS, weatherFactors, localClock, seoulSeason, solarState, selectClimateCity } from './climate-model.js?v=114';
import { createWeatherStore } from './weather-store.js?v=114';
import { createClimateControls } from './climate-controls.js?v=114';
import { createSnow } from './snow.js?v=114';
import { SEASON_SURFACES, setSurfaceSeason, setSurfaceWeather } from './seasonal-surfaces.js?v=143';

/**
 * Owns every atmospheric concern: sky dome, stars, clouds, rain, lighting,
 * visible celestial bodies, live weather, and the day/night palette.
 * The rest of the app only supplies the current player direction each frame.
 */
export function createSkySystem({
  scene,
  camera,
  renderer,
  vignettePass,
  theme,
  radius,
  skyPaper = null,
  devTimeShiftMs = 0,
  devWeatherPreset = '',
  devSeasonPreset = '',
  weatherElements = {},
}) {
  const { icon: iconEl, temp: tempEl, time: timeEl } = weatherElements;
  scene.fog = new THREE.FogExp2(theme.world.space.mid, 0.0012);

  const skyMaterial = createSkyDome(scene, theme, skyPaper);
  const stars = createStars(scene);
  const air = createAir(scene, radius);
  const clouds = createClouds(scene, radius);
  const rain = createRain(scene, radius);
  const snow = createSnow(scene, radius);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const { hemi, sun } = createLights(scene, radius);
  let performanceTier = 'high';
  const sunDir = sun.position.clone().normalize();
  const celestial = createCelestialBodies(scene, sunDir);
  const celestialForward = new THREE.Vector3();
  const celestialRight = new THREE.Vector3();
  const celestialScreenUp = new THREE.Vector3();
  const celestialScreenDirection = new THREE.Vector3();

  let weatherPreset = Object.hasOwn(WEATHER_PRESETS, devWeatherPreset) ? devWeatherPreset : '';
  let seasonPreset = Object.hasOwn(SEASON_SURFACES, devSeasonPreset) ? devSeasonPreset : '';
  const weather = { active: 'seoul' };
  let storage;
  try { storage = localStorage; } catch { /* Private browsing may deny storage. */ }
  const weatherStore = createWeatherStore({ storage });
  const weatherVisual = weatherPreset
    ? { ...WEATHER_PRESETS[weatherPreset] }
    : { ...WEATHER_PRESETS.clear };
  let weatherTarget = { ...weatherVisual };
  const lastPlayerDirection = new THREE.Vector3(0, 0.5774647206268071, 0.8164156395068652);
  const viewArray = [0, 0, 0];
  const now = () => Date.now() + (Number.isFinite(devTimeShiftMs) ? devTimeShiftMs : 0);
  let solar = solarState(now(), lastPlayerDirection.toArray(viewArray));
  let season = seasonPreset || seoulSeason(now());
  let groundMaterial = null;
  let surfaceWeather = 'clear';   // weather kind currently shown on the ground
  let lastModelTick = -Infinity;
  let lastFetchAt = -Infinity;
  const climateStatus = document.getElementById('climateStatus');
  let lastPanelKey = null;
  let lastPanelTick = 0;

  const palette = createDayNightPalette(theme);
  // Use the fallback city offset immediately. Starting every visit at noon
  // made a fast night-time entrance linger in lavender twilight for seconds.
  let visibleDayFactor = solar.day;
  let weatherGrade = 0;

  function updateClimate(elapsed) {
    // Reuse the existing visible-frame loop: no hidden-tab polling interval.
    if (!document.hidden && !weatherPreset && Date.now() - lastFetchAt >= 600000) {
      lastFetchAt = Date.now();
      void weatherStore.refresh();
    }
    if (elapsed - lastModelTick < 0.2) return;
    lastModelTick = elapsed;
    const timestamp = now();
    weather.active = selectClimateCity(lastPlayerDirection, weather.active);
    weatherTarget = activeWeatherFactors();
    if (weatherTarget.kind !== surfaceWeather) {
      surfaceWeather = weatherTarget.kind;
      setSurfaceWeather(surfaceWeather, groundMaterial);
    }
    solar = solarState(timestamp, lastPlayerDirection.toArray(viewArray));
    sunDir.fromArray(solar.sunDirection);
    sun.position.copy(sunDir).multiplyScalar(54);
    celestial.sunDirection.copy(sunDir);
    celestial.moonDirection.copy(sunDir).negate();
    const nextSeason = seasonPreset || seoulSeason(timestamp);
    if (nextSeason !== season) {
      season = nextSeason;
      setSurfaceSeason(season, groundMaterial);
    }
  }

  function updateWeatherPanel(elapsed) {
    if (elapsed - lastPanelTick < 0.5 && lastPanelKey !== null) return;
    lastPanelTick = elapsed;
    const entry = weatherStore.get(weather.active);
    const current = entry.current;
    const clock = localClock(now(), weather.active);
    const night = solar.day < 0.15;
    const stamp = [weather.active, current?.time, current?.weather_code, current?.temperature_2m,
      entry.source, weatherPreset, season, night, clock.time, seasonPreset].join('|');
    if (stamp === lastPanelKey) return;
    lastPanelKey = stamp;
    const presetCode = { clear: 0, cloudy: 3, rain: 63, snow: 73, storm: 95 };
    const [icon, description] = weatherCode(weatherPreset ? presetCode[weatherPreset] : (current?.weather_code ?? 0), night);
    if (iconEl) iconEl.textContent = !weatherPreset && !current ? '·' : icon;
    if (tempEl) tempEl.textContent = !weatherPreset && current ? Math.round(current.temperature_2m) + '°' : '--°';
    if (timeEl) {
      timeEl.textContent = clock.time;
      timeEl.title = `${CITIES[weather.active].name} 기준 시각`;
    }
    const source = weatherPreset ? '연출 날씨' : entry.source === 'live' ? '실제 날씨'
      : entry.source === 'cached' ? '최근 저장 날씨' : '날씨 연결 대기 · 기본 하늘';
    const locationLabel = weather.active === 'seoul' ? '서울' : '반대편 · 리우 기준';
    const temperature = !weatherPreset && current ? ` · ${Math.round(current.temperature_2m)}°C` : '';
    const status = `${locationLabel}${temperature} · ${source}\n${SEASON_SURFACES[season].label} · ${seasonPreset ? '선택한 계절' : '서울 달력 기준'}`;
    if (climateStatus) climateStatus.textContent = status;
    const seasonChip=document.getElementById('seasonChip');
    if (seasonChip) seasonChip.textContent=SEASON_SURFACES[season].label;
    const toggle = document.getElementById('climateToggle');
    if (toggle) toggle.title = `${status}\n${weatherPreset || current ? description : '날씨 정보 없음'}`;
  }

  function activeWeatherFactors() {
    return weatherPreset ? WEATHER_PRESETS[weatherPreset] : weatherFactors(weatherStore.get(weather.active).current);
  }

  function updateDayNight(dt) {
    const target = solar.day;
    visibleDayFactor += (target - visibleDayFactor) * Math.min(1, dt * 0.8);
    const day = visibleDayFactor;
    const twilight = Math.sin(Math.PI * day);
    weatherGrade = THREE.MathUtils.clamp(
      (weatherVisual.cloud * 0.18 + weatherVisual.precip * 0.30) * (0.08 + day * 0.92),
      0,
      0.48,
    );
    const weatherFogGrade = THREE.MathUtils.clamp(
      (weatherVisual.cloud * 0.08 + weatherVisual.precip * 0.22) * (0.25 + day * 0.75),
      0,
      0.30,
    );
    const weatherDim = 1 - weatherVisual.cloud * 0.07 - weatherVisual.precip * 0.10;

    // The planet floats in space: the sky behind it is always dark and starry.
    // Day and night show on the planet itself and in its thin band of air.
    skyMaterial.uniforms.top.value.copy(palette.spaceTop).lerp(palette.spaceTopDay, day);
    skyMaterial.uniforms.mid.value.copy(palette.spaceMid).lerp(palette.spaceMidDay, day);
    skyMaterial.uniforms.bottom.value.copy(palette.spaceBottom).lerp(palette.spaceBottomDay, day);
    air.uniforms.tint.value.copy(palette.airNight)
      .lerp(palette.airDay, day)
      .lerp(palette.airTwilight, twilight * 0.6)
      .lerp(palette.airWeather, weatherGrade);
    air.uniforms.strength.value = 0.42 + day * 0.40;
    air.uniforms.sunDirection.value.copy(sunDir);

    scene.fog.color.copy(palette.spaceMid).lerp(palette.airDay, 0.10 + weatherFogGrade * 0.5);
    scene.fog.density = 0.0012 + weatherVisual.precip * 0.0012;

    sun.intensity = (1.05 + day * 0.85) * weatherDim;
    hemi.intensity = (1.55 - day * 0.05) * (0.96 + weatherDim * 0.04);
    sun.color.copy(palette.moonLight)
      .lerp(palette.sunLight, day)
      .lerp(palette.twilightSun, twilight * 0.72)
      .lerp(palette.weatherLight, weatherGrade * 0.45);
    hemi.color.copy(palette.nightHemiSky)
      .lerp(palette.dayHemiSky, day)
      .lerp(palette.twilightHemiSky, twilight * 0.75)
      .lerp(palette.weatherHemiSky, weatherGrade * 0.34);
    hemi.groundColor.copy(palette.nightHemiGround)
      .lerp(palette.dayHemiGround, day)
      .lerp(palette.twilightHemiGround, twilight * 0.75)
      .lerp(palette.weatherHemiGround, weatherGrade * 0.28);

    celestial.sun.material.opacity = 0.90 * day;
    celestial.sunHalo.material.opacity = 0.38 * day;
    celestial.moon.material.opacity = 0.90 * (1 - day);
    celestial.moonHalo.material.opacity = 0.18 * (1 - day);
    celestial.polaris.material.opacity = 0.96;
    celestial.polarisHalo.material.opacity = 0.30;
    stars.uniforms.glow.value = 0.80 + (1 - day) * 0.20;

    renderer.toneMappingExposure = 1.14 + day * 0.02
      - weatherVisual.cloud * 0.025
      - weatherVisual.precip * 0.035;
    vignettePass.uniforms.tint.value.copy(palette.nightTint)
      .lerp(palette.dayTint, day)
      .lerp(palette.twilightTint, twilight * 0.72)
      .lerp(palette.weatherTint, weatherGrade * 0.42);
    vignettePass.uniforms.tintAmount.value = 0.038 - day * 0.021
      + twilight * 0.012
      + weatherVisual.precip * 0.008;
    vignettePass.uniforms.darkness.value = 1.045 + day * 0.025;
  }

  function updateWeatherVisuals(dt, elapsed, playerDirection = lastPlayerDirection) {
    const factors = weatherTarget;
    weatherVisual.precip += (factors.precip - weatherVisual.precip) * Math.min(1, dt * 1.5);
    weatherVisual.snow += (factors.snow - weatherVisual.snow) * Math.min(1, dt * 1.1);
    weatherVisual.cloud += (factors.cloud - weatherVisual.cloud) * Math.min(1, dt * 1.5);
    weatherVisual.wind += (factors.wind - weatherVisual.wind) * Math.min(1, dt * 0.75);
    weatherVisual.kind = factors.kind || weatherVisual.kind;

    const twilight = Math.sin(Math.PI * visibleDayFactor);
    clouds.color.copy(clouds.colors.night)
      .lerp(clouds.colors.day, visibleDayFactor)
      .lerp(clouds.colors.twilight, twilight * 0.34)
      .lerp(clouds.colors.rain, weatherVisual.precip * 0.28);
    clouds.cameraDirection.copy(camera.position).normalize();

    for (const cloud of clouds.items) {
      const windSpeed = 0.52 + weatherVisual.wind * 1.9;
      cloud.position.applyAxisAngle(
        cloud.userData.orbitAxis,
        cloud.userData.orbitSpeed * windSpeed * dt,
      );
      const altitude = cloud.userData.orbitRadius
        + Math.sin(elapsed * 0.10 + cloud.userData.phase) * 0.10;
      cloud.position.setLength(altitude);
      clouds.radial.copy(cloud.position).normalize();
      cloud.quaternion.setFromUnitVectors(clouds.up, clouds.radial).multiply(
        clouds.spin.setFromAxisAngle(clouds.up, cloud.userData.turn));
      let presence = THREE.MathUtils.smoothstep(
        weatherVisual.cloud,
        cloud.userData.coverThreshold - 0.08,
        cloud.userData.coverThreshold + 0.14,
      );
      // Decorative clouds stay around the silhouette and never drift between
      // the camera and the dashboard's central planet.
      presence *= 1 - THREE.MathUtils.smoothstep(
        clouds.radial.dot(clouds.cameraDirection),
        0.34,
        0.58,
      );
      cloud.visible = presence > 0.01;
      if (!cloud.visible) continue;
      const driftBreath = 1 + Math.sin(elapsed * 0.12 + cloud.userData.phase) * 0.010;
      cloud.scale.setScalar(cloud.userData.baseScale * presence * driftBreath);
    }

    // A restrained four-point twinkle makes the north star discoverable
    // without turning it into a labelled landmark or UI marker.
    const polarisTwinkle = 0.94 + Math.sin(elapsed * 0.82) * 0.06;
    const lens = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) / Math.tan(THREE.MathUtils.degToRad(27.5));
    celestial.polaris.scale.setScalar(13 * lens * polarisTwinkle);
    celestial.polarisHalo.scale.setScalar(20 * lens * (0.97 + Math.sin(elapsed * 0.82) * 0.03));

    const rainStrength = !reducedMotion.matches && weatherVisual.precip > 0.002
      ? Math.min(
        0.72,
        0.22 + Math.sqrt(weatherVisual.precip) * 0.42 + (1 - visibleDayFactor) * 0.05,
      ) * THREE.MathUtils.smoothstep(weatherVisual.precip, 0, 0.16)
      : 0;
    rain.material.color.copy(rain.colors.day)
      .lerp(rain.colors.night, 1 - visibleDayFactor);
    rain.material.opacity = rainStrength;
    rain.lines.visible = rainStrength > 0;
    if (rain.lines.visible) {
      rain.step(dt, weatherVisual.wind, playerDirection);
    }
    snow.material.opacity = reducedMotion.matches ? 0 : weatherVisual.snow * 0.82;
    snow.points.visible = snow.material.opacity > 0.005;
    // Flakes keep their size on screen when the camera steps back behind its long lens.
    snow.material.size = 0.065 * THREE.MathUtils.clamp((camera.position.length() - radius) * lens / 13, 1, 2.2);
    if (snow.points.visible) snow.step(dt, weatherVisual.wind, playerDirection, elapsed);
  }

  function updateCelestialAnchors(polarisAt = [-0.33, 0.64]) {
    const place = (object, direction) => {
      object.position.copy(camera.position)
        .addScaledVector(direction, celestial.distance);
    };
    const screenDirection = (x, y) => {
      camera.getWorldDirection(celestialForward);
      celestialRight.crossVectors(celestialForward, camera.up).normalize();
      celestialScreenUp.crossVectors(celestialRight, celestialForward).normalize();
      const halfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      return celestialScreenDirection.copy(celestialForward)
        .addScaledVector(celestialRight, x * halfFov * camera.aspect)
        .addScaledVector(celestialScreenUp, y * halfFov)
        .normalize();
    };
    place(celestial.sun, celestial.sunDirection);
    place(celestial.sunHalo, celestial.sunDirection);
    place(celestial.moon, celestial.moonDirection);
    place(celestial.moonHalo, celestial.moonDirection);
    const polarisViewDirection = screenDirection(...polarisAt);
    place(celestial.polaris, polarisViewDirection);
    place(celestial.polarisHalo, polarisViewDirection);
  }

  function update({ dt, elapsed, playerDirection, viewDirection = playerDirection, polarisAt }) {
    lastPlayerDirection.copy(viewDirection).normalize();
    updateClimate(elapsed);
    updateWeatherPanel(elapsed);
    updateDayNight(dt);
    stars.uniforms.time.value = reducedMotion.matches ? 0 : elapsed;
    stars.uniforms.pixels.value = renderer.getPixelRatio?.() || 1;
    updateWeatherVisuals(dt, elapsed, lastPlayerDirection);
    updateCelestialAnchors(polarisAt);
  }

  function updateEdit(dt, elapsed = 0) {
    update({ dt, elapsed, viewDirection: camera.position });
  }

  function setPerformanceProfile({ tier = 'high', shadowMapSize = 1024, rainSegments = rain.count } = {}) {
    performanceTier = String(tier || 'high');
    const mapSize = THREE.MathUtils.clamp(Math.round(Number(shadowMapSize) || 1024), 512, 2048);
    if (sun.shadow.mapSize.x !== mapSize || sun.shadow.mapSize.y !== mapSize) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(mapSize, mapSize);
      renderer.shadowMap.needsUpdate = true;
    }
    rain.setActiveCount(rainSegments);
    snow.setActiveCount(({ high: 240, balanced: 160, performance: 96 })[performanceTier] || 160);
  }

  function dayState() {
    const hour = localClock(now(), weather.active).hour;
    return {
      city: weather.active,
      shiftedHour: +hour.toFixed(3),
      targetDayFactor: +solar.day.toFixed(3),
      solarElevation: +solar.solarElevation.toFixed(3),
      sunDirection: solar.sunDirection.map(v => +v.toFixed(4)),
      visibleDayFactor: +visibleDayFactor.toFixed(3),
      twilightFactor: +Math.sin(Math.PI * visibleDayFactor).toFixed(3),
      fogDensity: +scene.fog.density.toFixed(5),
      exposure: +renderer.toneMappingExposure.toFixed(3),
      sky: {
        top: `#${skyMaterial.uniforms.top.value.getHexString()}`,
        mid: `#${skyMaterial.uniforms.mid.value.getHexString()}`,
        bottom: `#${skyMaterial.uniforms.bottom.value.getHexString()}`,
      },
    };
  }

  function weatherState() {
    return {
      city: weather.active,
      preset: weatherPreset || null,
      kind: weatherVisual.kind,
      source: weatherPreset ? 'preview' : weatherStore.get(weather.active).source,
      season,
      seasonPreset: seasonPreset || null,
      precip: +weatherVisual.precip.toFixed(3),
      cloud: +weatherVisual.cloud.toFixed(3),
      wind: +weatherVisual.wind.toFixed(3),
      grade: +weatherGrade.toFixed(3),
      qualityTier: performanceTier,
      visibleClouds: clouds.items.filter((cloud) => cloud.visible).length,
      cloudPool: clouds.items.length,
      raining: rain.lines.visible,
      rainOpacity: +rain.material.opacity.toFixed(3),
      rainSegments: rain.activeCount,
      rainPool: rain.count,
      snowing: snow.points.visible,
      snow: +weatherVisual.snow.toFixed(3),
      snowCount: snow.activeCount,
      snowPool: snow.count,
      reducedMotion: reducedMotion.matches,
    };
  }

  function ambientState() {
    return {
      precip: weatherVisual.precip,
      cloud: weatherVisual.cloud,
      wind: weatherVisual.wind,
      kind: weatherVisual.kind,
      day: visibleDayFactor,
      twilight: Math.sin(Math.PI * visibleDayFactor),
    };
  }

  const preferences = createClimateControls({
    weather: weatherPreset, season: seasonPreset,
    onChange(next) {
      weatherPreset = Object.hasOwn(WEATHER_PRESETS, next.weather) ? next.weather : '';
      seasonPreset = Object.hasOwn(SEASON_SURFACES, next.season) ? next.season : '';
      lastModelTick = -Infinity;
      lastPanelKey = null;
    },
  });
  weatherPreset = preferences.weather;
  seasonPreset = preferences.season;
  season = seasonPreset || seoulSeason(now());
  setSurfaceSeason(season);

  return {
    attachGround(material) { groundMaterial = material; setSurfaceSeason(season, material); setSurfaceWeather(surfaceWeather, material); },
    update,
    updateEdit,
    setPerformanceProfile,
    dayState,
    weatherState,
    ambientState,
    celestial: {
      sun: celestial.sun,
      moon: celestial.moon,
      polaris: celestial.polaris,
    },
  };
}

function createSkyDome(scene, theme, skyPaper) {
  const shader = {
    uniforms: {
      top: { value: new THREE.Color(theme.world.space.top) },
      mid: { value: new THREE.Color(theme.world.space.mid) },
      bottom: { value: new THREE.Color(theme.world.space.bottom) },
      offset: { value: 0.15 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D stock;
      uniform vec3 top;
      uniform vec3 mid;
      uniform vec3 bottom;
      uniform float offset;
      varying vec3 vDir;
      void main(){
        float h = vDir.y * 0.5 + 0.5 + offset;
        vec3 col = h < 0.5
          ? mix(bottom, mid, smoothstep(0.0, 0.5, h))
          : mix(mid, top, smoothstep(0.5, 1.0, h));
        vec3 d = normalize(vDir);
        vec2 paperUv = vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.))) * 1.85;
        float fiber = texture2D(stock, paperUv).r;
        gl_FragColor = vec4(col * (.80 + fiber * .23), 1.0);
      }
    `,
  };
  shader.uniforms.stock = { value: skyPaper };
  const material = new THREE.ShaderMaterial({
    ...shader,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), material));
  return material;
}

// Stars of different sizes and tints, denser along one faint milky band.
function createStars(scene) {
  let seed = 20431;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = 2600, distance = 250;
  const positions = new Float32Array(count * 3), look = new Float32Array(count * 2), colors = new Float32Array(count * 3);
  const band = new THREE.Vector3(0.42, 0.80, -0.43).normalize(), v = new THREE.Vector3(), c = new THREE.Color();
  const tints = [0xffffff, 0xfff1d0, 0xcfe0ff, 0xffdcc8];
  for (let i = 0; i < count; i++) {
    v.set(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
    if (i % 3 === 0) v.addScaledVector(band, -v.dot(band) * (0.82 + random() * 0.16)).normalize();
    v.multiplyScalar(distance).toArray(positions, i * 3);
    const bright = Math.pow(random(), 7);
    look[i * 2] = 1.5 + random() * 1.3 + bright * 4.2;      // size in pixels
    look[i * 2 + 1] = random() * Math.PI * 2;               // twinkle phase
    c.set(tints[Math.floor(random() * tints.length)]).multiplyScalar(0.60 + 0.55 * random()).toArray(colors, i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('look', new THREE.BufferAttribute(look, 2));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.ShaderMaterial({
    uniforms: { glow: { value: 1 }, time: { value: 0 }, pixels: { value: 1 } },
    vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec2 look;
      uniform float time, pixels;
      varying vec3 vColor;
      void main(){
        vColor = color * (0.80 + 0.20 * sin(time * 0.9 + look.y));
        gl_PointSize = look.x * pixels;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float glow;
      varying vec3 vColor;
      void main(){
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vColor * glow, smoothstep(1.0, 0.25, d));
      }
    `,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'stars';
  scene.add(points);
  return material;
}

// The planet's air: a thin glow hugging the outline, brighter towards the sun.
function createAir(scene, radius) {
  const thickness = 1.16;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      tint: { value: new THREE.Color(0x9fd4ff) }, strength: { value: 0.8 },
      sunDirection: { value: new THREE.Vector3(0, 1, 0) },
    },
    side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vWorld;
      void main(){
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: `
      uniform vec3 tint, sunDirection;
      uniform float strength;
      varying vec3 vWorld;
      void main(){
        // How close this line of sight passes to the planet's centre.
        vec3 ray = normalize(vWorld - cameraPosition);
        vec3 nearest = cameraPosition + ray * max(0.0, -dot(cameraPosition, ray));
        float height = (length(nearest) - ${radius.toFixed(3)}) / ${(radius * (thickness - 1)).toFixed(3)};
        float haze = pow(clamp(1.0 - height, 0.0, 1.0), 2.6);
        float lit = 0.55 + 0.45 * dot(normalize(nearest), sunDirection);
        gl_FragColor = vec4(tint, haze * strength * lit);
      }
    `,
  });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(radius * thickness, 48, 32), material);
  shell.name = 'air';
  scene.add(shell);
  return material;
}

function createClouds(scene, radius) {
  const colors = {
    day: new THREE.Color(0xffffff),
    twilight: new THREE.Color(0xf5e7eb),
    night: new THREE.Color(0x9babc5),
    rain: new THREE.Color(0xb9cbd4),
  };
  const items = [];
  const shapes = Array.from({ length: 4 }, (_, index) => foldCloud(index));
  const material = new THREE.MeshLambertMaterial({ color: colors.day, emissive: 0x8d9bb5, emissiveIntensity: 0.30, flatShading: true, fog: false });
  // A slightly wider pool keeps cloudy weather legible around both sides of
  // the silhouette without allowing sprites across the central village.
  const poolSize = 18;
  const latitudeBands = [-0.46, -0.34, -0.22, -0.10, 0.02, 0.14, 0.26, 0.38, 0.48];
  let seed = 0x6d2b79f5;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < poolSize; i++) {
    const cloud = new THREE.Mesh(shapes[i % shapes.length], material);
    cloud.castShadow = true;

    const latitude = latitudeBands[i % latitudeBands.length] + (random() - 0.5) * 0.08;
    const longitude = i / poolSize * Math.PI * 2 + (random() - 0.5) * 0.55;
    const cosLatitude = Math.cos(latitude);
    const direction = new THREE.Vector3(
      cosLatitude * Math.cos(longitude),
      Math.sin(latitude),
      cosLatitude * Math.sin(longitude),
    );
    const orbitRadius = radius + 2.5 + random() * 1.1;
    cloud.position.copy(direction.multiplyScalar(orbitRadius));
    cloud.userData.orbitAxis = new THREE.Vector3(
      (random() - 0.5) * 0.08,
      1,
      (random() - 0.5) * 0.08,
    ).normalize();
    cloud.userData.orbitSpeed = 0.0023 + random() * 0.0030;
    cloud.userData.baseScale = 0.78 + random() * 0.55;
    cloud.userData.orbitRadius = orbitRadius;
    cloud.userData.turn = random() * Math.PI * 2;
    // A few clouds drift by even on a clear day; the rest arrive with the weather.
    cloud.userData.coverThreshold = i % 4 === 0 ? -1 : 0.08 + i / (poolSize - 1) * 0.84;
    cloud.userData.phase = random() * Math.PI * 2;
    cloud.scale.setScalar(cloud.userData.baseScale);
    cloud.visible = false;
    scene.add(cloud);
    items.push(cloud);
  }

  return {
    items,
    colors,
    color: material.color,
    radial: new THREE.Vector3(),
    cameraDirection: new THREE.Vector3(),
    up: new THREE.Vector3(0, 1, 0),
    spin: new THREE.Quaternion(),
  };
}

// One cloud: a few overlapping faceted puffs with a flat underside.
function foldCloud(variant = 0) {
  const profiles = [
    [[-0.72, 0, 0, 0.42], [-0.18, 0.20, 0.08, 0.60], [0.46, 0.08, -0.06, 0.50], [0.98, -0.04, 0.04, 0.30]],
    [[-0.62, 0.02, 0.10, 0.46], [0.02, 0.24, 0, 0.58], [0.60, 0.02, 0.08, 0.40]],
    [[-0.95, -0.03, 0, 0.32], [-0.46, 0.12, 0.10, 0.48], [0.14, 0.22, -0.08, 0.56], [0.72, 0.04, 0.05, 0.42]],
    [[-0.46, 0.04, 0.10, 0.44], [0.10, 0.20, -0.06, 0.52], [0.10, 0, 0.42, 0.34], [0.62, 0.02, 0, 0.36]],
  ];
  const puffs = profiles[variant % profiles.length].map(([x, y, z, size]) => {
    const puff = new THREE.IcosahedronGeometry(size, 1);
    const at = puff.attributes.position;
    for (let i = 0; i < at.count; i++) at.setY(i, Math.max(at.getY(i), -size * 0.34) * 0.86);
    return puff.translate(x, y, z);
  });
  const cloud = mergeGeometries(puffs);
  puffs.forEach((puff) => puff.dispose());
  return cloud;
}

function createRain(scene, radius) {
  const count = 460;
  const centers = new Float32Array(count * 3);
  const vertices = new Float32Array(count * 6);
  const velocity = new Float32Array(count);
  const radial = new THREE.Vector3();
  const tangentWind = new THREE.Vector3();
  const spawnDirection = new THREE.Vector3();
  const windDirection = new THREE.Vector3(0.82, 0.16, 0.55).normalize();
  const fallbackCenter = new THREE.Vector3(0, 1, 0);
  const colors = {
    day: new THREE.Color(0x5f7f96),
    night: new THREE.Color(0xd5e8ff),
  };

  const writeSegment = (index, wind = 0) => {
    const centerIndex = index * 3;
    const vertexIndex = index * 6;
    const x = centers[centerIndex];
    const y = centers[centerIndex + 1];
    const z = centers[centerIndex + 2];
    radial.set(x, y, z).normalize();
    tangentWind.copy(windDirection).addScaledVector(radial, -windDirection.dot(radial));
    if (tangentWind.lengthSq() > 1e-6) tangentWind.normalize();
    const streak = 0.25 + velocity[index] * 0.015;
    vertices[vertexIndex] = x;
    vertices[vertexIndex + 1] = y;
    vertices[vertexIndex + 2] = z;
    vertices[vertexIndex + 3] = x + radial.x * streak - tangentWind.x * wind * 0.15;
    vertices[vertexIndex + 4] = y + radial.y * streak - tangentWind.y * wind * 0.15;
    vertices[vertexIndex + 5] = z + radial.z * streak - tangentWind.z * wind * 0.15;
  };

  const reset = (index, centerDirection = fallbackCenter, wind = 0) => {
    for (let attempt = 0; attempt < 10; attempt++) {
      spawnDirection.randomDirection();
      if (spawnDirection.dot(centerDirection) > 0.05) break;
    }
    spawnDirection.multiplyScalar(radius + 0.8 + Math.random() * 4.4);
    const centerIndex = index * 3;
    centers[centerIndex] = spawnDirection.x;
    centers[centerIndex + 1] = spawnDirection.y;
    centers[centerIndex + 2] = spawnDirection.z;
    velocity[index] = 5.5 + Math.random() * 5.5;
    writeSegment(index, wind);
  };
  for (let i = 0; i < count; i++) reset(i);
  const geometry = new THREE.BufferGeometry();
  const positionAttribute = new THREE.BufferAttribute(vertices, 3);
  positionAttribute.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', positionAttribute);
  const material = new THREE.LineBasicMaterial({
    color: colors.day,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const lines = new THREE.LineSegments(geometry, material);
  lines.frustumCulled = false;
  lines.visible = false;
  scene.add(lines);
  let activeCount = count;

  function step(dt, wind, centerDirection) {
    const fallStep = Math.max(0, dt);
    const windStep = wind * 1.7 * fallStep;
    const windLean = wind * 0.15;
    const wx = windDirection.x;
    const wy = windDirection.y;
    const wz = windDirection.z;
    for (let i = 0; i < activeCount; i++) {
      const index = i * 3;
      const x = centers[index];
      const y = centers[index + 1];
      const z = centers[index + 2];
      const length = Math.hypot(x, y, z) || 1;
      if (length <= radius + 0.12) {
        reset(i, centerDirection, wind);
        continue;
      }
      const rx = x / length;
      const ry = y / length;
      const rz = z / length;
      const windDot = wx * rx + wy * ry + wz * rz;
      let tx = wx - rx * windDot;
      let ty = wy - ry * windDot;
      let tz = wz - rz * windDot;
      const tangentLength = Math.hypot(tx, ty, tz);
      if (tangentLength > 1e-6) {
        tx /= tangentLength;
        ty /= tangentLength;
        tz /= tangentLength;
      }

      const nx = x - rx * velocity[i] * fallStep + tx * windStep;
      const ny = y - ry * velocity[i] * fallStep + ty * windStep;
      const nz = z - rz * velocity[i] * fallStep + tz * windStep;
      centers[index] = nx;
      centers[index + 1] = ny;
      centers[index + 2] = nz;

      const nextLength = Math.hypot(nx, ny, nz) || 1;
      const nrx = nx / nextLength;
      const nry = ny / nextLength;
      const nrz = nz / nextLength;
      const streak = 0.25 + velocity[i] * 0.015;
      const vertexIndex = i * 6;
      vertices[vertexIndex] = nx;
      vertices[vertexIndex + 1] = ny;
      vertices[vertexIndex + 2] = nz;
      vertices[vertexIndex + 3] = nx + nrx * streak - tx * windLean;
      vertices[vertexIndex + 4] = ny + nry * streak - ty * windLean;
      vertices[vertexIndex + 5] = nz + nrz * streak - tz * windLean;
    }
    positionAttribute.needsUpdate = true;
  }

  function setActiveCount(value) {
    const nextCount = THREE.MathUtils.clamp(Math.round(Number(value) || count), 120, count);
    if (nextCount > activeCount) {
      for (let i = activeCount; i < nextCount; i++) reset(i);
    }
    activeCount = nextCount;
    geometry.setDrawRange(0, activeCount * 2);
    positionAttribute.needsUpdate = true;
  }

  return {
    lines,
    velocity,
    reset,
    step,
    setActiveCount,
    count,
    get activeCount() { return activeCount; },
    geometry,
    material,
    colors,
  };
}

function createLights(scene, radius) {
  const hemi = new THREE.HemisphereLight(0xeaf7ff, 0x8aa29a, 1.05);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfffbf2, 1.35);
  sun.position.set(30, 40, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 120;
  // Spend the existing shadow resolution on the planet and its tallest props.
  // The old 80-unit span smeared thin cardstock layers into diagonal bands.
  const shadowExtent = Math.max(18, radius * 2.2);
  sun.shadow.camera.left = -shadowExtent;
  sun.shadow.camera.right = shadowExtent;
  sun.shadow.camera.top = shadowExtent;
  sun.shadow.camera.bottom = -shadowExtent;
  sun.shadow.bias = -0.00015;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 3;
  scene.add(sun);
  return { hemi, sun };
}

function createCelestialBodies(scene, sunDirection) {
  const distance = 220;
  // Kept in real sky space, but composed so the dashboard's opening angle
  // leaves both bodies in clear negative space instead of behind name chips.
  const moonDirection = new THREE.Vector3(0.52, 0.32, -0.79).normalize();
  const polarisDirection = new THREE.Vector3(-0.28, 0.44, -0.85).normalize();
  const sunPosition = sunDirection.clone().multiplyScalar(distance);
  const sunMaterial = new THREE.MeshBasicMaterial({
    color: 0xfff4d6,
    fog: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
  });
  const sun = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12), sunMaterial);
  sun.position.copy(sunPosition);
  scene.add(sun);

  const haloTexture = createHaloTexture();
  const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTexture,
    blending: THREE.AdditiveBlending,
    color: 0xfff4d6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    fog: false,
  }));
  sunHalo.scale.setScalar(18);
  sunHalo.position.copy(sunPosition);
  scene.add(sunHalo);

  const moonTexture = createMoonTexture();
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: moonTexture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    fog: false,
  }));
  moon.scale.setScalar(6.4);
  moon.position.copy(moonDirection).multiplyScalar(distance);
  scene.add(moon);

  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTexture,
    blending: THREE.AdditiveBlending,
    color: 0xcdd6ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    fog: false,
  }));
  moonHalo.scale.setScalar(19);
  moonHalo.position.copy(moon.position);
  scene.add(moonHalo);

  const polaris = new THREE.Sprite(new THREE.SpriteMaterial({
    map: createStarTexture(),
    blending: THREE.AdditiveBlending,
    color: 0xfff1bf,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    fog: false,
  }));
  polaris.scale.setScalar(1.02);
  polaris.position.copy(polarisDirection).multiplyScalar(distance);
  polaris.renderOrder = 2;
  scene.add(polaris);

  const polarisHalo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: haloTexture,
    blending: THREE.AdditiveBlending,
    color: 0xffe8aa,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    fog: false,
  }));
  polarisHalo.scale.setScalar(4.4);
  polarisHalo.position.copy(polaris.position);
  polarisHalo.renderOrder = 1;
  scene.add(polarisHalo);

  return {
    distance,
    sunDirection,
    moonDirection,
    sun,
    sunHalo,
    moon,
    moonHalo,
    polaris,
    polarisHalo,
  };
}

function createHaloTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(128, 128, 10, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
  gradient.addColorStop(0.4, 'rgba(255,255,255,0.35)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function createMoonTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);

  const draw = () => {
    const phase = moonPhase01();
    const context = canvas.getContext('2d');
    const centerX = 128;
    const centerY = 128;
    const radius = 108;
    context.clearRect(0, 0, 256, 256);
    context.fillStyle = '#e9edff';
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#c6cff2';
    [[-40, 28, 22], [32, -10, 15], [-8, -52, 12], [44, 46, 10]].forEach(
      ([dx, dy, craterRadius]) => {
        context.beginPath();
        context.arc(centerX + dx, centerY + dy, craterRadius, 0, Math.PI * 2);
        context.fill();
      },
    );
    const illumination = (1 - Math.cos(phase * Math.PI * 2)) / 2;
    const darkSide = phase < 0.5 ? -1 : 1;
    context.globalCompositeOperation = 'destination-out';
    context.beginPath();
    context.arc(
      centerX + darkSide * 2 * radius * illumination,
      centerY,
      radius * 1.02,
      0,
      Math.PI * 2,
    );
    context.fill();

    // Faint earthshine keeps a thin crescent discoverable without turning it
    // back into the oversized glowing icon used by the previous version.
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = 'rgba(112,128,174,0.22)';
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.fill();
    context.globalCompositeOperation = 'source-over';
    texture.needsUpdate = true;
  };

  draw();
  setInterval(draw, 60 * 60 * 1000);
  return texture;
}

function moonPhase01(date = new Date()) {
  const synodicMonth = 29.53058867;
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  return ((days % synodicMonth) + synodicMonth) % synodicMonth / synodicMonth;
}

// Polaris: a small core with four long, thin rays.
function createStarTexture() {
  const canvas = document.createElement('canvas');
  const size = canvas.width = canvas.height = 256, middle = size / 2;
  const context = canvas.getContext('2d');
  const core = context.createRadialGradient(middle, middle, 1, middle, middle, 34);
  core.addColorStop(0, 'rgba(255,255,255,1)');
  core.addColorStop(0.22, 'rgba(255,250,228,0.95)');
  core.addColorStop(1, 'rgba(255,236,186,0)');
  context.fillStyle = core;
  context.fillRect(0, 0, size, size);
  for (const [length, width] of [[122, 5], [84, 5]]) {
    const vertical = length === 122;
    const ray = vertical ? context.createLinearGradient(0, middle - length, 0, middle + length)
      : context.createLinearGradient(middle - length, 0, middle + length, 0);
    ray.addColorStop(0, 'rgba(255,240,200,0)');
    ray.addColorStop(0.5, 'rgba(255,252,238,0.95)');
    ray.addColorStop(1, 'rgba(255,240,200,0)');
    context.fillStyle = ray;
    context.beginPath();
    const tip = (x, y) => context.lineTo(middle + (vertical ? x : y), middle + (vertical ? y : x));
    tip(0, -length); tip(width, 0); tip(0, length); tip(-width, 0);
    context.closePath();
    context.fill();
  }
  return new THREE.CanvasTexture(canvas);
}

function createDayNightPalette(theme) {
  return {
    spaceTop: new THREE.Color(theme.world.space.top),
    spaceMid: new THREE.Color(theme.world.space.mid),
    spaceBottom: new THREE.Color(theme.world.space.bottom),
    spaceTopDay: new THREE.Color(theme.world.spaceDay.top),
    spaceMidDay: new THREE.Color(theme.world.spaceDay.mid),
    spaceBottomDay: new THREE.Color(theme.world.spaceDay.bottom),
    airDay: new THREE.Color(theme.world.air.day),
    airTwilight: new THREE.Color(theme.world.air.twilight),
    airNight: new THREE.Color(theme.world.air.night),
    airWeather: new THREE.Color(0x9fb4c6),
    sunLight: new THREE.Color(0xfffbf2),
    twilightSun: new THREE.Color(0xfff2d6),
    moonLight: new THREE.Color(0xcdd6ff),
    weatherLight: new THREE.Color(0xddebf4),
    dayHemiSky: new THREE.Color(0xeaf7ff),
    dayHemiGround: new THREE.Color(0x8aa29a),
    twilightHemiSky: new THREE.Color(0xfff0f6),
    twilightHemiGround: new THREE.Color(0xb9adbf),
    nightHemiSky: new THREE.Color(0xa9bfdf),
    nightHemiGround: new THREE.Color(0x596b78),
    weatherHemiSky: new THREE.Color(0xc9dae3),
    weatherHemiGround: new THREE.Color(0x7e9294),
    dayTint: new THREE.Color(0xfffbf2),
    twilightTint: new THREE.Color(0xffd9c0),
    nightTint: new THREE.Color(0xbccfff),
    weatherTint: new THREE.Color(0xbcd4e1),
  };
}

function weatherCode(code, night = false) {
  const labels = {
    0: ['☀️', '맑음'], 1: ['🌤️', '대체로 맑음'], 2: ['⛅', '구름 조금'], 3: ['☁️', '흐림'],
    45: ['🌫️', '안개'], 48: ['🌫️', '상고대 안개'],
    51: ['🌦️', '약한 이슬비'], 53: ['🌦️', '이슬비'], 55: ['🌧️', '강한 이슬비'],
    61: ['🌧️', '약한 비'], 63: ['🌧️', '비'], 65: ['🌧️', '강한 비'],
    66: ['🌧️', '어는 비'], 67: ['🌧️', '강한 어는 비'],
    71: ['🌨️', '약한 눈'], 73: ['🌨️', '눈'], 75: ['❄️', '강한 눈'], 77: ['❄️', '싸락눈'],
    80: ['🌦️', '약한 소나기'], 81: ['🌧️', '소나기'], 82: ['⛈️', '강한 소나기'],
    85: ['🌨️', '약한 눈소나기'], 86: ['🌨️', '강한 눈소나기'],
    95: ['⛈️', '뇌우'], 96: ['⛈️', '뇌우·우박'], 99: ['⛈️', '강한 뇌우·우박'],
  };
  if (night && (code === 0 || code === 1)) {
    return ['🌙', code === 0 ? '맑은 밤' : '대체로 맑은 밤'];
  }
  return labels[code] || ['🌡️', '—'];
}
