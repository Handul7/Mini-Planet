# 나만의 행성 만들기

이 행성을 가져다 이름, 주민, 이야기, 그림을 바꾸고 자기 주소로 공개하는 방법입니다.
[Node.js](https://nodejs.org/) 20 이상만 있으면 됩니다. 따로 설치할 패키지는 없습니다.

## 1. 가져와서 열기

저장소를 복제(또는 Fork)한 뒤 그 폴더에서 실행합니다.

```bash
npm run starter -- --yes
```

```bash
npm start
```

첫 명령은 원래 주인의 이름, 주민, 서비스, 이야기를 [빈 예시](../examples/starter)로 바꿉니다. `--yes`를 빼면 무엇이 바뀌는지만 보여 줍니다.
둘째 명령을 켜 둔 채 `http://localhost:4175`를 엽니다. 파일을 고치고 새로고침하면 바로 보입니다.

## 2. 고칠 곳

글은 모두 `config/`에 있습니다. 코드는 건드리지 않아도 됩니다.

| 바꿀 것 | 파일 |
|---------|------|
| 행성 이름, 소개, 첫 화면 메뉴, 공개 주소 | `config/site.json` |
| 주민의 이름, 역할, 말, 이야기 | `config/agents.json` |
| 집마다 소개할 프로젝트와 링크 | `config/services.json` |
| 장미, 돌문 같은 장소의 이야기 | `config/stories.json` |
| 게시판 글 | `config/village-board.json` |
| 주민의 상태와 결과 샘플 | `agent-status.json`, `agent-results.json` |

가장 먼저 `config/site.json`의 `name`, `title`, `publicUrl`을 고치세요. `developer`에 이름과 GitHub 주소를 적으면 안내소 아래와 방문 안내에 만든 사람 링크가 생깁니다. `publicUrl`은 행성을 공개할 HTTPS 주소이고 `/`로 끝나야 합니다.

### 두 언어로 적기

```json
"name": { "ko": "나의 첫 프로젝트", "en": "My first project" }
```

두 언어가 같으면 `"name": "Mini Planet"`처럼 한 번만 적습니다. 영어가 필요 없으면 `config/site.json`에서 `"english": false`로 두세요. 영어 페이지와 언어 단추가 사라집니다.

### 주민

- 1명부터 6명까지 적을 수 있습니다. 주민이 없는 집은 작은 빈집이 됩니다.
- `key`는 집의 자리입니다. 이름처럼 바꾸면 집을 찾지 못합니다. `name`과 `kor`를 고치세요.
- `visual`이 모습을 정합니다. `style`은 `villager`로 두고, `figure`(`boy`, `girl`)와 `outfit`(`traveller` 여행자, `modern` 현대, `fantasy` 판타지, `pilot` 비행사)을 고르세요. 옷과 깃발은 `color` 색입니다.
- `greeting`은 손님이 가까이에서 인사했을 때의 답입니다. `gesture`는 `wave`(손 흔들기), `bow`(꾸벅), `hop`(폴짝), `spin`(빙글), `clap`(짝짝), `dance`(덩실) 중 하나이고, `lines`를 차례로 말합니다. `{name}`은 손님 이름으로 바뀝니다.
- 다른 `style`은 로디를 비롯한 원래 여섯 캐릭터의 모습입니다. 한들의 창작물이며, [출처를 적으면](../LICENSE-CHARACTERS.md) 쓸 수 있습니다. 나만의 캐릭터는 `art/people/visitor.py`를 본떠 만들 수 있습니다.

| `key` | 자리 |
|-------|------|
| `rodi` | 북쪽 들판 |
| `jarvis` | 붉은 협곡 |
| `yul` | 고요한 숲 |
| `ludwig` | 눈 덮인 산 |
| `anne` | 꽃 들판 |
| `argos` | 등대섬 |

### 이야기

쓸 수 있는 장소는 `rose`(북극의 장미), `gate`(남극의 문), `fork`(광장), `machine`(붉은 협곡), `crystals`(숲), `moonstone`(눈 덮인 산), `avenue`(꽃 들판)입니다.
`lines`의 한 줄이 이야기 창의 한 쪽입니다. 지운 장소는 이야기 없이 풍경으로 남습니다.

## 3. 그림 바꾸기

같은 이름과 크기로 덮어씁니다.

| 파일 | 크기 | 쓰는 곳 |
|------|------|---------|
| `assets/social/og-image.png` | 1200×630 | 링크를 공유할 때 보이는 그림 |
| `assets/home/planet-cover.webp` | 1200×630 | 안내소의 행성 그림 |
| `assets/home/guide-face.webp` | 156×168 | 안내소의 안내자 얼굴 |
| `assets/icons/icon-512.png`, `icon-192.png`, `apple-touch-icon.png` | 512, 192, 180 | 앱 아이콘 |
| `favicon.ico` | 16~64 | 브라우저 탭 |

집, 사람, 나무 같은 입체 모델은 [`art/`](../art/README.md)의 스크립트를 고치고 블렌더로 다시 만듭니다. 결과는 `assets/paper/models.bin` 하나입니다.

배치와 풍경은 아래에서 고칩니다.

| 바꿀 것 | 파일 |
|---------|------|
| 집, 길, 다리, 이야기 장소의 위치 | `src/world/planet-plan.js` |
| 바다와 땅의 모양 | `src/world/terrain.js` |
| 지역별 나무와 꽃의 양 | `src/world/nature.js`의 `GROWTH` |
| 손님이 고르는 옷 색 | `src/traveller.js`의 `COATS` |
| 화면의 색, 글자 크기와 간격 | `src/style.css` 맨 위의 `:root` (글자·여백은 거기 적힌 단계만 쓰며, 벗어나면 `npm run check`가 알려 줍니다) |
| 화면의 단추와 안내 문구 | `index.html`, `src/`의 `t('…')`. 영어는 `scripts/english-page.mjs`와 `src/lang-en.js` |
| 없는 페이지 화면 | `404.html` |

`index.html`과 `404.html`에서 `data-site="…"`가 붙은 글은 `config/`에서 옵니다. `en/` 폴더는 자동으로 만들어지므로 고치지 않습니다.

## 4. 확인하고 공개하기

```bash
npm run check
```

설정, 코드, 배포본을 한 번에 검사하고 고칠 곳을 알려 줍니다. 실제로 공개될 모습은 `npm run preview`로 봅니다.
버전 번호와 파일 목록은 빌드가 만듭니다. 손으로 고칠 곳은 없습니다.

**Cloudflare Pages** — 저장소를 연결하고 이렇게 적습니다. 이곳에 올리면 방문자의 도시를 더 정확히 알아 그곳 날씨를 보여 줍니다.

| 설정 | 값 |
|------|----|
| Build command | `npm run check` |
| Build output directory | `_site` |

**GitHub Pages** — 저장소의 Settings → Pages → Source를 **GitHub Actions**로 바꾸면 `main`에 올릴 때마다 공개됩니다. `publicUrl`은 `https://이름.github.io/저장소이름/`으로 적습니다.

다른 곳에는 `npm run build`로 만든 `_site` 폴더를 올립니다.

## 알아 두기

- `config/`의 글은 모두 공개됩니다. 비밀번호나 내부 주소를 적지 마세요. 내 컴퓨터에서만 쓸 링크는 Git에 올라가지 않는 `config/services.local.json`에 둡니다.
- `_`로 시작하는 항목은 메모입니다. 공개되지 않습니다.
- `tests/my-planet.test.mjs`는 원래 주인의 내용만 확인하는 검사라 `npm run starter`가 지웁니다.
- 주민의 상태는 샘플입니다. 실제 에이전트 연결은 아직 준비 중입니다.
- 코드와 풍경, 소품, 손님, 빈집, 등대, 예시 행성은 [MIT 라이선스](../LICENSE)입니다. 저작권 표시를 남겨 주세요. 여섯 캐릭터와 그 이야기, 집은 [출처를 적으면](../LICENSE-CHARACTERS.md) 쓸 수 있습니다(CC BY 4.0).
- 날씨는 [Open-Meteo](https://open-meteo.com/)의 무료 주소에서 옵니다. 상업용 사이트라면 그곳의 이용 조건을 먼저 확인하세요.
