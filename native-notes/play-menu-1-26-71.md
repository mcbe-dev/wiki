# 플레이 화면의 월드와 사설 서버 진입 경로

2026-12-31 · Windows x64 정식판 1.26.71.1과 Preview 1.27.0.22 · [실험 팩과 재현 순서](../trials/play-menu/README.md)

## 확인한 범위

**기존 시작 화면을 쓰는 계정에서는 글로벌 리소스 팩으로 서버 탭을 바로 열 수 있었다.** 새 플레이 화면 안에서는 월드 수, 탭, 추가, 저장 목록, 접속 문구를 바꿨다. 추천 서버보다 저장 목록을 위로 올리거나, 시작 화면에서 저장 목록 또는 특정 서버를 바로 여는 리소스 팩 경로는 찾지 못했다.

검증 단위를 시작 화면, 플레이 화면, 서버 탭의 세 단계로 나눴다. Mojang은 [1.21.51의 플레이 화면](https://feedback.minecraft.net/hc/en-us/articles/32611282671245-Minecraft-1-21-51-Bedrock)과 [26.71의 시작 화면](https://feedback.minecraft.net/hc/en-us/articles/51139845580557-Minecraft-Bedrock-Edition-26-71-Hotfix-Changelog)을 각각 점진적으로 배포한다고 밝혔다. 같은 버전이라도 첫 화면부터 확인해야 한다.

| 대상 | 실제 관찰 또는 판독 | 팩에 적용한 내용 |
| --- | --- | --- |
| 기존 시작 화면 | 두 클라이언트에서 JSON UI 플레이 행이 변경됐다 | 원래 플레이 스택을 남기고 서버 버튼을 나란히 배치 |
| 새 시작 화면 `/main-menu` | 번들, 경로표, 최근 플레이 데이터 확인. 화면 미노출 | `hbui.MainMenu.PlayButton.label` 번역만 준비. 실제 표시 미검증 |
| 월드 탭 `/play/all` | 정식판에서 보기 전환, 월드 수, 페이지 구성을 확인 | 수치 자리표시자를 보존한 탭 제목 |
| 서버 탭 `/play/servers` | 두 클라이언트에서 추천 영역 아래에 수동 추가와 저장 목록 표시 | 제목에 하단 안내 추가. 원래 상단 배치는 유지 |
| 저장 목록 `/play/servers/saved` | 정식판에서 항목을 선택하고 로컬 접속 성공. Preview에서 목록 확인 | 제목과 접속 버튼 문구 변경 |
| 주소 추가 `/play/servers/add` | 정식판에서 빈 상태로 시작해 주소를 추가하고 저장 | 주소로 추가 문구. 기본 양식과 경고 유지 |
| 알림·디버그 JSON UI | Ore 화면 위에 표시되고 마우스에 반응했다. 클릭 후 경로는 유지됐다 | 진단 팩으로 분리 |

## 대조 실험

로그인한 Windows 키보드·마우스 환경에서 다른 전역 팩이 없는 상태와 단일 실험 팩을 번갈아 확인했다. 정식판은 격리 인스턴스, 1920×1034 창, 게임 UI 약 480×259, 한국어·미국 영어였다. Preview는 한국어였다. 월드 실험 설정이나 행동 팩을 요구하지 않는다. 메뉴와 접속 시험에 서버 배포 팩을 쓰지 않았다. 파일 구조는 매니페스트 포맷 2, resources 모듈 한 개, 팩 버전 1.0.0, 최소 엔진 1.26.70이다.

정식판은 Bedrock MCP의 화면, 입력, 화면 스택, Ore DOM 관찰을 병행했다. Preview는 해당 빌드의 Conduit 프로필이 없어 경로 및 DOM 조회가 시간 초과됐다. Preview의 런타임 결과는 화면과 입력에서만 판정했다. 아래 경로는 데이터 인자와 질의 문자열을 생략한 표기다. 도구의 강제 경로 이동은 별도 대조로만 사용했다.

| 시험 | 관찰 | 해석 범위 |
| --- | --- | --- |
| 정식판, 같은 팩의 `menu.play`와 `hbui.*`에 식별 문구 | 시작 버튼, 월드 수, 서버 탭, 내 서버, 추가, 저장 목록, 접속 모두 반영 | 전역 팩 활성화 및 이 화면들의 언어 키 사용 확인 |
| 같은 팩의 `ui/play_screen.json`에서 `play.play_screen_content`에 `BW LEGACY` 라벨 추가 | 새 플레이 화면에 미표시 | 해당 레거시 편집 지점으로 현재 화면에 삽입하지 못했다 |
| 같은 팩의 `hbui/index-9694a7298a901e20d2f8.css`에 자홍색 9px 상단 테두리 추가 | 미표시. `getComputedStyle(document.body).borderTopWidth`는 `medium` | 정식판에서 이 CSS 교체 실패. Preview의 새 파일 위치를 같은 실험으로 판정하지 않는다 |
| 시작 화면에 `start.servers_button`을 인스턴스화 | 버튼으로 서버 탭 열림 | 시작 컨트롤러의 기존 동작을 재사용할 수 있다 |
| 시작 화면에 `button.switch_to_new_ui_servers` 전달 | 변화 없음 | 같은 이름의 레거시 플레이 액션을 시작 화면에서 호출하지 못했다 |
| 정식판 도구 대조로 `/play/servers/saved` 요청 | 저장 목록 표시 | 라우터에 목적지는 존재한다. 이 도구 호출을 팩에 넣을 방법은 확인되지 않았다 |
| 도구로 `/legacy-play/servers`, `/legacy-play/all`, `/main-menu` 요청 | 요청 접수 후에도 기존 화면 유지 | 요청 성공 응답만으로 실제 전환을 판단할 수 없다 |

기존 연구 [ALT-11](../docs/reference/rules/alternatives.mdx)과 [팩 접근 경로](pack-access-strategies.md)를 이번 버전과 대조했다. 이 실험은 출력에 원본 CSS, 번들 또는 설치 자산을 포함하지 않는다.

## 사설 서버가 맨 아래에 있는 이유

정식판 번들의 `Ice`는 `mc-servers-tab-v2`로 두 개의 Ore 레이아웃을 고른다. 한쪽은 `Lle` 계열의 기존 사이드 메뉴, 다른 쪽은 `U7 → H7`이다. 두 번째 레이아웃은 `mc-servers-tab-layout-id`에 대응하는 추천 콘텐츠 또는 그 대체 영역을 먼저 렌더링하고, 같은 스크롤 영역의 뒤에 `B7`을 배치한다. 외부 서버를 보여 주는 조건도 이 컴포넌트에 있다.

| 수동 추가 지원 | 저장 수 | 표시되는 수동 조작 |
| --- | --- | --- |
| 꺼짐 | 무관 | 둘 다 숨김. 코드 판독만 수행 |
| 켜짐 | 0 | 주소로 추가 |
| 켜짐 | 1 이상 | 내 서버 목록, 주소로 추가 |

첫 조건은 `supportsManualAddedServers`, 두 번째는 `externalServerWorlds.length>0`이다. 탭 제목에 별도의 `mc-servers-tab-title` 값이 있으면 `hbui.PlayScreen.servers` 번역이 선택되지 않을 수 있다. 레이아웃 선택값과 사용자 환경의 기능 설정은 수정하지 않았다. Preview는 추천 서버가 타일형이었고 정식판은 행 형태였다. 두 쪽 모두 하단 조작을 확인했다.

저장 목록에 들어가면 `gse`가 첫 항목 ID의 상세 정보를 요청한다. `sse`가 항목 선택, `pse`와 `X3`가 접속 동작을 담당한다. 상세 조회만으로 `joinExternalServer`를 호출하지 않는다. 빈 상태에서 주소를 저장하자 이번 프로필에서는 `/play/servers/1/external`이 열렸다. 이 숫자를 다른 기기의 고정 ID로 사용하면 안 된다.

### 포커스와 조작 거리

- 정식판의 한 측정에서 스크롤 높이 4812, 뷰포트 827, 최초 내 서버 버튼 상단 y=4891.5였다. 끝까지 내리면 스크롤 위치 3985, 버튼 상단 y=906.5였다. 오른쪽 트랙 하단을 클릭하면 한 번에 도달했다. 창 좌표 (1860,1016)에서 성공했고 (1860,1005)는 일부만 이동했다. 좌표는 배너와 창 크기에 의존한다.
- 기본 시작 화면에서 `[`, `]`에 변화가 없었다. 기본 플레이 화면에서 `]` 두 번은 두 버전 모두 월드 → Realms → 서버였다. 정식판 최종 팩을 새로 실행해 `[` → 월드, `Esc` → 시작, `]` → 서버를 확인했다. `↑` → 뒤로 가기, `Shift+Tab` → 주소로 추가, 다시 `Shift+Tab` → 내 서버 목록, `Enter` → 저장 목록을 확인했다.
- 버튼으로 직접 열고 역방향으로만 이동할 때는 두 클라이언트에서 `Shift+Tab` 네 번으로 도달한 경우가 있었다. 플레이 화면에서 탭을 직접 선택한 뒤에는 여섯 번이 필요했다. `End`와 `Ctrl+End`는 정식판에서 끝으로 가지 않았다. 키 횟수를 자동화하지 않고 포커스 테두리를 확인한다.
- 정식판의 영어 UI에서 선택 행 → `→` → `Enter`로 접속했다. 영어 `Join Server`는 일부 잘려 `Join`으로 줄여 재확인했다. 저장 서버가 여럿인 경우에는 시험 서버를 직접 선택했다. Preview는 시작 화면 키 매핑 추가 전 버튼과 하단 조작만 확인했다.

### 로컬 접속 대조

정식판의 기본 등록 양식에 격리한 `127.0.0.1:29147`을 넣었다. Dragonfly `v0.11.7-0.20261223100116-0c07324ab0b8`와 gophertunnel `v1.64.0`, 프로토콜 2259의 테스트 서버였다. 서버 접속은 게임 UI에서 수행했다. 처음은 로컬 ICE 연결이 시간 초과됐고, 시험 서버가 루프백 후보를 포함하도록 한 뒤에는 연결되었으나 잘못된 스폰 높이에서 사망했다. 평지의 스폰을 (0, −59, 0)으로 고쳐 두 차례 정상 진입과 서버 측 `JOINED_LOOPBACK [0.5 -58.5 0.5]`, 게임 HUD를 확인했다. 이 설정은 로컬 시험 서버에 한정한다. 일반 외부 서버 접속이나 BDS 호환성을 별도로 입증하지 않는다.

시험 서버는 종료했다. 정식판 격리 프로필의 전역 팩 목록, 외부 서버 파일, 언어와 경고 설정을 복구하고 시험 접속 항목을 정리했다. Preview의 기존 전역 팩 목록도 해시를 대조해 복구했다. 게임 실행에 따른 세션 통계나 최근 기록의 시간까지 동일하다는 의미는 아니다.

## 월드 목록과 새 시작 화면

정식판의 월드 수는 로딩과 LAN 상태에 따라 76~79로 바뀌었다. 76개로 안정된 시점에 `all-worlds-layout-button`을 눌러 격자에서 목록으로 바꾸고 플레이 화면을 나갔다가 돌아오니 목록 보기가 유지됐다. 확인 후 격자로 돌렸다. 게임을 완전히 다시 실행한 뒤의 지속성은 측정하지 않았다. 캐시된 비활성 화면도 DOM에 남아 양의 폭과 높이가 있는 요소만 셌다.

| 보기 | 화면에 배치된 선택 요소 | 페이지 번호 |
| --- | --- | --- |
| 격자 | `world-card-primary-action-*` 12개 | `pagination-index-*` 7개 |
| 목록 | `world-list-item-primary-action-*` 12개 | `pagination-index-*` 7개 |

이 화면에서는 검색 입력과 정렬 컨트롤을 찾지 못했다. 두 번들에서 `vanilla.screenSpecificOptions.playScreenWorldLayoutMode`가 Grid와 List를 고른다. 좁은 단일 열에서는 목록을 강제하며 전환 버튼을 숨기는 분기가 있다. 멀티플레이와 LAN 접근 등 조건에 따라 `vanilla.lanWorldList`, `vanilla.friendworldlist`가 먼저 들어가고 `vanilla.menus.localWorldListQuery`의 로컬 월드에서 `allContentOwned` 조건을 적용한다. 로컬 배열의 입력 순서가 유지되는 지점까지 봤다. 엔진이 그 전에 정한 정렬 기준은 미확인이다. LAN 항목이 로컬 월드보다 앞에 나타나는 사례도 관찰했다. 이 쿼리, 한 페이지의 행 수, 검색, 즐겨찾기, 정렬을 글로벌 팩으로 제어하는 연결점은 확인하지 못했다.

새 시작 화면은 `mc-main-menu-discovery-surface`와 온라인 사용 조건을 함께 확인한다. 플레이 버튼의 번역이 바뀌어도 클릭 경로는 `/play`에서 기본 월드 탭으로 이어진다. 별도로 `ClientDrivenRecentlyPlayedFab`은 폭에 따라 첫 3개 또는 4개 항목을 취한다. `V6`는 로컬 월드의 levelId, Realm의 realmId, Experience의 experienceId, 외부 서버 등의 serverId를 사용한다. `ExternalServer`, `ThirdPartyServer`, `Experience`는 같은 `.experience` 언어 키를 써서 외부 서버만 따로 표시하기 어렵다.

정식판에서 시험 접속 후 `minecraftpe/recentlyPlayed/` 아래에 `target.type=ExternalServer`와 시험 주소가 기록됐다. 새 시작 화면에서 최근 서버로 돌아갈 근거는 있으나 이 계정에서 해당 카드의 표시, 클릭 또는 고정을 실측하지 못했다. 다음 우선순위는 새 시작 화면이 자연스럽게 활성화된 프로필에서 외부 서버 카드의 실제 동작과 밀려나는 순서를 확인하는 것이다.

### 최근 플레이에서 외부 서버를 누르면 일어나는 일

카드와 일반 서버 탭을 구분한다. **두 번들에서 최근 플레이의 외부 서버 선택은 접속 절차를 시작한다.** 활성 화면에서 누른 결과는 미확인이다. 아래는 설치된 번들을 실행하지 않고 Start의 카드 콜백에서 시작해 호출부를 따라간 결과다. 수치는 선언의 UTF-8 시작 바이트와 길이다.

| 역할 | 정식판 1.26.71.1 | Preview 1.27.0.22 |
| --- | --- | --- |
| 카드의 onClick이 contentType과 serverId 전달 | V6 1253165/1053 | N9 1256448/1699 |
| 진행 중인 시작·동기화·접속 작업이 없을 때 시도 등록 | E8 1219823/626 | L8 1217160/626 |
| ExternalServer를 External 유형으로 분기 | f8 1219248/538 | O8 1216585/538 |
| ID를 전달하고 콜백과 준비 상태를 연결 | u8 1218786/236 | x8 1216123/236 |
| 준비 시 콜백 호출 | l8 1217127/116 | C8 1214464/116 |
| 경고 또는 외부 서버 접속 요청 | X3 1212742/1411 | d8 1210079/1411 |
| 파티 지원 및 경고 상태 검사 | V3 1212511/231 | s8 1209848/231 |

카드가 컨텍스트에 넘긴 값을 제공자가 새 시도 번호와 함께 저장한다. 외부 서버 분기는 준비가 끝나면 `joinExperienceCallback`을 호출한다. 안내가 필요하면 `/online-play-warning/…`로 이동할 수 있고, 파티 조건에 따라 모달이 뜬다. 통과 경로에서 `joinExternalServer(id)`를 요청하고 작업 상태를 기다린다. 연결 성공이나 경고 생략을 보장하지 않는다. 반면 저장 목록을 여는 `/play/servers/saved` 문자열은 정식판에서 버튼의 push(1290917)와 경로 등록(2501081), Preview에서 각각 1295099와 2568635에 있다. 문자열 검색만으로 동적 경로 생성까지 배제하지 않는다.

TypeScript 파서로 위 선언을 원래 순서대로 분리했다. 정식판은 B7도 포함했다. REA CLI 6.7.0이 별도 입력에서 정식판 5,040바이트 1,437노드와 Preview 4,863바이트 1,434노드를 각각 한 파일로 읽고 파싱 오류가 없었다. 이 수치는 구문 확인용이며 선택 범위 밖 의존성 해석과 런타임 증거를 포함하지 않는다.

- 정식판 `ev_c71063cf50eeba573dbe332b9ed7c9d1ec7a02678fc53d4540ac20fabb795e0d`
- Preview `ev_f871303773f775fc542c3d4c54f9e3dac6c3689552d3dc3b52472600fa925ec4`

### 월드 정렬과 포커스 후속 실측

[시험 기록](../trials/play-menu/results.json)은 정식판 영어, 격리 프로필의 별도 실행이다. 앞의 76개 월드 시험과 표본이 다르다.

- 4개 월드에서 A와 D의 `LastPlayed`만 교환했다. 수정 시각과 이름을 유지한 채 게임을 다시 실행하자 CADB에서 CDAB로 바뀌었다. 목록 보기가 유지됐다. B에 들어갔다 나오니 BCDA, D와 C에서 각각 연필로 이름만 바꿔 저장하니 DBCA와 CDBA였다. `LastPlayed`가 실제 입장 외에도 갱신된다. 정렬 비교 함수나 동률 처리까지 확인한 것은 아니다.
- 목록의 `§b★ §rBirch Reef`는 제어 문자까지 표시했다. 같은 저장 직후 알림에는 색이 적용됐다. 별표만 붙이면 목록과 격자에 남았지만 고정되지 않았다. Ctrl+F 전후 입력 요소는 0개였다.
- 플레이 화면 목록과 격자에서 각각 12개를 관찰했다. `playScreenWorldLayoutMode`는 초기 0에서 목록 1, 다시 격자 2로 저장됐다. 같은 판의 옵션 문자열 참조 RVA는 0x380d607과 0x952d0bf다. 파일 편집 없이 UI로 바꿨다.
- 키보드로 서버 탭에 들어가 ↑, Shift+Tab 두 번, Enter를 확인했다. 역방향으로만 이동한 시도에서는 월드 탭에서 소셜, 뒤로 가기, 주소로 추가, 내 서버 목록 순이었다.
- Windows 가상 게임패드로는 기존 시작 화면의 플레이에서 오른쪽과 A로 서버 탭에 들어갔다. 방향 패드 아래를 각각 3.5초와 4.1초 유지한 두 시도가 모두 주소로 추가에서 멈췄다. 오른쪽과 A로 두 번 저장 목록을 열었다. 오른쪽 스틱으로만 끝까지 내렸을 때 기존 Play의 화면 좌표는 y=-3385가 되었지만 포커스는 그대로였다. 이후 방향 패드 아래를 한 번 누르니 스크롤이 4065에서 480으로 돌아왔다. 게임패드 접속은 시험하지 않았다.

정식판 UI 아카이브에서 `button.` 뒤에 영숫자와 밑줄이 이어지는 바이트열 768종을 수집해 FNV-1a ID를 대조했다. 시작 등록 함수 0x65ffab0에서 EDX에 즉시값을 넣는 40개 중 27개가 이 집합과 일치했다. 그 안에서 world·server·play·favorite·recent가 들어간 이름은 `button.menu_play`와 `button.menu_servers`였다. 반면 0x68280a0에서는 `button.switch_to_new_ui_servers`와 `button.menu_network_server_item`도 나왔다. 전역 처리기나 간접 등록까지 조사한 결과는 아니다.

## JSON UI를 다른 곳에 붙였을 때

정식판의 플레이 화면 스택에서 배경, debug, toast, `/legacy-main-menu`, `/play/servers`를 함께 관찰했다. 하단의 시작 화면이 남아 있다는 사실만으로 위쪽 레이어가 그 컨트롤러의 기능을 받지는 않았다.

1. **시작 화면에 목록 이식** — 같은 패널에 고정 격자와 네 개의 동적 격자를 넣었다. `fixed`의 두 셀만 나타났다. `local_worlds`, `servers_network_worlds`, `dev_new_play_screen_radio`, `dev_new_main_menu_screen_radio`의 해당 dimension 바인딩에서는 셀이 하나도 보이지 않았다. 이 결과는 해당 시작 패널과 바인딩 조합에 한정한다. [시험 코드](../trials/play-menu/probes.mjs)
2. **상위 레이어 버튼** — `toast_screen.toast_screen_content`와 `debug_screen.content_panel`에 `common_buttons.light_text_button`을 추가했다. UI만 다시 로드했을 때 보이지 않았고 완전히 재시작하자 시작 화면과 월드 탭 위에 모두 나타났다. 마우스를 올리면 녹색이 됐다. 각각 (295,45)와 (640,46) 부근을 눌렀으나 `button.menu_servers`로 탭이 바뀌지 않았다. 같은 시작 화면의 본래 패널에 붙인 서버 버튼은 동작했다. 시각적 안내를 겹치는 용도와 동작을 전달하는 용도를 구분해야 한다.
3. **남아 있는 개발 설정** — 두 판 모두 `ui/settings_sections.brarchive`의 `general_section.json`에 개발용 라디오 정의가 남아 있었다. 정식판의 실제 설정 경로는 `/oreui-settings/accessibility`와 `/oreui-settings/general`이었고 해당 선택지를 찾지 못했다. 팩으로 구형 화면을 강제했다는 근거가 없다.

## 네이티브 판독 메모

Windows x64의 설치 파일을 읽기 전용으로 열어 PE 섹션, 문자열과 참조, 호출부, 상수 전달을 대조했다. 아래 숫자는 해당 이미지의 RVA이다. 이미지 기준 주소는 `0x140000000`이다. 함수의 역할은 Capstone으로 읽은 호출 흐름에 붙인 설명이다. 파일이나 실행 코드를 고치지 않았다.

### 시작 컨트롤러에서 지정할 수 있는 목적지

두 버전의 `ui.brarchive`에는 `_ui_defs.json`이 등록한 `start_screen.json`과 `play_screen.json`이 모두 있었다. `servers_button@start.main_button`은 `button.menu_servers`를 지정하지만 시작 화면에서 그 템플릿을 직접 쓰는 인스턴스가 없었다. 팩에서는 플레이 행 하나를 교체해 원래 `play_button_stack`과 이 버튼을 배치했다. [Mojang의 1.26.70.3 공개 예제](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/start_screen.json#L1835-L1838)와도 대조했다.

| 판 | 서버 버튼 등록과 콜백 | 탭을 정하는 전달 경로 |
| --- | --- | --- |
| 정식판 | `0x65ffab0 → 0x6600770`, `button.menu_servers`의 FNV-1a `0xc19e389d`, 콜백 `0x665c220` | `0x665c5c9`에서 EDX=2, `0x2e0b4b0 → 0x291de10`, 테이블 `0x103d94c0` |
| Preview | `0x7f00788 → 0x7f58480` | `0x7f58832`에서 EDX=2, `0x52b0c40 → 0x7561b70`, 테이블 `0x12765e50` |

정식판 콜백에 `MainMenuScreen_ServersButton_JSONUI` 표식이 있다. 탭 테이블 순서는 all, friends, servers, realms, projects, servers다. 플레이 콜백 `0x6656630`은 `0x6656bb9`에서 0을 넘긴다. 서버 버튼은 검사 후 2를 넘겨 `/play/servers`와 빈 `?dirtyLevelId=`를 만든다. 로그인 요구 경로 `/sign-in-worlds-friends-servers?redirectTo=`도 있다. 이 호출부에서 개별 서버 ID나 임의의 하위 경로를 JSON UI 속성에서 읽는 동작을 찾지 못했다.

정식판 `0x68280a0`의 구형 플레이 컨트롤러 쪽에는 `button.menu_start_local_world`, `button.menu_network_server_item`, `button.switch_to_new_ui_servers`가 있다. 마지막 항목은 `0x68aef50 → 0x6825650`의 새 플레이 화면 방향 전환이다. `0x6819500`에는 `servers_network_worlds` 등의 별도 등록이 있다. 이름이 정의돼 있어도 시작 화면에 같은 컬렉션이 채워진다는 근거는 없다.

`button.menu_open_uri`는 `0x3a74320`에서 `#hyperlink`를 읽고 `0x3a2ff70`에서 허용된 문자열이나 특수 조건을 확인한다. 조사한 경로에서 임의의 `minecraft:` 주소와 `/play/servers/saved`를 여는 처리를 찾지 못했다. 관련 선행 규칙은 [INP-24와 INP-34](../docs/json-ui/input-buttons-toggles.mdx)에 있다.

게임 밖에서는 Microsoft가 [서버 탭 열기](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/deep-links?view=minecraft-bedrock-stable#openserverstab)와 [서버 접속](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/deep-links?view=minecraft-bedrock-stable#connect)을 문서화했다. 각각 `minecraft://openServersTab`과 `minecraft://connect?serverUrl=127.0.0.1&serverPort=19132` 형태다. 외부 호출 예시이며 이번 실험에서는 실행하지 않았다. 문서상 버전에 따라 변경될 수 있다.

### 파일 로딩과 화면 선택

정식판 `0x79be170`은 `0x79bee30`을 통해 경로를 정리한다. `0x79be244`에서 `0x1b7b0a0`을 호출해 파일 존재 여부를 확인한 뒤 `0x79be258`에서 팩 객체의 `+0x98` 값이 1인지도 검사한다. 초기화 `0x1b78cd0`와 설정 `0x1b7932c`로 보아 설치 위치 등에서 온 내부 표시로 추정한다. 일반 매니페스트에 선언할 수 있는 설정이라는 증거가 없다. `0x79be51a`의 기본 경로는 `gui/dist/`와 `0x79c3c40`으로 이어진다. 경로 메타데이터는 `0x202bdd0`에서 `gui/dist/`를 조합하고 `0x202c303`, `0x202c51c`, `0x202c74f`를 거쳐 읽는다. 이 경로에서 일반 팩 스택을 찾지 못했다. 이 RVA를 디렉터리 구조가 달라진 Preview에 적용하지 않는다.

`DEV_NEW_PLAY_SCREEN_OVERRIDE`와 `DEV_NEW_MAIN_MENU_SCREEN_OVERRIDE`는 각기 `0x247`과 `0x248`이다. 정식판 등록 참조는 `0xdf0387`, `0xdf0673`이고 Preview는 `0xa9b61b`, `0xa9b93b`다. 시작·플레이 순으로 선택 함수는 정식판 `0x2917600`, `0x291eb00`과 Preview `0x7558df0`, `0x7562950`이다. 0에서 일반 자격 조건으로 분기하고 별도로 1과의 비교가 있다. 이 상수가 있다는 사실로 소매판에 해당 설정을 노출할 수 있다고 판단하지 않았다.

두 실행 파일에서 `#dev_new_play_screen_radio_dimension`의 FNV-1a `0x9f1aa743` 첫 일치는 각각 `0x101a6957`과 `0x12399957`의 데이터였다. 시작·플레이 라디오 컬렉션과 시작 차원 이름의 `0xd7e14128`, `0xaf999691`, `0x27022ea8`도 등록 증거를 찾지 못했다. 대조 이름 `languages`는 `.text`에서 각각 `0x676997e`, `0x7e2ca99`와 대응했다. 해시 상수 검색은 런타임 계산이나 다른 등록 방식까지 배제하지 못한다.

## 빌드 식별과 추가 검증

[설치 판독기](../trials/play-menu/inspect.mjs)로 UI 레코드 수, 경로, 템플릿과 번들 문자열의 첫 바이트 위치를 재검사할 수 있다. 파일 경로는 각 패키지의 `data/` 아래를 기준으로 한다.

| 항목 | 정식판 | Preview |
| --- | --- | --- |
| Windows 패키지 버전 | 1.26.7101.0 | 1.27.22.0 |
| UI 레코드 | 182 | 179 |
| Ore UI 번들 | `gui/dist/hbui/index-a4f182116a64afbf2657.js` | `ore-ui/index-f967039a87e6ad181201.js` |
| `mc-servers-tab-v2` | 1525522 | 1551299 |
| `externalServerWorlds.length>0` | 1290694 | 1294876 |
| `/play/servers/saved` | 1290917 | 1295099 |
| `joinExternalServer(` | 1213248 | 1210585 |
| `playScreenWorldLayoutMode` | 1522990 | 1548719 |
| `worldsPerPage:12` | 1509163 | 1534909 |

SHA-256 대조값은 다음과 같다.

```text
stable  exe  8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad
stable  ui   694ff02f1f0f52e6017db7ddb1d30d3b569f9ed5ed88c2ac3750597253be28df
stable  js   73fa5e515e820a24ba9326e5acab0dacae91a30e017f36224a984a616ab26584
preview exe  d135ee5663603ef25a5eca78b24e9d9bc5ad55de981a06bc51d7bede0546444d
preview ui   ff7bf87a195ded42c5d218db1a2661e482e6d65d051b290645d9a0939bed87aa
preview js   cf8280bcafcb1f391a3ccb595df5dcd27f63e0dbc7c8f07ab0d30e26a6cbad3a
pack    zip  a104338b0f1087af74ba5340a821571eeccd14ea7bea98431a94e48443f4986d
```

정식판 JS는 전체 번들의 문자열을 찾고 Acorn으로 선언을 추출해 직접 호출부를 대조했다. UTF-8 원본의 시작 바이트와 길이를 짝지었다. 최소화된 식별자는 다음 빌드에 그대로 쓰지 않는다.

```text
bD    658619/54      X3   1212742/1411    u8   1218786/236
j6   1251108/577     G6   1252462/222     V6   1253165/1053
X6   1254218/118     B7   1290620/822     H7   1291788/701
U7   1292489/228     Lle  1439690/1611    Ice  1525501/133
xce  1525635/775     sse  1547040/560     pse  1549199/1622
gse  1551671/838
```

REA CLI 6.7.0의 전체 분석은 1024 MiB에서 리소스 제한이 있었고 3072 MiB로 재시도해도 부분 결과였다. 선언 16개만 분리한 11,016바이트 입력은 파일 1개, AST 노드 2,833개, 파싱 실패 0개였다. 이 확인은 분리한 코드의 파싱에 한정한다. 원본 실행이나 전체 의존성 검증을 뜻하지 않는다. 연구 자료에는 원본 게임 코드와 임시 프로필을 포함하지 않고 실행 식별자만 기록한다.

```text
full / partial   ev_0565fa0fd206f83d3f01d7d60106c20cd7e3b12fa0ef199fb2a9fe7091a9860f
retry / partial  ev_d15d749fa06c6460b80d07f37b053e35b09970db4b30851526898cf7e3495c32
selected nodes   ev_f11f3f83347352786988f5fbaec8f046a3d8bcec9093ac2a44fa1b8e41479bb7
```

남은 실측 대상은 새 시작 화면 계정, 다른 서버 탭 분기, 수동 추가 미지원 환경, 터치와 실물 게임패드다. 새 시작 화면에서는 번역의 실제 노출, 최근 외부 서버 카드의 등장과 정렬, 선택 뒤 안내와 접속 결과를 확인해야 한다.
