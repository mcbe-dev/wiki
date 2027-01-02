# 공통 색인과 복합 연구

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 26쪽 중 본문 12쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### B · UI 실험별로 모델 결과와 게임 관찰 분리

Catalog의 대형 폼 한계와 Motion의 휠·터치는 미확인이다. Radar는 한 명의 로컬 화면 관찰이 있어 미실행으로 일괄 분류할 수 없다.

**완료 기준**  Catalog 선택 ID 일치, Motion 스크롤 복원, Radar 두 관찰자의 표시 지연을 각 키트 버전에 연결한다. 프레임 시간과 전송량을 구별한다.

[catalog-lab.mdx L12](../../docs/design/json-ui-performance/catalog-lab.mdx#L12) · [motion-lab.mdx L91](../../docs/design/json-ui-performance/motion-lab.mdx#L91) · [radar-lab.mdx L35](../../docs/design/json-ui-performance/radar-lab.mdx#L35)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 43 |
| 네이티브 참조 | 509 |
| 두 신호가 같은 행 | 0 |
| 코드 표기 | 23 |
| 바닐라 표기 | 0 |
| 작동팩 표기 | 0 |
| 문서 표기 | 0 |
| 커뮤니티 언급 | 4 |
| 추론 표기 | 3 |
| 실측과 버전 언급 | 13 |
| 실측과 환경 언급 | 15 |
| 재현 자료 경로 | 33 |
| 추가 확인 후보 | 43 |
| 충돌 표시 후보 | 0 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [content/custom-fluids](../../docs/content/custom-fluids.mdx) | 0 | 27 | 9 | 6 | 1 | 2 |
| [design/addon-technique-ideas](../../docs/design/addon-technique-ideas.mdx) | 0 | 0 | 1 | 8 | 0 | 0 |
| [design/boundary-condition-measurements](../../docs/design/boundary-condition-measurements.mdx) | 0 | 0 | 0 | 2 | 0 | 0 |
| [design/content-rendering-claims](../../docs/design/content-rendering-claims.mdx) | 1 | 1 | 0 | 16 | 0 | 1 |
| [design/discovered-techniques](../../docs/design/discovered-techniques.mdx) | 0 | 5 | 0 | 1 | 0 | 0 |
| [design/trail-journal](../../docs/design/trail-journal.mdx) | 0 | 0 | 0 | 1 | 1 | 1 |
| [guides/swipe-gesture](../../docs/guides/swipe-gesture.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [guides/tile-motion](../../docs/guides/tile-motion.mdx) | 0 | 1 | 0 | 1 | 0 | 0 |
| [internals/findings-index](../../docs/internals/findings-index.mdx) | 0 | 0 | 499 | 0 | 0 | 0 |
| [showcase/pocket-2048](../../docs/showcase/pocket-2048.mdx) | 0 | 3 | 0 | 1 | 0 | 0 |
| [showcase/skipstone](../../docs/showcase/skipstone.mdx) | 0 | 4 | 0 | 3 | 0 | 0 |
| [showcase/starwell](../../docs/showcase/starwell.mdx) | 0 | 1 | 0 | 3 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- content/custom-fluids ([23](../../docs/content/custom-fluids.mdx#L23), [24](../../docs/content/custom-fluids.mdx#L24), [25](../../docs/content/custom-fluids.mdx#L25), [27](../../docs/content/custom-fluids.mdx#L27), [228](../../docs/content/custom-fluids.mdx#L228), [311](../../docs/content/custom-fluids.mdx#L311))
- design/addon-technique-ideas ([18](../../docs/design/addon-technique-ideas.mdx#L18), [104](../../docs/design/addon-technique-ideas.mdx#L104), [114](../../docs/design/addon-technique-ideas.mdx#L114), [131](../../docs/design/addon-technique-ideas.mdx#L131), [171](../../docs/design/addon-technique-ideas.mdx#L171), [269](../../docs/design/addon-technique-ideas.mdx#L269), [275](../../docs/design/addon-technique-ideas.mdx#L275), [308](../../docs/design/addon-technique-ideas.mdx#L308))
- design/boundary-condition-measurements ([48](../../docs/design/boundary-condition-measurements.mdx#L48), [59](../../docs/design/boundary-condition-measurements.mdx#L59))
- design/content-rendering-claims ([13](../../docs/design/content-rendering-claims.mdx#L13), [18](../../docs/design/content-rendering-claims.mdx#L18), [90](../../docs/design/content-rendering-claims.mdx#L90), [173](../../docs/design/content-rendering-claims.mdx#L173), [174](../../docs/design/content-rendering-claims.mdx#L174), [198](../../docs/design/content-rendering-claims.mdx#L198), [201](../../docs/design/content-rendering-claims.mdx#L201), [245](../../docs/design/content-rendering-claims.mdx#L245), [265](../../docs/design/content-rendering-claims.mdx#L265), [355](../../docs/design/content-rendering-claims.mdx#L355), [369](../../docs/design/content-rendering-claims.mdx#L369), [392](../../docs/design/content-rendering-claims.mdx#L392), [394](../../docs/design/content-rendering-claims.mdx#L394), [397](../../docs/design/content-rendering-claims.mdx#L397), [424](../../docs/design/content-rendering-claims.mdx#L424), [449](../../docs/design/content-rendering-claims.mdx#L449))
- design/discovered-techniques ([107](../../docs/design/discovered-techniques.mdx#L107))
- design/trail-journal ([41](../../docs/design/trail-journal.mdx#L41))
- guides/swipe-gesture ([183](../../docs/guides/swipe-gesture.mdx#L183))
- guides/tile-motion ([106](../../docs/guides/tile-motion.mdx#L106))
- showcase/pocket-2048 ([112](../../docs/showcase/pocket-2048.mdx#L112))
- showcase/skipstone ([26](../../docs/showcase/skipstone.mdx#L26), [74](../../docs/showcase/skipstone.mdx#L74), [75](../../docs/showcase/skipstone.mdx#L75))
- showcase/starwell ([70](../../docs/showcase/starwell.mdx#L70), [71](../../docs/showcase/starwell.mdx#L71), [73](../../docs/showcase/starwell.mdx#L73))
