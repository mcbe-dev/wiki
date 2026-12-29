# Tab을 폼의 첫 번째 행에 연결할 때 거치는 경로

Windows 정식판 1.26.71.1 x64, 기준 주소 `0x140000000`. REA 6.7.0 `inspect_pe_resources`로 식별한 파일의 SHA-256은 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다(근거 ID `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`). 아래 VA는 별도 PE 섹션과 `.pdata` 함수 범위를 찾아 Capstone으로 x64 명령을 읽은 값이다. [재현](../../trials/addon-runtime/README.md#trail-note) · [기록](../../trials/addon-runtime/results/trail-note.json)

## 키 이름과 화면 설정

- `0x1414c18b0` 함수가 `0x1414c2bd8`에서 값 9를 스택에 쓰고 `0x1414c2bdf`에서 `button.scoreboard`(`0x150914d50`)를 준비한다. `0x1414c2be6`에서 값의 주소를 넘기고 `0x1414c2bf1`에서 `0x1414d4710`을 호출한다. 인접한 등록은 0x42와 `button.text_to_speech`, 0x7a와 `button.full_screen`이다. 숫자 9는 Windows의 [VK_TAB](https://learn.microsoft.com/en-us/windows/win32/inputdev/virtual-key-codes)에 해당한다. 이 번호는 폼 응답 번호와 무관하다.
- JSON UI 쪽 [바닐라 HUD](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json)는 `button.scoreboard`를 같은 이름으로 전달한다. [바닐라 서버 폼](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/server_form.json)은 버튼 클릭에 `button.form_button_click`을 쓴다. 공개 예제 버전 1.26.70.3과 실행 버전 1.26.71.1을 구분했다.
- 화면 필드 판독은 `0x145e6a9c0` 안에 있다. `0x145e723dd`에서 `is_showing_menu`라는 이름을 준비한다. `0x145e7244b`가 값을 왼쪽으로 네 비트 옮기며 기본 경로 `0x145e72450`은 `0x10`이다. `0x145e7245b`가 +0x18에 기록한다. `0x145e724df`의 `should_steal_mouse`는 `0x145e7254d`에서 여섯 비트를 옮기며 기본값은 0이다. `0x145e7255d`가 같은 바이트의 다른 비트에 쓴다. `force_render_below`는 `0x145e72662`에서 찾을 수 있고 `0x145e726d4`부터 +0x19의 맨 아래 비트를 갱신한다. 세 설정은 별도 필드다. 실제 키·클릭 처리 결과는 아래 실험에서 비교했다.

## 인벤토리의 배경에 있는 폼

세 필드를 읽는 함수는 모두 `0x145e6a9c0`이다. 같은 비트 번호라도 베이스 주소에서의 오프셋이 다르다. 아래 기본 경로는 필드를 찾지 못한 판독 분기다. 상속이나 팩이 먼저 값을 지정할 수 있다.

| 이름을 읽는 VA | 필드 | 기록 VA | 오프셋 / 마스크 | 기본 분기 |
| --- | --- | --- | --- | --- |
| `0x145e7225b` | `always_accepts_input` | `0x145e722d8` | +0x18 / 0x02 | 0 |
| `0x145e725e1` | `screen_draws_last` | `0x145e7265f` | +0x18 / 0x80 | 0 |
| `0x145e72ad5` | `render_only_when_topmost` | `0x145e72b52` | +0x1a / 0x02 | 2 |

판독 결과만으로 입력 효과를 단정하지 않았다. 기본 인벤토리에서 폼을 겹쳐 그린 `below`와 `both`의 화면 파일은 `always_accepts_input` 하나만 다르다. 두 경우 모두 클라이언트가 최상위 화면으로 보고한 것은 `inventory_screen`이다. 앞의 경우 E로 닫은 후 Tab을 눌러야 선택됐다. 뒤의 경우 인벤토리 안에서 Tab이 선택됐고 새 요청에서는 클릭도 선택됐다.

두 번째 요청의 기록을 패킷 순서로 대조했다. 클라이언트가 폼 2를 받은 뒤 클릭으로 응답했다. 시계를 첫 칸에서 둘째 칸으로 옮기는 두 `ItemStackResponse`의 상태는 모두 0이었다. 인벤토리를 닫기 전에 Tab을 다시 눌렀더니 폼 2에 대한 두 번째 응답도 나갔다. `ActionFormData.show`가 끝나 남긴 선택 기록은 한 줄이다. 클라이언트에서 버튼을 계속 볼 수 있는 시간과 스크립트가 한 요청을 기다리는 시간이 달랐다. 이 차이가 서버의 어떤 함수에서 생기는지, 다른 서버 구현도 중복을 무시하는지는 이 측정으로 확인할 수 없다.

## 행 번호를 담은 버튼과 응답

기존 [폼 바인딩 분석](forms.md#f2-화면-행과-응답-값)의 인덱스 경로를 같은 빌드에서 다시 읽고 패킷 개체를 구성하는 지점까지 확인했다.

| VA | 읽은 동작 |
| --- | --- |
| `0x1465e5075`, `0x1465e5094`, `0x1465e5099` | 호출 표 `0x15055ce10`과 값 `0xed4d38eb`를 준비해 `0x14642ef20`을 부른다. 이 값은 `button.form_button_click`의 UTF-8 FNV-1a 32비트와 일치한다. |
| `0x146646bdf` | 위 표의 +0x10 항목이 가리키는 `0x146646ba0`은 `#collection_index`를 조회한다. `0x146646c17`에서 -1을 거르고 `0x146646c20`에서 수신자 +0xd84가 1인지 확인한다. |
| `0x146646c3a`, `0x146646c50`, `0x146646c8c` | 현재 폼의 `buttons` 배열에서 해당 행의 `option_index`를 찾는다. |
| `0x146646ca0`부터 `0x146646cd1` | 정수 변환 후 반환 데이터를 만든다. 수신자 +0xd80의 정숫값과 이 데이터 주소를 `0x142e446f0`에 넘긴다. |
| `0x142e44767`부터 `0x142e44775` | 스택 개체에 호출 표 `0x1503f01c0`과 정숫값을 넣는다. +8 항목은 `0x1452667b0`에서 0x65를 반환한다. +0x10 항목은 `0x1452667c3`에서 `ModalFormResponsePacket`을 참조한다. |

테스트는 버튼 행 하나만 썼다. 로컬 월드의 발신 `ModalFormResponse`(101)와 수신 `ModalFormRequest`의 폼 번호를 짝지었다. 해석기가 응답의 선택값을 빈 객체로 표시했기 때문에 성공과 취소의 판단은 스크립트 응답에서 따로 했다. 바이트 길이만으로 응답 내용을 추정하지 않았다. 같은 이름을 쓰는 로컬 버튼은 폼을 열거나 응답 행을 생성하지 않았다. 단일 등록 지점만으로 모든 네이티브 입력 경로의 부재를 증명할 수는 없다.
