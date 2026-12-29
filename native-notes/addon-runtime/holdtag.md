# HUD 매핑과 플레이어 입력의 경계

Windows 정식판 1.26.71.1 x64. 실행 파일 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다. REA 6.7.0의 `inspect_pe_resources`로 파일 종류와 해시를 확인했다(근거 ID `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`). 아래 주소는 별도로 PE 섹션, `.pdata` 경계와 Capstone의 x64 디코딩으로 확인한 정적 VA다. 이미지 기준 주소는 `0x140000000`이다.

## HUD에서 숫자 키가 작동했는지 판별하는 방법

- [바닐라 HUD](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L3567-L3616)는 `button.slot1`을 `button.slot_1`로 연결한다. [실험 RP](../../trials/addon-runtime/holdtag.mjs)는 1·2·3·4번의 전역 매핑 대상을 `button.aw_hold`, `button.jump`, `button.sneak`, `button.slot_8`로 각각 바꾼다. UI는 각 대상 ID를 `play_event`로 받았을 때 밑줄을 그린다. 밑줄은 눌림과 해제의 지속 시간을 측정하지 않는다.
- Windows 1.26.71.1에서 함수 `0x14677bd90`의 `0x14677c666`은 `button.slot_`을 참조한다. 카운터는 `0x14677c69e`에서 1로 시작하고 `0x14677c6b8`에서 10과 비교한다. 각 문자열을 초기값 `0x811c9dc5`, 승수 `0x01000193`으로 해시한 뒤 `0x14677c88f`에서 등록 함수를 호출한다. 콜백 표 `0x15056b5d8`의 세 번째 포인터는 `0x1467e97e0`이다. 이 콜백에서 상태 검사를 통과하면 `0x1467e982b`부터 저장한 번호에서 1을 빼고 `0x14679d1d0`을 부른다.
- `button.hotbar_inventory_button`의 FNV-1a 값 `0xaf93b0a3`은 `0x14677c96c`에서 같은 등록 함수로 넘긴다. 반면 `button.jump`의 `0x90aee275`, `button.sneak`의 `0x8f6d9d9f`, `button.aw_hold`의 `0xe4694e1b`는 `.text`에서 4바이트 리틀엔디언 즉시값으로 찾지 못했다. **이것만으로 처리기의 부재를 증명할 수 없다.** 실제 동작한 `button.slot_8`의 `0x97ef41fe`도 즉시값 검색에 나오지 않았다.
- 문자열 `button.jump`과 `button.sneak`의 RIP 상대 참조는 각각 6개와 4개를 확인했다. 모두 `0x14147f850` 함수 안에서 인접한 입력 이름과 함께 보였다. 예를 들어 `0x141481714`의 `button.jump` 뒤에 `0x141481774`의 `button.sprint`가 이어진다. [앞선 두 빌드 비교](../r101-160/input-hud-slots.md)와 마찬가지로 이 부분에서 플레이어의 점프 상태를 쓰는 경로를 확인하지 못했다.

## 스크립트가 읽는 값

`0x148ce29d0`에서 `0x148ce311f`가 `getButtonState`를 참조한다. `0x148ce2f5b`에서 읽은 32비트 값을 `0x148ce35bb`에서 1과 비교하고 이어서 0을 검사한다. 1과 0인 경우 각각 레코드의 `+8`, `+0xc`에서 32비트 값을 읽고 공통 결과 경로로 합류한다. 나머지 값은 `0x148ce365d`로 분기하여 `ScriptingInputButton` 처리가 없다는 오류를 구성한다. 이 판독만으로 두 필드와 Jump·Sneak의 대응 순서를 정하지 않았다.

`0x14d48b38b`는 별도의 문자열 `playerButtonInput`을 복사한다. 이 문자열이나 조회 함수가 있다고 해서 UI 매핑이 이벤트를 일으킨다고 단정할 수 없다. [안정 열거형](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/inputbutton?view=minecraft-bedrock-stable)과 `@minecraft/server` 2.12.0 타입 선언은 두 버튼을 공개한다. [실측](../../trials/addon-runtime/README.md#holdtag)에서는 위의 전역 매핑과 실제 동작 키를 분리해 관찰했다. 네트워크 패킷의 송수신 전체, 다른 컨트롤러의 처리기, 모바일 클라이언트는 이 판독의 범위 밖이다.
