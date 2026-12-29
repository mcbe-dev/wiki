# 맞은 뒤 반격 목표를 다시 고르는 조건

Windows 정식판 1.26.71.1, x64, 이미지 기준 `0x140000000`. [공통 식별](graphics-switch.md)의 PE와 같은 SHA-256이다. REA 6.7.0 `inspect_pe_resources` 기록 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`은 대상 확인에만 사용했다. 아래 VA는 PE의 예외 디렉터리, RIP 상대 참조와 x64 명령을 Capstone으로 확인했다. [실험 절차](../../trials/addon-runtime/README.md#switchyard) · [회차별 기록](../../trials/addon-runtime/results/switchyard.json)

## 어떤 행동을 등록하는가

`14CA18D50`의 등록 절차 중 `14CA252DE`가 `14C71F080`을 호출한다. 이어서 `14CA25435`와 `14CA25440`의 두 16바이트 조각과 나머지 한 글자로 `minecraft:behavior.hurt_by_target`을 만든다. 바로 앞의 `follow_target_leader`나 다음 `wither_target_highest_damage`의 등록과 분리해서 봤다. `14CA25596`에서 가져오는 `14C752AA0`은 `14C752B55`, `14C752C64`를 통해 `14C752D40`까지 이어진다. `14C752D78`의 문자열은 `SharedTypes::v1_26_30::HurtByTargetGoalDefinition`이다. 내부 타입 이름에 든 버전은 시험한 게임이나 JSON 형식과 별개다.

## 재평가 옵션의 위치

`14C71F12C–14C71F26C`에서 `attack_owner`, `must_reach`, `must_see`, `within_radius`, `must_see_forget_duration`, `persist_time`, `entity_types`, `hurt_owner`를 차례로 확인했다. `14C71F216`은 `entity_types` 이름을 읽고 `14C71F233`에서 공통 처리기로 넘긴다. 이 구간에서 최신 공격자를 고르는 전용 키는 확인하지 못했다.

같은 등록 함수의 `14C71F094`에서 `14B49CB70`을 호출하고 `14B49CB7B`에서 `14B49CC20`으로 들어간다. 이쪽은 `14B49CDAE`에서 `filters`, `14B49DE2E`에서 `reevaluate_description`을 참조한다. 별도 처리 구간 `14F441AC0`에는 `filters`와 `max_height`, 속도 배율 및 시야 유지 시간 등이 함께 있다. `14F44228D`에서 대상 공간을 정하고 `14F4422B1–14F4422C7`에서 길이 22의 `reevaluate_description` 이름을 조립한다. `14F4422D6`에서 `r9d`를 0으로 설정해 `142801CA0`을 호출한다. 이 키를 두 상대 모두 계속 통과하는 필터에 넣었을 때와 직전 상대가 탈락하는 필터에 넣었을 때 결과가 달랐다.

## 조건과 실제 타격을 구분하기

자동 시험 9·10회차의 `again`은 처음 상대를 계속 공격했다. 13·14회차의 `mark`에서는 태그가 옮겨진 뒤 `on_target_escape`가 발생했고 이후 타격이 관측되지 않았다. 15~18회차의 별도 검색 목표는 태그가 붙은 상대를 실제로 때렸다. `on_target_acquired` 신호와 표식의 방향만으로는 공격 대상을 판정하지 않았다.

3·4회차는 피해 센서에서 같은 이벤트 안에 반격 그룹을 재적용했다. 피격 다음 틱에 다시 목표를 잡았고 첫 상대가 살아 있는 상태에서 새 상대로 타격이 바뀌었다. 53~56회차는 근접 행동을 나중에 추가한 대조다. 59틱과 60틱의 차이는 이 배치에서 측정한 결과다. 위 등록 코드에서 그 길이의 AI 타이머나 교체 알고리즘을 읽어 낸 것은 아니다.
