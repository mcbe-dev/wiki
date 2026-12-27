# 아이템과 제작

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 28쪽 중 본문 5쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 숫자 아이템 ID 경계를 빌드별로 분리

C-33에 연결된 ANI-06과 HOST-17은 같은 문제다. ANI-24는 보조 근거다. 1.26.63의 853과 1.26.70.3의 854를 하나의 전역 임계값으로 쓰면 안 된다.

**완료 기준**  커스텀 아이템 수와 팩 순서별로 경계 전후의 이름, 실제 런타임 ID, 렌더 아이콘을 비교한다. 고정 이름을 대조군으로 둔다.

[conflicts.mdx L31](../../docs/json-ui/conflicts.mdx#L31) · [09-images-and-animation.json L93](../../rules/09-images-and-animation.json#L93) · [10-screen-hosts-and-data.json L261](../../rules/10-screen-hosts-and-data.json#L261)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 55 |
| 네이티브 참조 | 1 |
| 두 신호가 같은 행 | 0 |
| 코드 표기 | 21 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 0 |
| 문서 표기 | 1 |
| 커뮤니티 언급 | 34 |
| 추론 표기 | 1 |
| 실측과 버전 언급 | 38 |
| 실측과 환경 언급 | 31 |
| 재현 자료 경로 | 30 |
| 추가 확인 후보 | 18 |
| 충돌 표시 후보 | 9 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/items](../../docs/content/items.mdx) | 3 | 20 | 0 | 6 | 0 | 0 |
| [content/loot-and-trading](../../docs/content/loot-and-trading.mdx) | 2 | 18 | 1 | 5 | 0 | 0 |
| [content/recipes](../../docs/content/recipes.mdx) | 2 | 8 | 0 | 2 | 0 | 0 |
| [design/item-aux-id](../../docs/design/item-aux-id.mdx) | 0 | 0 | 0 | 3 | 3 | 3 |
| [guides/custom-items-3d](../../docs/guides/custom-items-3d.mdx) | 2 | 9 | 0 | 2 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/items ([212](../../docs/content/items.mdx#L212), [255](../../docs/content/items.mdx#L255), [371](../../docs/content/items.mdx#L371), [380](../../docs/content/items.mdx#L380), [388](../../docs/content/items.mdx#L388), [406](../../docs/content/items.mdx#L406), [419](../../docs/content/items.mdx#L419), [420](../../docs/content/items.mdx#L420), [437](../../docs/content/items.mdx#L437), [447](../../docs/content/items.mdx#L447), [457](../../docs/content/items.mdx#L457), [491](../../docs/content/items.mdx#L491), [535](../../docs/content/items.mdx#L535))
- content/loot-and-trading ([204](../../docs/content/loot-and-trading.mdx#L204), [209](../../docs/content/loot-and-trading.mdx#L209), [212](../../docs/content/loot-and-trading.mdx#L212), [223](../../docs/content/loot-and-trading.mdx#L223), [225](../../docs/content/loot-and-trading.mdx#L225))
- content/recipes ([63](../../docs/content/recipes.mdx#L63), [96](../../docs/content/recipes.mdx#L96))
- design/item-aux-id ([57](../../docs/design/item-aux-id.mdx#L57), [95](../../docs/design/item-aux-id.mdx#L95), [186](../../docs/design/item-aux-id.mdx#L186))
- guides/custom-items-3d ([32](../../docs/guides/custom-items-3d.mdx#L32), [310](../../docs/guides/custom-items-3d.mdx#L310), [329](../../docs/guides/custom-items-3d.mdx#L329))
