# Shaftline · 갱도 견인기

참나무·가문비나무·짙은 참나무 원목을 조준해 윗면으로 이동한다. 껍질을 벗긴 종류를 포함한다. 출발 전 전체 경로와 매 틱 다음 구간을 검사한다. 몸을 통과시키는 검사와 착지 판정은 [경로 코드](route.js)와 [도구 코드](main.js)에 있다.

![갱도에서 보이는 견인선](../../../static/img/rendering/shaftline/reel.png)

## 체험판

저장소 루트에서 Node.js 22 이상, 설치한 프로젝트 의존성으로 실행한다. 생성할 폴더는 새 이름으로 지정한다. 실행마다 새 UUID를 만든다.

```sh
node trials/addon-runtime/shaftline/build.mjs shaft-demo
node --test scripts/shaftline.test.mjs
```

`shaft-demo/Shaftline.mcaddon`의 BP·RP를 함께 적용한다. 실험 기능은 필요 없다. 아이템과 엔진 최솟값은 1.26.70, 레시피 형식은 1.20.10, 스크립트 모듈은 `@minecraft/server` 2.12.0이다.

- `/give @s shaft:reel` 또는 작업대에서 만든다. 윗줄은 빈칸·철·철, 가운데는 빈칸·구리·실, 아랫줄은 구리·빈칸·빈칸이다. 금속은 주괴다.
- 앞쪽 9칸, 발 높이보다 4칸 높은 자리에 원목을 놓고 그 위 두 칸 이상을 비운다. 한 예로 발 좌표가 (0.5, 64, 0.5)일 때 `/setblock 0 68 9 oak_log`를 쓴다.
- 서서 조준해 사용한다. 주황색 선은 시각 효과다. 실제 이동은 높은 쪽의 모서리를 피해 꺾인다. 도중에 웅크리거나 다른 슬롯을 선택하면 중단한다.
- 14칸 거리와 8칸 높이 차, 수평 최소 2칸, 한 틱 최대 0.42칸, 중단 시 느린 낙하 160틱은 예제 설정이다. 칸마다 읽는 블록 수와 파티클 수를 고려해 장거리에 그대로 적용하지 않는다.

![작업대에서 shaft로 검색한 결과와 필요한 재료](../../../static/img/rendering/shaftline/craft.png)

## 실험판

**새 폐기용 평지 월드에서만** 실행한다. 시험 때마다 블록을 지우고 플레이어의 슬롯 0·1, 위치, 효과, 체력과 게임 모드를 바꾼다. 갱도 함수는 규칙과 시간도 바꾼다. 이 기능은 체험판에 포함하지 않는다.

```sh
node trials/addon-runtime/shaftline/build.mjs shaft-lab --lab
node trials/addon-runtime/world.mjs shaft-lab path-to-closed-flat-world shaft-lab.mcworld
```

Windows용 [월드 조립 코드](../world.mjs)는 명령 허용, 실험 끔으로 저장한 새 로컬 평지 월드의 level.dat을 쓴다. 팩을 넣고 월드에 들어가 `/gamerule naturalregeneration false`, `/gamerule domobspawning false`를 설정한다. 먼저 원점 부근으로 이동해 청크를 불러온다. 이 명령은 생존이 된 뒤에도 실행할 수 있어야 한다.

1. `/scriptevent shaft:test up`처럼 아래 조건을 설정한다. `quarry`일 때는 설정 후 `/function shaftline/quarry`도 한 번 실행한다. 이 함수는 팩을 처음부터 적용한 새 월드에서 사용한다.
2. 시야가 고정된 채로 잠시 기다렸다가 마우스 우클릭 한 번으로 출발한다. `sneak`은 약 0.85초 후 웅크리기를 누른다. 나머지 조건에서는 다른 입력을 하지 않는다.
3. 착지 후 `/scriptevent shaft:test report`로 채팅에 쓴 원시값을 읽는다. 느린 낙하를 쓰는 경우 5초 이상 기다린다.
4. 별도 대조는 `/scriptevent shaft:test air1`처럼 호출한 후 입력 없이 약 3초 기다린다. 결과를 자동으로 출력한다.

| 조건 | 장치 |
| --- | --- |
| up, down, short, east, diagonal | 높이 차 ±6, 수평 3, 동쪽 가문비, 대각선 껍질 벗긴 짙은 참나무 |
| mine, quarry | Y=69로 착지하는 평지와 갱도 |
| bottom, top, stairs | (0, 64, 4)에 참나무 반 블록 또는 계단 |
| wall, stone, roof, overhang, far | 앞을 가리는 돌벽, 돌 표적, 낮은 착지 천장, 비행 경로의 돌출부, 17칸 거리 |
| newWall, lost | 12번째 이동 후 벽 추가, 14번째 이동 후 원목 제거 |
| drop, unbraked, sneak | 17번째 이동 후 슬롯 교체, 같은 위치에서 느린 낙하까지 제거, 실제 웅크리기 입력 |
| air1, air12 | Y=69로 한 번 또는 12틱 연속 이동 |
| player_pulse, stand_pulse | 플레이어·갑옷 거치대에 같은 틱 (0.3, 0.2, 0.1), (−0.1, 0.1, 0.2) 순서로 applyImpulse |
| player_brake, stand_brake | 같은 입력 후 그 틱 안에 clearVelocity 추가 |

## 실측값 읽기

![원목 위 한 칸을 비우고도 머리 높이가 막혀 거절된 모습](../../../static/img/rendering/shaftline/roof.png)

Windows 정식판 1.26.71.1, 실험 기능을 끈 로컬 평지 생존, 팩 한 쌍, 키보드와 마우스에서 확인했다. [기록](../results/shaftline.json)은 월드끼리 틱 원점이 다르다. 각 조건에서만 틱 차이를 비교한다.

- `cases`의 20조건은 최종 이동 코드다. 도착 8건, 시작 전 중단 7건, 도중 중단 5건이다. 마지막 5건 중 `unbraked`는 보호를 일부러 제거한 대조다.
- `before`에서 drop·newWall·lost는 중단 시 지면 플래그만 본 초기 구현이다. 세 번 모두 보호를 건너뛰어 낙하 피해 2를 받았다. mine·quarry는 중단 보호를 고쳤으나 도착 시 여전히 플래그를 요구한 버전이다. 좌표가 정확한데도 둘 다 이탈로 판정했다. 이 중 quarry는 갱도 설치 명령을 나눠 보내던 중 발판이 없어져 출발 469틱 전에 2 피해를 받았다. 견인과 무관하다. 이후에는 한 함수로 설치했다.
- `during`은 중단 보호를 고친 뒤의 네 조건이다. 모두 중단 순간 플래그가 참이어도 발밑 검사로 보호를 켰다. 최종 재시험에서 플래그 값은 달라졌으나 보호와 착지 체력은 같았다.
- `setup`은 원목 x, y, z, 종류와 (0, 64, 4)의 블록 ID·상태다. 설치 직후 읽으므로 갱도 함수로 바뀐 지형은 [함수 파일](quarry.mcfunction)을 참고한다.
- `start`는 대상 위치·ID, 계획 이동 횟수, 표본이다. `stop`은 판정·실제 이동 횟수·효과 부여 여부·장애물·표본이다. 표본은 [틱, x, y, z, vx, vy, vz, 지면 플래그, 남은 느린 낙하 틱, 체력]이다. 위치와 속도는 소수 셋째 자리까지 반올림했다.
- `rows`는 이동 직후, `rest`는 mine·quarry 도착 판정 다음 8틱, `after`는 보고 때의 표본이다. `hurt`는 [틱, 원인, 피해량]이다.
- `controls`는 [상대 틱, 시점, x, y, z, vx, vy, vz, 지면 플래그, 낙하 플래그, 발밑 ID]이다. air1에서 같은 높이로 한 번 올린 직후와 1·2틱 뒤에도 공기 위에서 지면 플래그가 참이었다. 반대로 mine은 목표 원목에 도착한 뒤 3틱이 지나서야 참이었다. pulse 두 조건에서 힘을 두 번 더한 직후 속도는 0이고 다음 틱에 (0.2, 0.222, 0.3)이었다. brake 두 조건은 처음 위치를 유지했다. [네이티브 판독](../../../native-notes/addon-runtime/shaftline.md)

## 확인 범위

처음에는 레시피 unlock 누락 오류가 있었다. 구리 주괴 조건을 넣어 새 월드에서 재확인했다. 실행 중에 새로 넣은 함수는 reload 뒤 인식하지 못해 팩을 처음부터 적용한 월드에서 재현했다. 처음에는 작업대에서 결과의 이름이 `item.shaft:reel`로 보이고 검색해도 나오지 않았다. `minecraft:display_name`에 언어 키를 지정한 뒤 영문 UI에서 `shaft`로 검색하고 작업대 재료를 자동 배치해 만든 견인기로 이동했다. 수동 줄 길이 조절이나 물리 기반 줄 시뮬레이션은 제공하지 않는다. 일반적인 서 있는 플레이어의 크기와 제한된 블록 모양을 가정한다. 이동하는 엔티티, 특수 충돌체, 효과가 끝날 만큼 깊은 낙하, 모바일, 멀티플레이, 다른 카메라와 빌드는 확인하지 않았다.
