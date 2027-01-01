# Trailbell · 지정한 좌표까지 걸어가는 길잡이

새 목적지에 깃발을 만들면 같은 색 길잡이가 지형을 따라간다. 소환 후 목적지를 바꿀 때 길잡이를 다시 만들지 않는다. [서바이벌 화면](../../../static/img/design/addon-runtime/trailbell/tbPortrait.png)과 [실제 위치를 이은 그림](../../../static/img/design/addon-runtime/trailbell/route.svg)을 함께 보면 도착한 지점과 지정한 지점의 차이를 알 수 있다.

Windows 정식판 1.26.71.1, 로컬 오버월드 평지, 명령 허용, 실험 기능·멀티플레이·LAN 끔, 한국어 클래식 UI와 키보드·마우스에서 확인했다. 각 월드에는 자체 BP·RP 한 쌍만 넣었다. 일반판은 서바이벌, 두 진단판은 크리에이티브에서 실행했다. 최소 엔진과 BP 엔티티·아이템·조합 형식은 1.26.70, RP 클라이언트 엔티티 형식은 1.26.0, 안정판 스크립트 모듈은 `@minecraft/server` 2.12.0이다.

## 일반판

저장소 루트에서 Node.js 22 이상과 설치된 의존성을 쓴다. [빌더](build.mjs)에 새 출력 경로를 넘긴다.

```sh
node trials/addon-runtime/trailbell/build.mjs build/trailbell
node --test scripts/trailbell.test.mjs
```

`build/trailbell/Trailbell.mcaddon`을 가져와 두 팩을 함께 켠다. 빌드한 파일 안의 BP 11개, RP 16개 파일은 플레이한 월드의 파일과 모두 일치했다. 일반판 SHA-256은 `90fb4b7be3f3dcc6887884502a5fa65d96119c00be482d153e2bc79d17535a05`이다. 모델과 종 아이콘은 [전용 소스](art.mjs)에서 생성한다.

1. 막대기 하나와 구리 주괴 하나를 조합해 [호박빛 종](../../../static/img/design/addon-runtime/trailbell/tbCraft.png)을 만든다. 물빛 종은 막대기와 프리즈머린 조각을 쓴다. 물빛 종은 `/give @s trailbell:tide`로 받아 사용했고 조합은 파일로만 확인했다.
2. 종을 들고 바닥 블록의 윗면을 사용해 [길잡이를 부른다](../../../static/img/design/addon-runtime/trailbell/tbSpawn.png). 같은 종으로 다른 바닥을 사용하면 그 칸 위에 [깃발](../../../static/img/design/addon-runtime/trailbell/tbAim.png)이 생긴다. 길잡이에서 20블록 이내의 땅을 고른다.
3. [출발](../../../static/img/design/addon-runtime/trailbell/tbView.png) → [벽 우회](../../../static/img/design/addon-runtime/trailbell/tbFar.png) → [도착](../../../static/img/design/addon-runtime/trailbell/tbArrive.png)을 확인한다. 도착하면 깃발이 사라지고 같은 길잡이에 다음 목적지를 지정할 수 있다.
4. 걷는 중 다른 윗면을 사용해 [목적지를 바꾼다](../../../static/img/design/addon-runtime/trailbell/tbReroute.png). 웅크리고 블록에 사용하면 [정지](../../../static/img/design/addon-runtime/trailbell/tbCancel.png)하고, 대기 중에 같은 동작을 하면 [돌려보낸다](../../../static/img/design/addon-runtime/trailbell/tbPack.png).
5. 물빛 종으로 한 마리를 더 부른다. [서로 다른 목표](../../../static/img/design/addon-runtime/trailbell/tbPairStart.png)를 지정한 뒤 [동시에 걷는 모습](../../../static/img/design/addon-runtime/trailbell/tbPairMid.png)과 [각 깃발이 사라진 후](../../../static/img/design/addon-runtime/trailbell/tbPairGoal.png)를 비교한다.

서바이벌 관측에서 명령으로 재료와 시험 지형을 마련하고 플레이어와 카메라를 옮겼다. 길잡이는 종으로 불러 목적지를 지정했다. 벽은 x=8, y=-60부터 -58까지, z=6부터 10까지였다. 일반판은 위치 입력에 [블록 사용 이벤트](main.js)를 쓰며 명령과 진단용 스크립트를 포함하지 않는다.

## 자신의 애드온에 연결하기

[길잡이 제어기](guide.js)와 [엔티티 정의](build.mjs)를 함께 가져간다. `navigation.walk`, `movement.basic`, `jump.static`, 물리·충돌과 `follow_range`가 있는 길잡이에 `trailbell:travel`을 추가한다. [follow_mob](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_follow_mob?view=minecraft-bedrock-stable)의 [is_family](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/filters/is_family?view=minecraft-bedrock-stable)는 `subject: "other"`로 검사한다. 각 깃발의 `minecraft:type_family`를 `trailbell_amber_pin` 및 `trailbell_tide_pin`으로 분리했다. 이 방식은 공격 목표나 투명화가 필요 없다.

기존 `main.js`의 2틱 갱신과 퇴장 정리를 유지한다. 쓰기가 가능한 콜백에서 아래 함수를 부른다. 첫 호출은 길잡이를 놓고 이후 호출은 현재 목적지를 바꾼다. 좌표는 발 위치로, 바닥이 y=-61이면 y=-60이다. `beforeEvents` 안에서는 `system.run`으로 미룬다.

```js
import { system } from '@minecraft/server';
import { guides } from './guide.js';

function point(player, x, y, z) {
  return guides.point(player, 'amber', { x, y, z }, system.currentTick);
}
```

- 바닥은 공기와 액체가 아니어야 하고 그 위 두 칸은 공기여야 한다. 미로드·범위 밖·막힌 교체 요청은 기존 명령을 유지한다. 바닥 검사는 계단이나 얇은 블록의 충돌 모양까지 확인하지 않는다.
- 길잡이가 3차원 거리 0.8블록 이내에 오면 도착으로 본다. AI의 `stop_distance: 0.5`와 제어기의 도착 반경은 별개다. 160틱 동안 이전 최소 거리보다 0.2블록 넘게 가까워지지 않거나 420틱이 지나면 정지한다. 오래 돌아가는 유효한 길도 중단될 수 있다.
- 같은 차원에 색마다 한 마리만 예약한다. `player.id`는 소유자를 확인하고 패밀리는 목표를 구별한다. 별도 명령으로 같은 패밀리의 깃발을 여럿 만들면 연결을 보장할 수 없다. 다른 플레이어의 입력 차단은 모의 테스트만 했다.
- 도착·정지 후 1,200틱 동안 지시가 없으면 정리한다. 깃발에는 별도로 45초 타이머가 있다. 재접속 후 이어 걷기, 청크 경계, 수중·비행, 적대 몹과의 경쟁, 모바일·멀티플레이와 전용 서버는 검증하지 않았다.

## 진단판 재현

**폐기 가능한 새 평지 월드 두 개만 사용한다.** 진단 스크립트는 명령 피드백·난이도·시각을 바꾸고 플레이어를 옮긴다. `survey`는 x=9에서 z=-9부터 23 사이의 벽 구간을 바꾸고, `lab`은 (1,-60,1)부터 (23,-57,20)까지 비운다. 바닥은 y=-61로 둔다. 출력 폴더의 BP와 RP를 각각 다른 월드에서 활성화한다. 일반판에 이들 진단판을 섞지 않는다.

```sh
node trials/addon-runtime/trailbell/build.mjs build/trailbell-survey survey
node trials/addon-runtime/trailbell/build.mjs build/trailbell-lab lab
```

첫 시도는 깃발 `trailbell:pin0`을 소환할 때 유형 오류로 끝났다. 형식 1.26.70인 엔티티 12개에서 `minecraft:pushable`을 제거한 뒤 같은 스크립트로 다시 실행했다. 두 밀림 옵션을 모두 `false`로 넣었던 이전 정의와 그 외 BP 내용은 같다. [실측 로그](../results/trailbell.json)의 `firstAttempt`는 이 실패를 보존한다. 아래 표에는 새 월드에서 완료한 실행만 썼다.

[여섯 경로 비교](survey.js)는 `TB_SURVEY`를 확인한 뒤 `/scriptevent trailbell:survey flat`을 2회, `/scriptevent trailbell:survey wall`을 4회 실행한다. 각 실행의 `done`을 기다린다. x=4.5에서 x=14.5까지 10블록, 5틱 간격으로 160틱까지, 차선별 중심 z는 `6i - 7.5`다. 벽은 세 칸 폭, 세 칸 높이다.

| 유도 목표와 필터 | 평지 160틱 후 남은 거리 | 벽 160틱 후 남은 거리 |
| --- | --- | --- |
| `follow_target_leader`, `other` | 0.288 | 5.394 |
| `follow_target_leader`, `self` | 10 | 10 |
| `follow_mob`, `other` | 0.510 | 0.528–0.630 |
| `follow_mob`, `self` | 10 | 10 |
| `nearest_attackable_target` + `move_towards_target`, 반경 0 | 10 | 10 |
| `nearest_attackable_target` + `melee_attack` | 0.280 | 0.255–0.280 |

리더 추종은 벽이 있을 때 가장 가까운 표본도 약 2.011블록이었고 이후 목표를 지나쳤다. `follow_mob`에서 `other`를 지정한 네 번은 0.8블록 안쪽 표본이 155, 125, 120, 160틱에 처음 잡혔다. 서로 다른 차선과 특정 속도·필터·관찰 시간의 비교다. 모든 몹과 지도에서의 우열이나 실패율로 읽지 않는다.

[제어기 실험](lab.js)은 `TB_LAB`을 확인하고 `/scriptevent trailbell:lab wall`처럼 표의 이름을 하나씩 실행한다. 새 월드에서 같은 일곱 조건을 반복했다. 두 번 모두 같은 제어기와 일반판 엔티티를 사용했다. 두 번째 진단판은 별도 `brake` 대조에 등록 확인과 오류 처리를 추가했다.

| 조건 | 처음 / 재실행 완료 틱 | 결과 |
| --- | --- | --- |
| `line` | 112 / 117 | (3.5, 8.5)에서 (14.5, 8.5)로 이동했다. 두 수치는 x와 z다. |
| `wall` | 134 / 137 | 폭 5, 높이 3인 벽 옆을 돌아 최종 (13.888, 8.627)에 멈췄다. |
| `turn` | 213 / 143 | 89 / 52틱에 (5.5, 15.5)로 바꿨고 새 목표에 도착했다. |
| `cancel` | 204 / 189 | 정지 후 60틱 동안 총 0.230블록 더 움직였다. 다시 지정한 (3.5, 3.5)에 도착했다. |
| `cross` | 155 / 138 | 두 마리가 상대 색 출발점으로 이동해 모두 도착했다. |
| `ring` | 258 / 261 | 빈 목표 칸을 3단 벽으로 둘러싸자 x=10.964에서 `stalled`로 끝났다. |
| `deny` | 206 / 170 | 벽 속으로의 변경은 `blocked`로 거절했고 직전 유효한 목표에 도착했다. |

완료 틱은 첫 깃발 이후 모든 작업이 끝난 시점이다. 취소 사례는 재지시 후 완료까지 포함한다. 위치는 종료 16틱 뒤까지 확인했다. 매 틱 검사에서 최대 변위는 0.104블록이었고 ID 변경과 벽 안으로 중심이 들어간 표본은 없었다. 깃발은 모두 정리됐다.

별도 `brake` 대조에서는 `abort_navigation_on_stop`을 생략한 유형만 등록됐다. `true`나 `false`를 적은 두 유형은 소환할 수 없었다. 처음에는 소환 오류로 중단됐고 재실행에서는 등록된 유형의 깃발만 제거했다. 이후 80틱 동안 위치 변화는 0.230블록이었다. [코드 판독과 등록 실패](../../../native-notes/addon-runtime/trailbell.md)와 [실측 로그](../results/trailbell.json)를 함께 확인한다.
