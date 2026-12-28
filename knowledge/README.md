# 기법별 검증 기록

[한국어 검증표](../docs/reference/techniques.mdx) · [English](../i18n/en/docusaurus-plugin-content-docs/current/reference/techniques.mdx) · [AI용 데이터](../static/ai/knowledge.json) · [작성용 JSON Schema](schema.json)

개발자가 기법을 선택하거나 AI가 구현을 제안할 때 어느 빌드에서 무엇을 확인했는지 구분한다. 첫 이관 범위는 [검증 현황 조사](../research/README.md)에서 실측과 검토 신호가 겹친 한국어 본문 행과 우선 조사 과제다. 위키 전체의 모든 주장을 분리한 자료는 아니다. 새 실험을 수행했는지 확인할 때는 반드시 인용된 원자료를 읽는다.

구현 방법을 먼저 찾을 때는 [기술 검색기와 갤러리](../catalog/README.md)를 이용한다. 기법의 ID로 검색 분류와 검증 기록을 연결한다.

## 먼저 서버 폼 예제 읽기

[server-ui.json](server-ui.json)의 `forms`는 이전 폼의 버튼 수가 남는 문제를 다룬다. Windows 1.26.52에서 관찰한 현상이 1.26.65.1과 1.26.71.1의 격자에서는 재현되지 않았다. 1.26.70.3과 1.26.71.1의 코드는 현재 배열 길이를 읽는다. 1.26.71.1의 스크립트 객체 캐시로는 네이티브 화면 재사용 여부를 판정할 수 없어 COL-34의 충돌 판정을 유지한다.

저장소 루트에서 다음 명령을 실행하면 이 기법의 모든 주장과 근거를 볼 수 있다.

```sh
node -e "const k=require('./static/ai/knowledge.json'); for (const c of k.claims.filter(c=>c.technique==='tech-forms')) console.log(c.status, c.text.ko, k.experiments.filter(e=>c.experiments.includes(e.id)), c.sources)"
```

## AI용 데이터 읽기

`schemaVersion`은 1이다. 각 배열의 `id`로 연결한다. 기술명이나 문서 제목, 배열 순서는 키로 쓰지 않는다.

| 배열 | 확인할 내용 |
| --- | --- |
| `techniques` | `id`는 검증표의 양 언어에서 같은 앵커다. `page`를 [문서 색인](../static/ai/index.json)의 `pages[].id`와 연결한다. `claims`가 이 기법의 결과와 질문이다. |
| `claims` | `technique`로 돌아갈 수 있다. `text.ko`와 `text.en`은 같은 범위의 문장이다. `sources`는 저장소 경로와 1부터 시작하는 행 번호다. `open`의 출처는 질문의 맥락이며 `experiments`는 비어 있다. |
| `experiments` | `exp-`로 시작하는 항목은 개별 주장에 대한 조사 기록이다. `method`, `build`, `platform`, 선택적인 `procedure`와 인용 위치를 확인한다. `null`은 미상이다. `R101-A`와 같은 항목은 런타임 시험 조건이며 실제 기록은 `runs`에 있다. |
| `trialGroups` | R101–R190의 정적 판독 위치와 시험 조건 ID를 보존한다. `file`과 `runs[].row`로 CSV 원본을 찾는다. 첫 행은 헤더다. 판독과 관찰이 일치하는지는 각각 읽어야 한다. |
| `rules` | [원래 규칙](../rules/)의 ID, 장별 페이지, 편집 상태, 판정, 근거 종류와 양 언어 본문이다. 규칙은 여러 문장을 포함할 수 있다. 한 부분의 실측을 전체에 적용하지 않는다. |
| `tasks` | [우선 조사 목록](../research/review.json)의 ID, 우선도와 완료 기준이다. 기법과 연결해도 과제는 완료 처리되지 않는다. |
| `excluded` | [범례와 설명](exclusions.json)을 사실로 이관하지 않은 이유와 원문 위치다. |

`techniques[].addons`는 관련 팩이다. 문서 색인의 언어별 `addons`에서 같은 ID를 찾으면 내려받을 수 있는 글이 나온다. `rules`, `trials`, `tasks`도 관련 자료로 연결한다. 직접 근거로 쓸 때는 해당 주장의 출처와 시험 조건을 확인한다. 한 기법에 연결된 여러 근거가 같은 시험을 인용할 수 있어 레코드 수를 독립적인 시험 횟수로 합산할 수 없다.

| 상태 | 해석 |
| --- | --- |
| `observed` | 게임이나 서버에서 결과를 기록했다. 작동 실패도 관찰 결과에 포함된다. |
| `not-reproduced` | 명시한 조건에서 이전 현상이 재현되지 않았다. 원인이 해결됐는지는 별도 문제다. |
| `code`, `documented`, `simulated` | 각각 네이티브 코드, 문서, 시뮬레이터로 확인한 범위다. |
| `inconclusive`, `open` | 조사해도 결론을 내리지 못했거나, 답이 필요한 질문이다. |
| `hold`, `unsupported`, `mixed` | 런타임 조건이 보류되었거나 지원되지 않거나, 같은 조건에 서로 다른 상태의 행이 있다. 행별 상태와 이유를 확인한다. |

## 기록 추가와 수정

1. [분야 목록](../scripts/audit-research.mjs)의 이름에 해당하는 JSON 파일에서 유사한 항목을 복사한다. 기법의 `id`와 주장별 `key`는 발행 뒤 유지한다. 다른 빌드에서 결과가 달라지면 새 키를 추가한다.
2. 한 주장에는 한 조건의 결과를 한국어와 영어로 쓴다. `sources[].find`에는 원문 한 행에만 있는 문자열을 넣는다. 중복 인용은 같은 주장에 출처를 추가한다. 원문이 바뀌면 문구뿐 아니라 결과와 적용 조건도 다시 읽는다.
3. 확인할 범위는 `status: open`인 별도 항목으로 쓰고 `experiment`를 생략한다. 조사한 항목에만 방법과 환경을 적는다. 게임 빌드와 팩 파일 형식, API 버전을 구분한다. [탑승자 동기화](animation.json)처럼 재현 방법이 있으면 `experiment.procedure`에 두 언어로 정리한다.
4. 규칙은 `rules/*.json`, 런타임 시험은 [원본 CSV](../native-notes/runtime-trials-1-26-71/), 과제는 `research/review.json`에서 고친다. 생성된 MDX와 AI 파일은 생성기를 통해 갱신한다.

```sh
npm run prepare-site
npm run audit:research
node --test scripts/gen-knowledge.test.mjs scripts/audit-research.test.mjs
npm run check
npm run audit:research -- --check
```

기법 기록만 고친 경우 `npm run gen-knowledge`와 `npm run gen-ai`로 두 검증표와 색인을 갱신할 수 있다. 사이트 전체 검사는 [루트 안내](../README.md)를 따른다. 검사는 중복 ID, 존재하지 않는 참조, 모호한 인용, 방법과 판정 불일치, 생성물 갱신 누락을 찾는다. 결과의 사실 여부와 양 언어의 의미 일치는 원자료와 대조해 검토한다.
