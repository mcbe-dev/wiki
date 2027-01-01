# 서버 UI와 인벤토리

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 29쪽 중 본문 27쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### B · 인벤토리 위젯과 실제 입력 구별

Slot Dock의 패널 배치 검사로 J 버튼의 서버 이벤트까지 판단할 수 없다. R152 B/C의 메뉴 설정도 입력을 바꾼다.

**완료 기준**  Slot Dock에서 무입력·실제 점프·가상 버튼을 따로 녹화한다. R152는 기본 폼과 입력 통과 폼의 응답·이동을 별도 기록하고 결과를 합치지 않는다.

[slot-dock.mdx L20](../../docs/design/invui/slot-dock.mdx#L20) · [README.md L26](../../native-notes/r101-160/README.md#L26)

## 주제 보강 후보

- [인벤토리 메뉴의 재접속 복구](../../docs/server-ui/inventory-menus.mdx) — 테스트 월드에서 닫기와 재접속 뒤 UI 표시와 서버의 확정 상태를 대조한다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 91 |
| 네이티브 참조 | 28 |
| 두 신호가 같은 행 | 3 |
| 코드 표기 | 35 |
| 바닐라 표기 | 3 |
| 작동팩 표기 | 1 |
| 문서 표기 | 7 |
| 커뮤니티 언급 | 14 |
| 추론 표기 | 29 |
| 실측과 버전 언급 | 26 |
| 실측과 환경 언급 | 33 |
| 재현 자료 경로 | 284 |
| 추가 확인 후보 | 120 |
| 충돌 표시 후보 | 3 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [design/hud-item-icons](../../docs/design/hud-item-icons.mdx) | 1 | 1 | 0 | 1 | 0 | 1 |
| [design/hud-routing](../../docs/design/hud-routing.mdx) | 0 | 0 | 0 | 0 | 0 | 0 |
| [design/invui/block-buttons](../../docs/design/invui/block-buttons.mdx) | 1 | 1 | 0 | 1 | 1 | 1 |
| [design/invui/container-button-scope](../../docs/design/invui/container-button-scope.mdx) | 1 | 2 | 0 | 3 | 1 | 1 |
| [design/invui/ddui/basic-components](../../docs/design/invui/ddui/basic-components.mdx) | 0 | 0 | 0 | 2 | 1 | 1 |
| [design/invui/ddui/enhanced-components](../../docs/design/invui/ddui/enhanced-components.mdx) | 0 | 0 | 0 | 1 | 1 | 1 |
| [design/invui/ddui/slider](../../docs/design/invui/ddui/slider.mdx) | 0 | 0 | 0 | 6 | 1 | 1 |
| [design/invui/entity-inventory-ui](../../docs/design/invui/entity-inventory-ui.mdx) | 1 | 3 | 3 | 25 | 5 | 5 |
| [design/invui/hotbar-swap-buttons](../../docs/design/invui/hotbar-swap-buttons.mdx) | 0 | 0 | 0 | 3 | 1 | 1 |
| [design/invui/input-interception](../../docs/design/invui/input-interception.mdx) | 0 | 0 | 0 | 3 | 2 | 2 |
| [design/invui/inventory-buttons](../../docs/design/invui/inventory-buttons.mdx) | 1 | 1 | 0 | 3 | 2 | 2 |
| [design/invui/inventory-extension-ideas](../../docs/design/invui/inventory-extension-ideas.mdx) | 1 | 3 | 0 | 6 | 0 | 0 |
| [design/invui/menu-press-probes](../../docs/design/invui/menu-press-probes.mdx) | 0 | 0 | 0 | 4 | 1 | 1 |
| [design/invui/player-inventory-slot-count](../../docs/design/invui/player-inventory-slot-count.mdx) | 1 | 4 | 4 | 3 | 0 | 1 |
| [design/invui/slot-dock](../../docs/design/invui/slot-dock.mdx) | 1 | 0 | 1 | 1 | 1 | 2 |
| [design/json-ui-performance/hud-queue](../../docs/design/json-ui-performance/hud-queue.mdx) | 0 | 0 | 0 | 0 | 1 | 1 |
| [design/json-ui-performance/hud-sampling](../../docs/design/json-ui-performance/hud-sampling.mdx) | 0 | 0 | 0 | 0 | 1 | 1 |
| [design/server-form-research-screen](../../docs/design/server-form-research-screen.mdx) | 1 | 0 | 0 | 4 | 2 | 2 |
| [guides/chest-and-inventory-menus](../../docs/guides/chest-and-inventory-menus.mdx) | 1 | 3 | 0 | 3 | 1 | 0 |
| [guides/hud-server-data](../../docs/guides/hud-server-data.mdx) | 2 | 8 | 1 | 2 | 0 | 0 |
| [guides/reskin-server-form](../../docs/guides/reskin-server-form.mdx) | 2 | 4 | 1 | 2 | 0 | 0 |
| [server-ui/chest-ui](../../docs/server-ui/chest-ui.mdx) | 1 | 7 | 4 | 6 | 0 | 0 |
| [server-ui/hud-and-titles](../../docs/server-ui/hud-and-titles.mdx) | 2 | 14 | 3 | 15 | 1 | 2 |
| [server-ui/inventory-menus](../../docs/server-ui/inventory-menus.mdx) | 1 | 25 | 3 | 8 | 0 | 0 |
| [server-ui/modal-forms](../../docs/server-ui/modal-forms.mdx) | 3 | 5 | 3 | 4 | 0 | 0 |
| [server-ui/multiselect](../../docs/server-ui/multiselect.mdx) | 2 | 7 | 0 | 4 | 0 | 0 |
| [server-ui/reskinning-server-forms](../../docs/server-ui/reskinning-server-forms.mdx) | 1 | 3 | 5 | 10 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- design/hud-item-icons ([55](../../docs/design/hud-item-icons.mdx#L55))
- design/invui/block-buttons ([46](../../docs/design/invui/block-buttons.mdx#L46))
- design/invui/container-button-scope ([32](../../docs/design/invui/container-button-scope.mdx#L32), [50](../../docs/design/invui/container-button-scope.mdx#L50), [51](../../docs/design/invui/container-button-scope.mdx#L51))
- design/invui/ddui/basic-components ([20](../../docs/design/invui/ddui/basic-components.mdx#L20), [22](../../docs/design/invui/ddui/basic-components.mdx#L22))
- design/invui/ddui/enhanced-components ([34](../../docs/design/invui/ddui/enhanced-components.mdx#L34))
- design/invui/ddui/slider ([119](../../docs/design/invui/ddui/slider.mdx#L119), [149](../../docs/design/invui/ddui/slider.mdx#L149), [157](../../docs/design/invui/ddui/slider.mdx#L157), [239](../../docs/design/invui/ddui/slider.mdx#L239), [265](../../docs/design/invui/ddui/slider.mdx#L265), [289](../../docs/design/invui/ddui/slider.mdx#L289))
- design/invui/entity-inventory-ui ([55](../../docs/design/invui/entity-inventory-ui.mdx#L55), [69](../../docs/design/invui/entity-inventory-ui.mdx#L69), [111](../../docs/design/invui/entity-inventory-ui.mdx#L111), [112](../../docs/design/invui/entity-inventory-ui.mdx#L112), [176](../../docs/design/invui/entity-inventory-ui.mdx#L176), [177](../../docs/design/invui/entity-inventory-ui.mdx#L177), [236](../../docs/design/invui/entity-inventory-ui.mdx#L236), [260](../../docs/design/invui/entity-inventory-ui.mdx#L260), [264](../../docs/design/invui/entity-inventory-ui.mdx#L264), [288](../../docs/design/invui/entity-inventory-ui.mdx#L288), [336](../../docs/design/invui/entity-inventory-ui.mdx#L336), [364](../../docs/design/invui/entity-inventory-ui.mdx#L364), [378](../../docs/design/invui/entity-inventory-ui.mdx#L378), [391](../../docs/design/invui/entity-inventory-ui.mdx#L391), [393](../../docs/design/invui/entity-inventory-ui.mdx#L393), [411](../../docs/design/invui/entity-inventory-ui.mdx#L411), [421](../../docs/design/invui/entity-inventory-ui.mdx#L421), [448](../../docs/design/invui/entity-inventory-ui.mdx#L448), [636](../../docs/design/invui/entity-inventory-ui.mdx#L636), [644](../../docs/design/invui/entity-inventory-ui.mdx#L644), [647](../../docs/design/invui/entity-inventory-ui.mdx#L647), [770](../../docs/design/invui/entity-inventory-ui.mdx#L770), [773](../../docs/design/invui/entity-inventory-ui.mdx#L773), [774](../../docs/design/invui/entity-inventory-ui.mdx#L774), [775](../../docs/design/invui/entity-inventory-ui.mdx#L775), [776](../../docs/design/invui/entity-inventory-ui.mdx#L776))
- design/invui/hotbar-swap-buttons ([109](../../docs/design/invui/hotbar-swap-buttons.mdx#L109), [113](../../docs/design/invui/hotbar-swap-buttons.mdx#L113), [115](../../docs/design/invui/hotbar-swap-buttons.mdx#L115))
- design/invui/input-interception ([102](../../docs/design/invui/input-interception.mdx#L102), [122](../../docs/design/invui/input-interception.mdx#L122), [126](../../docs/design/invui/input-interception.mdx#L126))
- design/invui/inventory-buttons ([32](../../docs/design/invui/inventory-buttons.mdx#L32), [38](../../docs/design/invui/inventory-buttons.mdx#L38), [40](../../docs/design/invui/inventory-buttons.mdx#L40))
- design/invui/inventory-extension-ideas ([12](../../docs/design/invui/inventory-extension-ideas.mdx#L12), [97](../../docs/design/invui/inventory-extension-ideas.mdx#L97), [110](../../docs/design/invui/inventory-extension-ideas.mdx#L110), [147](../../docs/design/invui/inventory-extension-ideas.mdx#L147), [192](../../docs/design/invui/inventory-extension-ideas.mdx#L192), [220](../../docs/design/invui/inventory-extension-ideas.mdx#L220))
- design/invui/menu-press-probes ([158](../../docs/design/invui/menu-press-probes.mdx#L158), [160](../../docs/design/invui/menu-press-probes.mdx#L160), [161](../../docs/design/invui/menu-press-probes.mdx#L161), [163](../../docs/design/invui/menu-press-probes.mdx#L163))
- design/invui/player-inventory-slot-count ([12](../../docs/design/invui/player-inventory-slot-count.mdx#L12), [56](../../docs/design/invui/player-inventory-slot-count.mdx#L56), [106](../../docs/design/invui/player-inventory-slot-count.mdx#L106))
- design/invui/slot-dock ([20](../../docs/design/invui/slot-dock.mdx#L20))
- design/server-form-research-screen ([130](../../docs/design/server-form-research-screen.mdx#L130), [139](../../docs/design/server-form-research-screen.mdx#L139), [141](../../docs/design/server-form-research-screen.mdx#L141), [192](../../docs/design/server-form-research-screen.mdx#L192))
- guides/chest-and-inventory-menus ([360](../../docs/guides/chest-and-inventory-menus.mdx#L360), [402](../../docs/guides/chest-and-inventory-menus.mdx#L402), [406](../../docs/guides/chest-and-inventory-menus.mdx#L406))
- guides/hud-server-data ([124](../../docs/guides/hud-server-data.mdx#L124), [177](../../docs/guides/hud-server-data.mdx#L177))
- guides/reskin-server-form ([360](../../docs/guides/reskin-server-form.mdx#L360), [402](../../docs/guides/reskin-server-form.mdx#L402), [407](../../docs/guides/reskin-server-form.mdx#L407))
- server-ui/chest-ui ([83](../../docs/server-ui/chest-ui.mdx#L83), [157](../../docs/server-ui/chest-ui.mdx#L157), [171](../../docs/server-ui/chest-ui.mdx#L171), [188](../../docs/server-ui/chest-ui.mdx#L188), [202](../../docs/server-ui/chest-ui.mdx#L202), [246](../../docs/server-ui/chest-ui.mdx#L246))
- server-ui/hud-and-titles ([312](../../docs/server-ui/hud-and-titles.mdx#L312), [334](../../docs/server-ui/hud-and-titles.mdx#L334), [351](../../docs/server-ui/hud-and-titles.mdx#L351), [382](../../docs/server-ui/hud-and-titles.mdx#L382), [541](../../docs/server-ui/hud-and-titles.mdx#L541), [552](../../docs/server-ui/hud-and-titles.mdx#L552), [561](../../docs/server-ui/hud-and-titles.mdx#L561), [577](../../docs/server-ui/hud-and-titles.mdx#L577), [604](../../docs/server-ui/hud-and-titles.mdx#L604), [654](../../docs/server-ui/hud-and-titles.mdx#L654), [664](../../docs/server-ui/hud-and-titles.mdx#L664), [772](../../docs/server-ui/hud-and-titles.mdx#L772), [796](../../docs/server-ui/hud-and-titles.mdx#L796), [810](../../docs/server-ui/hud-and-titles.mdx#L810), [830](../../docs/server-ui/hud-and-titles.mdx#L830))
- server-ui/inventory-menus ([134](../../docs/server-ui/inventory-menus.mdx#L134), [241](../../docs/server-ui/inventory-menus.mdx#L241), [243](../../docs/server-ui/inventory-menus.mdx#L243), [333](../../docs/server-ui/inventory-menus.mdx#L333), [353](../../docs/server-ui/inventory-menus.mdx#L353), [382](../../docs/server-ui/inventory-menus.mdx#L382), [435](../../docs/server-ui/inventory-menus.mdx#L435), [478](../../docs/server-ui/inventory-menus.mdx#L478))
- server-ui/modal-forms ([115](../../docs/server-ui/modal-forms.mdx#L115), [174](../../docs/server-ui/modal-forms.mdx#L174), [176](../../docs/server-ui/modal-forms.mdx#L176), [282](../../docs/server-ui/modal-forms.mdx#L282))
- server-ui/multiselect ([75](../../docs/server-ui/multiselect.mdx#L75), [140](../../docs/server-ui/multiselect.mdx#L140), [147](../../docs/server-ui/multiselect.mdx#L147), [148](../../docs/server-ui/multiselect.mdx#L148))
- server-ui/reskinning-server-forms ([135](../../docs/server-ui/reskinning-server-forms.mdx#L135), [165](../../docs/server-ui/reskinning-server-forms.mdx#L165), [226](../../docs/server-ui/reskinning-server-forms.mdx#L226), [264](../../docs/server-ui/reskinning-server-forms.mdx#L264), [313](../../docs/server-ui/reskinning-server-forms.mdx#L313), [416](../../docs/server-ui/reskinning-server-forms.mdx#L416), [480](../../docs/server-ui/reskinning-server-forms.mdx#L480), [515](../../docs/server-ui/reskinning-server-forms.mdx#L515), [544](../../docs/server-ui/reskinning-server-forms.mdx#L544), [594](../../docs/server-ui/reskinning-server-forms.mdx#L594), [663](../../docs/server-ui/reskinning-server-forms.mdx#L663))
