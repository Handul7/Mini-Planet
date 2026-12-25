# 종이 모델

행성의 집, 사람, 식물, 소품은 모두 이 폴더의 파이썬 스크립트가 블렌더로 접어서 만듭니다.
결과는 [`assets/paper/models.bin`](../assets/paper) 하나에 담기고, [`src/world/paper-models.js`](../src/world/paper-models.js)가 읽습니다.
이 폴더는 배포되지 않습니다.

## 다시 만들기

블렌더 5가 필요합니다. 저장소 맨 위에서 실행합니다.

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python art/build.py
```

끝에 스크립트 이름을 붙이면 그 부분만 다시 만들고 함께 묶습니다. 예: `-- nature`, `-- people/rodi homes`

## 구성

| 파일 | 만드는 것 |
|------|-----------|
| `kit.py` | 색표, 접고 자르는 도구, 음영 굽기, 먹선, 내보내기 |
| `figure.py`, `people/*` | 여섯 주민과 손님. 손님의 머리와 옷은 부품으로 나뉩니다 |
| `building.py`, `homes/*` | 다섯 집, 등대, 주인 없는 작은 집 |
| `places.py` | 분수, 정자, 전망대, 배, 가로등, 게시판, 이야기 장소 |
| `nature.py` | 나무, 덤불, 꽃, 버섯, 풍차 |

## 규칙

- 면은 평평하게 접고, 곡면은 몇 번의 접힘으로 나눕니다.
- 음영은 꼭짓점 색에 굽습니다. 그림 파일은 쓰지 않습니다.
- 바깥 윤곽에만 얇은 먹선을 두릅니다. 먹선은 그림자를 만들지 않습니다.
- 사람마다 알아볼 표식을 하나 둡니다. 로디는 소리굽쇠, 자비스는 태엽과 시계, 율은 공명기, 루드비히는 초승달, 앤은 꽃 모자, 아르고스는 백 개의 눈입니다.
- `role`이 `leaf`인 면은 계절 색으로 바뀌고, `fixed`인 면은 눈이 와도 그대로입니다.
- 창과 등불은 `glass`, 별빛은 `glow`, 겨울 눈은 `snow` 칸에 넣습니다. 브라우저가 칸마다 재질을 붙입니다.

## 살펴보기

저장소를 로컬 서버로 연 뒤 `art/review.html`을 엽니다. 주소 뒤에 보고 싶은 모델을 적습니다.

- `?show=rodi,jarvis@180,home-anne` 모델과 돌린 각도
- `&walk` 걷는 모습, `&night` 밤, `&snow` 겨울
- `&wear=hair-bun,outfit-cape` 손님 차림

## 아이콘과 로디 얼굴

앱 아이콘, 브라우저 탭 아이콘, 첫 화면의 로디 얼굴은 `art/icon.html`이 같은 모델로 그립니다.
화면의 그림을 저장해 아래 크기로 줄입니다. 북극성은 늘 장미 바로 위에 둡니다. 작은 탭 아이콘만 옆으로 비켜 둡니다.

| 주소 | 쓰는 곳 |
|------|---------|
| `?shot=planet&size=2048` | `assets/icons/`의 512, 192, 180 |
| `?shot=mark&size=2048` | `favicon.ico`의 16, 32, 48, 64 |
| `?shot=rodi&size=1344` | `assets/home/rodi-face.webp` 156×168 |
