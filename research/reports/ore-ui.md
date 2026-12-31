# Ore UI와 DDUI

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 13쪽 중 본문 12쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### A · 두 참가자 사이의 화면과 캐시 분리

R108·121·122·123은 두 참가자가 필요한 시험이며 초기 정적 판독으로도 결론이 나지 않았다. 지형 캐시는 DDUI와 별개로 판정한다.

**완료 기준**  독립된 두 계정에서 A만 갱신한 뒤 역할을 바꾼다. 동시 갱신과 재접속을 추가하고 각 화면, 사용자별 응답, 캐시 키와 시각을 남긴다.

[forms-maps-actors.md L120](../../native-notes/r101-160/forms-maps-actors.md#L120) · [forms-maps-actors.md L57](../../native-notes/r101-160/forms-maps-actors.md#L57) · [ddui-server-guide.mdx L110](../../docs/ore-ui/ddui-server-guide.mdx#L110)

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 36 |
| 네이티브 참조 | 13 |
| 두 신호가 같은 행 | 0 |
| 코드 표기 | 37 |
| 바닐라 표기 | 0 |
| 작동팩 표기 | 0 |
| 문서 표기 | 3 |
| 커뮤니티 언급 | 13 |
| 추론 표기 | 20 |
| 실측과 버전 언급 | 9 |
| 실측과 환경 언급 | 2 |
| 재현 자료 경로 | 4 |
| 추가 확인 후보 | 28 |
| 충돌 표시 후보 | 0 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [guides/ore-ui-ddui](../../docs/guides/ore-ui-ddui.mdx) | 3 | 7 | 2 | 2 | 0 | 0 |
| [internals/ore-ui-engine-findings](../../docs/internals/ore-ui-engine-findings.mdx) | 0 | 0 | 9 | 1 | 0 | 1 |
| [ore-ui/customizer-tool](../../docs/ore-ui/customizer-tool.mdx) | 0 | 0 | 0 | 5 | 0 | 0 |
| [ore-ui/ddui-server-guide](../../docs/ore-ui/ddui-server-guide.mdx) | 1 | 10 | 0 | 4 | 0 | 1 |
| [ore-ui/geo-item-and-containers](../../docs/ore-ui/geo-item-and-containers.mdx) | 0 | 0 | 1 | 0 | 0 | 1 |
| [ore-ui/loading-paths](../../docs/ore-ui/loading-paths.mdx) | 0 | 2 | 0 | 0 | 0 | 1 |
| [ore-ui/modifying-pages](../../docs/ore-ui/modifying-pages.mdx) | 0 | 3 | 0 | 1 | 0 | 1 |
| [ore-ui/overview](../../docs/ore-ui/overview.mdx) | 1 | 9 | 0 | 7 | 0 | 2 |
| [ore-ui/page-environment](../../docs/ore-ui/page-environment.mdx) | 1 | 5 | 0 | 3 | 0 | 0 |
| [ore-ui/play-menu](../../docs/ore-ui/play-menu.mdx) | 1 | 0 | 1 | 5 | 0 | 1 |
| [ore-ui/server-case](../../docs/ore-ui/server-case.mdx) | 0 | 0 | 0 | 0 | 0 | 0 |
| [ore-ui/style](../../docs/ore-ui/style.mdx) | 0 | 0 | 0 | 0 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- guides/ore-ui-ddui ([136](../../docs/guides/ore-ui-ddui.mdx#L136), [204](../../docs/guides/ore-ui-ddui.mdx#L204))
- internals/ore-ui-engine-findings ([77](../../docs/internals/ore-ui-engine-findings.mdx#L77))
- ore-ui/customizer-tool ([14](../../docs/ore-ui/customizer-tool.mdx#L14), [157](../../docs/ore-ui/customizer-tool.mdx#L157), [164](../../docs/ore-ui/customizer-tool.mdx#L164), [166](../../docs/ore-ui/customizer-tool.mdx#L166), [186](../../docs/ore-ui/customizer-tool.mdx#L186))
- ore-ui/ddui-server-guide ([110](../../docs/ore-ui/ddui-server-guide.mdx#L110), [154](../../docs/ore-ui/ddui-server-guide.mdx#L154), [185](../../docs/ore-ui/ddui-server-guide.mdx#L185), [370](../../docs/ore-ui/ddui-server-guide.mdx#L370))
- ore-ui/modifying-pages ([129](../../docs/ore-ui/modifying-pages.mdx#L129))
- ore-ui/overview ([19](../../docs/ore-ui/overview.mdx#L19), [45](../../docs/ore-ui/overview.mdx#L45), [49](../../docs/ore-ui/overview.mdx#L49), [131](../../docs/ore-ui/overview.mdx#L131), [132](../../docs/ore-ui/overview.mdx#L132), [133](../../docs/ore-ui/overview.mdx#L133), [135](../../docs/ore-ui/overview.mdx#L135))
- ore-ui/page-environment ([65](../../docs/ore-ui/page-environment.mdx#L65), [167](../../docs/ore-ui/page-environment.mdx#L167), [170](../../docs/ore-ui/page-environment.mdx#L170))
- ore-ui/play-menu ([40](../../docs/ore-ui/play-menu.mdx#L40), [59](../../docs/ore-ui/play-menu.mdx#L59), [65](../../docs/ore-ui/play-menu.mdx#L65), [69](../../docs/ore-ui/play-menu.mdx#L69), [75](../../docs/ore-ui/play-menu.mdx#L75))
