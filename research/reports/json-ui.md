# JSON UI

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 60쪽 중 본문 42쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 수정한 대조군으로 실제 터치 입력 확인

R131의 기본·hover 구별, R133의 페이드, R140B의 정수 인덱스, R145B의 첫 매핑 범위를 분리한 pad 1.1.0을 준비했다. Windows 판독만으로 모바일 결과를 확정할 수 없다.

**완료 기준**  별도 시험 팩에서 한 요소씩 바꾼다. 실기 터치에서 무입력·hover·눌림·해제를 영상과 이벤트로 구별한 뒤 R146·149·150·159·160에 적용한다.

[README.md L24](../../native-notes/r101-160/README.md#L24) · [ui.mjs L52](../../trials/r101-160/ui.mjs#L52) · [conflicts.mdx L39](../../docs/json-ui/conflicts.mdx#L39)

### A · 같은 네이티브 화면의 길이 갱신과 별도 팩토리 대조

1.26.71.1의 20회에서 93→4를 포함해 두 조건은 현재 길이를 표시했고 visible은 비었다. 스크립트 객체 캐시만 확인했다. 1.26.52의 잔류 원인은 열어 둔다.

**완료 기준**  네이티브 화면이 유지되는 조건과 새로 열리는 조건을 식별하고, 격자와 팩토리에서 각각 보이기 전환 시점과 길이 갱신을 기록한다.

[06-collections-and-factory.json L469](../../rules/06-collections-and-factory.json#L469) · [06-collections-and-factory.json L500](../../rules/06-collections-and-factory.json#L500)

### A · 이미 존재하는 화면 속성 실측을 먼저 연결

HOST-54는 규칙 전체에 measured 표시가 없지만 출처에는 일부 측정이 있다. M-N05와 M-N06도 기본값과 피해 조건을 다룬다.

**완료 기준**  기존 측정과 규칙을 속성별로 대조한다. 캐시 재사용, 즉시 로드, 패드 커서 효과만 새 실험으로 분리하고 미측정 사유를 남긴다.

[10-screen-hosts-and-data.json L836](../../rules/10-screen-hosts-and-data.json#L836) · [results-measure.md L15](../../native-notes/netease-guide/results-measure.md#L15) · [results-reverse.md L21](../../native-notes/netease-guide/results-reverse.md#L21)

## 주제 보강 후보

- [iOS 터치와 화면 배율](../../docs/json-ui/input-buttons-toggles.mdx) — HUD와 컨테이너 입력의 기기별 비교표를 만든다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 92 |
| 네이티브 참조 | 116 |
| 두 신호가 같은 행 | 6 |
| 코드 표기 | 59 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 2 |
| 문서 표기 | 14 |
| 커뮤니티 언급 | 144 |
| 추론 표기 | 31 |
| 실측과 버전 언급 | 60 |
| 실측과 환경 언급 | 60 |
| 재현 자료 경로 | 210 |
| 추가 확인 후보 | 148 |
| 충돌 표시 후보 | 3 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [design/hidden-elements/actor-portrait-renderer](../../docs/design/hidden-elements/actor-portrait-renderer.mdx) | 0 | 0 | 0 | 1 | 1 | 1 |
| [design/json-ui-claims](../../docs/design/json-ui-claims.mdx) | 1 | 0 | 0 | 13 | 1 | 2 |
| [design/json-ui-performance/binding-expression-caching](../../docs/design/json-ui-performance/binding-expression-caching.mdx) | 1 | 0 | 0 | 0 | 1 | 1 |
| [design/json-ui-performance/catalog-lab](../../docs/design/json-ui-performance/catalog-lab.mdx) | 1 | 0 | 1 | 1 | 1 | 2 |
| [design/json-ui-performance/collection-view-order](../../docs/design/json-ui-performance/collection-view-order.mdx) | 0 | 0 | 0 | 3 | 1 | 1 |
| [design/json-ui-performance/field-suite](../../docs/design/json-ui-performance/field-suite.mdx) | 1 | 9 | 1 | 6 | 7 | 8 |
| [design/json-ui-performance/grid-button-list](../../docs/design/json-ui-performance/grid-button-list.mdx) | 0 | 0 | 0 | 1 | 1 | 1 |
| [design/json-ui-performance/motion-lab](../../docs/design/json-ui-performance/motion-lab.mdx) | 1 | 0 | 1 | 1 | 2 | 3 |
| [design/json-ui-performance/radar-lab](../../docs/design/json-ui-performance/radar-lab.mdx) | 1 | 1 | 1 | 1 | 1 | 2 |
| [design/json-ui-performance/shared-grid](../../docs/design/json-ui-performance/shared-grid.mdx) | 1 | 0 | 0 | 2 | 1 | 1 |
| [design/pack-ui-patterns](../../docs/design/pack-ui-patterns.mdx) | 0 | 1 | 0 | 2 | 1 | 2 |
| [design/pack-ui-traces](../../docs/design/pack-ui-traces.mdx) | 0 | 0 | 0 | 0 | 0 | 0 |
| [design/structure-renderer](../../docs/design/structure-renderer.mdx) | 1 | 0 | 0 | 3 | 1 | 1 |
| [design/ui-framework](../../docs/design/ui-framework.mdx) | 0 | 0 | 0 | 4 | 0 | 0 |
| [guides/modify-vanilla-screen](../../docs/guides/modify-vanilla-screen.mdx) | 2 | 2 | 1 | 0 | 0 | 0 |
| [internals/json-ui-engine-findings](../../docs/internals/json-ui-engine-findings.mdx) | 0 | 1 | 12 | 4 | 0 | 1 |
| [json-ui/alternatives](../../docs/json-ui/alternatives.mdx) | 0 | 0 | 2 | 1 | 0 | 0 |
| [json-ui/bindings](../../docs/json-ui/bindings.mdx) | 2 | 14 | 6 | 3 | 0 | 0 |
| [json-ui/chat-images-and-buttons](../../docs/json-ui/chat-images-and-buttons.mdx) | 1 | 0 | 0 | 3 | 0 | 0 |
| [json-ui/checklist](../../docs/json-ui/checklist.mdx) | 0 | 0 | 0 | 2 | 0 | 0 |
| [json-ui/collections-and-factory](../../docs/json-ui/collections-and-factory.mdx) | 2 | 5 | 7 | 5 | 0 | 0 |
| [json-ui/community-reports-hud-and-expressions](../../docs/json-ui/community-reports-hud-and-expressions.mdx) | 0 | 4 | 1 | 7 | 0 | 0 |
| [json-ui/community-reports-screens](../../docs/json-ui/community-reports-screens.mdx) | 0 | 5 | 0 | 17 | 0 | 0 |
| [json-ui/community-reports-versions-and-bugs](../../docs/json-ui/community-reports-versions-and-bugs.mdx) | 0 | 0 | 0 | 5 | 0 | 0 |
| [json-ui/community-reports](../../docs/json-ui/community-reports.mdx) | 0 | 6 | 1 | 5 | 0 | 0 |
| [json-ui/conflicts](../../docs/json-ui/conflicts.mdx) | 2 | 0 | 0 | 1 | 0 | 0 |
| [json-ui/controls-and-layout](../../docs/json-ui/controls-and-layout.mdx) | 2 | 3 | 3 | 7 | 0 | 0 |
| [json-ui/debugging-and-versions](../../docs/json-ui/debugging-and-versions.mdx) | 2 | 0 | 1 | 0 | 0 | 0 |
| [json-ui/expressions](../../docs/json-ui/expressions.mdx) | 2 | 3 | 19 | 2 | 0 | 0 |
| [json-ui/factory-synthesis](../../docs/json-ui/factory-synthesis.mdx) | 2 | 0 | 20 | 3 | 0 | 0 |
| [json-ui/files-and-definitions](../../docs/json-ui/files-and-definitions.mdx) | 2 | 15 | 2 | 9 | 0 | 1 |
| [json-ui/images-and-animation](../../docs/json-ui/images-and-animation.mdx) | 3 | 3 | 11 | 3 | 0 | 1 |
| [json-ui/input-buttons-toggles](../../docs/json-ui/input-buttons-toggles.mdx) | 2 | 7 | 5 | 6 | 0 | 1 |
| [json-ui/modifying-vanilla](../../docs/json-ui/modifying-vanilla.mdx) | 2 | 1 | 2 | 3 | 0 | 0 |
| [json-ui/recipes-toast-and-widgets](../../docs/json-ui/recipes-toast-and-widgets.mdx) | 1 | 1 | 0 | 0 | 0 | 0 |
| [json-ui/recipes](../../docs/json-ui/recipes.mdx) | 1 | 1 | 0 | 1 | 0 | 0 |
| [json-ui/renderers/item](../../docs/json-ui/renderers/item.mdx) | 1 | 1 | 3 | 4 | 0 | 0 |
| [json-ui/renderers/other](../../docs/json-ui/renderers/other.mdx) | 2 | 3 | 3 | 8 | 0 | 1 |
| [json-ui/renderers/player-and-entity](../../docs/json-ui/renderers/player-and-entity.mdx) | 1 | 1 | 2 | 4 | 0 | 0 |
| [json-ui/screen-hosts-and-data](../../docs/json-ui/screen-hosts-and-data.mdx) | 3 | 2 | 4 | 6 | 0 | 0 |
| [json-ui/text-and-localization](../../docs/json-ui/text-and-localization.mdx) | 1 | 3 | 3 | 1 | 0 | 0 |
| [json-ui/value-dictionary](../../docs/json-ui/value-dictionary.mdx) | 1 | 0 | 4 | 0 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- design/hidden-elements/actor-portrait-renderer ([62](../../docs/design/hidden-elements/actor-portrait-renderer.mdx#L62))
- design/json-ui-claims ([16](../../docs/design/json-ui-claims.mdx#L16), [62](../../docs/design/json-ui-claims.mdx#L62), [142](../../docs/design/json-ui-claims.mdx#L142), [156](../../docs/design/json-ui-claims.mdx#L156), [208](../../docs/design/json-ui-claims.mdx#L208), [380](../../docs/design/json-ui-claims.mdx#L380), [435](../../docs/design/json-ui-claims.mdx#L435), [438](../../docs/design/json-ui-claims.mdx#L438), [536](../../docs/design/json-ui-claims.mdx#L536), [545](../../docs/design/json-ui-claims.mdx#L545), [546](../../docs/design/json-ui-claims.mdx#L546), [547](../../docs/design/json-ui-claims.mdx#L547), [549](../../docs/design/json-ui-claims.mdx#L549))
- design/json-ui-performance/catalog-lab ([12](../../docs/design/json-ui-performance/catalog-lab.mdx#L12))
- design/json-ui-performance/collection-view-order ([56](../../docs/design/json-ui-performance/collection-view-order.mdx#L56), [58](../../docs/design/json-ui-performance/collection-view-order.mdx#L58), [88](../../docs/design/json-ui-performance/collection-view-order.mdx#L88))
- design/json-ui-performance/field-suite ([64](../../docs/design/json-ui-performance/field-suite.mdx#L64), [100](../../docs/design/json-ui-performance/field-suite.mdx#L100), [101](../../docs/design/json-ui-performance/field-suite.mdx#L101), [139](../../docs/design/json-ui-performance/field-suite.mdx#L139), [140](../../docs/design/json-ui-performance/field-suite.mdx#L140), [146](../../docs/design/json-ui-performance/field-suite.mdx#L146))
- design/json-ui-performance/grid-button-list ([86](../../docs/design/json-ui-performance/grid-button-list.mdx#L86))
- design/json-ui-performance/motion-lab ([91](../../docs/design/json-ui-performance/motion-lab.mdx#L91))
- design/json-ui-performance/radar-lab ([43](../../docs/design/json-ui-performance/radar-lab.mdx#L43))
- design/json-ui-performance/shared-grid ([58](../../docs/design/json-ui-performance/shared-grid.mdx#L58), [60](../../docs/design/json-ui-performance/shared-grid.mdx#L60))
- design/pack-ui-patterns ([8](../../docs/design/pack-ui-patterns.mdx#L8), [44](../../docs/design/pack-ui-patterns.mdx#L44))
- design/structure-renderer ([15](../../docs/design/structure-renderer.mdx#L15), [52](../../docs/design/structure-renderer.mdx#L52), [58](../../docs/design/structure-renderer.mdx#L58))
- design/ui-framework ([19](../../docs/design/ui-framework.mdx#L19), [21](../../docs/design/ui-framework.mdx#L21), [47](../../docs/design/ui-framework.mdx#L47), [48](../../docs/design/ui-framework.mdx#L48))
- internals/json-ui-engine-findings ([93](../../docs/internals/json-ui-engine-findings.mdx#L93), [133](../../docs/internals/json-ui-engine-findings.mdx#L133), [192](../../docs/internals/json-ui-engine-findings.mdx#L192), [198](../../docs/internals/json-ui-engine-findings.mdx#L198))
- json-ui/alternatives ([125](../../docs/json-ui/alternatives.mdx#L125))
- json-ui/bindings ([263](../../docs/json-ui/bindings.mdx#L263), [357](../../docs/json-ui/bindings.mdx#L357), [367](../../docs/json-ui/bindings.mdx#L367))
- json-ui/chat-images-and-buttons ([19](../../docs/json-ui/chat-images-and-buttons.mdx#L19), [102](../../docs/json-ui/chat-images-and-buttons.mdx#L102), [137](../../docs/json-ui/chat-images-and-buttons.mdx#L137))
- json-ui/checklist ([19](../../docs/json-ui/checklist.mdx#L19), [56](../../docs/json-ui/checklist.mdx#L56))
- json-ui/collections-and-factory ([62](../../docs/json-ui/collections-and-factory.mdx#L62), [343](../../docs/json-ui/collections-and-factory.mdx#L343), [396](../../docs/json-ui/collections-and-factory.mdx#L396), [406](../../docs/json-ui/collections-and-factory.mdx#L406), [454](../../docs/json-ui/collections-and-factory.mdx#L454))
- json-ui/community-reports-hud-and-expressions ([61](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L61), [81](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L81), [104](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L104), [116](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L116), [179](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L179), [285](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L285), [287](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L287), [308](../../docs/json-ui/community-reports-hud-and-expressions.mdx#L308))
- json-ui/community-reports-screens ([16](../../docs/json-ui/community-reports-screens.mdx#L16), [33](../../docs/json-ui/community-reports-screens.mdx#L33), [42](../../docs/json-ui/community-reports-screens.mdx#L42), [50](../../docs/json-ui/community-reports-screens.mdx#L50), [63](../../docs/json-ui/community-reports-screens.mdx#L63), [65](../../docs/json-ui/community-reports-screens.mdx#L65), [76](../../docs/json-ui/community-reports-screens.mdx#L76), [78](../../docs/json-ui/community-reports-screens.mdx#L78), [102](../../docs/json-ui/community-reports-screens.mdx#L102), [126](../../docs/json-ui/community-reports-screens.mdx#L126), [147](../../docs/json-ui/community-reports-screens.mdx#L147), [165](../../docs/json-ui/community-reports-screens.mdx#L165), [166](../../docs/json-ui/community-reports-screens.mdx#L166), [173](../../docs/json-ui/community-reports-screens.mdx#L173), [182](../../docs/json-ui/community-reports-screens.mdx#L182), [183](../../docs/json-ui/community-reports-screens.mdx#L183), [196](../../docs/json-ui/community-reports-screens.mdx#L196), [198](../../docs/json-ui/community-reports-screens.mdx#L198))
- json-ui/community-reports-versions-and-bugs ([29](../../docs/json-ui/community-reports-versions-and-bugs.mdx#L29), [56](../../docs/json-ui/community-reports-versions-and-bugs.mdx#L56), [70](../../docs/json-ui/community-reports-versions-and-bugs.mdx#L70), [74](../../docs/json-ui/community-reports-versions-and-bugs.mdx#L74), [110](../../docs/json-ui/community-reports-versions-and-bugs.mdx#L110))
- json-ui/community-reports ([25](../../docs/json-ui/community-reports.mdx#L25), [50](../../docs/json-ui/community-reports.mdx#L50), [61](../../docs/json-ui/community-reports.mdx#L61), [67](../../docs/json-ui/community-reports.mdx#L67), [80](../../docs/json-ui/community-reports.mdx#L80))
- json-ui/conflicts ([25](../../docs/json-ui/conflicts.mdx#L25), [31](../../docs/json-ui/conflicts.mdx#L31))
- json-ui/controls-and-layout ([72](../../docs/json-ui/controls-and-layout.mdx#L72), [74](../../docs/json-ui/controls-and-layout.mdx#L74), [127](../../docs/json-ui/controls-and-layout.mdx#L127), [242](../../docs/json-ui/controls-and-layout.mdx#L242), [336](../../docs/json-ui/controls-and-layout.mdx#L336), [341](../../docs/json-ui/controls-and-layout.mdx#L341), [351](../../docs/json-ui/controls-and-layout.mdx#L351))
- json-ui/expressions ([389](../../docs/json-ui/expressions.mdx#L389), [434](../../docs/json-ui/expressions.mdx#L434))
- json-ui/factory-synthesis ([50](../../docs/json-ui/factory-synthesis.mdx#L50), [68](../../docs/json-ui/factory-synthesis.mdx#L68), [195](../../docs/json-ui/factory-synthesis.mdx#L195))
- json-ui/files-and-definitions ([251](../../docs/json-ui/files-and-definitions.mdx#L251), [254](../../docs/json-ui/files-and-definitions.mdx#L254), [256](../../docs/json-ui/files-and-definitions.mdx#L256), [260](../../docs/json-ui/files-and-definitions.mdx#L260), [277](../../docs/json-ui/files-and-definitions.mdx#L277), [278](../../docs/json-ui/files-and-definitions.mdx#L278), [292](../../docs/json-ui/files-and-definitions.mdx#L292), [316](../../docs/json-ui/files-and-definitions.mdx#L316), [336](../../docs/json-ui/files-and-definitions.mdx#L336))
- json-ui/images-and-animation ([53](../../docs/json-ui/images-and-animation.mdx#L53), [204](../../docs/json-ui/images-and-animation.mdx#L204), [206](../../docs/json-ui/images-and-animation.mdx#L206))
- json-ui/input-buttons-toggles ([76](../../docs/json-ui/input-buttons-toggles.mdx#L76), [98](../../docs/json-ui/input-buttons-toggles.mdx#L98), [330](../../docs/json-ui/input-buttons-toggles.mdx#L330), [387](../../docs/json-ui/input-buttons-toggles.mdx#L387), [434](../../docs/json-ui/input-buttons-toggles.mdx#L434), [463](../../docs/json-ui/input-buttons-toggles.mdx#L463))
- json-ui/modifying-vanilla ([143](../../docs/json-ui/modifying-vanilla.mdx#L143), [297](../../docs/json-ui/modifying-vanilla.mdx#L297), [302](../../docs/json-ui/modifying-vanilla.mdx#L302))
- json-ui/recipes ([429](../../docs/json-ui/recipes.mdx#L429))
- json-ui/renderers/item ([51](../../docs/json-ui/renderers/item.mdx#L51), [71](../../docs/json-ui/renderers/item.mdx#L71), [87](../../docs/json-ui/renderers/item.mdx#L87), [95](../../docs/json-ui/renderers/item.mdx#L95))
- json-ui/renderers/other ([25](../../docs/json-ui/renderers/other.mdx#L25), [72](../../docs/json-ui/renderers/other.mdx#L72), [78](../../docs/json-ui/renderers/other.mdx#L78), [131](../../docs/json-ui/renderers/other.mdx#L131), [132](../../docs/json-ui/renderers/other.mdx#L132), [140](../../docs/json-ui/renderers/other.mdx#L140), [156](../../docs/json-ui/renderers/other.mdx#L156), [253](../../docs/json-ui/renderers/other.mdx#L253))
- json-ui/renderers/player-and-entity ([149](../../docs/json-ui/renderers/player-and-entity.mdx#L149), [160](../../docs/json-ui/renderers/player-and-entity.mdx#L160), [164](../../docs/json-ui/renderers/player-and-entity.mdx#L164), [220](../../docs/json-ui/renderers/player-and-entity.mdx#L220))
- json-ui/screen-hosts-and-data ([147](../../docs/json-ui/screen-hosts-and-data.mdx#L147), [213](../../docs/json-ui/screen-hosts-and-data.mdx#L213), [257](../../docs/json-ui/screen-hosts-and-data.mdx#L257), [319](../../docs/json-ui/screen-hosts-and-data.mdx#L319), [332](../../docs/json-ui/screen-hosts-and-data.mdx#L332), [465](../../docs/json-ui/screen-hosts-and-data.mdx#L465))
- json-ui/text-and-localization ([98](../../docs/json-ui/text-and-localization.mdx#L98))
