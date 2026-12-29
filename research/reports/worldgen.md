# 월드 생성과 차원

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 33쪽 중 본문 5쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### B · 월드 업데이트 때 방문한 청크가 저장되는 조건

같은 시드의 원본 다섯 개에서 방문한 90곳 중 15곳은 청크 키가 남지 않았다. 이 15곳은 사본에 바뀐 피처가 적용됐다. 차이를 낸 조건은 확인하지 못했다.

**완료 기준**  같은 구역을 같은 시간 방문한 사본에서 읽기 전용, 표식 옆 블록을 수정, 수정 직후 복구를 분리한다. 저장 키와 다음 팩에서의 표식을 대조하고 체류 시간은 별도 축으로 바꾼다.

[worldgen-and-features.mdx L37](../../docs/content/worldgen-and-features.mdx#L37) · [worldgen-and-features.mdx L55](../../docs/content/worldgen-and-features.mdx#L55)

## 주제 보강 후보

- [기존 월드의 생성 규칙 업데이트](../../docs/content/worldgen-and-features.mdx) — 기존 청크와 신규 청크의 생성 차이를 같은 시드에서 확인한다. 제목 일치 0쪽, 소제목 포함 1쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 26 |
| 네이티브 참조 | 1 |
| 두 신호가 같은 행 | 0 |
| 코드 표기 | 7 |
| 바닐라 표기 | 0 |
| 작동팩 표기 | 0 |
| 문서 표기 | 1 |
| 커뮤니티 언급 | 24 |
| 추론 표기 | 0 |
| 실측과 버전 언급 | 13 |
| 실측과 환경 언급 | 12 |
| 재현 자료 경로 | 22 |
| 추가 확인 후보 | 29 |
| 충돌 표시 후보 | 4 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/biomes-and-dimensions](../../docs/content/biomes-and-dimensions.mdx) | 2 | 2 | 1 | 7 | 0 | 0 |
| [content/biomes-reports-dimensions](../../docs/content/biomes-reports-dimensions.mdx) | 0 | 0 | 0 | 5 | 0 | 0 |
| [content/worldgen-and-features](../../docs/content/worldgen-and-features.mdx) | 2 | 14 | 0 | 10 | 0 | 0 |
| [content/worldgen-reports-features](../../docs/content/worldgen-reports-features.mdx) | 0 | 3 | 0 | 7 | 0 | 0 |
| [guides/worldgen-features](../../docs/guides/worldgen-features.mdx) | 2 | 7 | 0 | 0 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/biomes-and-dimensions ([43](../../docs/content/biomes-and-dimensions.mdx#L43), [102](../../docs/content/biomes-and-dimensions.mdx#L102), [109](../../docs/content/biomes-and-dimensions.mdx#L109), [110](../../docs/content/biomes-and-dimensions.mdx#L110), [122](../../docs/content/biomes-and-dimensions.mdx#L122), [123](../../docs/content/biomes-and-dimensions.mdx#L123), [168](../../docs/content/biomes-and-dimensions.mdx#L168))
- content/biomes-reports-dimensions ([21](../../docs/content/biomes-reports-dimensions.mdx#L21), [22](../../docs/content/biomes-reports-dimensions.mdx#L22), [24](../../docs/content/biomes-reports-dimensions.mdx#L24), [25](../../docs/content/biomes-reports-dimensions.mdx#L25), [32](../../docs/content/biomes-reports-dimensions.mdx#L32), [155](../../docs/content/biomes-reports-dimensions.mdx#L155))
- content/worldgen-and-features ([71](../../docs/content/worldgen-and-features.mdx#L71), [119](../../docs/content/worldgen-and-features.mdx#L119), [131](../../docs/content/worldgen-and-features.mdx#L131), [132](../../docs/content/worldgen-and-features.mdx#L132), [191](../../docs/content/worldgen-and-features.mdx#L191), [197](../../docs/content/worldgen-and-features.mdx#L197), [224](../../docs/content/worldgen-and-features.mdx#L224), [264](../../docs/content/worldgen-and-features.mdx#L264), [269](../../docs/content/worldgen-and-features.mdx#L269), [288](../../docs/content/worldgen-and-features.mdx#L288), [359](../../docs/content/worldgen-and-features.mdx#L359))
- content/worldgen-reports-features ([24](../../docs/content/worldgen-reports-features.mdx#L24), [26](../../docs/content/worldgen-reports-features.mdx#L26), [57](../../docs/content/worldgen-reports-features.mdx#L57), [89](../../docs/content/worldgen-reports-features.mdx#L89), [98](../../docs/content/worldgen-reports-features.mdx#L98), [103](../../docs/content/worldgen-reports-features.mdx#L103), [121](../../docs/content/worldgen-reports-features.mdx#L121), [173](../../docs/content/worldgen-reports-features.mdx#L173), [191](../../docs/content/worldgen-reports-features.mdx#L191))
