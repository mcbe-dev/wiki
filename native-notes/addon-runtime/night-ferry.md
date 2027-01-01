# 대화 중 입력 권한과 실제 이동을 따로 확인하기

Windows 정식판 1.26.71.1 x64, 기준 주소 `0x140000000`. REA 6.7.0 `inspect_pe_resources`로 식별한 파일의 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다(근거 ID `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`). 다음 VA는 별도로 PE의 섹션과 `.pdata` 함수 범위를 읽고 Capstone으로 x64 명령을 확인한 결과다. [재현](../../trials/addon-runtime/README.md#night-ferry) · [관찰 기록](../../trials/addon-runtime/results/night-ferry.json)

## 조회하는 값

[입력 권한 API](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/playerinputpermissions?view=minecraft-bedrock-stable)의 이름을 사용하는 두 경로를 대조했다. [공식 열거형](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/inputpermissioncategory?view=minecraft-bedrock-stable)의 번호와 `0x144129100` 함수에서 0x80 간격으로 초기화하는 레코드의 첫 바이트가 대응한다.

| 범주 | 값 기록 VA | 이름 참조 VA | 번호 |
| --- | --- | --- | --- |
| Camera | `0x144129163` | `0x14412921a` | 1 |
| Movement | `0x14412924f` | `0x1441292fc` | 2 |
| Jump | `0x144129331` | `0x1441293de` | 6 |
| LateralMovement | `0x144129413` | `0x1441294c0` | 4 |
| Sneak | `0x1441294f5` | `0x1441295a2` | 5 |
| MoveForward | `0x144129889` | `0x14412993c` | 9 |
| MoveLeft | `0x144129971` | `0x144129a24` | 11 |

- `0x14e86b680` 함수의 오류 경로 `0x14e86b9e4`는 `isPermissionCategoryEnabled`를 참조한다. 정상 경로는 `0x14e86b902`에서 범주를 한 바이트 읽고 `0x14e86b908`의 호출 결과가 유효할 때 `0x14e86b91d`에서 번호를 4비트 오른쪽으로 옮겨 워드 인덱스를 고른다. `0x14e86b924`에서 하위 네 비트만 남긴 뒤 `bt`와 `setae`로 그 비트가 0인지 계산한다. `0x14e86b97b`에서 이 값을 반환용 구조에 쓴다. 여기서는 별도 상위 범주를 확인하지 않는다.
- `0x14e86a2d0` 함수는 `0x14e86a860`과 `0x14e86adc6`에서 `setPermissionCategory`를 참조한다. `0x14e86a64c`와 `0x14e86a694`에서 읽은 값 중 불리언을 `0x14e86acd6`에서 1과 XOR한 뒤 범주 번호와 함께 `0x1464a1560`으로 넘긴다. `0x1464a157b`부터 `0x1464a1596`까지 해당 비트를 세우거나 지운다. 첫 워드의 1은 잠금으로 해석할 수 있다.
- 이어 `0x1464a159b`에서 첫 워드를 읽어 별도 값을 만든다. 예를 들어 `0x1464a15a0`부터 `0x1464a15a9`는 2번 비트가 켜져 있으면 `0x3e`를 만들고 `0x1464a15ca`와 `0x1464a15d1`은 4번 비트를 `0x02`로 옮긴다. 다른 항목과 합쳐 `0x1464a160f`에서 두 번째 워드에 쓴다. 이 계산만으로 실제 동작을 확정하지 않았다.
- 게임 대조에서 Movement 하나를 끄면 `11111110111`, LateralMovement 하나를 끄면 `11111111011`이었다. 문자열 순서는 [관측기](../../trials/addon-runtime/night-ferry-probe.js)의 `checks`다. 두 조건 모두 MoveForward 조회는 켜짐이었다. 선택을 마치고 W와 마우스 이동을 함께 보냈을 때 시점만 달라졌다. Jump를 끈 실험에서도 28241틱의 `Jump-Pressed`와 28245틱의 `Jump-Released`는 도착했고 도중과 전후의 Y는 모두 -60이었다.

## 로컬 통합 월드에서 수신한 잠금

`0x14e86ace9`에서 첫 워드를 읽어 `0x14e86ad29`에서 스택에 준비한 개체에 쓴다. `0x14e86ad1b`가 참조하는 호출 표 `0x15052b550`의 +0x10 항목은 `0x1460ca600`이고 그 안의 `0x1460ca603`에서 `UpdateClientInputLocksPacket` 이름을 찾을 수 있다. `0x14e86ad7d`의 간접 호출에는 위 개체 주소가 전달된다.

두 번째 실행에서 관측기를 빼고 같은 필드를 차례로 껐다 켰다. 수신 방향의 `UpdateClientInputLocks`(196)에서 다음 `Locks`가 보였다. 등대 선택, 웅크리기 취소, 인벤토리 충돌 순으로 세 차례 동일했다. 로컬 월드의 한쪽 방향만 집계했다.

| 변경 순서 | 끄는 동안 | 같은 순서로 다시 켜는 동안 |
| --- | ---: | ---: |
| Camera | 2 | 7744 |
| MoveForward | 514 | 7232 |
| MoveBackward | 1538 | 6208 |
| MoveLeft | 3586 | 4160 |
| MoveRight | 7682 | 64 |
| Jump | 7746 | 0 |

마지막 잠금 값은 `2 + 512 + 1024 + 2048 + 4096 + 64 = 7746`이다. 실험 코드의 동적 속성 `63`은 배열의 0번부터 5번까지 복원할 항목을 가리키며 위 합계와 번호 체계가 다르다. Camera·MoveLeft·Jump가 미리 꺼진 실험에서는 복원 표시가 `22`, 잠금 워드는 `2114 → 2626 → 3650 → 7746 → 7234 → 6210 → 2114`였다. 잠금 소유자, 다른 서버의 직렬화, 원격 지연, 저장 후 재입장 정책은 이 자료로 판정할 수 없다.
