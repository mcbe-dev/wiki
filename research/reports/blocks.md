# 블록

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 14쪽 중 본문 5쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 블록 상태 변경 뒤 커스텀 콜백 보존

MCPE-234714 언급이 가이드와 주제 문서에 반복된다. base에만 핸들러가 있는 구성과 퍼뮤테이션이 다른 핸들러를 선언한 구성이 다르다.

**완료 기준**  base 전용, 상태별 추가, 전부 재정의 세 팩에서 놓기·상호작용·상태 전환 횟수를 기록한다. 파일 형식과 게임 빌드를 각각 고정한다.

[blocks.mdx L152](../../docs/content/blocks.mdx#L152) · [custom-block-addon.mdx L150](../../docs/guides/custom-block-addon.mdx#L150)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 50 |
| 네이티브 참조 | 8 |
| 두 신호가 같은 행 | 5 |
| 코드 표기 | 12 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 0 |
| 문서 표기 | 13 |
| 커뮤니티 언급 | 44 |
| 추론 표기 | 1 |
| 실측과 버전 언급 | 36 |
| 실측과 환경 언급 | 22 |
| 재현 자료 경로 | 11 |
| 추가 확인 후보 | 21 |
| 충돌 표시 후보 | 5 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/blocks-reports-definition](../../docs/content/blocks-reports-definition.mdx) | 1 | 0 | 0 | 3 | 0 | 0 |
| [content/blocks-reports-rendering](../../docs/content/blocks-reports-rendering.mdx) | 1 | 4 | 0 | 6 | 0 | 0 |
| [content/blocks](../../docs/content/blocks.mdx) | 3 | 34 | 7 | 10 | 0 | 0 |
| [guides/connected-glass](../../docs/guides/connected-glass.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [guides/custom-block-addon](../../docs/guides/custom-block-addon.mdx) | 3 | 11 | 1 | 1 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/blocks-reports-definition ([81](../../docs/content/blocks-reports-definition.mdx#L81), [119](../../docs/content/blocks-reports-definition.mdx#L119), [154](../../docs/content/blocks-reports-definition.mdx#L154))
- content/blocks-reports-rendering ([24](../../docs/content/blocks-reports-rendering.mdx#L24), [46](../../docs/content/blocks-reports-rendering.mdx#L46), [48](../../docs/content/blocks-reports-rendering.mdx#L48), [65](../../docs/content/blocks-reports-rendering.mdx#L65), [88](../../docs/content/blocks-reports-rendering.mdx#L88), [89](../../docs/content/blocks-reports-rendering.mdx#L89), [138](../../docs/content/blocks-reports-rendering.mdx#L138), [201](../../docs/content/blocks-reports-rendering.mdx#L201), [227](../../docs/content/blocks-reports-rendering.mdx#L227))
- content/blocks ([39](../../docs/content/blocks.mdx#L39), [154](../../docs/content/blocks.mdx#L154), [192](../../docs/content/blocks.mdx#L192), [255](../../docs/content/blocks.mdx#L255), [373](../../docs/content/blocks.mdx#L373), [376](../../docs/content/blocks.mdx#L376), [403](../../docs/content/blocks.mdx#L403), [415](../../docs/content/blocks.mdx#L415), [454](../../docs/content/blocks.mdx#L454), [528](../../docs/content/blocks.mdx#L528), [529](../../docs/content/blocks.mdx#L529))
- guides/connected-glass ([23](../../docs/guides/connected-glass.mdx#L23))
- guides/custom-block-addon ([216](../../docs/guides/custom-block-addon.mdx#L216))
