# 플레이어 행동 정의와 외형 정의를 읽는 두 경로

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#weave)

## 행동 정의와 동기화 속성

Windows `0x144065990`이 `0x1440659C7`에서 `actor_definitions`를 참조하고 `0x144066482`에서 `0x144067E70`을 호출한다. 이 함수에서 `0x1440685A6`에 `minecraft:entity`, `0x1440689A5`에 `description`, `0x144068BD6`에 `minecraft:player` 참조가 있다. 이벤트와 컴포넌트 묶음은 `0x144068EF7`과 `0x14406B0BB`에 보인다.

별도로 액터 속성 처리 `0x141E7A3A0`은 `0x141E7A92D`에서 `0x1442B0800`을 부른다. 이곳의 `0x1442B08AA`와 `0x1442B0947`이 각각 `type`과 `client_sync`를 읽으며 속성 수와 타입 오류 진단도 인접해 있다. [시험](../../trials/addon-runtime/results/weave.json)에서는 `getProperty`의 미정의 값을 `null`로 보관해 `false`와 구분했다.

## 외형 정의의 이름과 실행 목록

`0x1430C7DF4`와 `0x1431368CA`에서 호출하는 `0x1430AE220`은 `0x1430AEA1D`의 `minecraft:client_entity`와 `0x1430AEA5C`의 `minecraft:attachable`을 구분한다. `0x1430AEC6B`부터 지오메트리, `0x1430AEEE0` 텍스처, `0x1430AF20B` 재질, `0x1430AF944` 애니메이션, `0x1430AFC4B` 렌더 컨트롤러, `0x1430B01AA`와 `0x1430B02A7`에 `scripts`와 `animate`를 각각 참조한다.

`0x1430B6440`에도 같은 구조가 나타난다. `0x1430B6558–0x1430B65C9`에서 재질, 텍스처, 지오메트리, 애니메이션, 파티클, 소리 키는 공통 함수 `0x1430B6C50`에 넘긴다. `0x1430B65DF`의 `render_controllers`와 `0x1430B674D`의 `animate`는 별도 반복을 거친다. 따라서 정의의 별칭과 실행 조건을 각각 대조했다.

이 처리 경로는 두 팩의 어느 쪽이 이기는지를 보장하지 않는다. 순서에 따른 결과는 저장된 팩 배열과 인게임 표시를 함께 확인한 관찰이다. 서로 다른 형식 버전, 서브팩과 암호화된 마켓플레이스 팩에는 적용하지 않았다.
