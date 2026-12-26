# Handul Mini Planet

[한들의 미니플랜츠](https://handul.dev/)는 서비스 안내소와 걸어서 둘러보는 종이 행성입니다. 첫 화면의 서비스 링크는 JavaScript 없이도 열립니다. 손님은 브라우저마다 머리, 옷, 색을 정해 혼자 산책합니다. 기존 여섯 주민의 공개 정체성은 실행 도구와 독립적으로 유지합니다.

**이 행성을 가져다 자기 행성을 만들려면 [나만의 행성 만들기](docs/make-it-yours.md)를 보세요.**

```bash
npm start           # 내 컴퓨터에서 열기 (http://localhost:4175)
npm run check       # 설정, 코드, 배포본을 한 번에 검사
npm run preview     # 공개될 모습 그대로 열기
npm run starter     # 빈 예시 행성으로 바꾸기 (무엇이 바뀌는지 먼저 보여 줍니다)
```

이름, 소개, 주민, 서비스, 이야기는 모두 `config/`에 있습니다. 문구마다 한국어와 영어를 나란히 적습니다: `{ "ko": "장미", "en": "The rose" }`.
영어판은 [handul.dev/en](https://handul.dev/en/)이고 `index.html`에서 만들어집니다. 화면 자체의 문구는 `index.html`과 코드의 `t('문구')`에 있고, 영어는 `scripts/english-page.mjs`와 `src/lang-en.js`에 적습니다. 빠진 영어는 `npm run check`가 알려 줍니다. 배치 편집 도구는 한국어만 있습니다.

버전 번호와 오프라인 파일 목록은 빌드가 만듭니다([`scripts/release.mjs`](scripts/release.mjs)). 없는 주소로 들어오면 [`404.html`](404.html)이 나옵니다.

관리자 로그인과 에이전트 상태 전달 형식은 [맥 미니 작업실](docs/mac-mini-workspace.md)에 있습니다.

Built with **Three.js / WebGL** — walk-on-a-sphere movement and one folded-paper style for every home,
person, plant and prop: flat facets, baked shade and a thin ink line. The models are original and made by
the Blender scripts in [`art`](art/README.md); the browser loads them from one packed file, `assets/paper/models.bin`.
The public landing rhythm and on-demand paper UI were informed by
[messenger.abeto.co](https://messenger.abeto.co).

## ✦ The team (별의 공명자들)

The six-person roster lives in [`config/agents.json`](config/agents.json) — edit that file to change
names, colors, roles, public persona notes, speech lines, or character visuals. No code changes
are needed as long as each `key` stays one of the six houses; one to six residents can live here. Full Hermes SOUL files stay private; this repository contains only concise,
human-reviewed public projections.

Each roster entry also owns a small `visual` profile. Its stable style enum, body type, scale,
and color options drive the Three.js character design; silhouette/tool/motif fields document
the art direction beside the role. Renderer tests keep those public contracts aligned with the
setting-book canon and each owner's home marker.

| Agent | 실제 역할 (SOUL) | 판타지 정체성 | 집 |
|-------|------------------|----------------|----|
| **Rodi** 로디 | 메인 오케스트레이터 | 북극성의 지휘자 | 북쪽 들판 (미드나이트 네이비) |
| **Jarvis** 자비스 | 운영 비서 | 미네르바의 집사 · 인간형 오토마톤 | 붉은 협곡 (스틸 블루) |
| **Yul** 율 | 엔지니어 | 마지막으로 공명을 듣는 자 | 고요한 숲 (딥 틸) |
| **Ludwig** 루드비히 | 검증관 | 달빛의 공명학자 | 눈 덮인 산 (문라이트 그레이) |
| **Anne** 앤 | 콘텐츠 크리에이터 | 향기를 세공하는 숲의 요정 | 꽃 들판 (세이지 그린) |
| **Argos** 아르고스 | 리서처 · 관측자 | 감긴 백 개의 눈을 지닌 별지기 | 등대섬 (나이트워치 바이올렛) |

Five agents own cottages and Argos owns the lighthouse; every home carries its owner's palette,
facade crest, roof signature, and flag. Agents wander nearby, chatting in role-flavored speech
bubbles and occasionally reporting their current task. Argos keeps his distance at the violet-and-white far-cape lighthouse.

### 이야기가 있는 장소

여섯은 별이 돌아온 뒤 북극성을 따라 문을 건너 이 행성에 왔습니다. 그 이야기를 지역마다 하나씩 심었습니다.
탐험 모드에서 북극성은 언제나 장미가 있는 쪽 하늘에 떠 있습니다. 별을 바라보고 앞으로 걸으면 행성 어디에서든 장미에 닿습니다.
가까이에서 `F`를 누르거나 장소를 클릭하면 짧은 이야기가 열립니다. 주민의 이야기는 프로필의 **이야기 읽기**에 있습니다.

| 장소 | 위치 |
|------|------|
| B-612의 장미 (어린 왕자 오마주) | 북극, 북극성 바로 아래 |
| 차원의 문 | 남극 길 위 |
| 금으로 이은 소리굽쇠 | 광장 |
| 잠든 고대 기계 | 붉은 협곡 |
| 울림의 수정 | 고요한 숲 |
| 초승달 비석 | 눈 덮인 산 |
| 기쁨의 하얀 길 | 꽃 들판 |

문장은 [`config/stories.json`](config/stories.json)과 [`config/agents.json`](config/agents.json)의 `story`에서, 위치는
[`src/world/planet-plan.js`](src/world/planet-plan.js)의 `STORY_PLACES`에서 고칩니다. 설정집 원문은 이 저장소에 넣지 않습니다.
나무의 양은 [`src/world/nature.js`](src/world/nature.js)의 `GROWTH`에서 지역별로 조절합니다.

Each home is also that agent's personal result space. The same door now opens service details
and up to six sanitized recent results without adding another central building.

## ✨ Features

- **Service directory** — static links open the public services. Three.js loads on entering the village.
- **A traveller of your own** — the first walk opens with one small card: a name, a boy or a girl,
  one of four outfits (traveller, present-day, fantasy, aviator), its colour, and a greeting, all with defaults, so one press is enough. The name floats over the
  traveller's head. It is remembered in this browser only, never sent, and changed from the
  `꾸미기` button ([`src/traveller.js`](src/traveller.js)).
- **The planet is the dashboard** — a team bar lists all six agents with published states;
  clicking an agent (in 3D or on the bar) opens a status card with their role, fantasy
  identity, public SOUL summary, channel, autonomy boundary, core responsibilities, compact
  voice/value/home notes, and current task. Hermes runtime health, model alias, risk, approval, and blocker appear
  only when the safe bridge supplies them. The agent stops and turns to face you while you read.
- **One small planet, nine kinds of country** — meadow, forest, canyon, snow, blossom, mushroom, volcano,
  shore and the rose field, with a home in a different region on every side. One road circles the
  world and another runs from the rose at the north pole through the plaza to the gate in the south.
  Trees keep to a few groves so homes and landmarks stay readable from far away.
- **Observation camera** — agent focus keeps the agent and their home in one unobstructed frame.
  Opposite-side transitions follow an arc outside the globe, and the exploration camera sits lower
  and closer so the street reads before the whole miniature planet does.
  An optional nine-second auto patrol visits all six agents; any direct camera or navigation input
  stops it immediately.
- **Read-only team flow** — the team bar opens a compact Team Overview with published metrics,
  role-based handoff routes, sanitized v2 tasks, and pending L4 approvals. Before Hermes is
  connected it shows quiet empty states; it never submits runs or approves actions.
- **Houses are services** — stand at any cottage door (prompt appears → `F` or tap) or
  click the house to open its **service / recent results panel**: description, online/offline check,
  "새 창에서 열기", an optional embedded live preview, and up to six public result cards.
  The house→service map is [`config/services.json`](config/services.json) — edit freely.
- **Status snapshot boundary** — edit [`agent-status.json`](agent-status.json) and the planet
  updates (~1 min polling or the manual refresh button). The team bar shows the last successful
  check separately from the source timestamp, and its recent-results shortcut opens the newest
  agent home exhibition in one step. This is the Hermes integration point — see below.
- **You appear too** — walk the planet as 한들 with a follow camera, jump, and emoji reactions.
- **Edit mode** — rearrange the whole PLANET: every lake, bridge, forest tree
  and building is an editable object (only the pole rose stays put).
  Drag/rotate/scale/delete the planet's own folded-paper props, draw
  spline-smoothed roads/rivers and free-form ponds/sand/grass. Desktop editors can also open
  **고급 세계 구조** to draw islands, sea, decks, market paths, breakwaters, wave bands,
  and camellia trails; these structural edits create a safety backup before drawing. Everything is auto-saved
  to `localStorage` with visible save feedback, undo/redo, restorable safety backups before reset/import,
  and versioned JSON export/import. Agent homes (flags, nameplates,
  service doors) follow the houses around.
- **Animated characters** — six config-driven humanoid rigs, plus Argos's bronze owl vessel, with swinging limbs,
  role-specific clothing silhouettes and tools, building/water collision, and obstacle avoidance.
  Live states add restrained role-specific motifs: Rodi conducts, Jarvis keeps time, Yul
  listens for resonance, Ludwig reviews proofs, Anne shapes petals, and Argos observes. Review,
  completion, and error states change the same motif instead of spawning permanent clutter.
- **Agent signature homes** — each public `visual.style` maps to a lightweight code-native
  landmark: Rodi's repaired harmonic fork, Jarvis's chronicle dial, Yul's resonance fork,
  Ludwig's locked crescent archive, Anne's scent atelier, and Argos's owl observatory. The catalog lives in
  [`src/agent-signatures.js`](src/agent-signatures.js), while geometry stays in
  [`src/main.js`](src/main.js). Updating a style without a registered signature fails the
  release tests instead of silently producing a generic home.
- **Live weather (Open-Meteo)** — the planet has the weather, the hour, and the season of
  the **visitor's own city**. `functions/api/place.js` (a Cloudflare Pages Function) answers with the
  city Cloudflare already knows for the request, rounded to about ten kilometres and never stored;
  elsewhere the browser's time zone picks the nearest known city, or Seoul. Cloud cover, day/night-aware rain streaks, wind-driven foliage/flags, and harbor motion
  reflect real conditions. WMO weather kinds keep snow/fog from masquerading as rain, and
  the opening frame starts at the correct local time instead of fading in from noon.
- **Opt-in procedural ambience** — the weather chip can enable softly synthesized waves,
  wind, rain, and a restrained completion chime. It fetches no audio files and starts muted
  on every visit; turning it off suspends audio rendering after the fade to save power.
- **A real night sky** — the moon renders with **today's actual lunar phase**
  (computed locally, no API), the sun and moon swap cleanly at dawn/dusk, and
  **Polaris** shines above the north pole where a Little Prince rose grows as
  the planet's fixed reference point.
- **Installable PWA** — real 192/512px and maskable app icons, Apple touch icon,
  network-first app updates, and a complete local app shell.
  The pinned Three.js runtime ships in-repository, so the 3D world does not depend
  on a third-party CDN at launch.

## 🎮 Controls

| Action | Desktop | Mobile | Standard gamepad |
|--------|---------|--------|------------------|
| Move | `W A S D` / Arrows (automatically enters Explore mode) | Virtual joystick | Left stick / D-pad |
| Jump (again in mid-air to go higher) | `Space` | `↑` action button | A |
| Climb | Walk up slopes, jump onto rocks and roofs | same | same |
| Enter a house (service) | `F` at the door, or click the house | `⌂` near a door / tap the house | X |
| Board / leave a boat | `F` beside the harbor boat / near shore | `⛵` action button | X |
| Read a story | `F` at the place, then `Enter` for the next page, `Esc` to close | The place's icon button, then `→` / `×` | X opens and turns the page, B closes |
| Greet (nearby agents answer) | `E`, or click your traveller | Tap your traveller | Y |
| Look / Zoom (walking brings the view back behind the visitor) | Drag / Wheel | Drag / Pinch | Right stick |
| Agent card | Click an agent, team bar, or press `1`–`6` | Tap | — |
| Ambient sound | `♬` in the weather chip (muted by default) | Tap `♬` | — |
| Edit mode | Header `편집` or `E` | Header `편집` or the pencil tile | — |

**Edit mode:** click to select, drag to move, `[` `]` rotate, `-` `=` scale,
`Ctrl+D`/⧉ duplicate, `Delete` remove, `Ctrl/⌘+Z` undo and `Ctrl/⌘+Shift+Z` redo
(30 steps; touch buttons included). The compact
editor dock separates **Objects** from **Paths & terrain**, keeps one prop
category open at a time, and can be collapsed while arranging the scene. Use its buttons to
add props (including 🌉 다리 — bridges carry their own walkable water
crossing), 도로/흙길/눈길/물길 buttons to draw spline-smoothed paths and
연못/모래밭/풀밭 to fill free-form shapes (click points, double-click or ✓ to
finish — water blocks walking; sea travel requires boarding a harbor boat). On desktop, **고급 세계 구조** exposes
섬/바다/데크/어시장/방파제/파도/동백길 tools behind a separate disclosure and
backs up the current layout before structural drawing. Use 시점 presets (🏘️ 마을 / 🌹 북극),
⬇️/⬆️ for JSON export/import. Tip: open with `?dev=1` to skip the service
worker while developing (and get a small `devPlanet` console helper).
Edits are saved only in the current browser's local storage; they never change the
published homepage source.

For deterministic atmosphere QA, development mode also accepts
`&weatherPreset=clear|cloudy|rain|storm` and `&place=London` (any city of `src/place.js`); `devPlanet.weatherState()`,
`devPlanet.ambientMotionState()`, and `devPlanet.audioState()` expose compact checks.

> Pond / sand fills triangulate radially from the outline's center, so they
> work best for convex or star-shaped outlines — strongly concave or
> self-crossing shapes may fill (and register water) imperfectly.

## ⚙️ Configuration (no code needed)

| File | What it controls |
|------|------------------|
| [`config/agents.json`](config/agents.json) | Public team projection: identity/voice/value summaries, role, responsibility, channel, permissions, handoffs, activity motif, config-driven character visual, home result-space metadata, color, speech |
| [`config/services.json`](config/services.json) | Public house→service map. Only reviewed HTTPS URLs and visitor-safe notes |
| `config/services.local.json` | Optional local-only service override; ignored by Git |
| [`config/runtime.json`](config/runtime.json) | Publication mode, freshness policy, status transport, public result fallback |
| [`config/site.json`](config/site.json) | Name, introduction, start-screen menu, English on or off, canonical URL, homepage link, GitHub link |
| [`config/stories.json`](config/stories.json) | Stories of the places: the rose, the gate and the regions |
| [`config/village-board.json`](config/village-board.json) | The notice board |
| [`agent-status.json`](agent-status.json) | v2 public status snapshot. The repository default is an explicit static demo |
| [`agent-results.json`](agent-results.json) | Curated public result fallback for the six home exhibitions |

Rules of thumb: an agent's public `key` ties the files together; a service with an empty
`url` shows as **준비 중**. Keep private endpoints and launch notes in the ignored
`config/services.local.json`; the public config accepts reviewed HTTPS services only.

## 🤖 헤르메스 연동 (prepared, not connected yet)

The default runtime polls a clearly labeled static sample every 60 s. A verified bridge
can later switch to a same-origin v2 endpoint without changing the 3D scene or dashboard:

```json
{
  "schemaVersion": 2,
  "publicationMode": "live",
  "sourceGeneratedAt": "2026-07-29T09:12:00+09:00",
  "bridgeObservedAt": "2026-07-29T09:12:05+09:00",
  "expiresAt": "2026-07-29T09:15:05+09:00",
  "isStale": false,
  "source": "hermes-public-bridge",
  "agents": {
    "rodi": { "state": "작업 중", "publicTask": "공개 브리핑 검토", "progress": 0.6 }
  },
  "tasks": [],
  "approvals": []
}
```

- `state` → badge on the team bar & card (keywords color it: 작업/진행 = amber,
  검증/리뷰 = violet, 오류/실패 = red, else green). Max 16 chars.
- `publicTask` → human-approved public task summary. Raw task text is ignored in live mode.
- `updatedAt` (optional, ISO 8601) → "N분 전 갱신" on the card.
- `progress` (optional, `0..1`) → progress bar on the card.
- `publicResult` (optional) → the explicitly published current result shown first.
- `publicResults` (optional, newest-first, max 6) → explicitly published result history.
- `runtime` (optional) → allowlisted health, coarse `modelFamily`/`providerAlias`, risk,
  approval, `publicBlocker`, public task id, activity time, and verification fields.
- v2 `tasks` and `approvals` require `publicTitle` and `publicActionSummary`; raw text fields are ignored.
- Missing or expired freshness metadata degrades every live agent to **상태 미확인**.
- Unknown keys are ignored; missing agents keep their `defaultStatus` from
  `config/agents.json`.

The browser must never receive `API_SERVER_KEY` or call Hermes directly: the API can
use terminal and file tools. After deployment, a small Mac-mini bridge should query
Hermes profile APIs on loopback, allowlist/sanitize six public agent records, then
serve `/api/agents/snapshot` and `/api/agents/events` from the site's HTTPS origin.
The client already falls back from SSE to polling and reconnects automatically.

The Rodi Team blueprint is reflected here only as a reviewed public projection. On the
Mac mini, each agent still gets a separate Hermes profile: full identity and voice in
`SOUL.md`, routing role and boundaries in `AGENTS.md`, structured metadata in
`profile.yaml`, and an explicit `terminal.cwd`. See the official-source-based deployment
plan in [`docs/hermes-integration.md`](docs/hermes-integration.md) and the normalized
dashboard entities/privacy boundary in [`docs/dashboard-contract.md`](docs/dashboard-contract.md).
The home-based exhibition direction is recorded in
[`docs/home-result-spaces.md`](docs/home-result-spaces.md); a central archive remains deferred.

## 📁 Project structure

```
.
├── index.html              # markup, strict script CSP, HUD + dashboard + service panel + editor UI
├── 404.html                # the page for an address that does not exist
├── en/                     # the English pages, made by scripts/sync-site-metadata.mjs
├── package.json            # npm start, check, build, preview, starter (nothing to install)
├── src/
│   ├── boot.js             # module boot, asks for every module and the models at once, friendly failure state, service-worker lifecycle
│   ├── main.js             # scene orchestration, world, agents, dashboard, services, editor
│   ├── sky.js              # weather, clouds, rain, lighting, celestial bodies, day/night
│   ├── ambient-audio.js    # opt-in procedural ocean/wind/rain + completion chime
│   ├── performance.js      # adaptive Retina DPR, shadow cadence, and weather render budget
│   ├── agent-activity.js   # shared status semantics + role-specific 3D activity motifs
│   ├── agent-signatures.js # visual.style → distinct home landmark contract
│   ├── input-controls.js   # deadzone-safe standard gamepad input projection
│   ├── agent-results.js    # public result normalization, merging, labels, safe links
│   ├── status-source.js    # polling/SSE transport boundary for Hermes status
│   ├── public-dashboard.js # allowlist task/approval/status projection + freshness policy
│   ├── release-quality.js  # fleet summary and deterministic layout release audit
│   ├── paper-style.js      # shared matte paper surface + ink outlines
│   ├── world/
│   │   ├── planet-plan.js  # the whole layout: homes, roads, regions, story places
│   │   ├── paper-models.js # reads the folded-paper model pack, shared paper materials
│   │   ├── inflate.js      # unpacks that file where the browser has no DecompressionStream
│   │   ├── homes.js        # each owner's home, moving roof signatures
│   │   ├── people.js       # the six residents and the visitor, a boy or a girl
│   │   ├── places.js       # plaza, shelter, lookout, boats, landmarks
│   │   ├── nature.js       # plants per region, seasons, mountains
│   └── style.css           # UI styling (HUD, cards, team bar, service panel, editor)
├── config/
│   ├── agents.json         # the roster — edit me!
│   ├── services.json       # house→service map — edit me!
│   ├── services.local.json # optional local override — ignored by Git
│   ├── site.json           # name, introduction, menu, address — edit me!
│   ├── stories.json        # stories of the places — edit me!
│   ├── village-board.json  # the notice board
│   └── runtime.json        # status transport settings
├── examples/starter/       # a neutral planet for a new owner (npm run starter)
├── docs/
│   ├── make-it-yours.md    # how to make and publish a planet of your own
│   ├── hermes-integration.md # Mac-mini bridge boundary and deployment plan
│   ├── dashboard-contract.md # public entities, task/approval schema, privacy allowlist
│   └── home-result-spaces.md # implemented per-agent result rooms and artifact boundary
├── agent-status.json       # curated static-demo status snapshot
├── agent-results.json      # curated public fallback for home result spaces
├── assets/fonts/           # pinned Nunito WOFF2 weights + OFL license
├── assets/icons/           # favicon/PWA/Apple install icons
├── assets/social/          # 1200×630 Open Graph share image
├── art/                    # Blender scripts for every paper model + review page (not deployed)
├── assets/paper/           # packed folded-paper models built by art/build.py
├── assets/papercut/        # paper stock used directly in the browser
├── manifest.json           # PWA manifest
├── sw.js                   # network-first app updates + repeat/offline asset cache
├── scripts/
│   ├── serve.mjs           # local server (npm start, npm run preview)
│   ├── check.mjs           # every check in one command
│   ├── page-content.mjs    # config/ → the marked elements of the pages
│   ├── english-page.mjs    # index.html and 404.html → English
│   ├── release.mjs         # stamps the release, lists the files for loading and offline use
│   ├── build-site.mjs      # allowlisted runtime files → _site
│   ├── validate-site-artifact.mjs # relative-path and artifact-boundary checks
│   └── validate-predeploy.mjs # settings/syntax/privacy checks
├── tests/
│   └── *.test.mjs          # public contract, transport, and release-quality tests
├── vendor/three/           # pinned Three.js core + only the add-ons we import
├── .github/workflows/
│   └── deploy.yml          # GitHub Pages auto-deploy
├── LICENSE                 # MIT, for the code
├── LICENSE-CHARACTERS.md   # the six residents: all rights reserved
└── README.md
```

No bundler is required — `src/boot.js` loads the app as native ES modules, and every
Three.js import resolves directly to the pinned local runtime. Deployment has one deterministic
assembly step that copies only the public runtime allowlist into `_site`.

## 🚀 Run locally

Serve over HTTP (modules + service worker don't work from `file://`):

```bash
npm start
```

A change in `config/`, `index.html` or `src/` shows on the next reload.

The first quality is chosen by the graphics chip: a graphics card starts at `high`, a chip built
into the processor at `balanced`, an older one at `performance`. Each tier also limits how many
pixels it draws, so a 4K screen costs no more than a 2560×1440 one. The governor steps down within
two seconds of sustained frame loss and climbs back only after a long smooth stretch, so quality
does not flicker. For deterministic visual QA,
open `?dev=1&quality=high|balanced|performance`; combine it with
`&weatherPreset=storm`. `devPlanet.performanceState()` reports the active pixel ratio,
frame-time average, shadow cadence, rain budget, and draw statistics.

## 🌐 Deploy

The included GitHub Actions workflow builds a minimal `_site` artifact and publishes it to
GitHub Pages on every push to `main` (Settings → Pages → Source: **GitHub Actions**).
Any static host (Netlify, Vercel, Cloudflare Pages) can serve the generated `_site` directory.
HTTPS is required for service workers and the optional weather API.

### Cloudflare Pages

The primary domain is `https://handul.dev/`; the existing `https://planet.handul.dev/` address also serves the project. This deployment is static;
it does not connect to a Mac mini or expose a Hermes API.

In Cloudflare, open **Compute → Workers & Pages → Create application →
Continue to Pages → Import an existing Git repository**, then select
`Handul7/mini-planet` with these settings:

| Setting | Value |
| --- | --- |
| Project name | `mini-planet` |
| Production branch | `main` |
| Framework preset | `None` |
| Root directory | Repository root |
| Build command | `node scripts/sync-site-metadata.mjs && node scripts/validate-predeploy.mjs && node --test tests/*.test.mjs && node scripts/build-site.mjs && node scripts/validate-site-artifact.mjs _site` |
| Build output directory | `_site` |

After the deployment succeeds, add `planet.handul.dev` under **Custom domains**
and wait for the domain and HTTPS certificate to become active. Later pushes to
`main` trigger a new deployment. Only the allowlisted `_site` artifact is served;
repository metadata, documentation, tests, and local configuration are excluded.

Before publishing, set the public links in `config/site.json`. When Mini Planet itself is
the main homepage, use the root domain as `publicUrl` and leave `homepageUrl` blank so the
visitor panel does not link back to the page it is already showing:

```json
{
  "publicUrl": "https://your-domain.example/",
  "homepageUrl": "",
  "githubUrl": "https://github.com/your-name/mini-planet"
}
```

Run `node scripts/sync-site-metadata.mjs` after changing the domain. It updates the static
canonical/Open Graph URL and image tags, PWA description, `robots.txt`, and `sitemap.xml`; the deployment
workflow also runs it automatically before validation and upload. Configure the same hostname
in the chosen static host and enable HTTPS. Desktop and mobile visitors use the same URL; the
responsive UI and input mode adapt in the browser.

Blank values are intentionally hidden. All app URLs are relative, so project Pages URLs such as
`https://name.github.io/mini-planet/` work without a build-time base path. Local endpoints and
launch notes belong in `config/services.local.json`, which is loaded only on a loopback host and
is excluded from Git.

Run the same zero-dependency gate used by GitHub Actions before committing a release:

```bash
npm run check
```

The Pages workflow validates the settings, checks every JavaScript
module's syntax, builds the site with its list of offline files, and scans the public agent
projection for local paths, private fields, local endpoints, and obvious secrets. Contract tests
also verify fail-closed future schemas, public-only task text, projection caps, and stale behavior.

## 🛠️ Tech

- [Three.js](https://threejs.org/) `0.160.0` (pinned local ES module; MIT notice in `vendor/three`)
- [Nunito](https://fontsource.org/fonts/nunito) `5.2.6` package assets (local WOFF2; OFL license in `assets/fonts`)
- [Open-Meteo API](https://open-meteo.com/) for key-less live weather
- `localStorage` for the village layout; service worker + manifest for installable PWA and repeat-load caching
- Meta-tag **Content-Security-Policy** restricting scripts to self and connections to self + weather API (+ localhost for service panels)
- Plain HTML / CSS / JS — no bundler, nothing to install

## 📄 License

- **Code, landscape, props, the traveller and the starter planet:** [MIT](LICENSE)
- **The six residents, their stories, looks and homes:** © 2026 Handul, all rights reserved ([LICENSE-CHARACTERS.md](LICENSE-CHARACTERS.md))
- Three.js (MIT) and Nunito (OFL) keep their own licenses

코드는 자유롭게 쓰셔도 되지만, 로디·자비스·율·루드비히·앤·아르고스의 설정과 이야기, 모습, 집은 허락 없이 쓸 수 없습니다.
`npm run starter`로 만드는 예시 행성에는 이들이 나오지 않습니다.

만든 사람: [한들 (Handul7)](https://github.com/Handul7)
