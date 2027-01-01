# Finial · 장식 엔티티의 회전 키와 4방향 반올림

대상은 Windows 정식판 1.26.71.1 x64의 로컬 PE다. SHA-256은 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`다. Capstone으로 파일의 RIP 상대 참조, 예외 함수 범위, 상수, 인수와 필드 쓰기를 읽었다. 주소는 해당 빌드의 VA다.

## 1.21.100 이전 키 변환

공식 문서에는 [rotation_axis_aligned](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_rotation_axis_aligned?view=minecraft-bedrock-stable)와 [body_rotation_axis_aligned](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_body_rotation_axis_aligned?view=minecraft-bedrock-stable)가 각각 나온다. 이 PE의 엔티티 정의 처리 경로에서 둘을 구분했다.

1. `14407AC42`가 `1504924D8`의 16비트 세 수 `1, 21, 100`을 RDX로 가져오고 `14407AC49`가 입력 버전 포인터를 RCX에 넣는다. `14407AC50`이 `14177C560`을 호출한다. 이 함수는 `+0`, `+2`, `+4`의 값을 비교하고 `14177C5D0`과 `14177C5DB–14177C5E4`에서 작은 쪽을 구분한다. `14407AC57`의 분기는 결과가 0일 때 아래 변환을 건너뛴다.
2. `14407ACA7–14407ACBC`는 `150924B37`의 `minecraft:rotation_axis_aligned` 문자열을 만든다. `14407AD0E–14407AD2A`는 `150924B12`의 `minecraft:body_rotation_axis_aligned`를 만든다. `14407AD2E–14407AD43`에서 긴 이름을 RDX, 짧은 이름을 R8로 `1440F0750`에 넘긴다.
3. `1440F0777–1440F07AD`가 `minecraft:entity`의 `components`와 `component_groups`를 각각 조회한다. `1440F07C1–1440F0802`는 긴 이름이 있는지 먼저 검사하고 그 값을 짧은 이름으로 복사한 다음 원래 항목을 지운다. 그룹 내부에도 `1440F0885–1440F08C6`에서 같은 순서로 처리한다. 별도 목록 구성 함수에서 `147C4B6F8`과 `147C4B71B`가 전달하는 키는 짧은 이름이다.

진단판에서 같은 구성의 [유형 정의](../../trials/addon-runtime/finial/build.mjs)를 넣고 `EntityTypes.get`으로 등록 여부를 비교했다. 긴 이름은 엔티티 형식 1.21.90과 1.21.99에서 등록됐고 1.21.100, 1.21.110, 1.26.70에서는 등록되지 않았다. 짧은 이름은 시험한 다섯 형식 모두 등록됐다. 1.21.99는 경계 검사용 파일 형식이다. 게임은 모든 조건에서 1.26.71.1이었다. 이 실험은 루트 컴포넌트를 썼으며 그룹 내 키 변환과 두 키가 함께 있을 때의 우선순위는 게임에서 따로 확인하지 않았다.

## 90도 단위로 계산하는 코드

`14404328A–14404329E`는 구조체의 두 번째 실수를 읽어 음수 여부를 정한다. `1440432A4`가 `1502AA320`의 90.0으로 나누고 `1440432AC–1440432C4`는 `1502AA328`의 표에서 0.5 또는 -0.5를 골라 0 입력을 제외하고 더한 뒤 0 쪽으로 정수 변환한다. `1440432C8–1440432D8`에서 4로 나눈 나머지에 90을 곱한다. `1440432E2–1440432E8`은 첫 실수에 0을 쓰고 다음 실수에 계산값을 쓴다. `14404477A–1440447BE`에서도 이 산술이 반복된다.

±45도에서 절댓값이 커지는 방향으로 반올림하는 동작은 [진단 스크립트](../../trials/addon-runtime/finial/survey.js)의 `setRotation` 후 30틱 실측과 맞는다. ±135도 양쪽을 `getRotation().y`로 읽으면 -180이었다. 이 두 네이티브 계산 지점이 해당 커스텀 엔티티의 실제 호출 경로인지, +180이 -180으로 정규화되는 지점은 어디인지 확인하지 못했다. 배치 각도는 [일반판](../../trials/addon-runtime/finial/snap.js)의 독립적인 계산이다.

## 방향 값과 몸체 표시

[몸체 회전 차단](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_body_rotation_blocked?view=minecraft-bedrock-stable)을 추가해도 `getRotation()`이 보고한 방향은 바뀌었다. [원본 화면을 읽는 측정기](../../trials/addon-runtime/finial/measure.mjs)는 같은 카메라에서 빨간 부리의 픽셀 중심을 구한다. 차단을 넣은 왼쪽 두 개는 방향 변경 직후에도 같은 위치에 부리가 있었고 저장 후 다시 열면 새 방향으로 바뀌었다. 차단을 생략한 오른쪽 두 개는 방향 변경 전에만 달랐다. 화면 좌표로부터 실제 각도를 역산하지 않았다. [실측 기록](../../trials/addon-runtime/results/finial.json)에 설정값, 관측 시점과 화면 좌표를 구분했다.
