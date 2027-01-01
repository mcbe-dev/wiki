# Stepcast · 갱도 발걸쇠

보는 방향을 가까운 동서남북 한 방향으로 맞춘 뒤 여섯 칸의 바닥과 통로를 확인한다. 한 번의 사용으로 24틱 동안 평지나 직선 계단을 따라간다. 유효한 길을 고르는 예제이며 모든 블록에 대한 길 찾기 기능은 제공하지 않는다.

![갱도 계단 앞에서 발걸쇠를 든 모습](../../../static/img/rendering/stepcast/gallery.png)

## 체험판

Node.js 22 이상과 프로젝트 의존성이 설치된 저장소 루트에서 생성한다. 팩 UUID는 매번 바뀌며 아직 없는 폴더 이름을 인수로 준다. [팩 압축과 픽셀 아이콘 도구](../shaftline/bundle.mjs)를 공유한다.

```sh
node trials/addon-runtime/stepcast/build.mjs step-demo
node --test scripts/stepcast.test.mjs
```

`step-demo/Stepcast.mcaddon`의 BP·RP를 한 쌍으로 적용하고 `/give @s stair:stride`를 쓴다. 엔진 최솟값·아이템 JSON 형식 1.26.70, 스크립트 모듈 `@minecraft/server` 2.12.0, 실험 끔이다.

- 지상에서 블록 중심의 X·Z에서 각각 0.12칸 이내에 선다. 시선의 수평 성분 크기가 0.4 이상이고 정규화한 수평 방향과 진행 축의 내적이 0.96을 넘어야 한다. 이동을 시작한 뒤에는 시야를 돌려도 경로가 바뀌지 않는다.
- 평지나 오르내리는 직선 계단에서 도구를 사용한다. 중간에 멈추려면 웅크리거나 도구를 내려놓는다. 끝이 막혔다면 출발하지 않는다.
- [경로 코드](path.js)는 참나무·가문비나무·석재 벽돌 계단, 참나무·가문비나무·매끄러운 돌 반 블록과 목록에 든 온전한 큐브만 지원한다. 모퉁이, 뒤집힌 계단, 액체, 옆으로 접근한 계단과 알 수 없는 블록은 거절한다. 실제 바닥 아래까지 무제한으로 탐색하지 않는다.

## 계단의 단면 확인

새 평지 시험 월드에서만 아래 실험을 한다. 지형과 슬롯 0·1, 위치, 게임 모드, 체력을 바꾼다. 명령이 허용되고 실험이 꺼진 Windows용 평지 월드의 level.dat을 [월드 조립 코드](../world.mjs)에 전달한다.

```sh
node trials/addon-runtime/stepcast/build.mjs step-lab --lab
node trials/addon-runtime/world.mjs step-lab path-to-closed-flat-world step-lab.mcworld
```

시험할 때는 원점 근처에서 `/gamerule naturalregeneration false`와 `/gamerule domobspawning false`를 적용했다. Windows 정식판 1.26.71.1의 로컬 생존 월드에 BP·RP 한 쌍만 올렸으며 동작 시험에는 마우스와 키보드를 썼다. 채팅에 출력되는 값은 [높이 기록](../results/stepcast-heights.json)과 [이동 기록](../results/stepcast.json)에 보존했다.

1. `/scriptevent stair:measure go`를 실행하고 입력 없이 약 17초 기다린다. 네 방향에 각각 네 번, 뒤집힌 계단 두 번, 반 블록 두 번으로 20회다. [측정 코드](calibrate.js)는 발을 Y=65.6에 옮긴 뒤 15틱 후 위치를 읽는다. `at`은 [발 X,Y,Z, 지면 플래그], `ray`는 [종류, 면, 면 안의 Y]다. 발 좌표와 레이의 Y 성분은 0.001칸 단위로 반올림했다.
2. `/tp @s 3.5 64 0.5`로 측정 위치를 비운 뒤 `/scriptevent stair:faces go`를 쓴다. 2개 높이 × 4종 × 2개 위치의 하향 레이 16건이다. `at`은 맞은 블록의 정수 좌표, `offset`은 변환하지 않은 faceLocation이다.
3. 0.19칸과 0.21칸에서 레이가 모두 낮은 쪽을 맞혔다. 실제 플레이어는 0.21칸 지점에서 높은 쪽에 섰다. 네 방향의 단면과 정수 높이에서 Y가 0으로 돌아오는 경로는 [네이티브 판독](../../../native-notes/addon-runtime/stepcast.md)에 정리했다.

## 이동 대조

`/scriptevent stair:test u2`로 한 조건을 설치한다. 1초 정도 기다렸다가 우클릭 한 번을 보내고 2초 뒤 `/scriptevent stair:test report`로 결과를 읽는다. `sneak`에서는 우클릭 약 0.5초 후 웅크리기를 0.4초 유지한다. [실험 코드](lab.js)는 상태를 설치하고 이동 직후마다 측정한다. [체험판 코드](main.js)와 같은 경로와 이동 함수를 쓴다.

| 조건 | 결과 |
| --- | --- |
| u0–u3, d0–d3 | 참나무 계단 세 단을 네 방향으로 오르내렸다. |
| spruce, brick, flat, smallangle | 가문비나무·석재 벽돌 계단, 평지, 수평각 11도 모두 도착했다. |
| bottom, slabdown, bridge, arch | 아래쪽 반 블록 오르내리기, 바닥 높이와 같은 위쪽 반 블록, 두 칸을 비워 둔 아치 아래를 통과했다. |
| wall, block, roof, uproof, lowarch, top, reverse | 벽·높은 턱·머리 장애물·계단 진입부 천장·낮은 아치·위쪽 반 블록의 수직 턱·계단 뒷면은 출발 전에 거절했다. |
| side, corner, flip, gap, fence, water, angle, offset | 계단 옆면·outer_left·상하 반전·한 칸 구멍·울타리·물·수평각 31도·중심에서 0.32칸 벗어난 출발점은 거절했다. |
| insert, remove | 4회 이동 후 Z=4에 벽을 만들거나 바닥을 없앴다. 12회 및 13회 이동한 뒤 중단했다. |
| slot, sneak | 8회 이동 후 슬롯을 바꿨고, 별도 시험에서는 실제 웅크리기 입력으로 10회 만에 멈췄다. |

`initial`, `rows` 각 행과 `after`는 [틱, 발 X,Y,Z, 지면 플래그, 체력]이다. `start`는 [방향 번호, 표본], `stop`은 [판정, 이동 횟수, 표본]이다. `piece`는 경사면 시작 방향의 2번째 칸 Y=64 블록과 상태를 기록한다. 도착 16건, 사전 거절 15건, 중단 4건에서 총 427회 이동했다. 이동 직후에는 모두 계획 좌표와 일치했다. 보고 당시 d3와 smallangle의 Z는 목표에서 각각 0.011칸 차이가 났다. 이 35건의 판정 및 보고 시점에는 모두 체력이 20이었다.

첫 벽 시험과 첫 웅크리기 시험에서 우클릭 이벤트가 기록되지 않았다. 입력 자체가 빠졌는지 구분되지 않아 `noEventRecorded`에 남겼다. 한 번은 시험 도구에 키 유지 시간을 잘못 전달해 웅크리지 못하고 끝에 도착했다. 이 결과는 `excludedBadKeyRequest`다. 세 건 모두 위의 35조건에 포함하지 않고 다시 측정했다.

## 체험판 재검증

실험 코드를 뺀 팩에서 갱도 계단을 오르내렸다. (0, 67, 3)에 주황색 콘크리트를 얹으니 출발 전에 막혔다. 발을 (0.5, 64, −2.5)로 옮겨 남쪽을 보고 사용하면 계단 한가운데인 (0.5, 66, 3.5)에 섰다. 반경 0.05칸을 지정한 위치 선택자로 확인했다.

![여섯 칸을 움직여 계단 한가운데 선 모습](../../../static/img/rendering/stepcast/riser.png)

[갱도 장식 명령](gallery.mcfunction)은 별도의 폐기용 월드에서 체험판의 모습을 재현할 때 쓰는 참고용 목록이다. 체험판과 실험판 모두 이 파일을 자동으로 실행하지 않는다. 월드 규칙, 시각, 모드, 블록과 플레이어 위치가 바뀐다. 처음 장식할 때 waxed_copper_block 명령이 실패해 copper_block으로 교체했다. 지형을 배치한 직후 체력이 18이어서 이동 시험 전 20으로 회복했다. 일반 플레이어와 해당 블록에서만 확인했으며 카메라 변경, 엔티티 간 충돌, 순간적인 동시 지형 변경, 원격 멀티플레이와 모바일은 확인하지 않았다.
