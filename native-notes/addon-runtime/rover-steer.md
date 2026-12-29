# 시선을 돌려도 직진하는 차량

[빌드와 주소 표기](README.md) · [기존 카트](../rider-link/findings.md) · [재현](../../trials/addon-runtime/README.md#rover-steer) · [조작 기록](../../trials/addon-runtime/results/rover-steer.json)

Windows 정식판 1.26.71.1 x86-64 PE를 읽기 전용으로 확인했다. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA CLI 6.7.0 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`과 같은 빌드다. PE 예외 디렉터리에서 함수 범위를 찾고 Capstone으로 문자열 참조와 등록 테이블을 대조했다. 아래 VA와 오프셋은 16진수다.

## 조종 컴포넌트와 이전 이름

- `147C4A560` 안에서 `147C4B108`은 `minecraft:body_rotation_always_follows_head`, `147C4B860`은 `minecraft:input_ground_controlled`, `147C4BFE0`은 `minecraft:free_camera_controlled`, `147C4C738`은 `minecraft:vertical_movement_action`을 각각 참조한다. 이 함수 안에서 이전 이름 `minecraft:input_air_controlled`의 같은 참조는 찾지 못했다.
- 이전 이름 `150925185`는 `14406F830` 안의 `14407B2C3`에서 읽힌다. `14407B2D1`에서 `1440F3600`을 인자로 준비해 `1440E0BA0`을 부른다. `1440F3622–1440F364D`는 `minecraft:vertical_movement_action`을 검사하고 한쪽 분기에서 해당 키에 값을 쓴다.
- `14407B38F`가 새 이름 `150925218`을 가져온 뒤 `14407B3F0–14407B410`이 이전 이름과 새 이름을 순서대로 RDX와 R8에 넘긴다. 호출 대상 `1440F0750`은 `minecraft:entity` 아래 `components`와 `component_groups`를 찾는다. `1440F07C7–1440F0802`에서 기존 키를 검사하고 그 값을 새 키 쪽에 넘긴 뒤 기존 키를 다시 처리한다. [1.21.111 변경 기록](https://www.minecraft.net/en-us/article/the-copper-age---minecraft--bedrock-edition-1-21-111-changelog)의 이름 변경과 이전 정의의 수직 이동 처리에 맞는다. 이 주소만으로 버전 경계나 실제 조종 계산을 판정하지 않았다.
- 게임에서 `1.26.70` 엔티티 정의에 이전 이름을 쓰면 스키마에 없는 컴포넌트로 거부됐다. 이 차량에는 주행 결과가 없다. 같은 클라이언트에서 해당 차량의 정의만 `1.21.100`으로 낮춘 별도 월드에서는 탑승과 주행이 모두 됐다. 평지에서 [새 이름](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_free_camera_controlled?view=minecraft-bedrock-stable)과 [이전 이름](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_input_air_controlled?view=minecraft-bedrock-stable) 양쪽 모두 W 주행 중 시선을 돌린 쪽으로 꺾였다. 비행·수직 조종은 측정하지 않았다.

## 입력 메서드에서 실제 주행까지

`148C8EAE0`의 `148C8F521`에서 `getMovementVector`를 읽고 `148C8F621`에서 `150638910` 테이블을 참조한다. 테이블 +8은 `148CE0F60`이다. 이 함수의 `148CE0F93`은 스택 값을 0과 비교한다. `148CE13FC`에는 같은 메서드 이름 참조가 있고, `148CE13EC–148CE13F0` 또는 `148CE18AB–148CE18BB`에서 얻은 포인터를 따라 `148CE18D0`이 +10의 8바이트를 읽어 `148CE190C`에서 결과 쪽으로 옮긴다. [공식 시그니처](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/inputinfo?view=minecraft-bedrock-stable)와 `@minecraft/server` 2.12.0은 인자 없는 `getMovementVector(): Vector2`다. 두 축의 의미와 부호는 아래 입력 실측으로 확인했다. 마우스에서 차량 회전을 정하는 엔진 내부 함수까지 연결한 결과는 아니다.

1. 선행 [카트 기록](../rider-link/findings.md)의 지상 조종은 플레이어와 차량이 함께 103.9도를 향했다. 이번에는 동일한 외형과 한 좌석을 쓰되, 기본 지상 조종, 새 카메라 조종, 이전 공중 조종, 모두 뺀 대조군, 대조군에 [직접 조향](../../trials/addon-runtime/rover-steer.js)을 더한 경우로 나눴다. 기본 조종 세 종류에만 `minecraft:movement` 0.18과 `minecraft:movement.basic`을 넣었다. 다섯 정의에 모두 `minecraft:body_rotation_always_follows_head`가 있고 `runtime_identifier`는 없다.
2. W를 누르고 시선을 돌린 뒤 플레이어 yaw 83.1469도에서 처음 세 차체가 각각 83.1469도였다. 조종을 뺀 대조군은 0도에 정지했다. 직접 조향 쪽은 W가 눌린 28126틱에 플레이어 83.1469도, 차체 0도, X 0.5, Z 2.6471이었다. 28188틱에 X는 0.5 그대로였고 Z는 5.3165였다. 이때까지 주행 카메라 변경이나 텔레포트가 없고 다음 명령이 측정 직후 촬영 카메라를 적용한다. 초기 시험 네 차량에서도 같은 각도 차이를 관찰했다. 이동 거리는 달랐다.
3. D만 누른 31023틱에 (−1, 0), A만 누른 31196틱에 (+1, 0), 후진한 31211틱에 (0, −1)이었다. W+D로 (+170도에서 출발) 입력을 (−0.7071, 0.7071)로 받았다. 약 2.83도씩 돌아 32197틱 178.4853도에서 다음 틱 −178.6863도로 이어졌다. D를 놓고 시선을 돌리자 최종 플레이어 86.8445도, 차체 −153.2304도였다. 이 차는 운전자의 yaw를 읽지 않는다.
4. 웅크려 하차한 31346틱과 `addRider`로 다시 태운 31459틱의 차체 각도는 모두 12도였다. 벽 시험에서는 중심 Z가 19.285에서 멈췄다. 벽의 경계 20에서 충돌 상자 반폭 0.715를 뺀 값과 일치한다. 모델 앞쪽은 중심에서 20/16블록까지 뻗어 있어 장식의 겹침까지 해결하지 않는다. 단일 벽 정면에서 본 결과다.
5. 시험 스크립트가 없는 두 팩의 파일을 그대로 별도 로컬 월드에서 활성화했다. 소환·맨손 우클릭·시선을 돌리며 전진·D로 방향 변경·재전진·웅크려 하차를 화면으로 확인했다. 이 월드에는 수치 로거가 없다. 최종 시험장과 축약 팩을 실행한 콘텐츠 로그에 오류가 없었다. 운영체제의 파일 가져오기, 경사, 물, 원격 탑승, 게임패드와 터치는 미측정이다.
