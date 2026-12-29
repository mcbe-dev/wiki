# 고체 승객과 본체의 미끄러짐

[빌드와 주소 표기](README.md) · [좌석 위치 선행 판독](../rider-link/findings.md) · [재현](../../trials/addon-runtime/README.md#fender) · [1,464행 좌표](../../trials/addon-runtime/results/fender.json)

Windows 정식판 1.26.71.1 x86-64 PE를 읽기 전용으로 확인했다. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA CLI 6.7.0의 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`과 같은 빌드다. PE 예외 디렉터리로 함수 범위를 찾고 Capstone으로 문자열 참조, 등록 테이블, 호출 표적을 대조했다. 아래 VA와 오프셋은 16진수다.

## 어떤 설정을 바꾸는가

- `147C4A560`의 `147C4AF50`은 `minecraft:pushable_by_entity`, `147C4B428`은 `minecraft:is_collidable`, `147C4B6A8`은 `minecraft:push_through`, `147C4BD10`은 `minecraft:collision_box`, `147C4C418`은 `minecraft:physics`를 가리킨다. `14FAF60D0`에서 `has_gravity`, `has_collision`, `push_towards_closest_space`를 읽는 문자열 참조는 각각 `14FAF61E8`, `14FAF633C`, `14FAF648A`다. [물리 설정](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_physics?view=minecraft-bedrock-stable)과 [다른 몹에 대한 고체 판정](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_is_collidable?view=minecraft-bedrock-stable)의 적용 방향을 구분해야 한다.
- `148B50A30` 함수의 `148B54076`에서 `minecraft:is_collidable`을 준비하고 `148B540C9`에서 테이블 `150629910`을 참조한다. 테이블 +60의 `148B82BD0`은 `148904470`으로 이어진다. `1489045AA–1489045B2`는 번호 79와 값 1을 넘겨 `143152750`을 부르고 `147D55680`으로 분기한다. 다른 분기 `1489045C6`에는 몹에만 적용할 수 있다는 진단이 있다. 테이블 +68의 `148B82BE0`은 같은 번호 79와 값 0으로 두 함수를 거친다. 이 번호를 스크립트 API의 공개 플래그로 사용하지 않는다.

## 충돌 처리에서 보이는 정보

- `14773F830`의 `14773F900`은 `CollidableMobNotifierSystem`, `14773FA79`는 `147757450`을 참조한다. 후자의 `1477575B1`, `14775779E`, `1477578AC`에는 각각 `CollidableMobFlagComponent`, `AABBShapeComponent`, `CollidableMobNearFlagComponent`가 있다. `1433D4BA1–1433D4BA8`에서는 첫 플래그에 `A492DB71`, `1433D48D1–1433D48D8`에서는 근접 플래그에 `36572A4B`가 붙는다. 두 이름을 같은 상태로 취급하지 않았다.
- `147FCCC59`가 `MoveCollisionSystem`을 참조하고 `147FCCC7C`가 `14C342D20`을 부른다. 여기서 `14C342E10`이 가리키는 `14C375D50`의 참조 목록에는 `CollidableMobFlagComponent`, `AABBShapeComponent`, `PassengerRenderingRidingOffsetComponent`, `CollidableMobNearFlagComponent`, `MoveRequestComponent`가 있다. 해당 VA는 순서대로 `14C37616D`, `14C37627B`, `14C376956`, `14C376AE9`, `14C376BF5`다.
- `147FCD60F–147FCD632`는 `FinalizeMoveSystem`과 `145123340`, `14512356E`는 `145123B60`으로 이어진다. `145123BDD`에는 `AABBShapeComponent`, `145123F31`과 `145123FB8`에는 수평·수직 충돌 플래그, `14512403F`에는 근접 플래그가 보인다. 등록 정보로 확인되는 범위는 이 참조 관계까지다. 특정 승객을 본체가 후보에서 제외하는 분기, 번호 79에서 각 플래그로 이어지는 구현, 겹침을 해소하는 이동량 공식은 확정하지 않았다.

## 위치로 확인한 범위

실험은 같은 빌드의 로컬 생존 평지에서 진행했다. `suite` 436행과 `sweep` 1,028행은 서로 다른 월드여서 각 틱 번호는 해당 배열 안에서만 비교한다. 자동 배치 30건과 45건마다 60틱까지 읽었다. `suite`에는 마지막 yaw 열이 없다. 이후 직접 전진, 회전과 단발 충격 시험도 각 배열에 포함했다. 정의와 시험 절차는 [생성기](../../trials/addon-runtime/fender.mjs)와 [기록기](../../trials/addon-runtime/fender-lab.js)에 있다.

1. 폭 1.2 두 상자가 0.01 겹칠 때 좌석을 본체 오른쪽에 놓으면 60틱 뒤 X 0.5 → −0.09, 왼쪽에 놓으면 0.5 → 1.09였다. 실제로 탑승시킨 수가 0명이면 0.5 그대로고 한 명부터 밀렸다. 기둥의 `has_collision`과 `has_gravity`를 모두 꺼도 240틱에 X −1.89, 속도 −0.01이었다. 기둥의 `is_collidable`을 빼면 이 이동은 사라졌다. 본체에 `push_through` 1이나 [`pushable_by_entity`](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_pushable_by_entity?view=minecraft-bedrock-stable) 프리셋 `none`만 더해도 이동했다.
2. 겹침 0.002, 0.005, 0.01, 0.02, 0.05에서는 60틱에도 X 속도가 각각 −0.002, −0.005, −0.01, −0.02, −0.05였다. 0.10에서는 2틱에 X 0.4, 4틱에 0.3과 속도 0이었다. 0.60도 60틱에 속도 0이었다. 0.75에서는 처음부터 X 변화가 보이지 않았다. 깊은 겹침을 안전한 해결책으로 쓰거나 이 중간의 정확한 경계를 가정하지 않는다.
3. 회전 전에 간격 1.21로 분리하면 정지했지만 45도에서는 축별 중심 차이가 0.8556이었다. `turn 45` 직후가 아닌 46틱과 209틱에 본체 X −0.1888, Z 0.5가 같았다. 이때 [화면](../../static/img/design/addon-runtime/fender/angle-difference.png)과 좌석의 실제 각도가 달랐다. 좌석 거리 1.76인 `brace`는 45도에서 두 축 간격이 각각 1.24451이고, 0·15·30·45·90도에서 정지했다. 이후 `turn 45`와 별개로 Z 방향 0.15 충격을 한 번 주자 33틱과 189틱에 X 0.5, Z 0.8304로 같았다. 움직일 수 있는 본체였다.
4. 생존 플레이어를 Z −3.5에 세우고 같은 X에서 +Z로 걸었다. 폭 1.2 탑승 기둥과 독립 기둥은 모두 중심 Z 0.5 앞의 −0.4에서 막았다. 45도 `brace` 오른쪽 기둥은 중심 Z 1.74451 앞의 0.84451에서 막았다. 폭 1, 높이 2의 독립 기둥은 `is_collidable`만 추가하면 통과에서 정지로 바뀌었다. `push_through` 1을 추가한 양측 대조에서도 같았다. 접근자 제동과 본체 이동을 별도 기록했다.
5. 비교용 두 실행 로그에는 오류가 없었다. 스크립트 없는 최종 축약 팩의 두 내부 파일 묶음을 다른 시험 월드에서 활성화했다. 이 마지막 실행은 새 콘텐츠 로그가 생성되지 않아 스크린샷으로만 확인했다. [본체 소환](../../static/img/design/addon-runtime/fender/demo.png)으로 두 기둥이 올라왔고 [정면에서 막혔다](../../static/img/design/addon-runtime/fender/demo-walk.png). 이미 놓인 본체를 `/tp`로 돌리면 [표시와 막히는 위치가 어긋났다](../../static/img/design/addon-runtime/fender/demo-turned.png). [처음부터 대각선 소환](../../static/img/design/addon-runtime/fender/demo-diagonal.png)한 경우에는 해당 방향으로 보였다. 원격 월드, 이동 중인 발판 위 보행, 다른 종류의 몹과 모든 회전 각도를 검증한 결과는 아니다.
