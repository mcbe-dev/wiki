# Pantry · 책으로 자동 제작기 미리 보기

Windows 정식판 1.26.71.1의 로컬 평지 서바이벌, 클래식 UI와 마우스, 멀티플레이와 실험 기능 끔. 각 월드에 행동 팩 하나를 사용했다. 매니페스트는 엔진 최소 1.26.70, 안정판 `@minecraft/server` 2.12.0이다.

## 일반판

저장소 루트에서 Node.js 22 이상과 설치된 의존성을 사용한다. 출력은 새 경로를 지정한다.

```sh
node trials/addon-runtime/pantry/build.mjs build/pantry-demo
node --test scripts/pantry.test.mjs scripts/press.test.mjs
```

`build/pantry-demo/Pantry.mcpack`을 가져와 월드에서 활성화한다. [일반판 코드](main.js)는 책으로 제작기를 사용할 때만 기본 동작을 막는다. 첫 이벤트에서 결과를 읽고 그때의 표시 내용을 다음 실행 시점에 액션바로 보낸다. 첫 숫자는 재료가 있는 칸 수다. 전체는 비활성 칸을 포함한 9칸이다. 책은 소모하지 않는다. 조합이 없으면 `–`, 조회가 불가능하면 `?`를 표시한다.

1. [빈 자동 제작기](../../../static/img/design/addon-runtime/pantry/demoEmpty.png)에 책을 사용한다. 빈손으로 열어 첫 칸에 참나무 원목 4개를 쌓고 다시 책을 사용한다. [판자 4개](../../../static/img/design/addon-runtime/pantry/demoPlank.png)가 뜬 뒤 [원목 4개가 그대로인지](../../../static/img/design/addon-runtime/pantry/demoAfter.png) 확인한다.
2. [옆 칸에 깃털 1개](../../../static/img/design/addon-runtime/pantry/demoBad.png)를 추가하니 [결과가 없었다](../../../static/img/design/addon-runtime/pantry/demoMiss.png). 재료를 옮기는 중 깃털만 남았을 때도 결과가 없었고 그 상태에서 한 번 신호를 주어도 통은 비었다.
3. [가운데에 원목 4개](../../../static/img/design/addon-runtime/pantry/demoRepair.png)만 놓고 [판자 4개 표시](../../../static/img/design/addon-runtime/pantry/demoResume.png)를 확인했다. 앞에 통을 놓고 레드스톤 블록으로 한 번 작동시키면 [통에 판자 4개](../../../static/img/design/addon-runtime/pantry/demoBarrel.png), [제작기에 원목 3개](../../../static/img/design/addon-runtime/pantry/demoLeft.png)가 남는다.

## 시험판

**명령을 쓸 수 있는 별도 일회용 평지 월드에만 설치한다.** 시험판은 블록을 바꾸고 테스트용 조합을 등록한다. 일반판에는 시험 명령이나 재료를 쓰는 코드가 들어가지 않는다.

```sh
node trials/addon-runtime/pantry/build.mjs build/pantry-lab lab
node trials/addon-runtime/world.mjs build/pantry-lab PATH_TO_CLOSED_CREATIVE_FLAT_WORLD build/PantryLab.mcworld
```

원본은 명령 켬, 멀티플레이·LAN·실험 기능 끔, 바닥 위에서 발의 Y가 -60인 닫힌 월드다. 평화로움으로 설정하고 테스트 블록 주변에 전원, 호퍼, 다른 플레이어와 바닥 아이템을 두지 않는다. 다음 명령은 월드에 입장한 플레이어가 실행한다.

1. `/scriptevent pantry:lab init`은 서바이벌로 전환하고 (6, -59, 8)에 남쪽 출력 제작기를 놓고 책을 준다. 블록이 처음 설치된 틱에 전원 조회가 비어 있었으므로 별도 입력으로 다음 명령을 실행한다.
2. `/scriptevent pantry:lab scan`으로 [11개 조합](lab.js)을 한 틱에 조회한다. `later`가 뜬 뒤 한 번 더 실행한다. [sample.js](sample.js)는 전원이 0이고 동작 중이지 않으며 9칸이 비어 있고 모두 사용 가능한지 먼저 확인한다. 격자에 **실제로 쓴다**. 놓은 칸은 `finally`에서 비운다. 블록 무효화나 강제 종료에 대한 원자적 복구는 없으므로 플레이어의 인벤토리나 자동화 시설을 임시로 빌리지 않는다.
3. `/scriptevent pantry:lab guard`는 마지막 칸을 비활성화한 상황과 이미 재료가 있는 상황에서 쓰기 거부를 확인한다. [이 입력](../../../static/img/design/addon-runtime/pantry/grid.png)에서 책을 사용한 뒤 `/scriptevent pantry:lab view`로 수량을 비교한다. 빈손으로 열어 마지막 칸을 끄고 다시 [책 사용](../../../static/img/design/addon-runtime/pantry/cookies.png)과 `view`를 반복한다.
4. 별도 빈 제작기의 0, 1번에 종이와 그릇을 넣으면 [Pantry Ticket 2개](../../../static/img/design/addon-runtime/pantry/ticket.png)가 보인다. 종이를 `pantry:ticket` 2개로 바꾸면 쿠키 3개가 보인다. 실험은 같은 위치에 새 블록을 설치하고 `/replaceitem block 6 -59 8 slot.container 0 paper 1` 등으로 재료를 지정해 책 사용 전후의 `view`를 비교했다. 빈 제작기에 레드스톤 블록을 붙인 뒤 `scan`을 실행하면 모두 `active`로 거부했다.
5. [Crumb 시험판](../press/README.md)만 켠 다른 월드에서는 `/scriptevent crumb:lab init` 다음 `/scriptevent crumb:lab preview`를 사용했다. 결과 목록의 첫 항목만 보인다는 점을 [실제 제작 후 수량](../results/press.json)과 비교한다.

## [수집한 행](../results/pantry.json)

- `crumb`의 `api` 행은 블록, recipe_processing 유무, 입력 수, 출력, recipe_crafting 유무, 일반 인벤토리 크기 순서다. 다섯 블록 중 자동 제작기에서만 recipe_processing을 얻었다. `preview` 행은 조합, 직전 조회 이후 대기 틱(0, 1, 2, 4, 8), 입력 수, 출력, 재료, 통, 바닥이다. 통의 [27, 0, []]는 빈칸 27개, 돌 0칸, 그 외 아이템 없음이다.
- `pantry`와 `powered`의 `sample`은 조합, 실행 시작과의 틱 차이, 조회값 다음에 정리 후 상태를 붙인다. 마지막 네 값은 0부터 센 재료 칸, 꺼진 칸, 현재 결과, 반경 6블록 안의 아이템 엔티티 수다. `later`는 20틱 뒤 상태다. `null`은 값 없음, `error Error: …`는 시험 코드의 사전 거부다.
- 두 번의 `scan`에서 `press`와 오른쪽 아래로 옮긴 `offset`은 쿠키 4개가 나왔고 0, 1, 2, 3번에 연속 배치한 `folded`는 결과가 없었다. `stamp`와 `redeem`은 사용자 정의 아이템을 출력과 입력에 각각 사용했다. 조회된 결과를 지급하거나 무한히 쌓을 수 있는 제작으로 처리하지 않는다.

[네이티브 판독](../../../native-notes/addon-runtime/pantry.md). 모바일, 멀티플레이와 BDS, 호퍼 동시 처리, 모든 제작 태그와 성능 한계는 시험하지 않았다.

## 같은 재료에 결과가 여럿일 때

```sh
node trials/addon-runtime/pantry/build.mjs build/pantry-a a
node trials/addon-runtime/pantry/build.mjs build/pantry-b b
node trials/addon-runtime/pantry/build.mjs build/pantry-c c
node trials/addon-runtime/pantry/build.mjs build/pantry-d d
```

위의 일회용 평지 월드 생성 절차를 네 출력에 각각 적용한다. A~D를 별도 월드에서 실행한다. 한 번에 팩 하나만 사용한다. `/scriptevent pantry:contest run`을 실행하고 `done`을 확인한 뒤 한 번 더 실행한다. (6, -59, 7~9)의 전원, 제작기와 통을 반복해 교체하며 통에 생긴 물건을 비운다.

[조합 생성기](contest.mjs)는 같은 레시피 식별자와 파일 이름을 유지한다. 종이와 다른 재료 하나를 제작기 0, 1번 칸에 놓았다. A와 B에서는 쿠키 2개와 사과 3개가 같은 배치를 사용한다. A에서 `priority`는 쿠키 1, 사과 9다. B에서는 서로 바꿨다. C에서는 B의 우선순위를 그대로 두고 경쟁하는 두 결과만 맞바꿨다. D에는 B의 사과 쪽만 남겼다. 끝 두 행은 단일 쿠키 대조군으로 유지했다.

| 행 | 종이 옆 재료 | 쿠키 조합 | 사과 조합 |
|---|---|---|---|
| grid | 깃털 | 모양 있음 | 모양 있음 |
| loose | 그릇 | 모양 없음 | 모양 없음 |
| mix | 석탄 | 모양 있음 | 모양 없음 |
| reverse | 철괴 | 모양 없음 | 모양 있음 |
| tie_grid | 코코아콩 | 모양 있음, 0 | 모양 있음, 0 |
| tie_loose | 밀 | 모양 없음, 0 | 모양 없음, 0 |
| single_grid | 막대기 | 모양 있음, 0 | 없음 |
| single_loose | 설탕 | 모양 없음, 0 | 없음 |

[기록](../results/pantry-priority.json)은 월드, 행 이름, 시험 함수의 반환값, 실제 재료 배치 직후 출력, 펄스 후 통의 첫 칸, 통의 빈칸 수, 제작기 0·1번 칸의 잔량 순서다. [측정 코드](contest.js)는 각 조건에서 새 제작기를 설치하고 펄스 한 번을 준다. 시험 함수와 실제 배치, 통이 모든 행에서 일치했다. 경쟁하는 앞 여섯 개의 경우 A·B에서는 쿠키 2개, C·D에서는 사과 3개를 받았다. B는 게임을 종료하고 다시 켜 첫 월드로 열어 한 번 더 확인했다. 파일이나 식별자를 다른 순서로 등록하는 조건은 시험하지 않았다. 레시피 하나를 선택할 때 `priority`만 믿고 같은 격자를 두 번 등록하지 않는다.

종이와 깃털은 채팅 명령으로도 같은 위치에 놓고 책을 사용한 뒤 전원 한 번으로 통에 들어온 첫 칸을 다시 확인했다. [A 미리보기](../../../static/img/design/addon-runtime/pantry/priorityA.png) · [A 통](../../../static/img/design/addon-runtime/pantry/storedA.png) · [B 미리보기](../../../static/img/design/addon-runtime/pantry/priorityB.png) · [B 통](../../../static/img/design/addon-runtime/pantry/storedB.png)

D에만 종이와 부싯돌의 좌우 반전을 구분하는 모양 있는 예제가 별도로 들어 있다. 두 조합에 `assume_symmetry: false`를 지정했다. 통을 비우고 0·1번 칸에 각 재료를 하나씩 놓고 책을 사용한 다음 빈손으로 제작기를 열고, 전원을 한 번 켠 뒤 통을 확인했다. 종이가 왼쪽인 배치를 마지막에 한 번 더 시험했다.

| 왼쪽 재료 | 액션바 | 제작기 | 통 |
|---|---|---|---|
| 종이 | [쿠키 2개](../../../static/img/design/addon-runtime/pantry/paperFirstPreview.png) | [입력과 결과](../../../static/img/design/addon-runtime/pantry/paperFirstGrid.png) | [쿠키 2개](../../../static/img/design/addon-runtime/pantry/paperFirstBarrel.png) |
| 부싯돌 | [사과 3개](../../../static/img/design/addon-runtime/pantry/flintFirstPreview.png) | [입력과 결과](../../../static/img/design/addon-runtime/pantry/flintFirstGrid.png) | [사과 3개](../../../static/img/design/addon-runtime/pantry/flintFirstBarrel.png) |
