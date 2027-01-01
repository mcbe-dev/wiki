# Trailbell · 표식을 따라가는 목표의 필터와 중지 조건

Windows 1.26.71.1 정식판 x64 PE의 SHA-256은 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`다. Capstone으로 PE 예외 표와 RIP 상대 참조, 호출 인수와 대상 필드 쓰기를 대조했다. 아래 VA는 이 파일에 한정한다. 이 실험의 관심사는 애드온 정의를 읽는 지점과 이동 중 목표를 잃는 조건이다.

## 추종 필터

`149790FFC`의 호출 대상 `14C7CAA10–14C7CAC21`은 `speed_multiplier`(`14C7CAAC1`), `stop_distance`(`14C7CAAE6`), `search_range`(`14C7CAB16`), `use_home_position_restriction`, `preferred_actor_type`과 `filters`(`14C7CABA6`)를 차례로 참조한다. 호출자 `149791152`가 읽는 문자열은 `150940F79`의 `minecraft:behavior.follow_mob`이다.

별도 입력 경로 `14451EBE0–144526A54`에서 `14451F248`이 `preferred_actor_type`을 읽는다. `14451F3AD`에서 `use_home_position_restriction`을 찾아 `14451F3CA`에서 +0x88에 쓴다. `14451F3D3`과 `14451F3ED`는 `filters`의 존재와 값을 조회하고 `14451F3E3`에서 잡은 +0x90을 `14451F44D`에서 `1440A4660`으로 전달한다. 직후의 다른 행동 필드를 이 목표에 함께 귀속하지 않았다.

[리더 추종](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_follow_target_leader?view=minecraft-bedrock-stable)의 입력은 다르다. `144523649–144523661`이 `follow_distance`를 +0x80C에 쓰고 `14452366C–144523682`가 `always_look_for_leader`를 +0x810에 쓴다. `14452368B`와 `1445236A9`는 `leader_filters`를 조회한다. `14452369F`에서 잡은 +0x818을 `144523709`에서 같은 필터 처리 함수에 전달한다. `144523728–144523741`에서 `search_cooldown`의 기본값은 0x14다.

두 목표가 각각 필터를 받는다는 것은 코드로 확인했다. `subject: other`를 써야 시험 표식을 따라간다는 결론은 [평지와 벽의 여섯 경로 비교](../../trials/addon-runtime/results/trailbell.json)에 근거한다. 입력 함수에서 길찾기 알고리즘이나 우회 성공률을 추론하지 않았다.

## 멈추는 조건

[공개 추종 동작 문서](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitygoals/minecraftbehavior_follow_mob?view=minecraft-bedrock-stable)의 속성 목록과 달리 같은 등록 함수 `14C7CABD6`에서 `15088B805`의 `abort_navigation_on_stop`도 가리킨다. `14C7CABF6`은 길이 0x18인 이 키와 함께 `14C811190`을 호출한다.

`14407C9C5`는 `minecraft:behavior.follow_mob` 문자열을 복사하고 `14407C9D3`은 `144102110`을 R8에 넣는다. `14407C9E8`이 두 인수를 `1440E0BA0`에 전달한다. 콜백 `144102110–144102171`은 `144102126`에서 해당 키를 검색한다. 이미 있으면 `144102134`에서 종료로 분기한다. 없으면 `14410213A`에서 EDX를 0으로 두고 `1400015F0`을 거쳐 `144102142`와 `14410215C`에서 값을 추가한다. [외부 포맷 구현](https://bedrock-crustaceans.org/bedrock-rs/bedrock_addon/families/entity_server/goal/struct.FollowMob.html)에서도 이 보정 키를 다룬다. 어떤 버전 범위에 보정이 적용되는지, 현재 목표 종료 시 이 값이 실제로 쓰이는지는 이 등록과 보정 코드만으로 판정할 수 없다.

## 포맷 1.26.70의 대조

[진단용 정의](../../trials/addon-runtime/trailbell/build.mjs)에서 별개의 ID와 같은 구조의 추종 목표 세 개를 만들었다. 각 목표가 자기 표식만 볼 수 있도록 패밀리 이름도 함께 바꿨다. 한쪽은 이 키를 생략하고 두 쪽은 각각 `true`와 `false`를 넣었다. 실험 기능을 끈 Windows 로컬 평지에서 `true` 예제를 소환하려던 첫 시도는 엔티티 유형 오류로 끝났다. `/summon`도 생략한 유형만 받아들였다.

다른 새 월드에서 [진단 스크립트](../../trials/addon-runtime/trailbell/lab.js)가 `EntityTypes.get`으로 세 유형을 먼저 확인했다. 두 차례 모두 생략한 유형만 등록됐다. 관련 콘텐츠 오류 행은 수집되지 않았다. 명시한 두 값의 실행 효과, 등록이 누락된 정확한 원인과 다른 포맷에서의 동작은 판정하지 않았다.

등록된 유형은 목표를 따라 x=6.075까지 걸었을 때 표식만 제거했다. 10틱 뒤 6.304, 40틱과 80틱 뒤 6.305였다. 일반판과 동일한 제어기로 표식 제거, 이동 그룹 해제와 속도 0 전환을 함께 한 별도 실험에서도 60틱 후 이동량은 0.230블록이었다. 두 관측은 평지에서 이미 움직이던 개체를 대상으로 했다. 정지에 필요한 최소 조건이나 모든 이동 상태의 감속을 뒷받침하지 않는다. [원시 기록](../../trials/addon-runtime/results/trailbell.json)의 `brake`와 `lab.cancel`, `repeat.cancel`을 참조한다.

## 애드온에 쓴 경계

안정판 `@minecraft/server` 2.12.0의 `index.d.ts`에서 `Entity`, `EntityNavigationComponent`와 `EntityNavigationWalkComponent`를 함께 확인했다. [내비게이션 설정](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entitynavigationcomponent?view=minecraft-bedrock-stable)에는 좌표로 걷기를 지시하는 목적지 쓰기 메서드가 없다. [일반판](../../trials/addon-runtime/trailbell/guide.js)은 좌표에 표식 엔티티를 만들고 [패밀리 필터](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/filters/is_family?view=minecraft-bedrock-stable)를 적용한 추종 목표를 켠다. 이동 중인 개체에 좌표를 쓰거나 충격을 가하지 않는다.

서바이벌 플레이 중 첫 깃발 생성에서 제거 사이에 길잡이의 `MoveActorDelta`가 127개였다. 전부 지상 상태이며 `ForceMove`가 꺼져 있었다. 같은 구간에 해당 길잡이의 `MoveActorAbsolute`는 없었다. 패킷만으로 내부 경로를 복원할 수는 없다. 별도 진단에서 매 틱 ID와 변위를 검사하고 5틱 간격 좌표로 우회 여부를 대조했다.
