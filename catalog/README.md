# 기술 검색기와 애드온 갤러리

[기술 검색기](../docs/reference/finder.mdx)와 [예제 애드온 갤러리](../docs/design/gallery.mdx)는 [검색 데이터](../static/ai/catalog.json)를 읽는다. 같은 자료와 [검색 코드](../src/catalog/search.mjs)로 사이트를 빌드하지 않고도 검색할 수 있다.

## 로컬 검색

저장소 루트에서 Node.js 22 이상으로 실행한다. 결과는 한 줄에 JSON 객체 하나다. 기본 출력은 요약이며 `--full`을 붙이면 개별 기록, 실행 명령과 파일 위치까지 나온다.

```sh
node scripts/find.mjs techniques 탑승자 --feasibility blocked --full
node scripts/find.mjs techniques --id tech-rider --full
node scripts/find.mjs techniques COL-34 --native true --measured true
node scripts/find.mjs addons --purposes showcase --video true
node scripts/find.mjs addons --id rider-link-kit --full
node scripts/find.mjs --help
```

한국어와 영어 문구, 규칙 ID, 팩 ID, 관련 키워드를 함께 검색한다. 대소문자, 하이픈과 밑줄을 정규화하고 공백으로 구분한 단어를 모두 찾는다. 필터도 모두 만족해야 한다. 웹에서 `?q=HUD&targets=addon`처럼 검색 조건을 공유할 수 있다. `?view=tech-rider`와 `?view=rider-link-kit`은 각 화면의 상세 링크다.

## 판정과 필터 읽기

| 키 | 의미 |
| --- | --- |
| `feasibility` | `possible`은 제시한 경로로 구현, `conditional`은 빌드·환경 등에 제약, `workaround`는 동작 모방, `blocked`는 해당 경로의 실패, `unknown`은 근거 부족이다. 다른 방식을 찾을 때는 `alternative`도 확인한다. |
| `targets`, `stack` | 애드온과 서버 중 적용할 개발 대상, 구현에 쓰이는 기술이다. 팩별 API 의존성은 `modules`에서 확인한다. |
| `difficulty` | 입문은 단일 설정이나 간단한 예제, 중급은 여러 설정이나 상태 연결, 고급은 복수 시스템 동기화·저수준 입력·성능 대조 등을 기준으로 편집자가 추정한다. |
| `toggles`, `multiplayer` | `required`는 해당 시험에서 실험 기능을 켠 조건, `off`는 끄고 쓸 수 있는 기록이다. `confirmed`는 실제 다중 접속 확인, `local`은 단독 시험이다. 두 항목 모두 정보가 부족하면 `unknown`이다. |
| `build`, `tested` | 게임이나 서버에서 관찰한 빌드와 플랫폼이다. 빈 버전 목록에는 버전을 적지 않은 실측도 있다. 팩의 `minEngine`은 매니페스트 하한이다. |
| `native`, `measured` | 정적 판독이나 바이너리 근거가 있는 연결 규칙, 게임·서버의 실측 기록이 있는지 각각 나타낸다. 같은 주장과 버전에서 양쪽 결과가 일치하는지는 `findings`와 `binaryRules`에서 별도로 대조한다. 실패와 미재현도 실측이다. |
| `example`, `image`, `video` | 기법에 연결된 예제와 관련 팩의 시각 자료 유무다. 갤러리의 `screenshot`, `recording`, `download`는 사이트 기준 경로다. 예제는 한 부분만 구현할 수도 있다. |
| `purposes` | `showcase` 구현 결과, `tutorial` 학습, `template` 재사용, `benchmark` 성능 비교, `research` 동작 조사, `regression` 회귀 검사. 한 팩이 여러 역할을 가질 수 있다. |

`techniques[].id`를 [검증 기록](../static/ai/knowledge.json)의 기법 ID와 연결한다. `page`, `article`, `guide`는 [문서 색인](../static/ai/index.json)의 페이지 ID다. 갤러리에서 `article`의 언어별 URL에 `#`과 `anchor`를 붙이면 해당 팩의 다운로드 위치에 도착한다. `source`는 저장소의 팩 폴더다. 인용할 때는 원문에 적힌 시험판과 현재 배포판의 차이를 확인한다.

## 편집과 검사

1. 기존 [기법 원본](../knowledge/README.md)에 결과와 미결 질문을 작성한다. [techniques.json](techniques.json)에 같은 기법 ID로 검색어, 필요한 기술, 판정과 적용 범위를 기록한다. 검토한 문서와 조건을 근거로 분류하고 불확실하면 미확인으로 남긴다.
2. 새 팩은 양쪽 언어의 해당 문서에 `AddonDownload`를 넣고 예제 목록에도 기록한다. [addons.json](addons.json)에 목적과 요약, 주의점, 실측 환경과 원문을 적는다. 실제 시험 기록을 가리키는 이미지만 사용한다. 실행 아이템이 없는 팩은 `commands`를 제공한다.
3. `npm run prepare-site`로 매니페스트와 두 원본에서 검색 자료, 문서 및 배포 팩을 다시 만든다. 검색 자료만 바뀌면 `npm run gen-knowledge`로 갱신한다. 문서 변경 뒤에는 `npm run audit:research`로 조사 보고서를 맞춘다.
4. `node --test scripts/catalog.test.mjs`, `npm test`, `npm run check`, `npm run build`, `node scripts/check-built-site.mjs`로 검증한다. 자동 검사는 누락된 ID, 출처 문서와 팩 연결, 명령 유무, 파일 경로와 버전 문자열 등을 확인한다. 같은 문서의 여러 시험 중 어느 시험에 해당하는가는 원문과 직접 대조한다.

## References and evidence

Use `node scripts/find.mjs references clip_ratio --kind rule` or search the finder. This separate list searches article metadata, the bilingual rule texts and indexed companion paths, independent of technique filters. Check the rule ID within its chapter. A related document does not establish a finding.

Use `--verification paired` for an editorial match of two claim keys about the same behavior. The compiler requires an observation and a native reading on the same build and platform. Rule warnings apply to the linked rules. Use `prerequisites` to suggest prior reading and reciprocal `incompatible` for setups to test separately.
