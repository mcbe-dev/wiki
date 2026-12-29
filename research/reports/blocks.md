# 블록

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 14쪽 중 본문 5쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 청크를 다시 불러올 때 기계의 생산 시각과 수량

상태 변경 뒤 첫 호출과 반복 전환을 확인했다. 같은 주기여도 초기 스폰 이후 첫 호출은 블록에 따라 달랐다.

**완료 기준**  다음 작업까지 남은 시간이 다른 두 기계를 청크에서 내렸다 다시 불러온다. 마지막 호출과 재진입 첫 호출, 실제 생산량을 계속 로드한 대조군과 비교한다.

[blocks.mdx L198](../../docs/content/blocks.mdx#L198) · [blocks.mdx L152](../../docs/content/blocks.mdx#L152) · [custom-block-addon.mdx L151](../../docs/guides/custom-block-addon.mdx#L151) · [blocks.mdx L184](../../docs/content/blocks.mdx#L184)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 61 |
| 네이티브 참조 | 10 |
| 두 신호가 같은 행 | 5 |
| 코드 표기 | 17 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 0 |
| 문서 표기 | 13 |
| 커뮤니티 언급 | 45 |
| 추론 표기 | 1 |
| 실측과 버전 언급 | 43 |
| 실측과 환경 언급 | 29 |
| 재현 자료 경로 | 21 |
| 추가 확인 후보 | 25 |
| 충돌 표시 후보 | 5 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/blocks-reports-definition](../../docs/content/blocks-reports-definition.mdx) | 1 | 0 | 0 | 3 | 0 | 0 |
| [content/blocks-reports-rendering](../../docs/content/blocks-reports-rendering.mdx) | 1 | 4 | 0 | 6 | 0 | 0 |
| [content/blocks](../../docs/content/blocks.mdx) | 3 | 43 | 8 | 13 | 0 | 0 |
| [guides/connected-glass](../../docs/guides/connected-glass.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [guides/custom-block-addon](../../docs/guides/custom-block-addon.mdx) | 3 | 13 | 2 | 2 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/blocks-reports-definition ([83](../../docs/content/blocks-reports-definition.mdx#L83), [121](../../docs/content/blocks-reports-definition.mdx#L121), [156](../../docs/content/blocks-reports-definition.mdx#L156))
- content/blocks-reports-rendering ([24](../../docs/content/blocks-reports-rendering.mdx#L24), [46](../../docs/content/blocks-reports-rendering.mdx#L46), [48](../../docs/content/blocks-reports-rendering.mdx#L48), [65](../../docs/content/blocks-reports-rendering.mdx#L65), [88](../../docs/content/blocks-reports-rendering.mdx#L88), [89](../../docs/content/blocks-reports-rendering.mdx#L89), [138](../../docs/content/blocks-reports-rendering.mdx#L138), [201](../../docs/content/blocks-reports-rendering.mdx#L201), [227](../../docs/content/blocks-reports-rendering.mdx#L227))
- content/blocks ([194](../../docs/content/blocks.mdx#L194), [215](../../docs/content/blocks.mdx#L215), [238](../../docs/content/blocks.mdx#L238), [339](../../docs/content/blocks.mdx#L339), [359](../../docs/content/blocks.mdx#L359), [477](../../docs/content/blocks.mdx#L477), [480](../../docs/content/blocks.mdx#L480), [507](../../docs/content/blocks.mdx#L507), [529](../../docs/content/blocks.mdx#L529), [541](../../docs/content/blocks.mdx#L541), [580](../../docs/content/blocks.mdx#L580), [654](../../docs/content/blocks.mdx#L654), [655](../../docs/content/blocks.mdx#L655), [694](../../docs/content/blocks.mdx#L694))
- guides/connected-glass ([23](../../docs/guides/connected-glass.mdx#L23))
- guides/custom-block-addon ([236](../../docs/guides/custom-block-addon.mdx#L236), [252](../../docs/guides/custom-block-addon.mdx#L252))
