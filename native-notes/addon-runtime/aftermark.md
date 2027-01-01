# 투사체 이벤트를 보낸 개체와 예약 명령의 위치

Windows 정식판 1.26.71.1 x86-64. 기본 주소 `140000000`, 아래 VA와 오프셋은 16진수다. 실행 파일 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다. PE 예외 디렉터리에서 함수 경계를 확인한 뒤 Capstone으로 읽었다. [재현](../../trials/addon-runtime/README.md#aftermark) · [측정 기록](../../trials/addon-runtime/results/aftermark.json)

## 충돌 응답을 읽는 경로

- `1488A2398`에서 `15049E600`의 자료를 읽는다. 첫 포인터 `150831233`이 `definition_event`를 가리킨다. `1488A23AD`에서 판독 함수 `14424D750`을 가져와 같은 항목에 등록한다.
- `14424D781`에서 임시 객체의 테이블을 `15049E050`으로 둔다. `14424D78F`에서 `[rbp-28]`부터 16바이트를 0으로 채운 뒤 `14424D7B6`, `14424D7EA`, `14424D81E`, `14424D852`에서 각각 `affect_shooter`, `affect_projectile`, `affect_target`, `affect_splash_area`를 찾는다. 출력 바이트는 객체 기준 +8, +9, +A, +B다. `14424D914`의 `event_trigger`는 별도 경로로 `144037D30`과 `144063AC0`을 거친다.
- `1488909EF`는 같은 키 자료에 `15061BFB0`을 연결한다. 이 테이블의 +10이 가리키는 `14889FAB0`에서 `14889FAFF`가 `15061BFE0`을 참조한다. 두 번째 테이블의 +8, +10, +18은 `14424D590`, `14424DBF0`, `14424DE70`이다. 첫 함수는 위 네 바이트를 복사한다. 둘째 함수의 `14424DC40`과 `14424DC71`은 +9와 +A를 읽고 각 키를 참조한다.
- 마지막 함수에서 `14424DF1A`는 +38의 주소를 준비하고 `14424DF26`이 `144062A40`을 호출한다. 반환값이 0이면 `14424DF2D`가 `14424DF43`으로 건너뛴다. 통과하면 `14424DF2F`부터 +10의 주소와 엔티티 인수를 사용해 `141E87150`을 호출한다. 이 분기만으로 수신자나 명령 실행 여부를 알 수는 없다.

## 예약 명령과 파일 형식

`1442A86EC`의 `1442D4EC0`과 `1442A86FD`의 `queue_command`는 `1442A870A`에서 함께 등록된다. 반환 객체가 참조하는 `15049EEA0`의 +18은 `14B6BDAB0`을 가리킨다. 여기서 `command`와 `target`을 각각 `14B6BE06E`, `14B6BFCB2`에서 처리한다. 이 경로와 위 이벤트 처리 경로는 구별된다. 실제 실행 시점은 [예약 명령 설명](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/eventactions/queue_command?view=minecraft-bedrock-stable)과 게임 기록을 대조했다.

구형 `on_hit.impact_damage`를 다루는 `1440F4C50`은 `1440F4DFA`에서 `semi_random_diff_damage`를 참조한다. `1440F4E81`에는 `difficulty_randomization` 참조가 따로 있다. 별도 스키마에서 `14C7EC594`의 `ProjectileAnchor` 아래 `14C7EC5E3`, `14C7EC903`, `14C7ECC0C`에 `origin`, `eye_height`, `middle`이 있다. [피해 범위 형식](ricofmt.md)도 확인했다. 초기 네 월드의 로드 실패는 측정 표에서 분리했다. 각 수정 뒤 다음 오류가 드러난 순서다.

## 게임에서 확인한 순서와 좌표

[시험 코드](../../trials/addon-runtime/aftermark-lab.js)는 한 번에 한 발만 만든다. `event`는 `dataDrivenEntityTrigger` 통지, `queued`는 그 이벤트에서 예약한 두 번째 명령 `scriptevent`의 도착이다. 첫 번째 예약 명령은 바닥의 Z 4를 에메랄드로 바꾼다. 같은 틱에 콜백이 전달된 순서로 엔진 내부 실행 순서를 추정하지 않았다.

- 1번은 6·7·8틱에 각각 `hit`, `event`, `queued`가 있다. 15번은 `destroy_on_hit`만 켰고, 6틱에 `aw:impact`, 명중, 피해, 제거가 기록됐다. 명중 통지의 `projectile.isValid`는 이미 거짓이고 `queued`와 에메랄드가 모두 없다. 16번 돌벽은 에메랄드와 `queued`가 모두 있다. [화면 59~62](../../static/img/design/addon-runtime/aftermark/pair.png)도 같은 차이를 보였다.
- 25·27번과 49·51번에서 표적에도 `aw:impact`를 정의했다. `event_trigger.target`을 `self`로 고정한 채 `affect_target`과 `affect_projectile`을 바꿨지만, `event` 수신자는 모두 탄이었고 예약 명령의 표식도 `shot`이었다. [공식 필드 설명](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_projectile?view=minecraft-bedrock-stable)의 수신자 구분에 기대어 이 구성에서 표적이 동작을 실행한다고 가정할 수 없다. 다른 `event_trigger.target` 값은 측정하지 않았다.
- 39번은 속도 8로 Z 5.5에서 출발했다. 명중 Z 1과 탄에 예약한 명령의 발신 위치 Z −2.5가 갈렸다. 40번은 돌에 박혀 둘 다 Z 1이다. [63~66번](../../static/img/design/addon-runtime/aftermark/map.png)은 같은 조건의 예약 명령에 `setblock ~ 63 ~ lime_concrete`를 더했다. 연두색 블록은 표적 두 개에서 Z −3, 돌 두 개에서 Z 1에 놓였다. 별도 다이아몬드 블록은 명중 좌표의 Z를 쓰고 겹치지 않게 X를 한 칸 옆으로 뒀다. 마지막에 제거를 예약한 65·66번에서도 동일했다.
- 6·20번은 일반 커스텀 탄이 돌 앞 Z 1.25에서 멈췄지만 블록 명중 통지가 없었다. 13틱 동안의 기록이다. 이번 입력은 속도 0.45~8과 피해 설정값 3에 한정했고 번개를 소환하지 않았다. 원문의 큰 충격량이나 타인의 팩에서 발생한 현상의 원인을 확정하지 않는다.
