# 블록

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 14쪽 중 본문 5쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 청크를 다시 불러올 때 기계의 생산 시각과 수량

상태 변경 뒤 첫 호출과 반복 전환을 확인했다. 같은 주기여도 초기 스폰 이후 첫 호출은 블록에 따라 달랐다.

**완료 기준**  다음 작업까지 남은 시간이 다른 두 기계를 청크에서 내렸다 다시 불러온다. 마지막 호출과 재진입 첫 호출, 실제 생산량을 계속 로드한 대조군과 비교한다.

[blocks.mdx L199](../../docs/content/blocks.mdx#L199) · [blocks.mdx L153](../../docs/content/blocks.mdx#L153) · [custom-block-addon.mdx L151](../../docs/guides/custom-block-addon.mdx#L151) · [blocks.mdx L185](../../docs/content/blocks.mdx#L185)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 63 |
| 네이티브 참조 | 15 |
| 두 신호가 같은 행 | 6 |
| 코드 표기 | 17 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 0 |
| 문서 표기 | 13 |
| 커뮤니티 언급 | 46 |
| 추론 표기 | 1 |
| 실측과 버전 언급 | 44 |
| 실측과 환경 언급 | 29 |
| 재현 자료 경로 | 57 |
| 추가 확인 후보 | 32 |
| 충돌 표시 후보 | 5 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/blocks-reports-definition](../../docs/content/blocks-reports-definition.mdx) | 1 | 1 | 2 | 4 | 0 | 0 |
| [content/blocks-reports-rendering](../../docs/content/blocks-reports-rendering.mdx) | 1 | 4 | 1 | 7 | 0 | 0 |
| [content/blocks](../../docs/content/blocks.mdx) | 3 | 44 | 10 | 18 | 0 | 0 |
| [guides/connected-glass](../../docs/guides/connected-glass.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [guides/custom-block-addon](../../docs/guides/custom-block-addon.mdx) | 3 | 13 | 2 | 2 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/blocks-reports-definition ([52](../../docs/content/blocks-reports-definition.mdx#L52), [99](../../docs/content/blocks-reports-definition.mdx#L99), [167](../../docs/content/blocks-reports-definition.mdx#L167), [206](../../docs/content/blocks-reports-definition.mdx#L206))
- content/blocks-reports-rendering ([24](../../docs/content/blocks-reports-rendering.mdx#L24), [46](../../docs/content/blocks-reports-rendering.mdx#L46), [48](../../docs/content/blocks-reports-rendering.mdx#L48), [65](../../docs/content/blocks-reports-rendering.mdx#L65), [88](../../docs/content/blocks-reports-rendering.mdx#L88), [89](../../docs/content/blocks-reports-rendering.mdx#L89), [138](../../docs/content/blocks-reports-rendering.mdx#L138), [187](../../docs/content/blocks-reports-rendering.mdx#L187), [231](../../docs/content/blocks-reports-rendering.mdx#L231), [257](../../docs/content/blocks-reports-rendering.mdx#L257))
- content/blocks ([195](../../docs/content/blocks.mdx#L195), [216](../../docs/content/blocks.mdx#L216), [239](../../docs/content/blocks.mdx#L239), [340](../../docs/content/blocks.mdx#L340), [360](../../docs/content/blocks.mdx#L360), [489](../../docs/content/blocks.mdx#L489), [502](../../docs/content/blocks.mdx#L502), [505](../../docs/content/blocks.mdx#L505), [532](../../docs/content/blocks.mdx#L532), [554](../../docs/content/blocks.mdx#L554), [566](../../docs/content/blocks.mdx#L566), [605](../../docs/content/blocks.mdx#L605), [679](../../docs/content/blocks.mdx#L679), [680](../../docs/content/blocks.mdx#L680), [699](../../docs/content/blocks.mdx#L699), [765](../../docs/content/blocks.mdx#L765), [787](../../docs/content/blocks.mdx#L787), [791](../../docs/content/blocks.mdx#L791), [815](../../docs/content/blocks.mdx#L815))
- guides/connected-glass ([23](../../docs/guides/connected-glass.mdx#L23))
- guides/custom-block-addon ([236](../../docs/guides/custom-block-addon.mdx#L236), [252](../../docs/guides/custom-block-addon.mdx#L252))
