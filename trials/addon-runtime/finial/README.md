# Finial · 블록 중앙에 놓는 네 방향 부엉이

[두 부엉이](../../../static/img/design/addon-runtime/finial/fiGarden.png)와 [위에서 본 방향](../../../static/img/design/addon-runtime/finial/fiMap.png). 빨간 부리가 앞이고 청록색 꼬리가 뒤다. 이 예제는 건축용 정지 장식이다. 동물 AI나 방어구 거치대 런타임 ID가 필요 없다.

Windows 정식판 1.26.71.1 한국어 클래식 UI, 키보드·마우스, 로컬 평지 오버월드에서 시험했다. 실험 기능, 멀티플레이, LAN은 껐다. 각각 전용 BP·RP 한 쌍만 사용했다. 일반판은 서바이벌에서 확인했다. 시험용 월드에서는 재료와 바닥을 준비하고 관측 위치를 맞추기 위해 명령을 허용했다. 일반판 소스에는 명령 호출이 없다.

## 일반판

저장소 루트에서 Node.js 22 이상과 설치된 의존성을 사용한다. 출력 디렉터리는 새 경로로 지정한다.

```sh
node trials/addon-runtime/finial/build.mjs build/finial
node --test scripts/finial.test.mjs
node trials/addon-runtime/finial/measure.mjs
```

[빌더](build.mjs)가 만든 `build/finial/Finial.mcaddon`을 가져와 두 팩을 함께 켠다. 최소 엔진과 BP 엔티티·아이템·조합 형식은 1.26.70, RP 엔티티 형식은 1.26.0이고 안정판 `@minecraft/server` 2.12.0을 쓴다. [모델과 아이콘](art.mjs)은 로컬에서 만든다. 일반판 SHA-256은 `0a5df8869f548f386fd1cf8bd4decb87f4ee703b7e594c307734df93a6dd1341`이며 BP 7개, RP 9개 파일 전부 실제로 플레이한 월드의 내용과 일치했다.

1. 참나무 판자 하나와 깃털 하나를 2×2에 넣어 [부엉이 두 개](../../../static/img/design/addon-runtime/finial/fiCraft.png)를 만든다.
2. 온전한 바닥 블록 윗면에 사용한다. 놓는 사람의 수평 시선을 90도 단위로 정리하고 180도 돌려 [앞을 향하게 한다](../../../static/img/design/addon-runtime/finial/fiClean.png). 경계에서는 시선 각도의 절댓값을 0.0001도 단위로 반올림한 뒤 가까운 직각을 고른다. 정확히 반이면 절댓값이 커지는 쪽이다.
3. 서바이벌에서 한 번 때리면 [아이템 한 개가 떨어지고](../../../static/img/design/addon-runtime/finial/fiDrop.png) 가까이 가면 [회수된다](../../../static/img/design/addon-runtime/finial/fiCollect.png). 전리품을 허용한 조건이다.

[제어기](main.js)는 블록 사용 전 윗면과 빈칸, 같은 종류 장식의 중복 여부를 검사한다. 사용 직후 해당 칸 중앙 0.1블록 안의 부엉이가 한 개일 때 방향을 적용한다. [좌표 계산](snap.js)은 입력 블록의 x와 z에 각각 0.5, y에 1을 더한다. 음수 좌표에도 같다. 아이템 소모는 `minecraft:entity_placer`, 회수는 전리품 표로 처리한다.

실험에서 두 개를 놓자 최초 `AddActor`의 yaw는 -143.4375도와 115.3125도였다. 재입장 후 같은 두 위치의 값은 -180도와 90도였다. 첫 생성 패킷에는 최종 정렬 전 방향이 담길 수 있다.

## 정의만 사용한 대조

다음 진단판은 별도 신규 평지 두 곳에서만 쓴다. 일반판과 같은 식별자가 있으므로 한 월드에 섞지 않는다. 설정 동작은 플레이어를 이동하고 아이템을 주며 난이도·시각·날씨·명령 피드백을 바꾼다. `clear`는 시험 장식을 없앤다.

```sh
node trials/addon-runtime/finial/build.mjs build/finial-survey survey
node trials/addon-runtime/finial/build.mjs build/finial-lab lab
```

[비교 스크립트](survey.js)를 넣은 크리에이티브 진단판에서 `FI_SURVEY`를 확인한다. `/scriptevent finial:survey setup` 뒤에 `/scriptevent finial:survey grid`를 실행한다. 이때만 스크립트로 시험 대상을 일괄 소환한다. `/scriptevent finial:survey yaw 45`처럼 값을 바꾸고 `done`을 기다린다. 등록된 같은 여섯 개체의 회전을 계속 읽었다.

- 32도를 설정한 직후에는 여섯 개 모두 32도였다. 35틱 뒤 `rotation_axis_aligned`를 넣은 유형은 0도였다. 이 키가 빠진 두 유형은 32도였다.
- 30틱 뒤 읽은 정렬 유형의 각도는 ±44.99도에서 0도, +45도에서 +90도, -45도에서 -90도, ±135도에서 -180도였다. [이름 변환과 반올림](../../../native-notes/addon-runtime/finial.md)에 코드와 게임에서 확인한 범위를 구분했다.
- `/scriptevent finial:survey clear` 후에는 아이템으로 직접 놓는다. 이 단계에서 스크립트는 배치와 방향을 건드리지 않는다. `axis`를 (3,-61,8) 위에 놓고 중앙을 다시 누르니 한 개였다. x=3.97 쪽 가장자리를 누르자 두 번째가 같은 중앙에 생긴 뒤 [한쪽이 밀려](../../../static/img/design/addon-runtime/finial/fiConflict.png) z=8.5와 9.4가 됐다. 비어 있는 칸의 첫 배치만 필요하면 정렬 키와 `entity_placer`를 이처럼 쓸 수 있다. 중복 방지는 별도로 필요하다. 스크립트 모듈을 통째로 제거한 배포본은 따로 실행하지 않았다.

## 화면과 회전값 비교

바닥 x=1, 3, 5, 7과 z=5에 차례로 `free`, `axis`, `held`, `fixed` 아이템을 놓는다. 플레이어 yaw 약 32도에서 처음 보인 값은 각각 -143.891도, -180도, -143.891도, -180도였다. 122도로 바꾼 뒤 최초 각도를 다시 지정해 비교를 반복했다. 아래 값은 반복 때의 관측이다.

| 왼쪽부터 | 정렬 | 몸체 차단 | [변경 전](../../../static/img/design/addon-runtime/finial/fiBefore.png) | [122도 지정 후](../../../static/img/design/addon-runtime/finial/fiAfter.png) | [재접속](../../../static/img/design/addon-runtime/finial/fiReopen.png) |
| --- | --- | --- | --- | --- | --- |
| `fixed` | 켬 | 켬 | -180 | 90 | 90 |
| `held` | 끔 | 켬 | -143.891 | 122 | 122 |
| `axis` | 켬 | 끔 | -180 | 90 | 90 |
| `free` | 끔 | 끔 | -143.891 | 122 | 122 |

표의 숫자는 `getRotation().y`다. 왼쪽 두 개의 부리는 122도를 지정해도 화면에서 같은 곳에 있다가 다시 열었을 때 움직였다. 오른쪽 두 개는 이미 돌아가 있었다. 카메라는 `/camera @s set minecraft:free pos 4.5 -53 8.12 rot 90 0`으로 맞추고, 1930×1094 화면에서 (115,798)부터 1700×252를 저장했다. [측정기](measure.mjs)가 같은 구역에서 부리의 빨간 픽셀 중심을 다시 읽는다.

## 일반판과 같은 배치 처리

[서바이벌 진단판](lab.js)에서 `FI_LAB` 확인 후 `/scriptevent finial:lab setup`으로 16개를 받고 `/scriptevent finial:lab read`로 위치, yaw, 놓은 수·가방 수·떨어진 수를 읽는다. [원시 기록](../results/finial.json)의 `guard` 순서대로 진행한다.

- 엔티티 형식 1.21.90, 1.21.99, 1.21.100, 1.21.110, 1.26.70을 두 키로 각각 검사했다. `rotation_axis_aligned`는 모두 등록됐다. `body_rotation_axis_aligned`는 앞의 두 형식에서만 등록됐다. 나머지 셋은 의도한 실패 대조이며 일반판에는 들어가지 않는다.
- (3,-61,8)에 한 개를 놓고 같은 중앙과 가장자리를 차례로 눌러도 매번 1·15·0이었다. 새 위치 12곳에 놓으면 13·3·0, 첫 부엉이를 때리면 12·3·1, 회수하면 12·4·0, 원래 칸에 다시 놓으면 13·3·0이었다. 다시 들어가서도 13개 위치와 yaw가 모두 같았다.
- 첫 시도 `pilot`은 기록만 소수 넷째 자리로 반올림했다. 표시된 +45도에서 -180도를 얻었고 -90도 시도 한 번은 사용 이벤트가 없어 다른 위치에서 반복했다. `guard`는 원래 각도를 기록하고 방향 계산 시 반올림한다. +45도를 지시한 실제 값은 44.99998474121094도였고 부엉이는 -90도로 정렬됐다. -135도를 지시한 실제 값은 -134.99725341796875도여서 +90도에 놓였다. 이 입력과 위의 직접 `setRotation` 시험은 별개다.

이 장식은 중력을 껐으며 받침이 없어져도 자동 정리하지 않는다. 반 블록, 경사진 바닥, 움직이는 몹, 동시에 놓는 여러 플레이어, 발사기, 원격 서버와 모바일은 미검증이다.
