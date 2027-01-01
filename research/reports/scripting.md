# Script API와 명령

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 17쪽 중 본문 13쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 연속 채굴 중 보호 상태가 바뀔 때의 보상

두 팩의 동기 예외 대조에서 한 번 누르는 동안 before가 여러 번 들어온 입력이 있었다.

**완료 기준**  길게 누르는 동안 허용과 취소를 바꿔 before와 after 횟수, 실제로 사라진 블록과 보상 수량을 대조한다.

[events.mdx L253](../../docs/scripting/events.mdx#L253) · [events.mdx L567](../../docs/scripting/events.mdx#L567) · [events.mdx L87](../../docs/scripting/events.mdx#L87) · [events.mdx L231](../../docs/scripting/events.mdx#L231) · [events.mdx L235](../../docs/scripting/events.mdx#L235)

## 주제 보강 후보

- [팩 제거와 재설치 뒤 저장 데이터](../../docs/scripting/dynamic-properties-and-storage.mdx) — 복제 월드에서 원래 UUID와 새 UUID의 읽기 결과 및 복구 절차를 정리한다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 116 |
| 네이티브 참조 | 28 |
| 두 신호가 같은 행 | 5 |
| 코드 표기 | 96 |
| 바닐라 표기 | 4 |
| 작동팩 표기 | 0 |
| 문서 표기 | 2 |
| 커뮤니티 언급 | 135 |
| 추론 표기 | 17 |
| 실측과 버전 언급 | 75 |
| 실측과 환경 언급 | 75 |
| 재현 자료 경로 | 175 |
| 추가 확인 후보 | 147 |
| 충돌 표시 후보 | 7 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/functions-and-commands](../../docs/content/functions-and-commands.mdx) | 1 | 7 | 2 | 12 | 0 | 1 |
| [guides/script-api-events](../../docs/guides/script-api-events.mdx) | 2 | 3 | 0 | 1 | 0 | 0 |
| [guides/surface-search](../../docs/guides/surface-search.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [scripting/commands](../../docs/scripting/commands.mdx) | 1 | 3 | 1 | 4 | 0 | 0 |
| [scripting/debugging-and-tooling](../../docs/scripting/debugging-and-tooling.mdx) | 1 | 3 | 0 | 1 | 0 | 0 |
| [scripting/dynamic-properties-and-storage](../../docs/scripting/dynamic-properties-and-storage.mdx) | 2 | 19 | 2 | 13 | 0 | 0 |
| [scripting/entities-and-components](../../docs/scripting/entities-and-components.mdx) | 1 | 23 | 9 | 23 | 0 | 0 |
| [scripting/events](../../docs/scripting/events.mdx) | 3 | 33 | 8 | 23 | 0 | 0 |
| [scripting/overview-and-modules](../../docs/scripting/overview-and-modules.mdx) | 2 | 3 | 0 | 3 | 0 | 0 |
| [scripting/pitfalls](../../docs/scripting/pitfalls.mdx) | 0 | 3 | 2 | 4 | 0 | 0 |
| [scripting/server-net-and-admin](../../docs/scripting/server-net-and-admin.mdx) | 3 | 5 | 0 | 4 | 0 | 0 |
| [scripting/versions-and-beta](../../docs/scripting/versions-and-beta.mdx) | 2 | 6 | 0 | 1 | 0 | 1 |
| [scripting/world-and-dimensions](../../docs/scripting/world-and-dimensions.mdx) | 1 | 7 | 4 | 57 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/functions-and-commands ([70](../../docs/content/functions-and-commands.mdx#L70), [87](../../docs/content/functions-and-commands.mdx#L87), [90](../../docs/content/functions-and-commands.mdx#L90), [101](../../docs/content/functions-and-commands.mdx#L101), [139](../../docs/content/functions-and-commands.mdx#L139), [186](../../docs/content/functions-and-commands.mdx#L186), [193](../../docs/content/functions-and-commands.mdx#L193), [238](../../docs/content/functions-and-commands.mdx#L238), [246](../../docs/content/functions-and-commands.mdx#L246), [266](../../docs/content/functions-and-commands.mdx#L266), [282](../../docs/content/functions-and-commands.mdx#L282), [362](../../docs/content/functions-and-commands.mdx#L362))
- guides/script-api-events ([222](../../docs/guides/script-api-events.mdx#L222))
- guides/surface-search ([14](../../docs/guides/surface-search.mdx#L14))
- scripting/commands ([127](../../docs/scripting/commands.mdx#L127), [178](../../docs/scripting/commands.mdx#L178), [183](../../docs/scripting/commands.mdx#L183), [192](../../docs/scripting/commands.mdx#L192))
- scripting/debugging-and-tooling ([154](../../docs/scripting/debugging-and-tooling.mdx#L154), [162](../../docs/scripting/debugging-and-tooling.mdx#L162))
- scripting/dynamic-properties-and-storage ([60](../../docs/scripting/dynamic-properties-and-storage.mdx#L60), [75](../../docs/scripting/dynamic-properties-and-storage.mdx#L75), [77](../../docs/scripting/dynamic-properties-and-storage.mdx#L77), [122](../../docs/scripting/dynamic-properties-and-storage.mdx#L122), [218](../../docs/scripting/dynamic-properties-and-storage.mdx#L218), [273](../../docs/scripting/dynamic-properties-and-storage.mdx#L273), [327](../../docs/scripting/dynamic-properties-and-storage.mdx#L327), [349](../../docs/scripting/dynamic-properties-and-storage.mdx#L349), [363](../../docs/scripting/dynamic-properties-and-storage.mdx#L363), [367](../../docs/scripting/dynamic-properties-and-storage.mdx#L367), [377](../../docs/scripting/dynamic-properties-and-storage.mdx#L377), [379](../../docs/scripting/dynamic-properties-and-storage.mdx#L379), [383](../../docs/scripting/dynamic-properties-and-storage.mdx#L383))
- scripting/entities-and-components ([74](../../docs/scripting/entities-and-components.mdx#L74), [111](../../docs/scripting/entities-and-components.mdx#L111), [128](../../docs/scripting/entities-and-components.mdx#L128), [152](../../docs/scripting/entities-and-components.mdx#L152), [172](../../docs/scripting/entities-and-components.mdx#L172), [188](../../docs/scripting/entities-and-components.mdx#L188), [234](../../docs/scripting/entities-and-components.mdx#L234), [291](../../docs/scripting/entities-and-components.mdx#L291), [316](../../docs/scripting/entities-and-components.mdx#L316), [425](../../docs/scripting/entities-and-components.mdx#L425), [433](../../docs/scripting/entities-and-components.mdx#L433), [462](../../docs/scripting/entities-and-components.mdx#L462), [489](../../docs/scripting/entities-and-components.mdx#L489), [493](../../docs/scripting/entities-and-components.mdx#L493), [530](../../docs/scripting/entities-and-components.mdx#L530), [583](../../docs/scripting/entities-and-components.mdx#L583), [584](../../docs/scripting/entities-and-components.mdx#L584), [588](../../docs/scripting/entities-and-components.mdx#L588), [614](../../docs/scripting/entities-and-components.mdx#L614), [626](../../docs/scripting/entities-and-components.mdx#L626), [640](../../docs/scripting/entities-and-components.mdx#L640), [652](../../docs/scripting/entities-and-components.mdx#L652), [668](../../docs/scripting/entities-and-components.mdx#L668))
- scripting/events ([124](../../docs/scripting/events.mdx#L124), [178](../../docs/scripting/events.mdx#L178), [227](../../docs/scripting/events.mdx#L227), [266](../../docs/scripting/events.mdx#L266), [317](../../docs/scripting/events.mdx#L317), [353](../../docs/scripting/events.mdx#L353), [375](../../docs/scripting/events.mdx#L375), [377](../../docs/scripting/events.mdx#L377), [416](../../docs/scripting/events.mdx#L416), [444](../../docs/scripting/events.mdx#L444), [480](../../docs/scripting/events.mdx#L480), [517](../../docs/scripting/events.mdx#L517), [548](../../docs/scripting/events.mdx#L548), [567](../../docs/scripting/events.mdx#L567), [636](../../docs/scripting/events.mdx#L636), [646](../../docs/scripting/events.mdx#L646), [686](../../docs/scripting/events.mdx#L686), [693](../../docs/scripting/events.mdx#L693), [695](../../docs/scripting/events.mdx#L695), [700](../../docs/scripting/events.mdx#L700), [738](../../docs/scripting/events.mdx#L738), [740](../../docs/scripting/events.mdx#L740), [783](../../docs/scripting/events.mdx#L783), [807](../../docs/scripting/events.mdx#L807))
- scripting/overview-and-modules ([28](../../docs/scripting/overview-and-modules.mdx#L28), [245](../../docs/scripting/overview-and-modules.mdx#L245), [358](../../docs/scripting/overview-and-modules.mdx#L358))
- scripting/pitfalls ([94](../../docs/scripting/pitfalls.mdx#L94), [100](../../docs/scripting/pitfalls.mdx#L100), [186](../../docs/scripting/pitfalls.mdx#L186), [189](../../docs/scripting/pitfalls.mdx#L189))
- scripting/server-net-and-admin ([136](../../docs/scripting/server-net-and-admin.mdx#L136), [149](../../docs/scripting/server-net-and-admin.mdx#L149), [174](../../docs/scripting/server-net-and-admin.mdx#L174), [181](../../docs/scripting/server-net-and-admin.mdx#L181), [202](../../docs/scripting/server-net-and-admin.mdx#L202))
- scripting/versions-and-beta ([135](../../docs/scripting/versions-and-beta.mdx#L135), [230](../../docs/scripting/versions-and-beta.mdx#L230))
- scripting/world-and-dimensions ([108](../../docs/scripting/world-and-dimensions.mdx#L108), [147](../../docs/scripting/world-and-dimensions.mdx#L147), [152](../../docs/scripting/world-and-dimensions.mdx#L152), [167](../../docs/scripting/world-and-dimensions.mdx#L167), [191](../../docs/scripting/world-and-dimensions.mdx#L191), [198](../../docs/scripting/world-and-dimensions.mdx#L198), [216](../../docs/scripting/world-and-dimensions.mdx#L216), [217](../../docs/scripting/world-and-dimensions.mdx#L217), [227](../../docs/scripting/world-and-dimensions.mdx#L227), [253](../../docs/scripting/world-and-dimensions.mdx#L253), [268](../../docs/scripting/world-and-dimensions.mdx#L268), [293](../../docs/scripting/world-and-dimensions.mdx#L293), [308](../../docs/scripting/world-and-dimensions.mdx#L308), [349](../../docs/scripting/world-and-dimensions.mdx#L349), [375](../../docs/scripting/world-and-dimensions.mdx#L375), [391](../../docs/scripting/world-and-dimensions.mdx#L391), [416](../../docs/scripting/world-and-dimensions.mdx#L416), [466](../../docs/scripting/world-and-dimensions.mdx#L466), [468](../../docs/scripting/world-and-dimensions.mdx#L468), [476](../../docs/scripting/world-and-dimensions.mdx#L476), [477](../../docs/scripting/world-and-dimensions.mdx#L477), [486](../../docs/scripting/world-and-dimensions.mdx#L486), [496](../../docs/scripting/world-and-dimensions.mdx#L496), [505](../../docs/scripting/world-and-dimensions.mdx#L505), [514](../../docs/scripting/world-and-dimensions.mdx#L514), [543](../../docs/scripting/world-and-dimensions.mdx#L543), [576](../../docs/scripting/world-and-dimensions.mdx#L576), [607](../../docs/scripting/world-and-dimensions.mdx#L607), [609](../../docs/scripting/world-and-dimensions.mdx#L609), [611](../../docs/scripting/world-and-dimensions.mdx#L611), [618](../../docs/scripting/world-and-dimensions.mdx#L618), [625](../../docs/scripting/world-and-dimensions.mdx#L625), [626](../../docs/scripting/world-and-dimensions.mdx#L626), [628](../../docs/scripting/world-and-dimensions.mdx#L628), [636](../../docs/scripting/world-and-dimensions.mdx#L636), [644](../../docs/scripting/world-and-dimensions.mdx#L644), [646](../../docs/scripting/world-and-dimensions.mdx#L646), [653](../../docs/scripting/world-and-dimensions.mdx#L653), [662](../../docs/scripting/world-and-dimensions.mdx#L662), [680](../../docs/scripting/world-and-dimensions.mdx#L680), [693](../../docs/scripting/world-and-dimensions.mdx#L693), [699](../../docs/scripting/world-and-dimensions.mdx#L699), [700](../../docs/scripting/world-and-dimensions.mdx#L700), [701](../../docs/scripting/world-and-dimensions.mdx#L701), [709](../../docs/scripting/world-and-dimensions.mdx#L709), [718](../../docs/scripting/world-and-dimensions.mdx#L718), [725](../../docs/scripting/world-and-dimensions.mdx#L725), [726](../../docs/scripting/world-and-dimensions.mdx#L726), [739](../../docs/scripting/world-and-dimensions.mdx#L739), [756](../../docs/scripting/world-and-dimensions.mdx#L756), [767](../../docs/scripting/world-and-dimensions.mdx#L767), [781](../../docs/scripting/world-and-dimensions.mdx#L781), [785](../../docs/scripting/world-and-dimensions.mdx#L785), [793](../../docs/scripting/world-and-dimensions.mdx#L793), [836](../../docs/scripting/world-and-dimensions.mdx#L836), [844](../../docs/scripting/world-and-dimensions.mdx#L844), [848](../../docs/scripting/world-and-dimensions.mdx#L848), [850](../../docs/scripting/world-and-dimensions.mdx#L850), [856](../../docs/scripting/world-and-dimensions.mdx#L856))
