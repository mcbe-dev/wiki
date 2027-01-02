# 아이템과 제작

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 28쪽 중 본문 5쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 하위 경로·파일 대소문자와 기기별 아이템 순서

Windows 1.26.71.1의 추가 8개 월드에서 경로가 같아도 이름이 다르면 둘이 등록됐고, 같은 식별자는 상위 팩만 그림에 반영됐다. 다른 경로 정렬과 모바일은 미확인이다.

**완료 기준**  두 하위 폴더와 대소문자 순서를 바꾼 파일을 넣고 플랫폼별 등록표와 HUD를 비교한다. 서버와 클라이언트가 다른 경우는 별도 기록한다.

[conflicts.mdx L31](../../docs/json-ui/conflicts.mdx#L31) · [09-images-and-animation.json L93](../../rules/09-images-and-animation.json#L93) · [10-screen-hosts-and-data.json L261](../../rules/10-screen-hosts-and-data.json#L261) · [item-aux-id.mdx L55](../../docs/design/item-aux-id.mdx#L55)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 80 |
| 네이티브 참조 | 7 |
| 두 신호가 같은 행 | 1 |
| 코드 표기 | 31 |
| 바닐라 표기 | 2 |
| 작동팩 표기 | 0 |
| 문서 표기 | 1 |
| 커뮤니티 언급 | 41 |
| 추론 표기 | 1 |
| 실측과 버전 언급 | 53 |
| 실측과 환경 언급 | 45 |
| 재현 자료 경로 | 78 |
| 추가 확인 후보 | 38 |
| 충돌 표시 후보 | 9 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/items](../../docs/content/items.mdx) | 3 | 28 | 3 | 15 | 0 | 0 |
| [content/loot-and-trading](../../docs/content/loot-and-trading.mdx) | 2 | 24 | 1 | 9 | 0 | 0 |
| [content/recipes](../../docs/content/recipes.mdx) | 2 | 16 | 3 | 9 | 0 | 0 |
| [design/item-aux-id](../../docs/design/item-aux-id.mdx) | 0 | 3 | 0 | 3 | 3 | 3 |
| [guides/custom-items-3d](../../docs/guides/custom-items-3d.mdx) | 2 | 9 | 0 | 2 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/items ([263](../../docs/content/items.mdx#L263), [272](../../docs/content/items.mdx#L272), [331](../../docs/content/items.mdx#L331), [341](../../docs/content/items.mdx#L341), [460](../../docs/content/items.mdx#L460), [485](../../docs/content/items.mdx#L485), [508](../../docs/content/items.mdx#L508), [514](../../docs/content/items.mdx#L514), [522](../../docs/content/items.mdx#L522), [540](../../docs/content/items.mdx#L540), [553](../../docs/content/items.mdx#L553), [554](../../docs/content/items.mdx#L554), [595](../../docs/content/items.mdx#L595), [636](../../docs/content/items.mdx#L636), [642](../../docs/content/items.mdx#L642), [652](../../docs/content/items.mdx#L652), [662](../../docs/content/items.mdx#L662), [708](../../docs/content/items.mdx#L708), [743](../../docs/content/items.mdx#L743), [810](../../docs/content/items.mdx#L810), [820](../../docs/content/items.mdx#L820), [843](../../docs/content/items.mdx#L843))
- content/loot-and-trading ([230](../../docs/content/loot-and-trading.mdx#L230), [244](../../docs/content/loot-and-trading.mdx#L244), [260](../../docs/content/loot-and-trading.mdx#L260), [274](../../docs/content/loot-and-trading.mdx#L274), [291](../../docs/content/loot-and-trading.mdx#L291), [296](../../docs/content/loot-and-trading.mdx#L296), [299](../../docs/content/loot-and-trading.mdx#L299), [310](../../docs/content/loot-and-trading.mdx#L310), [312](../../docs/content/loot-and-trading.mdx#L312))
- content/recipes ([66](../../docs/content/recipes.mdx#L66), [119](../../docs/content/recipes.mdx#L119), [126](../../docs/content/recipes.mdx#L126), [163](../../docs/content/recipes.mdx#L163), [184](../../docs/content/recipes.mdx#L184), [223](../../docs/content/recipes.mdx#L223), [243](../../docs/content/recipes.mdx#L243), [258](../../docs/content/recipes.mdx#L258), [292](../../docs/content/recipes.mdx#L292))
- design/item-aux-id ([109](../../docs/design/item-aux-id.mdx#L109), [147](../../docs/design/item-aux-id.mdx#L147), [238](../../docs/design/item-aux-id.mdx#L238))
- guides/custom-items-3d ([32](../../docs/guides/custom-items-3d.mdx#L32), [310](../../docs/guides/custom-items-3d.mdx#L310), [329](../../docs/guides/custom-items-3d.mdx#L329))
