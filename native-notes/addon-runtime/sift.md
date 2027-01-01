# Sift · 습득 전의 item, 습득 후의 items

Windows 정식판 1.26.71.1 x64 `Minecraft.Windows.exe` SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD` 기준이다. 아래는 이 이미지의 VA다. REA 6.7.0 `inspect-pe-resources`의 `ev_c1ff567a56cc636c36fcd8e4fd02ef71faa6ece733642e349b83b4d261128d5d`는 파일과 아키텍처 확인에만 썼다. 코드 해석은 별도의 읽기 전용 PE 섹션·함수 범위 조회와 Capstone 정적 디스어셈블 결과다.

## 등록 경로

문자열 `entityItemPickup`을 읽는 두 위치를 따라갔다. `14BC59885`에서 읽는 쪽은 `14BC598B6`에서 `14CEC1D00`을, `14D2E0FCB` 쪽은 `14D2E1007`에서 `14CEC0DA0`을 참조한다. 두 함수의 `14CEC1D79`와 `14CEC0E19`에서 각각 `EntityItemPickupBeforeEvent`, `EntityItemPickupAfterEvent` 이름을 복사한다.

아래 표는 필드 이름을 만든 다음 등록하는 테이블과 그 +8 함수 포인터를 대조한 결과다. `14CEC225E`의 4바이트 즉시값 `6D657469`는 little-endian으로 `item`이다.

| 이벤트 | 필드 | 이름 접근 | 테이블 | 처리 함수 |
|---|---|---|---|---|
| before | entity | `14CEC1F2A` | `15073F580` | `14CF1DB60` |
| before | item | `14CEC225E` | `15073F5B0` | `14CF1E190` |
| before | cancel | `14CEC258C` | `15073F5E0`, `15073F610` | `14CF1E760`, `14CF1F250` |
| after | entity | `14CEC0FCA` | `15073F520` | `14CF1D090` |
| after | items | `14CEC1309` | `15073F550` | `14CF1D6C0` |

## 판독과 실측의 경계

- before의 `entity`와 `item` 읽기는 각각 `14CF1DD26`, `14CF1E356`에서 같은 태그 `5E81602E`를 쓰고 `14CF1DD9C`와 `14CF1E3CD`에서 각각 +0x10과 +0x30으로 이동한다. after의 `entity`도 `14CF1D256`에서 같은 태그를 쓴다. 같은 종류의 값이 서로 다른 위치에 담긴다는 근거다.
- before의 `cancel` 쓰기는 `14CF1EB3B`에서 +0x40에 1바이트를 쓴다. 읽기는 `14CF1F421`과 `14CF1F4D3`에서 같은 위치를 읽는다. 이 이벤트 래퍼에서 설정하는 값이 얼마 동안 적용되는지는 실행으로 확인했다.
- after의 `items`는 `14CF1D868`에서 +0x20으로 이동하고 `14CF1D877`에서 `75D886B2`를 쓴다. 앞의 `item`과 이름과 처리기가 모두 다르다. 타입 이름은 설치된 `@minecraft/server` 2.12.0 선언의 `readonly item: Entity`와 `readonly items: ItemStack[]`에 맞춰 확인했다.
- [실행 기록](../../trials/addon-runtime/results/sift.json)의 `cancelOnce`에서 한 번만 취소하면 바로 다음 틱에 같은 아이템이 들어왔다. `partial`의 2개와 `twoSlots`의 5개는 `Array.from(e.items)`로 얻은 수량이다. 재시도 주기, 인벤토리 수용량 검사 순서, JavaScript 반복자 지원은 여기서 판독한 필드 등록 코드만으로 확정하지 않는다.
