<p align="center"><img src="docs/images/banner.ko.webp" alt="Mini Planet: 걸어서 둘러보는 종이 행성" width="100%"></p>

<p align="center"><a href="README.md">English</a> · <b>한국어</b></p>

<p align="center">
  <a href="https://handul.dev/"><img alt="Live at handul.dev" src="https://img.shields.io/badge/live-handul.dev-4b4a86?style=flat-square"></a>
  <a href="LICENSE"><img alt="Code: MIT" src="https://img.shields.io/badge/code-MIT-4c8a52?style=flat-square"></a>
  <a href="LICENSE-CHARACTERS.md"><img alt="Characters: CC BY 4.0" src="https://img.shields.io/badge/characters-CC_BY_4.0-c0584f?style=flat-square"></a>
  <img alt="Three.js: r160" src="https://img.shields.io/badge/Three.js-r160-31405f?style=flat-square">
  <img alt="npm install: not needed" src="https://img.shields.io/badge/npm_install-not_needed-31405f?style=flat-square">
</p>

# <img src="docs/images/icon.webp" width="40" align="top" alt=""> 미니플래닛

브라우저에서 걸어 다니는 작은 종이 행성입니다. 지역마다 숨은 이야기를 읽고, 집의 문을 열면 프로젝트가 나옵니다.

| 첫 화면 | 겨울 산책 |
| :---: | :---: |
| <img src="docs/images/home.webp" alt="짧은 메뉴 옆에 떠 있는 행성"> | <img src="docs/images/walk.webp" alt="눈 덮인 산의 집 옆에 선 여행자"> |

| 항목 | 내용 |
| --- | --- |
| 주소 | [handul.dev](https://handul.dev/) |
| 만든 방법 | Three.js와 블렌더 스크립트로 접은 종이 모델 |
| 실행 환경 | 최신 브라우저. 컴퓨터와 휴대폰 모두 가능 |
| 공개 범위 | 공개 |

## 하는 일

- **작은 행성 하나에 아홉 가지 풍경.** 들판, 숲, 협곡, 설산, 꽃밭, 버섯 숲, 화산, 바닷가, 장미밭이 있습니다.
- **북극성을 따라가는 길.** 북극성은 언제나 북극의 장미 위에 떠 있습니다. 별을 보고 걸으면 장미에 닿습니다.
- **내가 있는 곳의 날씨와 시각.** 하늘은 손님이 있는 도시의 날씨와 계절, 오늘의 달 모양을 따릅니다.
- **나만의 여행자.** 이름, 옷, 색, 인사를 고릅니다. 고른 내용은 내 브라우저에만 남습니다.
- **집마다 연결된 프로젝트.** 문을 열면 프로젝트가 나오고, 같은 링크는 JavaScript 없이도 열립니다.
- **접은 종이로 만든 세계.** 모든 모델은 직접 만든 [블렌더 스크립트](art/README.md)로 접었습니다.
- **키보드, 터치, 게임패드**를 지원하고, 앱처럼 설치할 수 있으며, 한국어와 영어로 볼 수 있습니다.

### 조작

| | 데스크톱 | 모바일 | 게임패드 |
| --- | --- | --- | --- |
| 이동 | `W A S D` / 방향키 | 조이스틱 | 왼쪽 스틱 |
| 점프 | `Space` | `↑` | A |
| 들어가기, 읽기, 배 타기 | `F` | 장소 가까이의 버튼 | X |
| 인사 | `E` | 내 여행자 누르기 | Y |
| 둘러보기, 확대 | 끌기, 휠 | 끌기, 벌리기 | 오른쪽 스틱 |

## 시작하기

[Node.js](https://nodejs.org/) 20 이상만 있으면 됩니다. 따로 설치할 패키지는 없습니다.

```bash
npm run starter -- --yes
```

```bash
npm start
```

첫 명령은 원래 주인의 이름, 주민, 이야기를 [빈 예시](examples/starter)로 바꿉니다. 둘째 명령은 `http://localhost:4175`에서 행성을 엽니다. 그다음부터 고칠 글은 모두 `config/`에 있습니다.

| 파일 | 내용 |
| --- | --- |
| [`site.json`](config/site.json) | 이름, 소개, 메뉴, 공개 주소 |
| [`agents.json`](config/agents.json) | 주민 1~6명의 모습과 말 |
| [`services.json`](config/services.json) | 집마다 소개할 프로젝트 |
| [`stories.json`](config/stories.json) | 장소의 이야기 |

자기 주소로 공개하는 방법까지 [나만의 행성 만들기](docs/make-it-yours.md)에 차례대로 적었습니다.

고친 뒤에는 `npm run check`를 실행합니다. 설정과 코드, 완성된 사이트를 검사합니다.

## 문서

| 문서 | 내용 |
| --- | --- |
| [내 행성 만들기](docs/make-it-yours.md) | 처음부터 공개까지 차례대로 |
| [전체 설명서](docs/reference.md) | 모든 기능, 설정, 파일과 배포 (영어) |
| [종이 모델](art/README.md) | 모델을 만드는 방법 |
| [에이전트 상태 연결](docs/hermes-integration.md) | 실제 에이전트 연결과 [공개 데이터 규격](docs/dashboard-contract.md) (영어) |

## 폴더

| 경로 | 내용 |
| --- | --- |
| `config/` | 행성에 나오는 모든 글 |
| `src/` | 행성, 손님, 메뉴 |
| `art/` | 종이 모델을 만드는 블렌더 스크립트 |
| `assets/`, `vendor/` | 완성된 모델, 그림, 글꼴, Three.js |
| `examples/starter/` | 새로 시작할 때 쓰는 예시 행성 |
| `scripts/`, `tests/` | 빌드와 검사 |

## 라이선스

| 대상 | 권한 |
| --- | --- |
| 코드, 풍경, 예시 행성 | [MIT](LICENSE) |
| 캐릭터, 이야기, 그림 | [CC BY 4.0](LICENSE-CHARACTERS.md): 출처를 적으면 자유롭게 사용 |
| 다른 소프트웨어 | [각자의 라이선스](THIRD_PARTY.md) |

첫 화면을 넘기는 느낌은 [messenger.abeto.co](https://messenger.abeto.co)를 참고했습니다. 날씨는 [Open-Meteo](https://open-meteo.com/)에서 가져옵니다.
