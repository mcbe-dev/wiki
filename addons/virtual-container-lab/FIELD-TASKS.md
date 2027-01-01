# 게임 실측 과제 (임시 파일, PR 전에 삭제)

공통: Windows 정식판 1.26.71.1. 결과마다 게임 버전, GUI 배율, 입력 장치, 반복 횟수, 대조군을 적는다. 예상과 다르면 그대로 적는다. 추측으로 채우지 않는다. 못 잰 것은 "못 잼"과 이유.

## A. 가상 컨테이너 (addons/virtual-container-lab, 팩은 준비됨)
월드: Beta APIs 실험 켠 일회용 평지 월드. 시험은 `/scriptevent vcl:<이름>`. 로그는 채팅과 Content Log의 `VCL|틱|...`.
UI 파일이 틀렸으면 고쳐서 쓰고, 고친 내용을 알린다.
- A1 `plain`: 칸을 왼클릭(집기)→다른 칸에 놓기, 우클릭, Shift+클릭, Q, 드래그 분배, 더블클릭. 동작마다 change/inventory/item entity 로그의 순서와 틱. 커서에 아이템을 든 채 Esc → 아이템이 어디로 가고 몇 틱 뒤 기록되나. Esc 닫기 reason.
- A2 `swap`: 실제 클라이언트에서 PreviousScreenClosing이 몇 틱 이어지나(5회).
- A3 `busy`: 100틱 안에 채팅을 열고 기다리기 / 일시정지 메뉴 / 자기 인벤토리 / 서버 폼. 각각 open 응답과 close reason.
- A4 `form`: 컨테이너를 닫은 직후 폼이 UserBusy로 몇 틱 거절되나(5회). 폼 버튼 응답에서 바로 컨테이너를 열면 열리나.
- A5 `teleport`(1, 8, 20, 200블록), `hurt`(서바이벌. 바닐라 화면 변수 `$close_on_player_hurt`가 true라 피해에 닫히는지), `nether`, `kill`, `lock`(잠금 모드별로 집을 수 있나, 집은 뒤 되돌릴 수 있나).
- A6 `canvas`: 스크린샷. grid 0px 줄과 grid 1px 줄의 네모 개수(각 6개여야 함), now/aux/kept 글, lore가 섞인 now 글(8번 칸: 이름 N, lore "L1", "L2\nL3", x 60개)의 정확한 서식 코드와 줄바꿈, nested와 flat 글이 같은지.
- A7 `canvas` 뒤 `clear6`(빈 칸에서 now/aux/kept), `set6a`, `hide6`. 이어 `reopen`(다른 컨테이너를 열 때 앞 글이 남는지: now, kept 각각).
- A8 `move`: 매 틱 이동이 화면에서 매끄러운지(60fps 녹화나 연속 캡처로 위치가 몇 ms마다 바뀌나). `flood`: 54칸을 매 틱 다시 쓸 때 프레임 시간(평상시와 비교)과 스크립트 ms.
- A9 canvas 아래 버튼 8개: take, auto, dropA, drop1, empty, noop, o.emp(바닐라 칸 위에 빈 매핑 버튼), o.noop. 각각 왼클릭 결과 로그. 인벤토리를 가득 채우고 auto 한 번 더. drop 뒤 entitySpawn에서 바로 remove하면 화면에 아이템이 보이나.
- A10 `tooltip`: lore 40줄이 툴팁에 몇 줄 보이나, 6번 칸 빵의 now 글에 `--big`이 들어 있나(lang 키 `item.bread.tooltip`).
- A11 만들어진 직후 첫 화면: canvas를 마우스를 움직이지 않고 열었을 때 글과 네모가 바로 보이나.

## B. 도구 저장소에서 나온 JSON UI 주장 (시험 팩은 새로 만든다: addons/ui-tool-claims-lab, 서버 폼과 HUD 사용)
- B1 타이틀 팩토리 컨트롤에서 애니메이션 `duration`을 `$title_text`를 자른 변수 식으로 정하면 타이틀마다 길이가 바뀌나(`T:02`, `T:10`). 숫자 리터럴 대조군.
- B2 타이틀 팩토리의 `live_horse_renderer`에 `$subtitle_text`(엔티티 id 문자열)를 `property_bag`의 `#entity_id`로 주면 HUD에 그 엔티티가 그려지나. 시선이 커서를 따라가나.
- B3 같은 텍스처에 옆 `.json`의 `nineslice_size` 2, UI JSON의 `nineslice_size` 8을 함께 주면 어느 쪽이 쓰이나.
- B4 바인딩 없는 커스텀 슬라이더: `progress_control`로 지정한 이미지의 `clip_ratio`를 엔진이 직접 쓰나. `clip_direction`별로.
- B5 edit_box의 `#text_edit_selected`를 `source_control_name`으로 다른 라벨에서 읽을 수 있나. 처음, 클릭, 바깥 클릭, Enter, Esc.
- B6 포커스(방향키/Tab, 가능하면 가상 게임패드): `focus_navigation_mode_<up|down|left|right>`의 `none/stop/contained/custom`, `use_last_focus`, 끝에서 반대편으로 도는지(`focus_wrap_enabled`), `default_focus_precedence`가 같을 때와 모두 음수일 때 처음 포커스, 스크롤 뷰에서 화면 밖 버튼으로 포커스가 갈 때 스크롤되는지와 여백.
- B7 `tooltip_trigger`: 위/아래 팝업이 `tooltip_area`를 기준으로 뒤집히나.
- B8 `selection_wheel`(`slice_count` 4, `state_controls` 5개 색): 처음 상태, 0번 조각 방향, 회전 방향, 안/바깥 반지름.
- B9 같은 버튼 이름을 쓰는 `label_cycler`와 `image_cycler`가 함께 넘어가나, 끝에서 도나. 폼이 닫히지 않나.
- B10 `dropdown_area` 아래쪽에 둔 dropdown의 펼친 목록 위치.
- B11 Molang 애니메이션 식의 삼항 중첩 한도와 오류 문구(10, 50, 100, 200, 400에서 이분 탐색). 평평한 `&&`/`+` 합 식은 얼마나 길어도 되나.
- B12 HUD `live_player_renderer`의 플레이어 지오메트리 평면 `uv_anim`에서 `q.position(0)`이 로컬 위치를 주나. 수영·활공 때 그림이 어떻게 바뀌나.
