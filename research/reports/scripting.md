# Script API와 명령

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 17쪽 중 본문 13쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 연속 채굴 중 보호 상태가 바뀔 때의 보상

두 팩의 동기 예외 대조에서 한 번 누르는 동안 before가 여러 번 들어온 입력이 있었다.

**완료 기준**  길게 누르는 동안 허용과 취소를 바꿔 before와 after 횟수, 실제로 사라진 블록과 보상 수량을 대조한다.

[events.mdx L252](../../docs/scripting/events.mdx#L252) · [events.mdx L542](../../docs/scripting/events.mdx#L542) · [events.mdx L86](../../docs/scripting/events.mdx#L86) · [events.mdx L230](../../docs/scripting/events.mdx#L230) · [events.mdx L234](../../docs/scripting/events.mdx#L234)

## 주제 보강 후보

- [팩 제거와 재설치 뒤 저장 데이터](../../docs/scripting/dynamic-properties-and-storage.mdx) — 복제 월드에서 원래 UUID와 새 UUID의 읽기 결과 및 복구 절차를 정리한다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 106 |
| 네이티브 참조 | 20 |
| 두 신호가 같은 행 | 3 |
| 코드 표기 | 95 |
| 바닐라 표기 | 4 |
| 작동팩 표기 | 0 |
| 문서 표기 | 3 |
| 커뮤니티 언급 | 103 |
| 추론 표기 | 17 |
| 실측과 버전 언급 | 70 |
| 실측과 환경 언급 | 70 |
| 재현 자료 경로 | 129 |
| 추가 확인 후보 | 132 |
| 충돌 표시 후보 | 7 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/functions-and-commands](../../docs/content/functions-and-commands.mdx) | 1 | 7 | 2 | 12 | 0 | 1 |
| [guides/script-api-events](../../docs/guides/script-api-events.mdx) | 2 | 3 | 0 | 1 | 0 | 0 |
| [guides/surface-search](../../docs/guides/surface-search.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [scripting/commands](../../docs/scripting/commands.mdx) | 1 | 3 | 1 | 4 | 0 | 0 |
| [scripting/debugging-and-tooling](../../docs/scripting/debugging-and-tooling.mdx) | 1 | 3 | 0 | 1 | 0 | 0 |
| [scripting/dynamic-properties-and-storage](../../docs/scripting/dynamic-properties-and-storage.mdx) | 2 | 19 | 2 | 12 | 0 | 0 |
| [scripting/entities-and-components](../../docs/scripting/entities-and-components.mdx) | 1 | 15 | 4 | 16 | 0 | 0 |
| [scripting/events](../../docs/scripting/events.mdx) | 3 | 32 | 6 | 19 | 0 | 0 |
| [scripting/overview-and-modules](../../docs/scripting/overview-and-modules.mdx) | 2 | 3 | 0 | 3 | 0 | 0 |
| [scripting/pitfalls](../../docs/scripting/pitfalls.mdx) | 0 | 3 | 2 | 4 | 0 | 0 |
| [scripting/server-net-and-admin](../../docs/scripting/server-net-and-admin.mdx) | 3 | 5 | 0 | 4 | 0 | 0 |
| [scripting/versions-and-beta](../../docs/scripting/versions-and-beta.mdx) | 2 | 6 | 0 | 1 | 0 | 1 |
| [scripting/world-and-dimensions](../../docs/scripting/world-and-dimensions.mdx) | 1 | 6 | 3 | 54 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/functions-and-commands ([70](../../docs/content/functions-and-commands.mdx#L70), [87](../../docs/content/functions-and-commands.mdx#L87), [90](../../docs/content/functions-and-commands.mdx#L90), [99](../../docs/content/functions-and-commands.mdx#L99), [137](../../docs/content/functions-and-commands.mdx#L137), [181](../../docs/content/functions-and-commands.mdx#L181), [188](../../docs/content/functions-and-commands.mdx#L188), [233](../../docs/content/functions-and-commands.mdx#L233), [241](../../docs/content/functions-and-commands.mdx#L241), [261](../../docs/content/functions-and-commands.mdx#L261), [277](../../docs/content/functions-and-commands.mdx#L277), [357](../../docs/content/functions-and-commands.mdx#L357))
- guides/script-api-events ([222](../../docs/guides/script-api-events.mdx#L222))
- guides/surface-search ([14](../../docs/guides/surface-search.mdx#L14))
- scripting/commands ([127](../../docs/scripting/commands.mdx#L127), [175](../../docs/scripting/commands.mdx#L175), [180](../../docs/scripting/commands.mdx#L180), [189](../../docs/scripting/commands.mdx#L189))
- scripting/debugging-and-tooling ([157](../../docs/scripting/debugging-and-tooling.mdx#L157), [165](../../docs/scripting/debugging-and-tooling.mdx#L165))
- scripting/dynamic-properties-and-storage ([60](../../docs/scripting/dynamic-properties-and-storage.mdx#L60), [75](../../docs/scripting/dynamic-properties-and-storage.mdx#L75), [77](../../docs/scripting/dynamic-properties-and-storage.mdx#L77), [122](../../docs/scripting/dynamic-properties-and-storage.mdx#L122), [218](../../docs/scripting/dynamic-properties-and-storage.mdx#L218), [273](../../docs/scripting/dynamic-properties-and-storage.mdx#L273), [327](../../docs/scripting/dynamic-properties-and-storage.mdx#L327), [349](../../docs/scripting/dynamic-properties-and-storage.mdx#L349), [363](../../docs/scripting/dynamic-properties-and-storage.mdx#L363), [367](../../docs/scripting/dynamic-properties-and-storage.mdx#L367), [377](../../docs/scripting/dynamic-properties-and-storage.mdx#L377), [379](../../docs/scripting/dynamic-properties-and-storage.mdx#L379))
- scripting/entities-and-components ([72](../../docs/scripting/entities-and-components.mdx#L72), [90](../../docs/scripting/entities-and-components.mdx#L90), [106](../../docs/scripting/entities-and-components.mdx#L106), [152](../../docs/scripting/entities-and-components.mdx#L152), [209](../../docs/scripting/entities-and-components.mdx#L209), [318](../../docs/scripting/entities-and-components.mdx#L318), [326](../../docs/scripting/entities-and-components.mdx#L326), [355](../../docs/scripting/entities-and-components.mdx#L355), [382](../../docs/scripting/entities-and-components.mdx#L382), [386](../../docs/scripting/entities-and-components.mdx#L386), [442](../../docs/scripting/entities-and-components.mdx#L442), [443](../../docs/scripting/entities-and-components.mdx#L443), [447](../../docs/scripting/entities-and-components.mdx#L447), [473](../../docs/scripting/entities-and-components.mdx#L473), [485](../../docs/scripting/entities-and-components.mdx#L485), [499](../../docs/scripting/entities-and-components.mdx#L499))
- scripting/events ([123](../../docs/scripting/events.mdx#L123), [177](../../docs/scripting/events.mdx#L177), [226](../../docs/scripting/events.mdx#L226), [265](../../docs/scripting/events.mdx#L265), [316](../../docs/scripting/events.mdx#L316), [352](../../docs/scripting/events.mdx#L352), [391](../../docs/scripting/events.mdx#L391), [419](../../docs/scripting/events.mdx#L419), [455](../../docs/scripting/events.mdx#L455), [492](../../docs/scripting/events.mdx#L492), [523](../../docs/scripting/events.mdx#L523), [542](../../docs/scripting/events.mdx#L542), [607](../../docs/scripting/events.mdx#L607), [624](../../docs/scripting/events.mdx#L624), [631](../../docs/scripting/events.mdx#L631), [633](../../docs/scripting/events.mdx#L633), [638](../../docs/scripting/events.mdx#L638), [674](../../docs/scripting/events.mdx#L674), [676](../../docs/scripting/events.mdx#L676), [701](../../docs/scripting/events.mdx#L701))
- scripting/overview-and-modules ([28](../../docs/scripting/overview-and-modules.mdx#L28), [245](../../docs/scripting/overview-and-modules.mdx#L245), [360](../../docs/scripting/overview-and-modules.mdx#L360))
- scripting/pitfalls ([94](../../docs/scripting/pitfalls.mdx#L94), [100](../../docs/scripting/pitfalls.mdx#L100), [186](../../docs/scripting/pitfalls.mdx#L186), [189](../../docs/scripting/pitfalls.mdx#L189))
- scripting/server-net-and-admin ([136](../../docs/scripting/server-net-and-admin.mdx#L136), [149](../../docs/scripting/server-net-and-admin.mdx#L149), [173](../../docs/scripting/server-net-and-admin.mdx#L173), [180](../../docs/scripting/server-net-and-admin.mdx#L180), [199](../../docs/scripting/server-net-and-admin.mdx#L199))
- scripting/versions-and-beta ([135](../../docs/scripting/versions-and-beta.mdx#L135), [230](../../docs/scripting/versions-and-beta.mdx#L230))
- scripting/world-and-dimensions ([108](../../docs/scripting/world-and-dimensions.mdx#L108), [147](../../docs/scripting/world-and-dimensions.mdx#L147), [152](../../docs/scripting/world-and-dimensions.mdx#L152), [167](../../docs/scripting/world-and-dimensions.mdx#L167), [191](../../docs/scripting/world-and-dimensions.mdx#L191), [198](../../docs/scripting/world-and-dimensions.mdx#L198), [216](../../docs/scripting/world-and-dimensions.mdx#L216), [217](../../docs/scripting/world-and-dimensions.mdx#L217), [226](../../docs/scripting/world-and-dimensions.mdx#L226), [252](../../docs/scripting/world-and-dimensions.mdx#L252), [259](../../docs/scripting/world-and-dimensions.mdx#L259), [273](../../docs/scripting/world-and-dimensions.mdx#L273), [291](../../docs/scripting/world-and-dimensions.mdx#L291), [316](../../docs/scripting/world-and-dimensions.mdx#L316), [366](../../docs/scripting/world-and-dimensions.mdx#L366), [368](../../docs/scripting/world-and-dimensions.mdx#L368), [376](../../docs/scripting/world-and-dimensions.mdx#L376), [377](../../docs/scripting/world-and-dimensions.mdx#L377), [386](../../docs/scripting/world-and-dimensions.mdx#L386), [396](../../docs/scripting/world-and-dimensions.mdx#L396), [405](../../docs/scripting/world-and-dimensions.mdx#L405), [414](../../docs/scripting/world-and-dimensions.mdx#L414), [443](../../docs/scripting/world-and-dimensions.mdx#L443), [476](../../docs/scripting/world-and-dimensions.mdx#L476), [507](../../docs/scripting/world-and-dimensions.mdx#L507), [509](../../docs/scripting/world-and-dimensions.mdx#L509), [511](../../docs/scripting/world-and-dimensions.mdx#L511), [518](../../docs/scripting/world-and-dimensions.mdx#L518), [525](../../docs/scripting/world-and-dimensions.mdx#L525), [526](../../docs/scripting/world-and-dimensions.mdx#L526), [528](../../docs/scripting/world-and-dimensions.mdx#L528), [536](../../docs/scripting/world-and-dimensions.mdx#L536), [544](../../docs/scripting/world-and-dimensions.mdx#L544), [546](../../docs/scripting/world-and-dimensions.mdx#L546), [553](../../docs/scripting/world-and-dimensions.mdx#L553), [562](../../docs/scripting/world-and-dimensions.mdx#L562), [580](../../docs/scripting/world-and-dimensions.mdx#L580), [593](../../docs/scripting/world-and-dimensions.mdx#L593), [599](../../docs/scripting/world-and-dimensions.mdx#L599), [600](../../docs/scripting/world-and-dimensions.mdx#L600), [601](../../docs/scripting/world-and-dimensions.mdx#L601), [609](../../docs/scripting/world-and-dimensions.mdx#L609), [618](../../docs/scripting/world-and-dimensions.mdx#L618), [625](../../docs/scripting/world-and-dimensions.mdx#L625), [626](../../docs/scripting/world-and-dimensions.mdx#L626), [639](../../docs/scripting/world-and-dimensions.mdx#L639), [656](../../docs/scripting/world-and-dimensions.mdx#L656), [667](../../docs/scripting/world-and-dimensions.mdx#L667), [681](../../docs/scripting/world-and-dimensions.mdx#L681), [685](../../docs/scripting/world-and-dimensions.mdx#L685), [693](../../docs/scripting/world-and-dimensions.mdx#L693), [736](../../docs/scripting/world-and-dimensions.mdx#L736), [744](../../docs/scripting/world-and-dimensions.mdx#L744), [748](../../docs/scripting/world-and-dimensions.mdx#L748), [750](../../docs/scripting/world-and-dimensions.mdx#L750), [756](../../docs/scripting/world-and-dimensions.mdx#L756))
