# F1로 HUD를 숨길 때 제목과 13개 요소가 갈리는 지점

Windows 정식판 1.26.71.1 x64의 VA를 적었다. 기준 주소 `0x140000000`, PE SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`, REA 6.7.0 `inspect_pe_resources`의 식별값 `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. [재현](../../trials/addon-runtime/README.md#waypoint) · [화면과 패킷](../../trials/addon-runtime/results/waypoint.json) · [생성기](../../trials/addon-runtime/waypoint.mjs)

## 제목 문자열을 읽는 분기

바이트 단위 FNV-1a 32비트로 이름의 첫 `#`부터 해시했다. `0x146794740`의 분기에서 아래 키들을 대조했다. 이 파일의 실행 코드에서 각 해시 즉시값은 한 곳씩이었다.

| 키 | 해시 | 비교 명령 | 일치할 때 |
| --- | --- | --- | --- |
| `#hud_title_text_string` | `0x26874c54` | `0x146794b5d` | `0x146795c36` |
| `#hud_visible` | `0x6d70fb82` | `0x146795026` | `0x14679594e` |
| `#hotbar_visible` | `0x1af2fce3` | `0x14679515b` | `0x1467967f3` |

제목 분기에서 `[rbx+0x1116]`이 1이면 +0xfd8과 `0x14091a000`, 다른 경우 +0xfb8과 `0x140a99a20` 경로를 거친 뒤 `0x146796b9b`에서 `0x140df80a0`을 부른다. 여기서 HUD 전체의 표시 여부를 묻는 호출을 찾지 못했다. 플래그의 두 경우가 어떤 입력 형식에 대응하는지는 이 분기만으로 판단하지 않는다.

`#hud_visible`은 +0xd48을 거쳐 `0x146795988`에서 가상 함수 표 +0x4a8을 읽는다. 반환 객체에서 가상 함수 표 +0x2e8로 부른 결과에 `0x1467959ab`에서 `xor al, 1`을 적용한다. 반면 `#hotbar_visible`에서 `0x1467967fa`는 번호 5를 준비하고 `0x141612120`을 부른다. 이 함수는 `0x14161218e`에서 데이터 주소 +0x2e8에 요소 번호의 4배를 더한 곳을 읽어 `0x141612215`부터 0과 비교한다. HUD 전체 분기의 가상 함수 표 오프셋과 이 데이터 오프셋은 숫자만 같다. 이후에도 단축바 표시 쪽은 별도 조건을 검사한다.

## Script API에서 읽는 요소별 상태

`getHiddenHudElements` 문자열 주소 `0x150848be5`의 참조를 따라 `0x14e9019b0`을, `isForcedHidden` 주소 `0x1508acf25`에서 `0x14e903880`을 확인했다. 두 함수는 플레이어 해석에 `0x141c13330`을 쓴다.

- `0x14e901c8c`부터 4바이트 +0xf34와 16바이트씩 +0xf04, +0xf14, +0xf24를 복사한다. `0x14e90216d`에서 각 값이 0이면 해당 인덱스를 결과에 넣는다. `0x14e90219a`의 상한은 `0xd`로, 0–12까지 13개다.
- `0x14e903c6c`에서 +0xf04에 요소 인덱스의 4배를 더해 직접 0과 비교한다. `0x14e903c74`는 같으면 참으로 바꾼다.
- 이 순회가 13개라는 점은 [안정 API의 HudElement](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/hudelement?view=minecraft-bedrock-stable) 정의와 맞는다. [HudVisibility](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/hudvisibility?view=minecraft-bedrock-stable)에서 숨김은 0이다. F1 상태를 따로 포함한 14번째 항목은 이 경로에 없다.

## 게임에서 대조한 결과

1. **전송**. F1 중에 로컬로 수신한 `SetTitle` 2729는 명령의 `WP:HILL`, 2926은 스크립트의 `WP:BAY`, 3009는 일반 `Rain`이었다. 각 문구가 오른쪽 `LIVE`에도 찍혔다. 패킷 도착과 실제 표시를 구분했다.
2. **마지막으로 저장한 문구**. `root_panel` 쪽의 `PIN`을 외부 라벨로 읽으면 계속 `WP:DOCK`이었다. `hud_content` 아래의 형제 쪽은 `WP:BAY`를 보존했다. F1을 해제한 화면에서 왼쪽 `EDGE`는 `Rain`을 읽었고 항상 보이던 오른쪽 `EDGE`는 비어 있었다. `Copy` 라벨은 숨김을 따르면서 바깥 `PIN`의 `WP:BAY`를 읽었다. [보인 화면](../../static/img/design/addon-runtime/waypoint-return.jpg)
3. **강제 숨김**. 명령으로 단축바를 숨긴 `SetHud` 2373과 복원한 2609 사이에 F1을 눌러도 스크립트에는 5만 있었다. `SetHud` 3456과 3834 사이에는 4와 5, 7299와 7676 사이에는 0–12가 있었다. F1을 눌렀는지와 관계없이 조회 두 종류가 일치했다. 이 시험은 F1 자체를 알려 주는 네트워크 신호의 존재 여부 전반을 다루지 않는다.
4. **지우기**. F1 중 `WP:LAKE` 다음 `SetTitle` 4447, `WP:WOOD` 다음 8992는 모두 동작 0이었다. F1을 풀고 찍은 각 화면에 [LAKE](../../static/img/design/addon-runtime/waypoint-clear-back.jpg)와 [WOOD](../../static/img/design/addon-runtime/waypoint-post-api.jpg)가 가운데 다시 보였다. 이미 보이는 상태에서 5463이나 5735의 동작 0은 가운데 글자를 없앴고 `LIVE`는 마지막 문자열을 유지했다. 짧은 20틱 제목은 해제 후 찍은 두 장면에서 가운데 표시가 서로 달랐다. 보임 전환과 렌더 시점의 차이는 고정 지연으로 환산할 수 없다.

F1을 구분하는 기준으로는 로컬에서 읽은 `gfx_hidehud`와 화면을 사용했다. 옵션 조회는 측정 도구에서만 썼다. 연습판은 별도 스크립트 없이 제목과 JSON UI만 읽으며 F1 키 자체를 탐지하지 않는다.
