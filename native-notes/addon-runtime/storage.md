# Windows 1.26.71.1 동적 속성의 소유자와 UUID

2026-12-28. 정식판 Minecraft.Windows.exe SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`, PE image base `0x140000000`. 주소는 모두 VA다. Python struct, mmap, NumPy와 Capstone 5.0.7로 .pdata 범위, RIP 상대 참조, 직접 호출 및 등록 테이블을 확인했다. PE를 정적으로 읽은 결과이며 게임 실행, 데이터 복구 여부, 구버전에서 만들어진 월드의 이관이나 원격 서버 실측은 포함하지 않는다. 주소 이름은 역할을 보고 붙였다. REA Evidence ID를 발급한 기록이 아니다.

## 두 UUID가 API 호출에 도달하는 경로

- `0x142D8CC5A–0x142D8CCF0`가 팩 +0x150의 16바이트를 UUID 문자열로 만들어 uuid 필드를 채운다. `0x142D8CF54–0x142D8CF6B`가 담는 키는 header다. `0x142D8D285–0x142D8D357`, `0x142D8D484–0x142D8D49C`가 pack+0x1E0에서 순회하는 원소 +0x38은 modules[].uuid다.
- `0x142BE69F0–0x142BE6A20`에서 두 위치를 꺼낸다. `0x142BE6A54–0x142BE6A79`에서 0x90 간격으로 모듈 종류를 고른다. `0x142BE6AC5–0x142BE6AD0`과 `0x142BE9247–0x142BE9251`은 모듈 UUID를 플러그인 레코드 +0x40으로, `0x142BE9533–0x142BE953D`는 헤더 UUID를 +0xC0으로 옮긴다. `0x142BE6EED–0x142BE7058`에서 중복 모듈 UUID 진단에 쓰는 비교도 +0x40과 +0x48이다.
- `0x142BF0387–0x142BF0391`에서 플러그인을 전달받은 `0x142BECCC0`이 +0xC0을 문자열화한다(`0x142BECDEE–0x142BECE7C`). `0x142BECFD4–0x142BECFDF` 및 `0x149AC188C–0x149AC1899`에서 이 문자열을 ContextConfig +0x20으로 옮긴다.
- `0x142BECE82–0x142BECE94`에서 플러그인 +0x20을 복사할 때 `0x142651AAC–0x142651AB0`가 그 구조의 +0x20에 있는 모듈 UUID도 복사한다. `0x142BECFDB–0x142BECFDF`와 `0x149AC18E2–0x149AC18E7`를 거쳐 ContextConfig +0x60에 16바이트로 들어간다. `0x149AC1940–0x149AC19BF`가 이를 +0xA0에 UUID 문자열로 쓴다.
- 실행 파일 내 entt 이름의 32비트 FNV-1a와 해당 비교 상수를 대조했다. Scripting::ContextConfig `0x807E99E7`, ScriptModuleMinecraft::ScriptWorld `0x44469B22`, ScriptModuleMinecraft::ScriptItemStack `0xFECA5DC7`, ScriptModuleMinecraft::ScriptContainerSlot `0xDD389049`다. `0x14C6B707F–0x14C6B70A9`와 `0x14C6E112F–0x14C6E1152`에 ContextConfig 타입 표기와 객체 +0x90 전달이 함께 보인다.

## API별 대조

메서드 이름과 등록부, vtable 둘째 항목 또는 콜백, 해당 분기를 대조했다. 같은 이름이 여럿 등록된 경우 아래는 추적한 경로만 가리킨다.

| API | 등록 또는 콜백 | 판독 근거 |
| --- | --- | --- |
| World.getDynamicProperty | `0x14BBC7A1A`의 xmm7을 `0x14BBD0819`에서 사용, `0x14BBD0958` → [0x1506F7B20+8] → `0x14BC1B9C0` | `0x14BC1BCB8`에서 월드 저장소를 얻고 `0x14BC1BCC1–0x14BC1BCE4`에서 이관 검사 후 헤더, 개별 ID를 `0x1453ACF50`로 보낸다. `0x1453AD08B`와 `0x1453AD1CB`가 바깥 키, 안쪽 ID 대조다. |
| World.setDynamicProperty | `0x14BBD0329` → [0x1506F7AD0+8] → `0x14BC1B190` → `0x14BC1B5D8` → `0x14BBE1C90` | `0x14BBE1CF3`에서 이관 검사 후 `0x14BBE1F01`에서 단건 삭제 또는 `0x14BBE1F14`에서 쓰기. |
| World.getDynamicPropertyIds | `0x14BBD0DA2`, `0x14BBD0ED6` → [0x1506F7B70+8] → `0x14BC1C1A0` | `0x14BC1C3D3–0x14BC1C3F7`에서 이관 검사 후 헤더를 `0x1453AD240`로 보낸다. |
| World.clearDynamicProperties | `0x14BBD1804`, `0x14BBD193E` → [0x1506F7C10+8] → `0x14BC1CBA0` | `0x14BC1CE19–0x14BC1CE42`에서 이관 검사 후 헤더로 `0x1453AD430`을 부른다. |
| Entity.get / set | `0x14BF90095` → `0x14BFC56C0`, `0x14BF8FA44` → `0x14BFC5360` | `0x14BFC56E6`에서 엔티티 저장소를 얻은 뒤 `0x14BFC5702`, `0x14BFC5710`에서 월드와 같은 함수로 읽는다. 쓰기 쪽은 `0x14BFC53BF`, `0x14BFC55CD`, `0x14BFC55E0`이다. |
| Entity.getDynamicPropertyIds / clearDynamicProperties | `0x14BF90638` → `0x14BFC5A00`, `0x14BF910DC` → `0x14BFC5BF0` | `0x14BFC5A28–0x14BFC5A4B` 및 `0x14BFC5BF0–0x14BFC5C2E`도 이관 검사 후 헤더로 목록과 삭제를 처리한다. |
| ItemStack.getDynamicProperty | `0x14B6F09B3`, `0x14B6F0AF9` → [0x1506E7AF0+8] → `0x14B75E2B0` | `0x14B75E612–0x14B75E623`이 +0xA0 전달 → `0x143263D10` → `0x143263E0A` → `0x14326C7B0`. `0x14326C820`, `0x14326C84B`, `0x14326C87F`에서 DynamicProperties, 모듈 UUID, 개별 ID 순으로 조회한다. `0x1408CCC31`에서 전역 문자열 `0x153980668`을 초기화한다. |
| ItemStack.setDynamicProperty | `0x14B6F0380`, `0x14B6F04BE` → [0x1506E7A80+8] → `0x14B75D0B0` → `0x14B75D4F8` → `0x14B6FE230` | `0x14B6FE434–0x14B6FE4B9`에서 +0x60의 16바이트를 다시 포맷해 `0x143263A50` → `0x14326D3B0`으로 쓴다. 값 생략 쪽은 `0x14B6FE362–0x14B6FE3E6` → `0x14326DF90`이다. |
| ItemStack.getDynamicPropertyIds | `0x14B6F0F42`, `0x14B6F107D` → [0x1506E7B40+8] → `0x14B75EA60` | `0x14B75ECD7`에서 소유 저장소를 가져온 뒤 `0x14B75ECE6–0x14B75ECF4`에서 +0xA0을 직접 `0x1453AD240`로 보낸다. |
| ItemStack.clearDynamicProperties | `0x14B6F19B0`, `0x14B6F1AF5` → [0x1506E7BE0+8] → `0x14B75F520` | `0x14B75F78E–0x14B75F79B`에서 +0xA0을 `0x14326D280`로 보낸다. `0x14326D2DF`, `0x14326D30C`에서 모듈 하위 항목 삭제 후 비면 `0x14326D311–0x14326D36D`에서 상위 태그도 정리한다. |
| ContainerSlot.getDynamicPropertyIds | `0x148CA270E`, `0x148CA2857` → [0x1506394E0+8] → `0x148D1F430` | `0x148D1F6E9–0x148D1F6FD`에서 +0xA0을 `0x143263EE0`에 전달하고 `0x143263F72`에서 `0x1453AD240`을 부른다. |

## 공통 함수의 적용 범위

- `0x1453AD259–0x1453AD38A`가 R8에서 받은 바깥 문자열을 조회, 대조한다. `0x1453AD3C5–0x1453AD3E6`가 일치한 항목 +0x40의 내부 ID를 순회한다. 같은 공통 함수에 전달하는 바깥 키가 다르다.
- `0x1453AD430`은 일치한 항목의 내부 컬렉션과 바이트 수만 비운다. +0x48=0은 `0x1453AD61C`, +0x30=0은 `0x1453AD69C`다. 월드와 개별 엔티티는 저장소를 가져오는 경로가 다르다.
- `0x1453AE0D0`에서 모듈 UUID 키가 없다면 이관을 건너뛴다. 있으면 `0x1453AE230–0x1453AE25E`에서 헤더 노드를 얻고 +0x30을 복사하며 +0x38 맵을 옮긴다. `0x1453C1FA0–0x1453C2120`는 대상 컬렉션을 정리하고 원본과 교환한다. `0x1453AE384–0x1453AE39D`는 이전 노드를 분리한다. 구버전 호환이라는 목적은 추론이다. 해당 키가 있는 과거 저장본, 키 충돌, 물리적인 삭제와 복구를 이 정적 결과만으로 판정할 수 없다.
