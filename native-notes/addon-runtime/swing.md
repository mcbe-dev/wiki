# 공격 휘두름의 손 아이템과 출처 필터

[Windows 정식판 1.26.71.1 정적 VA와 SHA-256](README.md) · [인게임 대조](../../trials/addon-runtime/README.md#swing)

## 휘두름과 손 아이템

`14D48BD6B`가 `15082CC7B`의 `playerSwingStart`를 읽는다. `14D48BDA7`에서 `145473530`을 넘겨 초기화하고 `14D48BDC2`에서 `150755000`을 연결한다. `1454735A9`에서 `PlayerSwingStartAfterEvent`가 확인된다. 이 오브젝트에서 읽기용으로 등록된 세 이름을 각 테이블 +8의 함수와 대조했다.

| 이름을 조립하는 위치 | 이름 | 테이블 | 읽기 |
| --- | --- | --- | --- |
| `14547375A` | player | `1504FF110` | `1454F68B0` |
| `145473A8F`와 `145473AA0` | heldItemStack | `1504FF140` | `1454F7A70` |
| `145473DD1`과 `145473DE2` | swingSource | `1504FF170` | `1454F8070` |

`1454F7C76` 및 `1454F7DA1`은 +0x40의 존재 표시가 1인 경우에만 +0x20부터 아이템을 복사한다. `1454F82F3`은 +0x48의 출처 바이트를 읽는다. `14BA6C5B0`의 `EntitySwingSource` 등록에서 Build(1), Mine(2), Interact(3), Attack(4), UseItem(5), ThrowItem(6), DropItem(7), Event(8)를 확인했다. 예컨대 `14BA6CD49`의 Attack과 `14BA6CD71`의 4가 한 쌍이다. 스크립트에는 공개 enum을 쓴다.

## 두 구독 조건

`148C87A5E`에서 `PlayerSwingEventOptions`를 등록한다. `148C87C11`과 `148C87C22`에서 만든 heldItemOption의 `1506385E0` +8 → `148CCFDD0`은 `148CD01AB`에서 첫 word에 쓴다. `148C88016`의 swingSource는 `150638640` +8 → `148CD1E40`이며 `148CD221B`에서 다음 word에 쓴다.

신호 테이블 +8의 `14D58AE40`이 `14D58B23B`에서 `150755080`을 붙인다. 이 테이블 +8의 `14D58DEE0`은 구독 항목을 0x78씩 순회한다. `14D58DF7D`에서 +0x74가 1이면 두 조건을 살핀다. +0x71이 1이면 입력 첫 바이트와 +0x70, +0x73이 1이면 입력 둘째 바이트와 +0x72를 비교한다. 어느 쪽이든 다르면 `14D58DF70`으로 돌아가 다음 항목을 검사한다. 옵션을 모두 준 경우 두 조건을 함께 만족해야 하는 구조를 실제 콜백 틱 목록과 비교했다.

## 접촉과 피해는 따로 등록된다

`14CEA7EA9`의 `EntityHitEntityAfterEvent`는 `14CEA8051`의 damagingEntity와 `14CEA8388`의 hitEntity를 갖는다. `14CEAD8CE`의 `EntityHurtAfterEvent`에는 `14CEADAFB`의 damage와 `14CEADCAE`에서 조립하는 damageSource가 있다. `14CEB019E`의 `EntityHurtBeforeEvent`는 `14CEB0DC3`에서 cancel을 등록한다. 휘두름 오브젝트의 세 필드에서 피격자, 피해량, 세 이벤트를 잇는 공격 일련번호는 확인되지 않았다. 구독 조건 검사만으로 클릭 제한이나 실행 순서는 도출할 수 없어 실제 입력과 이벤트 간격으로 대조했다.
