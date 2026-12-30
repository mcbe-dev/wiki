# Gleam · 주문 색을 입자에 쓰기

[사용 설명](../../../docs/rendering/particles.mdx#matching-spell-particle-colours) · [판독값](../results/gleam.json) · [콘텐츠 로그](../results/gleam-content.txt) · [원본 화면](../../../static/img/rendering/gleam) · [네이티브 판독](../../../native-notes/addon-runtime/gleam.md)

## 두 개의 불로 다음 주문 예약하기

저장소 루트에서 Node.js 22 이상과 npm으로 의존성을 준비한다. 새 출력 경로로 빌드한다.

```sh
node trials/addon-runtime/gleam/build.mjs beacon gleam-demo
```

`gleam-demo/gleam-beacon.mcaddon`을 가져와 BP와 RP를 함께 켠다. 이 변형에는 스크립트와 함수가 없으며 블록을 바꾸지 않는다. 기둥은 `gleam_dummy`만 표적으로 삼는다. 로컬 평지에서 보통 난이도와 명령을 켜고 북쪽을 바라본다. 앞쪽에 충분한 공간을 두고 아래 명령을 한 줄씩 실행한다.

```mcfunction
/summon gleam:prism ~ ~ ~-6 0 0
/summon gleam:dummy ~ ~ ~-10 0 0
/event entity @e[type=gleam:prism] gleam:rose
/event entity @e[type=gleam:prism] gleam:reset
/event entity @e[family=gleam] gleam:remove
```

1. 첫 줄로 기둥을 두면 아래쪽은 예약한 청록색이다. 두 번째 줄로 표적을 두면 위쪽에 현재 주문 색이 들어오고 시전 중에는 맨 위에 별이 뜬다.
2. 별이 보일 때 세 번째 줄을 실행한다. 아래쪽만 분홍이 된다. 다음 주문을 기다리면 둘 다 분홍이다. 네 번째 줄은 청록으로 예약을 바꾼다. [중간 단계](../../../static/img/rendering/gleam/beacon-front-rose.png)와 [다음 주문](../../../static/img/rendering/gleam/beacon-front-pink.png)을 비교한다.
3. 마지막 줄은 이 팩의 엔티티를 정리한다. 기둥과 표적은 활성 청크에서 90초, 작은 소환물은 1초 후에 사라진다. 시험 팩끼리는 같은 식별자를 쓰므로 한 세계에는 한 변형만 둔다.

## 비교판 재현

2026-12-30 Windows x64 정식판 1.26.71.1, 로컬 크리에이티브 평지, 보통 난이도, 실험 기능 끔. BP와 RP 모두 최소 엔진 1.26.70이다. BP 엔티티 형식은 `versions`의 지정된 열 외에 모두 1.26.70이고 입자는 1.10.0이다. 아래 여덟 비교판에는 안정판 `@minecraft/server` 2.12.0을 썼다. `beacon`과 달리 **별도 폐기용 세계에서만** 실행한다. `board`가 (-14,81,-9)~(15,105,14)에 방을 만들고 시점과 HUD를 바꾼다. `syntax`에는 반복 오류를 내는 음성 대조군이 있다.

```sh
node trials/addon-runtime/gleam/build.mjs matched gleam-fancy
node trials/addon-runtime/gleam/build.mjs deferred gleam-vv
```

각자 새 세계에서 실행한다. 두 변형의 같은 비교판을 쓰되 `deferred`만 RP의 `pbr` 기능을 선언했다. 그래픽 설정을 바꾸지 않았다. 왼쪽 아래 표시자는 `q.graphics_mode_is_any`로 읽는다. F가 Fancy, D가 deferred다. 같은 모드를 사용할 수 있는지는 장치와 설정에 따라 달라진다. 두 글자를 확인한 쌍에서만 모드를 비교한다.

```mcfunction
/function gleam/board
/scriptevent gleam:run start
/scriptevent gleam:run cast
/scriptevent gleam:run stop
/scriptevent gleam:run rose
/scriptevent gleam:run cast
/scriptevent gleam:run clear
/camera @s clear
/hud @s reset
```

- `start`는 A~L을 생성한다. `cast`는 전용 표적을 한 개 소환한다. 실제 소환은 각 액터의 `nearest_attackable_target`과 `summon_entity`가 실행한다. 표적을 둔 뒤 약 1초 후와 3초 이후를 비교한다. `stop`은 표적만 치운다. `rose`, `mint`, `reset`은 예약을 분홍, 청록, 초기값으로 정한다. `clear`는 비교 액터와 표적 및 자식만 정리한다. 뒤판과 표시는 시험 세계에 남는다.
- `change`는 `cast` 이후 첫 시전 중에 `rose`를 보내고, 표적을 유지한 채 두 번째 소환 후 다음 시전 경계에서 `reset`을 보냈다. 재현 시 AI 탐색 간격과 실행 시점에 따라 바뀐 열 수가 달라질 수 있다. `syntax`는 한 번만 소환하고 즉시 정리한다.
- 로그의 `wave`는 표적을 새로 둔 횟수다. 같은 표적에도 여러 번 시전한다. `summon`은 `world.afterEvents.entitySpawn`으로 잡은 실제 자식이다. `requested`는 속성 이벤트를 보낸 틱, `observed`는 3틱 후 서버 속성이다. 클라이언트의 정확한 수신 틱은 기록하지 않았다.

## 판독표

열은 왼쪽 A에서 오른쪽 L, 행은 위에서 아래로 센다. 각 열은 액터 하나이고 점 하나마다 로케이터에 방출기를 단다. 별도 표기가 없는 곳에서는 흰색 16×16, `particles_alpha`, 조명 컴포넌트 없음, 108초짜리 입자 한 개를 썼다. `steady`는 초당 12개, 수명 0.34초, 최대 한 개라 빈 틈이 생길 수 있다.

### channels, coding, versions

세 비교판 모두 1행은 의도한 색, 2행은 주문 RGB와 고정 알파 1, 3행은 현재 RGBA, 4행은 알파를 회색으로 바꾼 값이다. 5행은 `steady` RGB, 6행은 상태, 7행은 동기화 속성, 8행은 방출기를 만들 때 복사한 RGB다. 6행은 시전 중이면 청록, 표적만 있으면 파랑, 둘 다 없으면 어두운 회청색이다.

| 판 | 열의 입력과 관찰 |
| --- | --- |
| `channels` | [rows.mjs](rows.mjs)의 `colors` 순서다. A·B·C·G는 3항 배열이고 E·J는 6자리 문자열이다. 이 여섯 종류는 로드에 실패했다. D는 빨강, F는 `[1,0,0,1]`로 거의 검정이다. H·I는 구리색에 알파 255·128이다. K의 `#80D65B25`는 I와 같았고 L의 `#D65B2580`은 RGB `#5B2580`과 알파 214였다. 이 판의 유효한 여섯 액터에는 탐색 간격 2 진단도 있다. 이후에는 10으로 올렸다. |
| `coding` | [media.mjs](media.mjs)의 `coding` 순서다. RGB 원색 다음 D·E의 `#FFFF0000`·`#FF0000FF`는 빨강·파랑이다. F는 앞의 `#`을 빼서 로드 실패, G는 혼합색이다. H는 알파 0, I는 빨강 1, J는 알파 1인 바이트 입력이다. K·L은 `do_casting: false`여도 소환과 색 변화가 있었다. `clear` 부근에서 속성을 직접 읽은 식 세 개에 액터 없음 진단이 각 11회 발생했다. |
| `versions` | 세 열씩 묶어 엔티티 형식만 1.21.50, 1.26.30, 1.26.40, 1.26.70으로 바꿨다. 각 묶음은 `[255,0,0]`, `"#FF0000"`, `[255,0,0,255]` 순서다. 앞 두 묶음은 모두 빨강이지만 문자열의 알파는 0이었다. 뒤 두 묶음은 네 값 배열만 생성됐다. 이전 실행 파일의 결과로 확대할 수 없다. |

### media, matched, deferred

두 열씩 묶어 검은 입자와 파란 입자를 표본보다 0.25블록 뒤에 놓았다. 여섯 묶음은 빨강(알파 255·128·64), 초록, 파랑, 구리색이다. 1~6행은 alpha RGB, blend RGB, blend RGBA, add RGB, add RGBA, alpha RGBA 순서다. RGB는 알파를 1로 고정했다. 7행은 alpha RGB에 중간 회색 텍스처, 8행은 blend에 동기화된 색 속성을 썼다. `media`에는 모드 표시자가 없다.

[matched-first](../../../static/img/rendering/gleam/matched-first.png)에서 B열 3행은 `#FF0000`, 5행은 `#FF00FF`다. D열은 각각 `#80007F`, `#8000FF`다. [deferred-first](../../../static/img/rendering/gleam/deferred-first.png)의 5행은 A열 `#E90000`, B열 `#DE0060`이다. GPU의 최종 화면 값이므로 다른 환경에서 같은 바이트를 기대할 필요는 없다.

### change, syntax

A~F는 빨강, 초록, 파랑, 주황, 하늘, 보라 순이다. G~L은 같은 색으로 `do_casting`만 껐다.

- `change` 1행은 실시간 주문 RGB, 2행은 알파에 `q.is_casting`, 3행은 `steady` RGBA, 4행은 `q.is_alive`로 감싼 동기화 속성이다. 5행은 방출기 초기 복사, 6행은 시전 상태, 7행은 시전 중에만 주문 색을 쓰고 평소엔 속성, 8행은 `query.spellcolor`의 RGB 멤버다.
- `change`는 표적 한 개, 12개 액터에서 각 3개의 자식을 확인했다. 27256틱에 분홍을 예약했지만 27280~27289틱의 자식은 처음 색이었다. 27440~27449틱은 전부 분홍이다. 27548틱에 예약을 취소하고 27551틱에 12개 속성의 복귀를 읽었다. [change-old](../../../static/img/rendering/gleam/change-old.png)에서 1행 H열만 원래 색이고 다른 열은 분홍이었다. 27600~27609틱의 실제 자식도 `light_7`만 원래 종류였고 나머지는 `_rose`였다. `late`는 모두 원래 색이다. 네 번째 소환 완료 기록은 없다.
- `syntax`의 행 순서는 RGBA 배열, 문자열 `"query.spellcolor"`, RGB 배열, RGB×255, RGB÷255, 상태, 고정 알파 1, ARGB로 잘못 나열한 배열이다. 2행은 하얗게 남고 로드 진단이 나왔다. 4행은 멤버를 찾지 못하는 여섯 진단이 각각 3,696회 나와 연산 결과의 증거로 쓰지 않는다. 5행은 이미 정규화한 값을 또 나눠 거의 검어졌다.

## 원본과 자동 검사

```sh
node trials/addon-runtime/gleam/measure.mjs
node --test scripts/gleam.test.mjs
```

- 원본 97장은 1700×740 영역으로 직접 받은 무배율 PNG다. `measure.mjs`가 SHA-256과 7×7 RGB 산술평균을 반올림해 반환한다. 비교판은 열·행을 0부터 세어 `round(150.7 + 126.43i)`, `round(50.5 + 81.5j)`다. 모드 표시는 (67,704), 기둥의 위·아래·별은 (867,275), (867,448), (846,104)다.
- 기둥 사진의 시점은 (0.5,96.25,6.7), 회전 (0,180)이다. 기둥을 (0.5,94,0.5)에 두고 `front` 표적은 (0.5,90.5,-3.5), 나머지는 (2.5,94,0.5)에서 각각 시험했다. 앞쪽 배치와 옆쪽 배치에서 청록→분홍→청록 순서를 대조했다.
- `sequences`에는 호스트 기준 밀리초를 묶음별로 기록했다. `extra`는 `channels`의 후속이고 `front`는 같은 `beacon`의 첫 번째 배치다. 표본 이름은 관찰 순서를 위한 표지다. 각 캡처와 게임 틱을 일대일로 대응시키지 않는다.
- 콘텐츠 로그에서 빈 줄과 제어 문자, 로컬 경로 접두부를 제거했다. 세션별로 시각을 빼고 같은 진단이면 처음 한 줄을 남겼다. `content.sessions`에 정리 전후 줄 수와 각 진단의 발생 수를 등장 순서로 기록했다. `AW gleam` 스크립트 기록은 전부 남겼다. 스크립트 없는 최종 기둥에서 추가 진단은 없었다. 원 질문의 팩, 모바일, 원격 서버, 그래픽 드라이버별 차이는 검증하지 않았다.
