# 도구와 AI

[전체 현황](../summary.md) · [집계 기준](../README.md)

한국어 11쪽 중 본문 10쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.

## 검토한 질문

### C · 테스터와 게임의 결과 경계 기록

DBG-22는 테스터 소스와 식 비교가 있지만 클라이언트 분석과 실측의 짝으로 집계할 수 없다.

**완료 기준**  기존 28개 비교식을 우선 대조하고 값·오류 유형·로그 차이를 버전별로 저장한다. 도구 전용 동작은 별도로 표시한다.

[13-debugging-and-versions.json L327](../../rules/13-debugging-and-versions.json#L327) · [jsonui-tester.mdx L2](../../docs/tools/jsonui-tester.mdx#L2)

## 주제 보강 후보

- [오류 문구에서 원인으로 가는 색인](../../docs/basics/loading-and-debugging.mdx) — 로그 원문과 잘못된 입력, 수정 예제, 관련 가이드를 연결한다. 제목 일치 0쪽, 소제목 포함 0쪽.

## 본문 근거 신호

| 항목 | 해당 행 |
|---|---|
| 실측 표기 | 3 |
| 네이티브 참조 | 5 |
| 두 신호가 같은 행 | 0 |
| 코드 표기 | 5 |
| 바닐라 표기 | 0 |
| 작동팩 표기 | 0 |
| 문서 표기 | 24 |
| 커뮤니티 언급 | 46 |
| 추론 표기 | 2 |
| 실측과 버전 언급 | 3 |
| 실측과 환경 언급 | 3 |
| 재현 자료 경로 | 5 |
| 추가 확인 후보 | 17 |
| 충돌 표시 후보 | 2 |

## 본문별 대조

| 원문 | 공식 출처 ID 수 | 실측 행 | 네이티브 참조 행 | 검토 행 | 다운로드 ID 수 | 연계 자료 수 |
|---|---|---|---|---|---|---|
| [guides/ai-addon-workflow](../../docs/guides/ai-addon-workflow.mdx) | 2 | 3 | 0 | 3 | 0 | 0 |
| [tools/ai-task-prompts](../../docs/tools/ai-task-prompts.mdx) | 0 | 0 | 0 | 0 | 0 | 0 |
| [tools/build-pipelines](../../docs/tools/build-pipelines.mdx) | 1 | 0 | 0 | 3 | 0 | 0 |
| [tools/editors-and-lsp](../../docs/tools/editors-and-lsp.mdx) | 1 | 0 | 0 | 3 | 0 | 0 |
| [tools/json-ui-builders](../../docs/tools/json-ui-builders.mdx) | 0 | 0 | 0 | 4 | 0 | 0 |
| [tools/jsonui-tester](../../docs/tools/jsonui-tester.mdx) | 0 | 0 | 5 | 1 | 0 | 0 |
| [tools/mcp-evidence](../../docs/tools/mcp-evidence.mdx) | 1 | 0 | 0 | 0 | 0 | 0 |
| [tools/modeling](../../docs/tools/modeling.mdx) | 0 | 0 | 0 | 2 | 0 | 0 |
| [tools/schemas](../../docs/tools/schemas.mdx) | 1 | 0 | 0 | 0 | 0 | 0 |
| [tools/world-and-nbt-tools](../../docs/tools/world-and-nbt-tools.mdx) | 0 | 0 | 0 | 1 | 0 | 0 |

## 원문에서 다시 읽을 위치

괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.

- guides/ai-addon-workflow ([144](../../docs/guides/ai-addon-workflow.mdx#L144), [256](../../docs/guides/ai-addon-workflow.mdx#L256), [263](../../docs/guides/ai-addon-workflow.mdx#L263))
- tools/build-pipelines ([121](../../docs/tools/build-pipelines.mdx#L121), [213](../../docs/tools/build-pipelines.mdx#L213), [227](../../docs/tools/build-pipelines.mdx#L227), [312](../../docs/tools/build-pipelines.mdx#L312))
- tools/editors-and-lsp ([106](../../docs/tools/editors-and-lsp.mdx#L106), [120](../../docs/tools/editors-and-lsp.mdx#L120), [126](../../docs/tools/editors-and-lsp.mdx#L126), [149](../../docs/tools/editors-and-lsp.mdx#L149))
- tools/json-ui-builders ([49](../../docs/tools/json-ui-builders.mdx#L49), [156](../../docs/tools/json-ui-builders.mdx#L156), [157](../../docs/tools/json-ui-builders.mdx#L157), [173](../../docs/tools/json-ui-builders.mdx#L173))
- tools/jsonui-tester ([83](../../docs/tools/jsonui-tester.mdx#L83))
- tools/modeling ([125](../../docs/tools/modeling.mdx#L125), [192](../../docs/tools/modeling.mdx#L192))
- tools/world-and-nbt-tools ([51](../../docs/tools/world-and-nbt-tools.mdx#L51))
