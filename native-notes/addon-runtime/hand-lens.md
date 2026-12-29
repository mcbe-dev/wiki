# 손에 든 아이템의 ID, 태그와 컴포넌트

2026-12-29 Windows 정식판 1.26.71.1. [공통 파일 식별](README.md)과 같은 SHA-256이다. REA 6.7.0의 PE 리소스 기록 `ev_f2dd796bbe2682fa60094d4e3de697150711563e1594ce17a1ef0d39a5324f3d`는 대상 식별에 한정했다. 아래 주소는 같은 설치 파일의 예외 디렉터리와 RIP 참조, 함수 표를 Capstone으로 확인한 정적 VA다. [재현](../../trials/addon-runtime/hand-lens/README.md) · [결과](../../trials/addon-runtime/results/hand-lens.json)

## Molang 이름 등록

`14194A4F0`에서 RIP 상대 참조가 직접 가리키는 NUL 종료 문자열 중 `query[.][a-z0-9_]+`와 전체가 일치하는 이름을 중복 제거하면 314개다. 이 중 `component`를 포함한 이름은 `query.had_component_group` 하나였다. 이는 저장된 엔티티 그룹을 다루는 이름이다. 다른 등록 함수와 실행 시 조립한 이름까지 모두 세었다는 뜻은 아니다.

| 이름 | 이름 참조 | 앞에서 지정하는 표 | 호출 |
| --- | --- | --- | --- |
| `query.is_item_name_any` | `141957015` | `141956FF9`에서 `150389440` | `141957065`에서 `141948570` |
| `query.equipped_item_any_tag` | `1419570D2` | `1419570B6`에서 `150389470` | `141957122`에서 `141948570` |

비교판의 [RP 렌더 컨트롤러](../../trials/addon-runtime/hand-lens/card.mjs)가 위 두 이름으로 세 본의 표시를 결정한다. [화면](../../static/img/content/hand-lens/board.png)에서 TAG 행은 주손 태그만, FIELD 행은 주손 태그와 ID 모두, OFF 행은 보조 손 태그만 켜졌다. `invalid`는 별도의 실험용 클라이언트 엔티티에 후보 이름 네 개를 넣었다. 각 이름에 대해 `Failed to resolve query`와 `unrecognized token`이 기록됐고 비교판이 보이지 않았다. 같은 월드에서 서버 쪽 11개 행 기록은 대조군과 일치했다.

## 행동 팩 필터의 별도 경로

`1442EAAAB`에서 `1504A0B50`을 준비하고 `1442EAB20`에서 `has_item_with_component` 23바이트 이름의 앞부분을 읽어 `1442EAB60`에서 `1442F9CA0`을 부른다. 표의 +10은 `1442FD3B0`이다. `1442FD421`에서 새 인스턴스에 넣는 표는 `1504A0B00`이며, 그 +20은 같은 이름을 반환하는 `1442F7F40`, +10은 `1442F7D70`이다.

- `1442F7D88–1442F7DBE`에서 문맥의 +8 대상과 필터 문자열이 비지 않았는지 확인하고 가상 슬롯 +268을 호출한다. 이 경로에는 슬롯 번호를 순회하는 반복문이 보이지 않았다.
- `1442F7E0F`는 필터의 문자열에서 조회 키를 만든다. `1442F7E14–1442F7E35`는 첫 호출 결과의 +8을 따라가고 가상 슬롯 +48을 검사한다. 통과하면 +C0에 조회 키를 전달한다. `1442F7E64–1442F7E67`에서 결과 포인터 유무를 불리언으로 만들고 `1442F7EAB` 이후 연산자에 따라 분기한다.
- 위 경로 자체로 어느 손이 선택되는지 단정하지 않았다. 판의 `self`와 [표시등 상호작용](../../trials/addon-runtime/hand-lens/gate.mjs)의 `other`를 따로 비교했다. 후자는 실제 플레이어가 주손과 보조 손을 맞바꾸며 같은 표시등을 사용했다. [주손에 공격력 아이템](../../static/img/content/hand-lens/mainhand.png)은 초록색, [보조 손에 같은 아이템](../../static/img/content/hand-lens/offhand.png)은 빨간색이었다.

## Script API에서 보이는 값

아이템 관련 메서드 등록부 `14B6E5D90`의 `14B6E943F`와 `14B6E9B65`는 `componentId`를 참조한다. `14B6E94AD–14B6E94BE`와 `14B6E9BD3–14B6E9BE4`는 각각 `hasComponent`, `getComponent` 이름을 즉시값 두 개로 조립한다. 근처의 `14B6EAC21`, `14B6EAFC0`, `14B6EC834`는 `isStackable`, `isStackableWith`, `getLore`를 가리킨다. 문자열 등록만으로 어떤 컴포넌트가 반환될지는 알 수 없다.

`@minecraft/server` 2.12.0의 `ItemComponentTypeMap`에서 `durability`와 `minecraft:durability`는 같은 반환형이며 `minecraft:damage`는 이 표에 없었다. 등록한 사용자 컴포넌트는 별도 `ItemCustomComponentInstance` 경로가 있다. [실측 코드](../../trials/addon-runtime/hand-lens/main.js)는 `hasComponent`, `getComponent`, `getComponents`를 각각 기록했다.

- FIELD의 내구도는 스크립트에서 짧은 이름과 긴 이름 모두 최대 23이었고, BP에서는 긴 이름만 맞았다. `minecraft:damage`는 BP가 맞고 스크립트가 거짓이었다. 반대로 등록한 `lens:imprint`는 BP가 맞지 않았고 스크립트에서 `rank` 3을 얻었다.
- 바닐라 철 검은 스크립트의 최대 내구도가 250이었다. BP에선 `minecraft:durability`와 `minecraft:damage`가 모두 맞지 않았다. 사과의 `minecraft:food`는 두 경로에 모두 잡혔다.
- 카드에 BP `minecraft:equippable`을 선언했지만 스크립트 래퍼가 없어 첫 시도의 `setEquipment` 호출이 실패했다. 다음 시도부터 명령으로 장착한 뒤 해당 슬롯의 `hasitem`으로 확인했다. 스크립트 판정은 같은 ID의 새 스택을 사용했다. 별도로 플레이어의 실제 장비를 읽은 결과가 새 스택 결과와 일치했다. 커스텀 엔티티 장비를 직접 읽었다고 해석하면 안 된다.

[공식 필터 참조](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/filters/has_item_with_component?view=minecraft-bedrock-stable)는 최소 형식 1.21.130을 안내한다. BP 엔티티 형식만 1.21.120으로 내린 `older`의 14개 기록과 PNG도 같은 엔진에서 대조군과 일치했다. 최소 엔진을 1.26.70으로 고정한 실험이며 구버전 지원을 입증하지 않는다.
