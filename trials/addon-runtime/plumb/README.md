# Plumb · 회전한 구조물의 출입구를 부지에 맞추기

[위키](../../../docs/scripting/world-and-dimensions.mdx#aligning-a-rotated-structure) · [배치 계산](placement.mjs) · [원본 화면 22장](../../../static/img/rendering/plumb) · [판독값](../results/plumb.json) · [게임 기록](../results/plumb-content.txt) · [네이티브](../../../native-notes/addon-runtime/plumb.md)

## 블록을 바꾸지 않는 미리보기

저장소 루트에서 Node.js 22 이상과 npm 의존성을 준비한다. 새 디렉터리에 빌드한다.

```sh
node trials/addon-runtime/plumb/build.mjs preview plumb-demo
```

`plumb-demo/plumb-preview.mcaddon`을 가져와 BP와 RP를 함께 켠다. 평평한 곳에서 북쪽을 보고 아래 명령을 **플레이어가 직접** 실행한다. 치트와 명령 권한이 필요하다.

```mcfunction
/scriptevent plumb:preview 90
```

- 0, 90, 180, 270 중 하나를 쓴다. 플레이어가 서 있는 칸에서 북쪽으로 3칸 떨어진 곳에 노란 십자 표시를 맞춘다. 시선에 따라 목표가 달라지지 않는다. 실행자에게 12개 입자와 좌표 메시지를 보낸다. 지형·구조물·카메라를 변경하는 코드가 없다. 입자 수명은 8초이므로 이전 표시가 사라진 뒤 다음 방향을 비교한다.
- [0°](../../../static/img/rendering/plumb/preview-bounds-0.png) · [90°](../../../static/img/rendering/plumb/preview-bounds-90.png) · [180°](../../../static/img/rendering/plumb/preview-bounds-180.png) · [270°](../../../static/img/rendering/plumb/preview-bounds-270.png). 화면에 둘 이상 채팅 메시지가 남으면 마지막 행까지 이어지는 각도의 좌표를 읽는다. `+`는 목표, `min`과 `max`는 구조물이 들어갈 상자의 양 끝이다. 이 표시는 충돌이나 구역 소유권을 검사하지 않는다.

## 실제 구조물에 적용하기

[placement.mjs](placement.mjs)를 팩의 `scripts/placement.js`로 복사한다. [위키의 호출 예제](../../../src/examples/PlumbPlace.mdx)는 같은 폴더의 파일을 가져와 부지 경계와 빈칸을 확인한 뒤 구조물을 놓는다. 쓰기 가능한 이벤트에서 크기가 작은 빈 부지에 사용한다. 큰 부지라면 한 틱의 읽기 비용을 고려하고, 여러 틱에 걸쳐 검사할 때는 쓰기 전 점유 상태가 바뀌지 않았는지 확인한다.

| 용도 | 입력과 반환 |
| --- | --- |
| 특정 블록 고정 | `pin(size, local, target, degrees)`. 원본 최소 모서리에서 센 블록 좌표 `local`이 목적지 `target`에 오도록 배치 상자를 계산한다. |
| 좌우 여백 맞추기 | `center(size, plot, degrees)`. 양 끝을 포함한 `plot.min`~`plot.max` 안에서 회전한 밑면을 중앙에 놓고 Y는 바닥에 맞춘다. 홀수 여백은 +X와 +Z 쪽에 한 칸을 더 둔다. |
| 범위 검사 | `fits(box, plot)`. 세 축 모두 `min`과 `max`가 부지 안인지 확인한다. 여러 부지는 전체 계획을 먼저 검사한 다음 한꺼번에 배치한다. 배치 대상끼리 겹치는지는 별도로 확인한다. |

좌표는 모두 정수다. `structure.size`를 크기로 쓰고, 계산한 `box.min`을 `StructureManager.place`의 세 번째 인자로 전달한다. 회전은 계산에 사용한 각도에 맞는 `StructureRotation`을 넣는다. 원본에 빈 테두리가 있으면 그 테두리도 오프셋에 포함한다.

## 실측용 변형

Windows 정식판 1.26.71.1 x64, 2026-12-30. 로컬 크리에이티브 평지, 보통 난이도, 낮, 실험 기능 끔. 팩 최소 엔진은 1.26.70, 안정 `@minecraft/server`는 2.12.0, 입자 형식은 1.10.0이다. 변형마다 별도의 새 월드에 해당 BP·RP 한 쌍만 켰다. `preview` 이외의 변형은 **폐기할 전용 세계**에서만 실행한다. `matrix`와 `world`는 임시 블록을 쓰고 지우며 `board`는 판을 남긴다. 같은 변형을 새로 빌드할 때에는 다른 출력 경로를 쓴다.

```sh
node trials/addon-runtime/plumb/build.mjs matrix plumb-a
node trials/addon-runtime/plumb/build.mjs world plumb-b
node trials/addon-runtime/plumb/build.mjs board plumb-c
```

### 256번의 배치

1. 콘텐츠 파일 로그를 켜고, 각 세계에서 `/tp @s 0.5 83 0.5 0 0`으로 이동한다. `matrix`와 `world` 각각에서 `/scriptevent plumb:run matrix`를 한 번 실행한다. `end`가 나올 때까지 세계에 머문다.
2. `matrix`는 `createEmpty`에 직접 순열을 쓴다. `world`는 (-6,120,16)에서 시작해 같은 무늬를 만들고 `createFromWorld`로 복사한 뒤 원본을 지운다. 두 경로 모두 메모리 저장이며 엔티티는 제외한다. 각 층의 원래 배치는 시작 로그의 `palette` 순서다. 위층은 그 역순이다. `tiles`는 아래층부터 각 층을 +Z 행, 행 안에서 +X 순서로 읽는다. 0부터 9, A부터 N이 팔레트 인덱스 0~23이다.
3. 높이는 2로 고정했다. 폭×깊이는 1×1, 1×4, 4×1, 2×3, 3×2, 3×3, 4×4, 3×5, 6×4, 4×5다. 각각 (13,96,9), (-21,-22,-9), (-2,98,-2)에 네 방향을 놓았다. 소수 위치 두 곳 (9.75,89.75,8.75), (-8.75,-23.75,-9.75)에서는 3×4를 더 시험했다. 구조물 객체와 ID를 각 128건 사용했고, 월드 복사 90°·270° 64건은 원본 모서리를 반대로 넣었다.
4. 내린 좌표 주위 X·Z ±6, Y −1~+3의 빈 공간을 먼저 확인한다. 배치 직후와 2틱 뒤 같은 범위에서 공기를 제외한 모든 블록을 읽는다. `now: "same"`은 두 결과가 일치했다는 뜻이다. 256건 5,424칸 모두 최소 모서리와 타일 순서가 맞았고 메모리 구조물을 정리했다. 각 층의 블록을 +Z 방향 행, 각 행 안에서 +X 순으로 읽었다. 2×3 밑면 `01/23/45`가 90°에서 `420/531`, 180°에서 `54/32/10`, 270°에서 `135/024`로 바뀌었다.

### 네 부지의 비교 화면

`board` 월드에서만 아래 명령을 순서대로 실행한다. 각 모드 전환 후 숫자와 흰 마름모가 보일 때 촬영한다. 네 부지는 각각 7×7이고 중심 X는 −10, −3, 4, 11이다. 그림은 수직으로 내려다보며 북쪽이 위다.

```mcfunction
/fill -18 89 -15 18 89 15 black_concrete
/fill -13 89 -3 14 89 3 gray_concrete
/fill -12 89 -2 -8 89 2 black_concrete
/fill -5 89 -2 -1 89 2 black_concrete
/fill 2 89 -2 6 89 2 black_concrete
/fill 9 89 -2 13 89 2 black_concrete
/hud @s hide all
/camera @s set minecraft:free pos 1 107.5 -1.45 rot 90 180
/scriptevent plumb:board min
/scriptevent plumb:board center
/scriptevent plumb:board pin
/scriptevent plumb:board blocked
```

왼쪽부터 0°, 90°, 180°, 270°다. [고정 최소점](../../../static/img/rendering/plumb/board-min.png)은 각 부지 중심에서 X·Z 모두 2칸 뺀 곳이다. [중앙 정렬](../../../static/img/rendering/plumb/board-center.png)은 정해진 여백 규칙을 따른다. [출입구 고정](../../../static/img/rendering/plumb/board-pin.png)에서는 네 노란 칸 모두 중심에 있다. `blocked`는 출입구를 각 부지의 최대 모서리로 옮기려 했다. 네 계획 모두 밖으로 나가므로 함수가 작업을 중단했고, 이전과 같은 48칸이 남았다. 이 거부는 시험 스크립트의 기능이다.

### 촬영과 재검사

`preview` 1차는 발판을 완성하기 전에 이동하여 `turn-0`과 `clear-0`에서 입자가 안 보였다. 첫 호출 시 정확한 발 위치는 기록하지 않았다. 이 두 화면은 회전 근거로 쓰지 않는다. 나머지는 Y=91에 바닥을 만든 뒤 `/tp @s -2.25 92 -1.25 180 0`으로 다시 이동했다. `level` 네 장 뒤 `after` 네 장에서 표시 소멸을 확인했다. `bounds` 네 장에서는 카메라를 옮겨 채팅과 입자를 함께 기록했다. 카메라와 원본 영역은 [판독값](../results/plumb.json)을 따른다. `sequences`의 시간은 해당 묶음 시작 후 명령 단계·촬영 요청·반환까지의 호스트 밀리초다.

```sh
node trials/addon-runtime/plumb/measure.mjs
node --test scripts/plumb.test.mjs
```

원본 PNG는 모두 1700×740이다. 판은 각 부지 7×7칸의 윗면 중심, 미리보기는 목표 주위 5×5칸의 입자 중심에서 7×7픽셀 RGB 평균을 기록했다. [판독기](measure.mjs)는 색만으로 타일을 나누고 검사 코드는 로그와 별도의 행렬 회전으로 대조한다. 콘텐츠 로그는 빈 줄과 제어 문자를 정리했다. 268줄 중 264줄은 시험 스크립트의 기록, 4줄은 팩 인식 기록이다. 별도 오류와 경고는 없었다. 공개 예제는 새 빌드, 게임 팩, 보관된 압축 내부 파일을 바이트 단위로 비교했다.

미러, 엔티티, 미로드 청크, 무결성에 따른 부분 배치, 시간 차 배치, 원격 접속과 모바일은 미측정이다. 원 질문의 구조물이나 코드는 없어서 발생 원인을 특정하지 않는다.
