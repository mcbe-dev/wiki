# 블록

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 14쪽 중 본문 5쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 기계의 작동 상태를 바꿀 때 예약된 틱의 처리

Windows 1.26.71.1에서 설치 상태·클릭·직접 파괴와 고정 주기 틱을 대조했다. 상태를 바꿀 때 남은 틱이 중복 지급이나 누락을 만드는지는 미확인이다.

**완료 기준**  항상 같은 훅을 두고 minecraft:tick의 유무와 3틱·9틱 주기를 따로 바꾼다. 바꾸기 직전과 직후의 틱 번호, 추가 실행, 재시작 후 첫 호출을 고정 주기 대조군과 비교한다.

[blocks.mdx L152](../../docs/content/blocks.mdx#L152) · [custom-block-addon.mdx L150](../../docs/guides/custom-block-addon.mdx#L150) · [blocks.mdx L184](../../docs/content/blocks.mdx#L184)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 52 |
| 네이티브 참조 | 9 |
| 두 신호가 같은 행 | 5 |
| 코드 표기 | 14 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 0 |
| 문서 표기 | 13 |
| 커뮤니티 언급 | 45 |
| 추론 표기 | 1 |
| 실측과 버전 언급 | 36 |
| 실측과 환경 언급 | 22 |
| 재현 자료 경로 | 12 |
| 추가 확인 후보 | 19 |
| 충돌 표시 후보 | 5 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/blocks-reports-definition](../../docs/content/blocks-reports-definition.mdx) | 1 | 0 | 0 | 3 | 0 | 0 |
| [content/blocks-reports-rendering](../../docs/content/blocks-reports-rendering.mdx) | 1 | 4 | 0 | 6 | 0 | 0 |
| [content/blocks](../../docs/content/blocks.mdx) | 3 | 36 | 8 | 8 | 0 | 0 |
| [guides/connected-glass](../../docs/guides/connected-glass.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [guides/custom-block-addon](../../docs/guides/custom-block-addon.mdx) | 3 | 11 | 1 | 1 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/blocks-reports-definition ([83](../../docs/content/blocks-reports-definition.mdx#L83), [121](../../docs/content/blocks-reports-definition.mdx#L121), [156](../../docs/content/blocks-reports-definition.mdx#L156))
- content/blocks-reports-rendering ([24](../../docs/content/blocks-reports-rendering.mdx#L24), [46](../../docs/content/blocks-reports-rendering.mdx#L46), [48](../../docs/content/blocks-reports-rendering.mdx#L48), [65](../../docs/content/blocks-reports-rendering.mdx#L65), [88](../../docs/content/blocks-reports-rendering.mdx#L88), [89](../../docs/content/blocks-reports-rendering.mdx#L89), [138](../../docs/content/blocks-reports-rendering.mdx#L138), [201](../../docs/content/blocks-reports-rendering.mdx#L201), [227](../../docs/content/blocks-reports-rendering.mdx#L227))
- content/blocks ([194](../../docs/content/blocks.mdx#L194), [297](../../docs/content/blocks.mdx#L297), [415](../../docs/content/blocks.mdx#L415), [418](../../docs/content/blocks.mdx#L418), [445](../../docs/content/blocks.mdx#L445), [457](../../docs/content/blocks.mdx#L457), [496](../../docs/content/blocks.mdx#L496), [570](../../docs/content/blocks.mdx#L570), [571](../../docs/content/blocks.mdx#L571))
- guides/connected-glass ([23](../../docs/guides/connected-glass.mdx#L23))
- guides/custom-block-addon ([218](../../docs/guides/custom-block-addon.mdx#L218))
