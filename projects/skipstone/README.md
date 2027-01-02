# Skipstone · 물수제비

방향과 힘을 맞춰 조약돌을 날리는 3D 물수제비 게임이다. 받는 곳, 쓰인 기술, 확인한 환경은 [위키 페이지](../../docs/showcase/skipstone.mdx)에 있다.

## 한 번 던지는 순서

| 단계 (`phase`) | 일어나는 일 |
| --- | --- |
| `aim` | 점선이 좌우로 흔들린다. 첫 우클릭은 취소하고 방향만 정한다 |
| `power` | 게이지가 오르내린다. 두 번째 우클릭은 취소하지 않아 상자가 열린다 |
| `launch` | 상자 엔티티가 새총으로 옮겨 가고 플레이어가 탄다 |
| `fly` | 돌 모양을 보이고 카메라를 켠다. 매 틱 상자를 움직인다 |
| `result` | 불투명한 결과창을 띄우고, 탄 채로 출발점에 돌아온다 |
| `leave` | 페이드로 가리고 상자를 지운 뒤 `aim`으로 간다 |

## 구조

| 파일 | 역할 |
| --- | --- |
| `scripts/rules.js` | 비행과 경제 규칙. Minecraft API를 쓰지 않는다 |
| `scripts/main.js` | 위 단계, 카메라, 입력, 소리 |
| `scripts/stage.js` | 선착장과 섬. 시작 위치를 월드에 저장한다 |
| `scripts/layout.js` | 스크립트와 JSON UI가 함께 쓰는 칸 번호 |
| `scripts/deck.js` | 글자를 칸에 쓰고 눌린 버튼을 찾는다 |
| `models.mjs`, `art.mjs` | 모델과 그림. 빌드할 때 그린다 |
| `ui.mjs` | 비행, 결과, 강화 화면과 입력 배수구(`drain`) |
| `world.mjs`, `starter.js` | 바다 월드와 월드 파일에만 들어가는 시작 팩 |

## 주제 바꾸기

- 날릴 것은 `models.mjs`의 모델, `scripts/rules.js`의 `skins`, `art.mjs`의 아이콘, `texts/`의 이름으로 늘린다.
- 물 위를 튕기는 규칙은 `launch`와 `step`에만 있다. 땅에 떨어져 구르는 골프로 바꾸려면 두 함수와 `stage.js`의 지형을 고친다. 입력, 탑승, 카메라, 결과창은 그대로 쓴다.
- 한 틱에 4블록보다 빠르게 만들지 않는다. 플레이어가 한 틱 늦게 따라오므로 화면이 닫힐 수 있다.

## 저장과 명령

코인, 기록, 강화는 플레이어 동적 속성 `skipstone:save`에 저장한다. 읽을 때 모든 값을 검사한다.

| 명령 | 동작 |
| --- | --- |
| `/scriptevent skipstone:here` | 선 자리를 출발점으로 정하고 선착장을 만든다 |
| `/scriptevent skipstone:reset` | 자기 기록을 지운다 |

## 빌드와 시험

```sh
npm ci
npm run build
npm test
```

`build/`에 `Skipstone-<version>.mcworld`와 `.mcaddon`이 생긴다. 시험은 `ui.mjs`를 직접 읽으므로 빌드하지 않아도 된다.
