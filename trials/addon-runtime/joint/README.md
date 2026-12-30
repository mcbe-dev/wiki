# Joint · 들어오는 연결 규칙과 현재 연결을 나눠 읽기

[위키](../../../docs/content/blocks-reports-rendering.mdx#reading-block-connection-rules) · [게임 로그](../results/joint-content.txt) · [원본 화면 14장](../../../static/img/rendering/joint) · [화면 판독](../results/joint.json) · [네이티브](../../../native-notes/addon-runtime/joint.md)

## 플레이어용 판독기

Node.js 22 이상에서 npm 의존성을 준비하고 저장소 루트에서 실행한다. 새 폴더에 빌드한다.

```sh
node trials/addon-runtime/joint/build.mjs guide joint-demo
```

`joint-demo/joint-guide.mcaddon`을 가져와 BP와 RP를 함께 켠다. 치트와 명령 권한이 있는 플레이어가 실행한다. 판독기는 블록을 바꾸지 않고 본인에게만 메시지를 보낸다.

1. `/give @s joint:north`로 받은 블록을 직접 놓는다. 북쪽과 동쪽에 참나무 울타리, 남쪽에 돌, 서쪽에 네더 벽돌 울타리를 둔다. 네 방향은 시선이 아닌 월드 축 기준이다.
2. 8칸 안에서 중앙 블록을 겨냥하고 `/scriptevent joint:read look`을 실행한다. 블록 위에 서 있을 때는 `/scriptevent joint:read below`로 발 위치를 내린 뒤 바로 아래 한 칸을 읽는다.
3. [북쪽](../../../static/img/rendering/joint/guide-north.png)에서는 `in: all north`가 팩에 복사한 규칙이고 `links NESW: 0010`이 북·동·남·서 순의 현재 상태다. 중앙에서 돌 쪽으로만 이어진다. 북쪽 울타리에서 내려오는 연결은 그 울타리의 남쪽 상태다.
4. [같은 규칙의 복사본 없는 블록](../../../static/img/rendering/joint/guide-blind.png) `joint:blind`는 `unknown`으로 남는다. [차단](../../../static/img/rendering/joint/guide-none.png)과 [울타리만](../../../static/img/rendering/joint/guide-wood.png)도 같은 이웃에서 비교한다. 화면에 앞선 결과가 남으면 블록 ID로 구별한다. `?`는 해당 방향에 불리언 상태가 없다는 의미다.

[생성기](build.mjs)의 `block`은 하나의 규칙을 `minecraft:connection_rule`과 사용자 컴포넌트 `joint:ports`에 기록한다. `minecraft:tags`에도 모드와 유효한 면을 쓴다. 방향 생략은 네 방향이고 차단은 빈 목록이다. [ports.js](ports.js)는 시작 시 사용자 컴포넌트를 등록한다. `readPolicy`는 해당 팩과 약속한 태그만 읽는다. 다른 팩에 같은 이름이 있다면 충돌하지 않는 네임스페이스를 쓴다. 남의 블록에서 원래 JSON을 복원하는 기능은 없다.

## 시험 월드와 측정

2026-12-30 Windows 정식판 1.26.71.1 x64, 로컬 크리에이티브 평지, 보통 난이도, 실험 기능 끔. 두 새 세계에 각각 한 쌍의 BP와 RP를 적용했다. 최소 엔진 및 블록 형식 1.26.70, 안정 `@minecraft/server` 2.12.0이다. `guide`의 블록과 판독 함수는 측정판 `survey`와 동일하다.

```sh
node trials/addon-runtime/joint/build.mjs survey joint-test
```

**`survey`는 폐기할 시험 세계 전용이다.** 플레이어가 직접 실행한다. 콘텐츠 파일 로그를 켜고 `/tp @s 0.5 83 0.5 0 0`으로 이동한다. 아래는 촬영을 포함한 설정이다. 바닥과 카메라를 바꾼다.

```mcfunction
/fill -18 89 -10 18 89 10 black_concrete
/hud @s hide all
/camera @s set minecraft:free pos 0.5 107.5 -1.4 rot 90 180
/scriptevent joint:run plain
/scriptevent joint:run plain reverse
```

`plain` 대신 아래의 다섯 이름을 차례대로 넣고 두 번씩 실행한다. 다음 명령은 `end`가 찍히고 나서 보낸다. 중앙 먼저, `reverse`는 이웃 먼저 놓는다. 이전 판을 지운 뒤 3틱 이상 지나 새 판을 놓고 직후·1·5·20틱에 읽는다. 각 명령마다 중앙 7종 × 이웃 2종을 비교한다.

| 판 | 위쪽 이웃 | 아래쪽 이웃 |
| --- | --- | --- |
| [plain](../../../static/img/rendering/joint/survey-plain.png) | 공기 | 돌 |
| [fences](../../../static/img/rendering/joint/survey-fences.png) | 참나무 울타리 | 네더 벽돌 울타리 |
| [panes](../../../static/img/rendering/joint/survey-panes.png) | 판유리 | 철창 |
| [walls](../../../static/img/rendering/joint/survey-walls.png) | 조약돌 담장 | `joint:free` |
| [custom](../../../static/img/rendering/joint/survey-custom.png) | `joint:all` | 각 중앙 블록과 동일한 타입 |

중앙 X는 -12부터 12까지 4칸 간격이며 Y=90, Z는 위 −2, 아래 +2다. 왼쪽부터 `free`(생략), `none`, `all`, `wood`(only_fences), `north`, `sides`(동서), `blind`(북쪽, 복사본 없음)다. 이웃은 중앙의 네 면에 동시에 놓는다.

`states.rows`의 각 열은 `[중앙의 네 방향, 이웃에서 중앙을 향한 네 면]` 쌍이다. 예를 들어 두 번째 문자열 첫 자리는 북쪽 이웃의 **남쪽**이다. 담장에서는 `n`이 `none`, `s`가 `short`다. 참나무 울타리의 두 번째 문자열은 왼쪽부터 `1111 0000 1111 1111 1000 0101 1000`이다. 네더 벽돌 울타리·판유리·철창은 네 번째만 `0000`으로 달라진다. 담장은 처음 모두 `nnnn`이었고 1틱에 허용 면만 `s`로 바뀌었다. `joint:free` 이웃은 중앙이 `free`일 때만 네 면이 켜졌다. 두 배치 순서에서 같은 시점의 결과가 일치했다.

## 검증

```sh
node trials/addon-runtime/joint/measure.mjs
node --test scripts/joint.test.mjs
```

판독기는 보간 없이 캡처한 1700×740 PNG의 SHA-256과 중앙 블록, 북·남 연결부의 RGB를 기록한다. 위쪽 줄의 울타리·판유리·담장은 중심에서 위아래 34픽셀 떨어진 3×3 영역의 빨강 평균이 65를 넘는지 확인한다. 옆면이 보이는 아래쪽 줄의 연결 및 사용자 블록끼리의 논리 상태는 로그로 판단한다. 플레이어용 판독기는 메시지 영역의 밝은 표본 수와 네 블록 색을 재검사하고 문구는 원본에서 확인한다. `sequences` 시간은 명령 단계·화면 요청·반환의 호스트 밀리초다.

콘텐츠 로그는 빈 줄과 제어 문자를 정리한 110줄이다. `access` 8건, `peer` 10건, `states` 80건, `end` 10건, 팩 인식 2건이며 추가 진단은 없었다. 동적 순열 변경, 회전 배치와 원격·모바일 동작은 이 시험 범위 밖이다.
