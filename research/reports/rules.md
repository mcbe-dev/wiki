# JSON UI 규칙 대조

[전체 현황](../summary.md) · [공식 규칙표](../../docs/reference/rules.mdx) · [충돌 판정표](../../docs/json-ui/conflicts.mdx)

편집 상태, 근거 종류와 판정을 분리했다. 기존 생성기의 출처 판별을 그대로 사용한다. 실측 표기와 코드 표기가 모두 있어도 위키 자체 측정과 클라이언트 분석이 함께 있는지는 따로 판별한다.

| 추가 대조 사유 | 규칙 수 | ID |
|---|---|---|
| 두 표기 없음 | 5 | MOD-20, BND-03, ANI-07, ALT-02, DBG-13 |
| 실측만 있고 코드 없음 | 10 | EXP-60, EXP-63, EXP-64, COL-51, INP-59, INP-60, INP-61, DBG-02, DBG-03, DBG-04 |
| 코드만 있고 실측 없음 | 19 | LAY-70, INP-30, INP-53, INP-55, HOST-47, HOST-54, ALT-08, ALT-10, DBG-05, DBG-07, DBG-10, DBG-11, DBG-14, DBG-20, DBG-21, DBG-23, DBG-26, DBG-28, DBG-29 |
| 둘 다 있으나 자체 실측·클라이언트 분석 짝 미확인 | 3 | INP-58, HOST-55, DBG-22 |

## 근거가 있어도 남는 세부 질문

한계 표현이 있는 규칙 31개 중 27개가 자동 판정에서 두 근거를 갖춘다.

규칙 본문의 한계 표현을 따로 찾았다. 실측 대상이 복합 문장 전체인지 확인한다. 예전 보고나 이미 판정한 항목도 걸릴 수 있다.

| 규칙 | 자동 짝 판정 | 표현 주변 |
|---|---|---|
| MOD-16 | 해당 | …6). 이 토글을 빼면 개발 빌드에서 assert가 난다는 주장이 있다(미검증, 개발 빌드가 없어 확인할 수 없다). Windows 1.26.70.3 릴리스 클라이언트에서는 인벤토리 컨트롤러가 네 탭(con… |
| MOD-20 | 미해당 | …N UI 밖의 우회를 먼저 고른다. 근거는 실측이 아니라 정책 문서다. 확인하지 않은 것: 실제 심사에서 modifications만 쓴 팩도 거부되는지. |
| LAY-14 | 해당 | …fset을 빼도 같은 식이면 처음 열 때 멈췄다(1회, 스레드 위치는 확인하지 않음). 세 요소를 두고 식만 ((#stack - 0) * .015625)로 바꾸자 멈추지 않았고, 개수 32, 64, 1… |
| LAY-57 | 해당 | …내용이 비어도 같게 동작한다. 그 반환값이 이벤트를 가져간다는 뜻인지는 확인하지 못했다. |
| LAY-71 | 해당 | …도 한 칸 거리는 같았지만, 그 병합이 실제 화면 컨트롤에 들어갔는지는 확인하지 못했다(로그에 관련 줄 없음). 휠 입력에서 이 이벤트까지의 호출 경로는 찾지 못했다. |
| LAY-49 | 해당 | …ft_middle 같은 가장자리 앵커는 X만 움직인다(가장자리 앵커는 실측하지 않음). _absolute 이름은 읽지 않는다. |
| BND-30 | 해당 | … 44줄. 16글자 이하는 없음). 그래서 짧은 글에만 쓴다. 제곱근은 재지 않았다. 자기 참조 자체는 Windows 1.26.65.1에서 동작했다. HUD 크기 0 패널에서 ((#st * (1 - (#o… |
| EXP-64 | 미해당 | … 같은 비교를 쓰는 구분자 자르기에도 숫자로 시작하는 값을 넣지 않는다(재지 않음). |
| COL-40 | 해당 | … 안쪽 팩토리는 always로도 비었는데, 그 구성의 라우터 위치는 확인하지 않았다. 같은 라우터 창 안에 1x1 grid 지연 루트(grid ［1,1], #maximum_grid_items를 … |
| COL-41 | 해당 | … $ 변수로 풀어 보는 것으로 보이며, 이 경고가 나는 코드 위치는 확인하지 않았다. |
| INP-14 | 해당 | …도 데이터 소스로 읽고 라디오는 그 인덱스 컬렉션 아이템 바깥에 둔다 (미검증). |
| INP-16 | 해당 | …도 HUD에 넣은 컨트롤은 그려지지 않아, 그 아래에서 입력을 받는지는 확인하지 못했다. 스크롤은 측정 도구의 휠 입력이 닿지 않아 재지 못했다. 모바일에서는 always_accepts_input: tru… |
| INP-20 | 해당 | …처리기가 없는 ID에 아무 처리기도 부르지 않는다. 서버로 가는 패킷은 재지 않았다. |
| INP-21 | 해당 | …er_select, 범퍼가 menu_tab_left/right다 (미검증). |
| INP-22 | 해당 | …IDE_STOP인 버튼에서 위 키는 포커스를 옮기지 않았다(게임패드는 재지 않음). 컨테이너 단위로는 focus_container: true와 focus_container_custom_*(othe… |
| INP-38 | 해당 | …눌렸다. 그래서 끌기 값이 바뀐 틱의 탭 칸 눌림은 서버에서 버린다 {미검증} (모의만). |
| INP-29 | 해당 | … 않았고, 제출 버튼과 closeAllForms는 그대로 동작했다. 재지 않은 것: 게임패드 B, Android 뒤로가기. |
| INP-30 | 미해당 | …지만, 목록은 화면 객체 vtable의 가상 함수로만 나가고 받는 곳은 확인하지 못했다. 확인하지 않은 것: HUD 버튼의 터치 표시를 막는지. |
| INP-51 | 해당 | … 이하일 때만 글자를 받는다. 어느 속성이 한 줄 제한 모드를 켜는지는 확인하지 않았다. text_type은 INP-47을 본다. |
| INP-59 | 미해당 | …이 나가지 않았고, 한 회차에서는 36번 중 2번의 방향이 틀렸다(원인 미확인). 앞선 측정에서는 한 번 민 것이 두 번 들어온 경우가 1번 있어, 스크립트에서 같은 틱의 중복을 합친다. 터치에서는 누름이 … |
| TXT-37 | 해당 | …일을 바꾸려면 전역 리소스 팩으로 넣어야 하는 것으로 보이나 그 경우는 재지 않았다. |
| ANI-38 | 해당 | …nderer가 그려지고 99부터는 둘 다 그려지지 않았다(95~98은 시험하지 않음, 바닐라 상자 패널 쪽 조상은 합에 넣지 않음). live_horse_renderer는 합과 상관없이 그려졌다(모바일… |
| ANI-24 | 해당 | …까지 256, 1.26.40에서 850, 1.26.50에서 852였다 (미검증). 블록(음수 ID)은 밀리지 않는다. 1.26.70.3에서 커스텀 블록 3개를 더해도 -1235~-1274의 바닐라 블록은 그… |
| HOST-12 | 해당 | … 슬라이더가 숨겨진 채 생성되어도 이 assert가 난다는 기록이 있다(미검증). |
| HOST-13 | 해당 | … 등록되지 않는다. 드롭다운을 숨긴 채 다른 버튼이 값을 바꾸는 구성은 재지 않았다. |
| HOST-24 | 해당 | ….26.65). NPC 편집 화면(NBT)으로 9개까지 늘린다는 주장은 재지 않았다. |
| HOST-52 | 해당 | …지 못하게 할 수 있다는 것은 추론이고, 다른 플레이어가 누르는 경우는 시험하지 않았다. Android 1.26.52.3과 Windows 1.26.63 클라이언트를 읽은 것이고, Windows 1.26.70… |
| HOST-37 | 해당 | …았다. 설정의 HUD 불투명도도 따르는 것은 코드 근거뿐이고 게임에서는 재지 않았다: #hud_alpha는 gfx_interface_opacity(또는 화면 분할용 gfx_splitscreen_in… |
| HOST-40 | 해당 | … 화면을 건너뛰는 조건 하나의 뜻을 읽지 못했고 지연이 있는 서버에서는 재지 않았으므로, UserBusy가 오면 몇 틱 뒤에 다시 보낸다. 문자열 =는 바이트를 그대로 비교하므로 접미 코드의 §도… |
| ALT-12 | 해당 | …록 아이콘에도 반영될 것이다(Ore UI가 스스로 그리는 아이콘은 따로 확인하지 않음). 번들 자체 이미지(/hbui/assets/)와 폰트(gui/dist/hbui/fonts)는 설치 폴더에서 읽어… |
| DBG-40 | 해당 | …스페이스, 속성 이름에 %가 있으면 줄이 깨질 수 있다(코드 추론, 실측하지 않음). |

## 원문과 후속 작업

| 규칙 | 판정 | 코드 종류 | 다음 확인 |
|---|---|---|---|
| [MOD-20](../../rules/02-modifying-vanilla.json#L348) | unverified | — | 배포 지침 원문과 적용 대상 확인 |
| [LAY-70](../../rules/03-controls-and-layout.json#L985) | unverified | binary | 해당 화면·기기에서 대조군과 실측 |
| [BND-03](../../rules/04-bindings.json#L44) | unverified | — | 표본 버전 고정 후 재집계 |
| [EXP-60](../../rules/05-expressions.json#L892) | observed | — | 문자열 처리 경로 대조 |
| [EXP-63](../../rules/05-expressions.json#L928) | observed | — | 문자열 처리 경로 대조 |
| [EXP-64](../../rules/05-expressions.json#L940) | partial | — | 문자열 처리 경로 대조 |
| [COL-34](../../rules/06-collections-and-factory.json#L469) | conflict | binary | 충돌별 대조군은 연구 목록 참조 |
| [COL-51](../../rules/06-collections-and-factory.json#L775) | observed | — | 문자열 처리 경로 대조 |
| [INP-30](../../rules/07-input-buttons-toggles.json#L699) | unverified | binary | 해당 화면·기기에서 대조군과 실측 |
| [INP-53](../../rules/07-input-buttons-toggles.json#L775) | unverified | binary | 해당 화면·기기에서 대조군과 실측 |
| [INP-55](../../rules/07-input-buttons-toggles.json#L799) | unverified | binary | 해당 화면·기기에서 대조군과 실측 |
| [INP-58](../../rules/07-input-buttons-toggles.json#L835) | observed | binary | 해당 화면·기기에서 대조군과 실측 |
| [INP-59](../../rules/07-input-buttons-toggles.json#L850) | observed | — | 문자열 처리 경로 대조 |
| [INP-60](../../rules/07-input-buttons-toggles.json#L864) | observed | — | 문자열 처리 경로 대조 |
| [INP-61](../../rules/07-input-buttons-toggles.json#L878) | observed | — | 문자열 처리 경로 대조 |
| [ANI-06](../../rules/09-images-and-animation.json#L93) | conflict | binary | 충돌별 대조군은 연구 목록 참조 |
| [ANI-07](../../rules/09-images-and-animation.json#L110) | unverified | — | 표본 버전 고정 후 재집계 |
| [HOST-17](../../rules/10-screen-hosts-and-data.json#L261) | conflict | binary | 충돌별 대조군은 연구 목록 참조 |
| [HOST-47](../../rules/10-screen-hosts-and-data.json#L588) | unverified | binary | 해당 화면·기기에서 대조군과 실측 |
| [HOST-54](../../rules/10-screen-hosts-and-data.json#L836) | unverified | binary | M-N05~07과 속성별로 연결 |
| [HOST-55](../../rules/10-screen-hosts-and-data.json#L848) | observed | binary | 해당 화면·기기에서 대조군과 실측 |
| [ALT-02](../../rules/12-alternatives.json#L27) | unverified | — | 같은 팩을 순서별로 비교 |
| [ALT-08](../../rules/12-alternatives.json#L117) | unverified | binary | 해당 화면·기기에서 대조군과 실측 |
| [ALT-10](../../rules/12-alternatives.json#L147) | unverified | source | 해당 화면·기기에서 대조군과 실측 |
| [DBG-02](../../rules/13-debugging-and-versions.json#L26) | observed | — | 도구 버전과 재현 로그 대조 |
| [DBG-03](../../rules/13-debugging-and-versions.json#L40) | observed | — | 도구 버전과 재현 로그 대조 |
| [DBG-04](../../rules/13-debugging-and-versions.json#L54) | observed | — | 도구 버전과 재현 로그 대조 |
| [DBG-05](../../rules/13-debugging-and-versions.json#L68) | unverified | source | 도구 버전과 재현 로그 대조 |
| [DBG-07](../../rules/13-debugging-and-versions.json#L98) | unverified | binary | 도구 버전과 재현 로그 대조 |
| [DBG-10](../../rules/13-debugging-and-versions.json#L144) | unverified | source | 도구 버전과 재현 로그 대조 |
| [DBG-11](../../rules/13-debugging-and-versions.json#L159) | unverified | source | 도구 버전과 재현 로그 대조 |
| [DBG-13](../../rules/13-debugging-and-versions.json#L191) | unverified | — | 도구 버전과 재현 로그 대조 |
| [DBG-14](../../rules/13-debugging-and-versions.json#L205) | unverified | source | 도구 버전과 재현 로그 대조 |
| [DBG-20](../../rules/13-debugging-and-versions.json#L298) | unverified | source | 도구 버전과 재현 로그 대조 |
| [DBG-21](../../rules/13-debugging-and-versions.json#L313) | unverified | source | 도구 버전과 재현 로그 대조 |
| [DBG-22](../../rules/13-debugging-and-versions.json#L327) | observed | source | 도구 버전과 재현 로그 대조 |
| [DBG-23](../../rules/13-debugging-and-versions.json#L399) | unverified | source | 도구 버전과 재현 로그 대조 |
| [DBG-26](../../rules/13-debugging-and-versions.json#L446) | unverified | binary | 도구 버전과 재현 로그 대조 |
| [DBG-28](../../rules/13-debugging-and-versions.json#L478) | unverified | binary | 도구 버전과 재현 로그 대조 |
| [DBG-29](../../rules/13-debugging-and-versions.json#L493) | unverified | source | 도구 버전과 재현 로그 대조 |

규칙 충돌은 COL-34, ANI-06, HOST-17이다. C-33에 연결된 두 규칙과 별도로 COL-34를 추적한다. [추가 실측 질문](../../docs/json-ui/conflicts.mdx#a3-실측-필요-목록)도 별도로 확인한다.
