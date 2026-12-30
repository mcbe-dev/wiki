# Tabor · 소환 주문 두 가지와 순간이동 준비

[사용 설명](../../../docs/content/entities.mdx#custom-summoning-and-teleport-animations) · [원본 116장](../../../static/img/rendering/tabor) · [판독](../results/tabor.json) · [콘텐츠 로그](../results/tabor-content.txt) · [네이티브](../../../native-notes/addon-runtime/tabor.md)

## 스크립트 없이 사용하기

저장소 루트에서 Node.js 22 이상과 npm으로 의존성을 준비한다. 새 경로를 출력 폴더로 쓴다.

```sh
node trials/addon-runtime/tabor/build.mjs lantern tabor-demo
```

`tabor-demo/tabor-lantern.mcaddon`을 가져와 BP와 RP를 함께 켠다. 블록, 카메라, 플레이어를 건드리는 코드가 없다. 표적은 팩 전용 `tabor_dummy`뿐이다. 보통 난이도로 평평한 곳에서 북쪽을 바라본다. 한 번에 한 줄씩 실행한다.

```mcfunction
/summon tabor:relay ~-5 ~ ~-8 0 0
/summon tabor:dummy ~4 ~ ~-8 0 0
/event entity @e[type=tabor:relay] tabor:sky
/event entity @e[type=tabor:relay] tabor:sun
/event entity @e[family=tabor] tabor:remove
```

1. 표적을 놓으면 왼쪽 기둥이 [날개를 접고](../../../static/img/rendering/tabor/lantern-wait.png) 3초 뒤 약 6블록 건너간다. [활짝 펴는 구간](../../../static/img/rendering/tabor/lantern-land.png)은 2초간 이동을 허용하는 상태이며 도착을 보증하지 않는다. 5블록 이내 표적은 처음부터 소환 단계로 간다.
2. 첫 동작에서 [날개가 내려갈 때](../../../static/img/rendering/tabor/lantern-first.png) 세 번째 명령을 실행한다. [다음 소환](../../../static/img/rendering/tabor/lantern-second.png)에서 날개가 올라간다. 네 번째 줄로 다시 첫 주문을 예약한다. 마지막 줄은 정리용이다. 시전이 끝난 뒤 `q.spellcolor`가 남을 수 있으므로 `q.is_casting`도 검사한다.
3. 준비 중 표적만 치우려면 `/event entity @e[type=tabor:dummy] tabor:remove`를 쓴다. [대기 복귀](../../../static/img/rendering/tabor/lantern-retry-here.png) 후 새 표적을 소환하면 [다시 준비](../../../static/img/rendering/tabor/lantern-retry-new.png)했다. 활성 청크에서 자동 제거 타이머는 기둥의 대기 그룹 45초, 소환 그룹 60초, 표적 90초, 자식 1초다. 그룹 전환 때 해당 타이머도 바뀐다.

## 측정 조건

2026-12-30 Windows x64 정식판 1.26.71.1의 로컬 크리에이티브 평지, 보통 난이도, 실험 기능 끔. 변형마다 새 세계에 BP·RP 한 쌍씩을 켰다. 최소 엔진과 엔티티 형식은 1.26.70, 입자는 1.10.0이다. `relay`와 `lantern`은 스크립트가 없다. 나머지 5개는 안정판 `@minecraft/server` 2.12.0을 썼다.

**비교판은 별도 폐기용 세계에서만 실행한다.** `board`는 (-14,81,-15)~(15,104,14)에 방을 만들고 HUD와 카메라를 바꾼다. `trace`와 `relay`는 초기 대조군이다. `lantern`이 거리와 취소를 재확인한 최종 예제다. 변형마다 식별자를 공유하므로 한 세계에서 여러 변형을 함께 쓰지 않는다.

| 변형 | 역할 | 그림 수 |
| --- | --- | ---: |
| `cast` | 주문 두 종류, 클립 이름과 실행 조건, 예약 시점 대조 | 28 |
| `jump` | 직접·준비·모의 이동, 밝기 확률 생략 | 21 |
| `edge` | 거리·밝기·표적 제거와 경계 틱 | 16 |
| `trace` / `relay` | 한 몹에서 준비 후 소환하는 원형. 읽기 전용 로그 추가 / 스크립트 없음 | 19 / 10 |
| `guard` / `lantern` | 거리 분기와 `has_target` 재확인을 추가한 최종형. 9개 서버 대조 / 스크립트 없음 | 3 / 19 |

## 여덟 기둥

```sh
node trials/addon-runtime/tabor/build.mjs cast tabor-cast
```

```mcfunction
/function tabor/board
/fill -13 100 -14 14 104 13 air
/camera @s set minecraft:free pos 0.5 93.58 12.5 rot 0 180
/scriptevent tabor:run start
/scriptevent tabor:run target
/scriptevent tabor:run switch
/scriptevent tabor:run escape
/scriptevent tabor:run clear
```

맑은 한낮으로 맞춘다. `start`가 몹을 만들고 `target`이 전용 표적을 둔다. `switch`는 첫 시전 도중 보내 다음 주문을 반대로 예약한다. 두 번째 소환을 기다린 뒤 `escape`로 표적을 없앤다. `clear`는 이 팩의 엔티티를 치운다. 천장을 열지 않은 첫 회차와 야간 투시를 준 두 번째 회차는 어두웠다. 천장을 연 `day`가 마지막 회차다.

- 상단 두 점은 현재 주문 색, 시전 여부다. 후자는 시전 시 청록, 표적만 있으면 파랑, 대기 중에는 회청색이다. 각 기둥의 본 `hub`가 낮음·중간·높음 중 어디에 있는지 읽는다. `q.is_casting`과 주문 RGB 비교로 첫 주문은 중간 높이, 두 번째는 높은 위치의 모션을 선택한다. `minecraft:behavior.summon_entity`의 `cast_duration`은 5초, `cooldown_time`과 첫 단계 `base_delay`는 각각 3초다.
- A는 `casting`을 등록만 하고 B는 같은 클립을 `q.is_casting`에 연결했다. C·D는 임의의 별칭 두 개를 시전 여부와 주문 색으로 나누고 첫 주문 순서를 반대로 했다. E·F는 `do_casting: false`이며 E는 C처럼, F는 `q.has_target`으로 움직인다. G는 `do_casting`을 생략하고 H는 다음 주문 속성을 곧바로 읽는다.
- [첫 시전](../../../static/img/rendering/tabor/cast-day-cast.png)의 높이는 A~H 순서로 `01120111`, [예약 변경 후](../../../static/img/rendering/tabor/cast-day-queue.png) `01120112`, [휴지기](../../../static/img/rendering/tabor/cast-day-held.png) `00000100`, [다음 시전](../../../static/img/rendering/tabor/cast-day-next.png) `01210122`였다. 29198틱의 요청 이후 H는 먼저 높은 위치로 바뀌었지만 29226틱의 실제 자식은 `guess_sun`이었다. `guess_sky`는 29386틱에 나왔다.
- 모든 회차에 걸쳐 실제 자식 64개를 `entitySpawn`으로 확인했다. `cast` 로그의 `wave`는 `start` 횟수다. 세계에 다시 들어간 `day`에서는 1로 돌아가므로 29109틱의 `actors`부터 분리한다. 스크립트는 표적만 배치하며 자식과 모션을 만들지 않는다.

## 순간이동과 취소

`jump`를 빌드해 같은 `board`를 실행한다. `/scriptevent tabor:run direct`, `prepare`, `dry` 중 하나로 몹을 고르고 `target`으로 표적을 둔다. `direct`는 이동이 처음부터 켜진 대조, `prepare`는 준비 타이머가 끝난 뒤에만 2초간 켜는 처리, `dry`는 같은 시각 신호만 켜는 대조다. `random_teleports: false`여도 27274틱에 첫 몹이 27278틱의 표적 생성 전에 움직였다. 두 번째 몹은 27596틱에 목적지로 갔다가 27614틱에 다시 이탈했다. 다음 변형에서 밝기별 확률을 따로 바꿨다.

`edge`의 격리된 그림은 다음 순서로 재현한다. 각 `study`는 직전 묶음의 `complete` 로그 이후에 실행한다. `stop`은 현재 묶음을 중지한다.

```mcfunction
/function tabor/board
/function tabor/sun
/scriptevent tabor:study photo
/scriptevent tabor:study route
/scriptevent tabor:study repeat
/scriptevent tabor:study sun
/function tabor/roof
/scriptevent tabor:study roof
/function tabor/sun
/scriptevent tabor:study cancel
/scriptevent tabor:study idle
/scriptevent tabor:study photo
```

- 표적 시험은 몹 생성 25틱 뒤 같은 높이의 +X 방향에 표적을 놓고 154틱까지 관찰했다. 매 틱 위치를 소수 셋째 자리로 반올림하고 속성과 함께 바뀔 때만 남겼다. `edge`의 거리 대조에서는 두 밝기 확률을 0으로 두고 `target_distance` 5, `target_teleport_chance` 1, `target_teleport_distance`의 양 끝 6, `target_teleport_offset` 전부 0을 사용했다.
- `route`와 `repeat` 각 12건의 결과는 같았다. 4.875와 5에서는 이동하지 않았다. 5.125에서는 X가 -4.5에서 1.494로, 9에서는 1.498로 바뀌었다. 직접 이동은 `acquired`가 기록된 틱에 이미 관측됐다. 준비형은 `acquired` 다음 틱에 `ready`가 켜지고, 획득 후 61틱에 `try` 이벤트, 62틱에 이동과 `window`가 관찰됐다. 이동 허용 그룹은 41틱 뒤 빠졌다. [모의 이동](../../../static/img/rendering/tabor/edge-idle-open.png)은 같은 표시가 켜져도 처음 위치에 머물렀다.
- 표적 획득 30·55틱 뒤 제거 시 이탈 이벤트로 준비가 취소됐다. 60틱 뒤 제거하면 29243틱과 31249틱에 이탈과 만료 이벤트가 함께 관측됐다. 두 경우 모두 이동하지 않았지만 `window`는 켜졌다. `guard`는 `tabor:try`에서 `has_target`을 검사해 같은 두 이벤트를 받더라도 이 표시를 끈 채로 유지했다.
- `sun`과 `roof`는 표적 없이 밝은 곳·어두운 곳 확률을 각각 (0,0), (1,0), (0,1), (1,1)로 넣었다. 채광 상태에서는 두 번째와 네 번째, 지붕 아래에서는 세 번째와 네 번째만 첫 틱에 이동했다. 나머지는 46틱까지 움직이지 않았다. 중간 확률의 통계나 다른 환경의 밝기 경계는 검증하지 않았다.

## 통합과 검증

`trace`의 위치는 기둥 (-4.5,90,0.5), 표적 (4.5,90,0.5)이다. 준비 후 27238틱에 X=1.498로 바뀌었다. 27315틱에 다음 주문을 바꿔도 27339틱 `relay_sun`, 27499틱 `relay_sky` 순이었다. 준비 도중 표적을 없앴다가 새로 둔 별도 회차에서도 획득과 이동, 소환이 이어졌다. `guard`는 같은 위치에서 `/scriptevent tabor:guard start`로 9건을 실행한다. 5블록 이내면 준비 없이 시전해 획득 61틱 뒤 첫 자식이, 더 멀면 획득 163틱 뒤 첫 자식이 생겼다. 최종 `lantern`은 `guard`와 엔티티 및 리소스가 같다.

```sh
node trials/addon-runtime/tabor/measure.mjs
node --test scripts/tabor.test.mjs
```

[판독 파일](../results/tabor.json)에 원본 PNG의 SHA-256과 7×7 RGB 평균을 기록했다. 영상 좌표 (846,265.5)를 기준으로 카메라 거리 12에서 한 블록을 897/12픽셀로 계산했다. 첫 `cast` 묶음은 거리 11이다. 날개의 가림을 줄이기 위해 27·49·71 모델 단위 높이마다 중심에서 X·Y를 각각 -12, 0, 12픽셀 옮긴 아홉 표본 중 R−B가 가장 큰 값을 남겼다. 세 높이 중 최고치가 8 미만이면 `null`이다. 화면 밖으로 나간 대조군의 위치는 서버 기록으로 판단한다.

`sequences`의 시간은 각 촬영 묶음 시작 기준 호스트 밀리초다. 이름은 촬영 요청 단계로 실제 틱과 다를 수 있다. 콘텐츠 로그는 빈 줄과 제어 문자를 정리하고 스크립트 기록 643개를 모두 보존했다. 스크립트가 없는 두 팩에서 추가 진단은 없었다. 이동하는 표적, 경사·장애물, 원격 클라이언트의 표현 지연과 모바일은 확인하지 않았다.
