# Script API와 명령

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 17쪽 중 본문 13쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 두 팩 사이의 보호 로직과 동기 예외

한 팩 안의 동기 예외 실측과 예외 없는 두 팩의 취소 전달은 확인했다. 첫 팩의 예외가 다른 팩의 실행을 막는지는 두 조건을 결합해 따로 재야 한다.

**완료 기준**  두 팩의 순서를 바꾸고 앞 팩에서 취소 전과 후에 각각 예외를 낸다. 뒤 팩의 호출 여부, 취소값, 최종 블록과 after 횟수를 대조한다.

[events.mdx L203](../../docs/scripting/events.mdx#L203) · [events.mdx L85](../../docs/scripting/events.mdx#L85) · [events.mdx L150](../../docs/scripting/events.mdx#L150) · [events.mdx L154](../../docs/scripting/events.mdx#L154)

## 주제 보강 후보

- [팩 제거와 재설치 뒤 저장 데이터](../../docs/scripting/dynamic-properties-and-storage.mdx) — 복제 월드에서 원래 UUID와 새 UUID의 읽기 결과 및 복구 절차를 정리한다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 62 |
| 네이티브 참조 | 3 |
| 두 신호가 같은 행 | 3 |
| 코드 표기 | 84 |
| 바닐라 표기 | 4 |
| 작동팩 표기 | 0 |
| 문서 표기 | 2 |
| 커뮤니티 언급 | 102 |
| 추론 표기 | 17 |
| 실측과 버전 언급 | 43 |
| 실측과 환경 언급 | 39 |
| 재현 자료 경로 | 46 |
| 추가 확인 후보 | 101 |
| 충돌 표시 후보 | 7 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/functions-and-commands](../../docs/content/functions-and-commands.mdx) | 1 | 7 | 2 | 12 | 0 | 1 |
| [guides/script-api-events](../../docs/guides/script-api-events.mdx) | 2 | 3 | 0 | 1 | 0 | 0 |
| [guides/surface-search](../../docs/guides/surface-search.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [scripting/commands](../../docs/scripting/commands.mdx) | 1 | 2 | 0 | 3 | 0 | 0 |
| [scripting/debugging-and-tooling](../../docs/scripting/debugging-and-tooling.mdx) | 1 | 3 | 0 | 1 | 0 | 0 |
| [scripting/dynamic-properties-and-storage](../../docs/scripting/dynamic-properties-and-storage.mdx) | 2 | 12 | 0 | 8 | 0 | 0 |
| [scripting/entities-and-components](../../docs/scripting/entities-and-components.mdx) | 1 | 7 | 0 | 9 | 0 | 0 |
| [scripting/events](../../docs/scripting/events.mdx) | 3 | 11 | 0 | 7 | 0 | 0 |
| [scripting/overview-and-modules](../../docs/scripting/overview-and-modules.mdx) | 2 | 3 | 0 | 3 | 0 | 0 |
| [scripting/pitfalls](../../docs/scripting/pitfalls.mdx) | 0 | 1 | 1 | 3 | 0 | 0 |
| [scripting/server-net-and-admin](../../docs/scripting/server-net-and-admin.mdx) | 3 | 5 | 0 | 4 | 0 | 0 |
| [scripting/versions-and-beta](../../docs/scripting/versions-and-beta.mdx) | 2 | 5 | 0 | 0 | 0 | 1 |
| [scripting/world-and-dimensions](../../docs/scripting/world-and-dimensions.mdx) | 1 | 2 | 0 | 49 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/functions-and-commands ([70](../../docs/content/functions-and-commands.mdx#L70), [87](../../docs/content/functions-and-commands.mdx#L87), [90](../../docs/content/functions-and-commands.mdx#L90), [99](../../docs/content/functions-and-commands.mdx#L99), [137](../../docs/content/functions-and-commands.mdx#L137), [181](../../docs/content/functions-and-commands.mdx#L181), [188](../../docs/content/functions-and-commands.mdx#L188), [233](../../docs/content/functions-and-commands.mdx#L233), [241](../../docs/content/functions-and-commands.mdx#L241), [261](../../docs/content/functions-and-commands.mdx#L261), [277](../../docs/content/functions-and-commands.mdx#L277), [357](../../docs/content/functions-and-commands.mdx#L357))
- guides/script-api-events ([222](../../docs/guides/script-api-events.mdx#L222))
- guides/surface-search ([14](../../docs/guides/surface-search.mdx#L14))
- scripting/commands ([150](../../docs/scripting/commands.mdx#L150), [155](../../docs/scripting/commands.mdx#L155), [164](../../docs/scripting/commands.mdx#L164))
- scripting/debugging-and-tooling ([157](../../docs/scripting/debugging-and-tooling.mdx#L157), [165](../../docs/scripting/debugging-and-tooling.mdx#L165))
- scripting/dynamic-properties-and-storage ([60](../../docs/scripting/dynamic-properties-and-storage.mdx#L60), [75](../../docs/scripting/dynamic-properties-and-storage.mdx#L75), [77](../../docs/scripting/dynamic-properties-and-storage.mdx#L77), [209](../../docs/scripting/dynamic-properties-and-storage.mdx#L209), [223](../../docs/scripting/dynamic-properties-and-storage.mdx#L223), [227](../../docs/scripting/dynamic-properties-and-storage.mdx#L227), [237](../../docs/scripting/dynamic-properties-and-storage.mdx#L237), [239](../../docs/scripting/dynamic-properties-and-storage.mdx#L239))
- scripting/entities-and-components ([166](../../docs/scripting/entities-and-components.mdx#L166), [174](../../docs/scripting/entities-and-components.mdx#L174), [203](../../docs/scripting/entities-and-components.mdx#L203), [211](../../docs/scripting/entities-and-components.mdx#L211), [267](../../docs/scripting/entities-and-components.mdx#L267), [268](../../docs/scripting/entities-and-components.mdx#L268), [272](../../docs/scripting/entities-and-components.mdx#L272), [296](../../docs/scripting/entities-and-components.mdx#L296), [308](../../docs/scripting/entities-and-components.mdx#L308))
- scripting/events ([170](../../docs/scripting/events.mdx#L170), [203](../../docs/scripting/events.mdx#L203), [268](../../docs/scripting/events.mdx#L268), [285](../../docs/scripting/events.mdx#L285), [292](../../docs/scripting/events.mdx#L292), [294](../../docs/scripting/events.mdx#L294), [299](../../docs/scripting/events.mdx#L299), [314](../../docs/scripting/events.mdx#L314), [316](../../docs/scripting/events.mdx#L316))
- scripting/overview-and-modules ([28](../../docs/scripting/overview-and-modules.mdx#L28), [245](../../docs/scripting/overview-and-modules.mdx#L245), [360](../../docs/scripting/overview-and-modules.mdx#L360))
- scripting/pitfalls ([64](../../docs/scripting/pitfalls.mdx#L64), [150](../../docs/scripting/pitfalls.mdx#L150), [153](../../docs/scripting/pitfalls.mdx#L153))
- scripting/server-net-and-admin ([136](../../docs/scripting/server-net-and-admin.mdx#L136), [149](../../docs/scripting/server-net-and-admin.mdx#L149), [173](../../docs/scripting/server-net-and-admin.mdx#L173), [180](../../docs/scripting/server-net-and-admin.mdx#L180), [199](../../docs/scripting/server-net-and-admin.mdx#L199))
- scripting/versions-and-beta ([204](../../docs/scripting/versions-and-beta.mdx#L204))
- scripting/world-and-dimensions ([108](../../docs/scripting/world-and-dimensions.mdx#L108), [121](../../docs/scripting/world-and-dimensions.mdx#L121), [136](../../docs/scripting/world-and-dimensions.mdx#L136), [143](../../docs/scripting/world-and-dimensions.mdx#L143), [161](../../docs/scripting/world-and-dimensions.mdx#L161), [162](../../docs/scripting/world-and-dimensions.mdx#L162), [171](../../docs/scripting/world-and-dimensions.mdx#L171), [197](../../docs/scripting/world-and-dimensions.mdx#L197), [204](../../docs/scripting/world-and-dimensions.mdx#L204), [218](../../docs/scripting/world-and-dimensions.mdx#L218), [236](../../docs/scripting/world-and-dimensions.mdx#L236), [287](../../docs/scripting/world-and-dimensions.mdx#L287), [289](../../docs/scripting/world-and-dimensions.mdx#L289), [297](../../docs/scripting/world-and-dimensions.mdx#L297), [298](../../docs/scripting/world-and-dimensions.mdx#L298), [309](../../docs/scripting/world-and-dimensions.mdx#L309), [318](../../docs/scripting/world-and-dimensions.mdx#L318), [327](../../docs/scripting/world-and-dimensions.mdx#L327), [356](../../docs/scripting/world-and-dimensions.mdx#L356), [389](../../docs/scripting/world-and-dimensions.mdx#L389), [420](../../docs/scripting/world-and-dimensions.mdx#L420), [422](../../docs/scripting/world-and-dimensions.mdx#L422), [424](../../docs/scripting/world-and-dimensions.mdx#L424), [431](../../docs/scripting/world-and-dimensions.mdx#L431), [438](../../docs/scripting/world-and-dimensions.mdx#L438), [439](../../docs/scripting/world-and-dimensions.mdx#L439), [441](../../docs/scripting/world-and-dimensions.mdx#L441), [449](../../docs/scripting/world-and-dimensions.mdx#L449), [457](../../docs/scripting/world-and-dimensions.mdx#L457), [459](../../docs/scripting/world-and-dimensions.mdx#L459), [466](../../docs/scripting/world-and-dimensions.mdx#L466), [475](../../docs/scripting/world-and-dimensions.mdx#L475), [493](../../docs/scripting/world-and-dimensions.mdx#L493), [506](../../docs/scripting/world-and-dimensions.mdx#L506), [512](../../docs/scripting/world-and-dimensions.mdx#L512), [513](../../docs/scripting/world-and-dimensions.mdx#L513), [514](../../docs/scripting/world-and-dimensions.mdx#L514), [522](../../docs/scripting/world-and-dimensions.mdx#L522), [531](../../docs/scripting/world-and-dimensions.mdx#L531), [538](../../docs/scripting/world-and-dimensions.mdx#L538), [539](../../docs/scripting/world-and-dimensions.mdx#L539), [552](../../docs/scripting/world-and-dimensions.mdx#L552), [569](../../docs/scripting/world-and-dimensions.mdx#L569), [580](../../docs/scripting/world-and-dimensions.mdx#L580), [594](../../docs/scripting/world-and-dimensions.mdx#L594), [598](../../docs/scripting/world-and-dimensions.mdx#L598), [606](../../docs/scripting/world-and-dimensions.mdx#L606), [626](../../docs/scripting/world-and-dimensions.mdx#L626), [630](../../docs/scripting/world-and-dimensions.mdx#L630), [632](../../docs/scripting/world-and-dimensions.mdx#L632), [638](../../docs/scripting/world-and-dimensions.mdx#L638))
