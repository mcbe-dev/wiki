# 커스텀 액체 실측 기록

짝이 되는 사이트 페이지는 `docs/content/custom-fluids.mdx`, 애드온은 `addons/custom-fluid/`다.

## 환경

| 항목 | 값 |
| --- | --- |
| 흐름, 모양, 성능 | BDS 1.26.71.1, 2026-12-26 |
| 화면, 양동이, 반응 | Windows 1.26.71.1 로컬 월드, Fancy, 플레이어 1명, 2026-12-26 |
| 엔진 물 그리기 | Windows 1.26.71.1, 로컬 월드와 Dragonfly 서버, 2026-12-26 |
| 헤엄치기 | Windows 1.26.65.01, Dragonfly 서버, 2026-11-28. 1.26.71에서 다시 재지 않음 |

## 물과 흐름 비교

`test/one-chunk.js`는 같은 지형 두 벌에 진짜 물과 커스텀 액체를 놓고 틱마다 모든 칸의 수위를 비교한다. 장면은 평지, 기둥, 구멍, 언덕, 선반, 웅덩이 여섯 종류를 두 번씩 만든 12개다. 아래 비율은 칸과 틱을 곱한 수를 기준으로 한다.

| 구간 | 일치 |
| --- | --- |
| 멈춘 뒤 | 12개 장면 모두 같음 |
| 퍼지는 동안 | 99.8% |
| 마르는 동안 | 87.7% |

이 비교는 모든 모양을 모델로 만든 1.0.0으로 했다. 멈춘 모양만 모델로 만든 1.1.0에서는 물 장면 4개와 용암 장면 1개를 다시 비교했다. 멈춘 뒤 틀린 칸은 0개였고, 모퉁이 높이가 식과 정확히 같은 칸은 멈췄을 때 100%, 움직이는 동안 약 99.9%였다. 흐르는 도중 월드를 다시 열어 비교한 236칸도 모두 같았다.

## 성능

| 장면 | 가장 긴 틱 |
| --- | --- |
| 원천 1개, 180칸 | 12~18ms |
| 원천 9개, 1,596칸 | 103~110ms |
| 멈춘 액체 | 100틱에 1ms 이하 |

클라이언트가 청크를 다시 그리는 비용은 재지 않았다.

## 오류 문구

| 상황 | 결과 |
| --- | --- |
| `bone_visibility` 항목 65개 | `too many input elements for an associative container`, 블록이 등록되지 않음 |
| 큐브 없는 부모 뼈 이름 뒤에 `*` | `bone ... is invalid` |
| 변환 뒤 높이가 30px 초과 | `Total length of parts for schematic ... on axis y is greater than 1 + 14/16ths`, 퍼뮤테이션이 흙으로 보임 |
| 커스텀 블록에 `blockshape` | `Cannot set 'blockshape' on custom blocks.`, 정육면체로 보임 |

## 헤엄치기

클라이언트는 엔티티의 충돌 상자와 겹친 블록의 재질 값(5 `water`, 6 `lava`)을 본다. 정의 NBT의 `vanilla_block_data.material`은 아래 이름을 값으로 바꾼다. 표에 없는 이름과 빈 값은 1 `dirt`다.

| 값 | 이름 | 값 | 이름 | 값 | 이름 |
| --- | --- | --- | --- | --- | --- |
| 0 | `air` | 9 | `solid_plant` | 18 | `bubble` |
| 1 | `dirt` | 10 | `fire` | 19 | `barrier` |
| 2 | `wood` | 11 | `glass` | 20 | `decoration_solid` |
| 3 | `metal` | 12 | `explosive` | 21 | `client_request_placeholder` |
| 4 | `grate` | 13 | `ice` | 22 | `structure_void` |
| 5 | `water` | 14 | `powder_snow` | 23 | `solid` |
| 6 | `lava` | 15 | `cactus` | 24 | `non_solid` |
| 7 | `leaves` | 16 | `portal` | 25 | `any` |
| 8 | `plant` | 17 | `stone_decoration` | | |

시험 블록은 `minecraft:collision_box`를 `enabled` 0, 빈 `boxes`로 보냈다. 틱마다 잰 세로 이동량이다.

| 블록 | 들어갈 때 | 점프 키 | 가만히 있을 때 |
| --- | --- | --- | --- |
| 재질 `water` | -0.204, -0.084, -0.044, -0.031 | +0.101, +0.124 | -0.005 |
| 바닐라 물 | -0.168, 0.006 | +0.093, +0.121 | -0.005 |
| 재질 없음 | -0.517, -0.445 뒤 바닥에 닿음 | | |

달리며 헤엄치기:

| 서버 쪽 블록 | `StartSwimming` | `StopSwimming` | 결과 |
| --- | --- | --- | --- |
| 액체가 아님 | 96회, 거의 매 틱 | 3회 | Dragonfly `player.go`의 `Tick`이 매 틱 `StopSwimming`을 불러 자세가 끊김 |
| `world.Liquid` 구현, 깊이 8, `tx.Liquid`가 돌려줌 | 1회 | 1회(키를 놓을 때) | 대각선으로 1.7칸 헤엄침. 1회 시험 |
