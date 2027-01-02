# <img src="static/img/wiki-logo.png" width="36" height="36" alt=""> MCBE Dev Wiki

[English README](README.md) · **한국어** · [English wiki](https://wiki.mcbe.dev/en/) · [한국어 위키](https://wiki.mcbe.dev/)

마인크래프트 베드락 애드온과 서버를 개발할 때 참고할 수 있는 위키입니다. 만들고 싶은 기능을 고르고, 예제 팩을 직접 실행해 보세요. 가이드에서 구현 코드를 따라가며 어느 게임 버전과 기기, 서버에서 동작을 확인했는지 살펴볼 수 있습니다.

**[구현 방법 찾기](https://wiki.mcbe.dev/reference/finder/)** · **[예제 애드온 받기](https://wiki.mcbe.dev/design/gallery/)** · **[증상별 문제 해결](https://wiki.mcbe.dev/reference/troubleshooting/)** · **[버전별 호환성](https://wiki.mcbe.dev/reference/compatibility/)** · **[AI로 검색하기](#로컬-검색과-ai-활용)**

| [카트 조향](https://wiki.mcbe.dev/guides/motion-kart/) | [인벤토리 슬라이더](https://wiki.mcbe.dev/design/invui/ddui/slider/) | [태엽 새](https://wiki.mcbe.dev/design/clockwork-bird/) |
| :---: | :---: | :---: |
| [![드리프트 중 앞바퀴를 반대 방향으로 꺾은 카트](static/img/design/motion-kart-drift.png)](https://wiki.mcbe.dev/guides/motion-kart/) | [![로컬 값과 서버 값이 다르게 표시된 슬라이더](static/img/design/invui/ddui/slider/slider.jpg)](https://wiki.mcbe.dev/design/invui/ddui/slider/) | [![날개 끝이 한 박자 늦게 움직이는 세 가지 자세](static/img/design/clockwork-bird.png)](https://wiki.mcbe.dev/design/clockwork-bird/) |
| [소스](addons/motion-kart/) · [팩](https://wiki.mcbe.dev/design/gallery/?view=motion-kart) | [소스](addons/inventory-ui-slider/) · [팩과 영상](https://wiki.mcbe.dev/design/gallery/?view=inventory-ui-slider) | [소스](addons/clockwork-bird/) · [팩](https://wiki.mcbe.dev/design/gallery/?view=clockwork-bird) |

## 쇼케이스 애드온 즐기기

**[STARWELL · 별의 우물](https://wiki.mcbe.dev/showcase/starwell/)** 은 JSON UI로 화면 전체를 그린 1인용 방치형 게임입니다. 월드를 받아 바로 플레이하고, 화면마다 쓰인 기술의 문서와 [소스](projects/starwell/)를 표에서 찾아볼 수 있습니다. **[포켓 2048](https://wiki.mcbe.dev/showcase/pocket-2048/)** 은 휴대폰에서 손가락으로 판을 밀어 즐기는 2048입니다([소스](projects/pocket-2048/)). **[퐁당 · 물수제비](https://wiki.mcbe.dev/showcase/skipstone/)** 는 새총으로 날린 돌을 타고 물 위를 튕겨 가는 3D 게임입니다([소스](projects/skipstone/)). [쇼케이스](https://wiki.mcbe.dev/showcase/)는 기술 하나를 배우거나 측정하는 예제 팩과 나누어 배포합니다.

[![STARWELL의 네 행성](static/img/projects/starwell/planets.jpg)](https://wiki.mcbe.dev/showcase/starwell/)

## 첫 예제 따라 하기

**[개인 채굴 일지](https://wiki.mcbe.dev/design/trail-journal/)** 예제는 커스텀 아이템으로 서버 폼을 열고, 플레이어별로 채굴 횟수를 저장해 JSON UI로 진행도를 보여 줍니다.

1. [예제 팩](https://wiki.mcbe.dev/design/gallery/?view=trail-journal)을 받아 마인크래프트로 엽니다. 새 시험 월드에 이 행동 팩과 리소스 팩만 적용하고 명령어를 켭니다.
2. 채팅에 `/give @s bwiki:trail_journal`을 입력합니다. 받은 책을 사용하고 **Start**를 선택합니다.
3. 블록 세 개를 하나씩 캐면서 HUD의 숫자를 확인합니다. 책을 다시 열면 진행도를 확인하거나 과제를 초기화할 수 있습니다.

블록을 캔 순간부터 [스크립트](addons/trail-journal/bp/scripts/main.js)가 값을 바꾸고 [HUD 라벨](addons/trail-journal/rp/ui/trailcard.json)이 표시하는 과정까지 따라가 보세요. 가이드에는 Windows에서 캡처한 화면, [두 플레이어를 모의한 테스트](scripts/trail-journal.test.mjs), 실제 다중 접속에서 더 확인할 사항을 구분해 두었습니다.

**서버로 옮기려면** [네 가지 서버에서 폼을 열고 제목을 보내는 방법](https://wiki.mcbe.dev/server/implementation-matrix/)을 비교해 보세요. 각 프로젝트의 API와 소스 코드를 대조한 자료입니다. 같은 프로토콜 버전에서 네 서버를 모두 실행하는 시험은 아직 남아 있습니다.

## 작업별 시작점

| 만들거나 해결할 것 | 먼저 읽을 글 | 적용 전에 확인할 내용 |
| --- | --- | --- |
| 커스텀 블록과 유체 | [첫 블록 만들기](https://wiki.mcbe.dev/guides/custom-block-addon/) · [흐르는 유체](https://wiki.mcbe.dev/content/custom-fluids/) | [블록 렌더링](https://wiki.mcbe.dev/rendering/block-rendering/) |
| 메뉴와 화면 | [바닐라 화면 수정](https://wiki.mcbe.dev/guides/modify-vanilla-screen/) · [서버 폼 스킨](https://wiki.mcbe.dev/guides/reskin-server-form/) | [인벤토리 입력](https://wiki.mcbe.dev/guides/chest-and-inventory-menus/) · [Ore UI](https://wiki.mcbe.dev/ore-ui/) |
| 실시간 HUD | [서버 데이터 표시](https://wiki.mcbe.dev/guides/hud-server-data/) | [제목과 부제목, 알림 비교](https://wiki.mcbe.dev/design/hud-routing/) |
| 탈것과 탑승자 | [애니메이션 동기화](https://wiki.mcbe.dev/guides/rider-animation/) | [좌석 본만 움직이면 어떻게 될까?](https://wiki.mcbe.dev/reference/finder/?view=tech-seat-bone) |
| 서버 기능 | [BDS, Dragonfly, PocketMine-MP, Nukkit 비교](https://wiki.mcbe.dev/server/implementation-matrix/) | [팩 전송](https://wiki.mcbe.dev/server/resource-pack-delivery/) · [프로토콜](https://wiki.mcbe.dev/server/protocol-basics/) |
| 팩 로드 실패 | [의존성과 활성화 상태 확인](https://wiki.mcbe.dev/guides/pack-delivery-debugging/) | [증상으로 찾기](https://wiki.mcbe.dev/reference/troubleshooting/) |

[전체 가이드](https://wiki.mcbe.dev/guides/) · [실험과 예제](https://wiki.mcbe.dev/design/) · [JSON UI 규칙](https://wiki.mcbe.dev/reference/rules/) · [Script API](https://wiki.mcbe.dev/scripting/) · [렌더링](https://wiki.mcbe.dev/rendering/)

## 어디까지 검증했나요?

공식 문서와 바닐라 리소스, 포럼, 커뮤니티 프로젝트에서 개발에 필요한 정보를 모읍니다. 가능하면 네이티브 코드 분석과 게임 내 실측으로 교차 확인합니다. [기술별 근거표](https://wiki.mcbe.dev/reference/techniques/)에서 실측, 코드 분석, 모의실험과 남은 질문을 구분해 볼 수 있습니다.

**큰 폼 다음에 작은 폼을 열면 이전 버튼 수가 남을까요?** `#form_button_length`에 관한 [규칙 COL-34](https://wiki.mcbe.dev/reference/rules/collections-and-factory/#col-34)와 [빌드별 기록](https://wiki.mcbe.dev/reference/techniques/#tech-forms)을 함께 보면 결과가 달랐던 조건을 알 수 있습니다.

| Windows 빌드 | 확인 방법 | 결과 |
| --- | --- | --- |
| 1.26.52 | 게임 내 실측 | 작은 폼에도 앞서 연 큰 폼의 버튼 수가 남았습니다. |
| 1.26.65.1 | 게임 내 재시험 | 버튼 30개짜리 폼 다음에 4개짜리 폼을 열자 4가 나왔습니다. |
| 1.26.70.3 | 네이티브 코드 분석 | 값을 읽을 때 현재 폼의 버튼 배열 길이를 셉니다. |

화면 재사용과 바인딩 갱신 중 어떤 조건이 차이를 만들었는지는 아직 모릅니다. 격자 크기를 정확히 맞춰야 한다면 [칸 수를 따로 보내는 방법](https://wiki.mcbe.dev/guides/reskin-server-form/)을 참고하세요. 자신의 환경에 적용할 때는 빌드, 플랫폼, 입력 장치, 서버, 실험 옵션과 팩 순서를 확인하세요. 매니페스트의 최소 버전만으로는 실제 실행 여부를 알 수 없습니다.

각주 번호를 누르면 해당 문장의 근거가 열립니다. 화살표를 누르면 읽던 곳으로 돌아갑니다. 문서 상단에서 **연구**를 선택하면 문장 옆에서도 근거 종류를 볼 수 있습니다. 추론, 출처 충돌, 추가 확인이 필요한 내용은 두 모드에서 모두 표시합니다.

[검증 표기](https://wiki.mcbe.dev/#verification-level-marks) · [충돌 판정표](https://wiki.mcbe.dev/json-ui/conflicts/) · [출처](https://wiki.mcbe.dev/reference/sources/) · [네이티브 분석 노트](native-notes/README.md) · [추가 검증 과제](research/summary.md)

## 로컬 검색과 AI 활용

저장소를 복제하고 Node.js 22 이상을 사용하세요. 아래 검색은 패키지 설치나 게임 실행 없이도 가능합니다.

```sh
git clone https://github.com/mcbe-dev/wiki.git
cd wiki
node scripts/find.mjs techniques rider --full
node scripts/find.mjs references COL-34 --kind rule
node scripts/find.mjs addons --purposes showcase --video true
```

[명령줄 검색](catalog/README.md)과 위키는 같은 카탈로그를 씁니다. AI로 작업할 때는 [AGENTS.md](AGENTS.md)와 [llms.txt](static/llms.txt)를 먼저 읽도록 하고, 복제한 저장소에서 다음과 같이 질문해 보세요.

> Windows 1.26.65.1에서 큰 폼을 연 뒤 `#form_button_length`로 작은 폼의 크기를 정해도 될까? 규칙과 실측 원문을 인용하고, 결과가 엇갈린 사례와 터치 기기에서 추가로 확인할 점을 알려 줘.

| 자료 | 찾을 수 있는 내용 |
| --- | --- |
| [index.json](static/ai/index.json) | 페이지 ID, 한국어·영어 제목, 파일 경로, 공개 주소, 출처 |
| [catalog.json](static/ai/catalog.json) | 기술 ID, 구현 대안, 팩 실행 명령, 미디어, 빌드 기록 |
| [knowledge.json](static/ai/knowledge.json) · [구조 설명](knowledge/README.md) | 개별 주장, 근거 실험, 규칙, 남은 질문 |
| [references.json](static/ai/references.json) · [problems.json](static/ai/problems.json) | 규칙 본문, 연구 파일, 증상과 진단 절차 |

저장소를 복제하지 않고도 공개된 [llms.txt](https://wiki.mcbe.dev/llms.txt)와 [한영 문서 인덱스](https://wiki.mcbe.dev/ai/index.json)를 이용할 수 있습니다.

### Wiki MCP

`npm ci --omit=dev` 또는 아래의 전체 설치를 마친 뒤, 표준 입출력을 지원하는 MCP 클라이언트에 다음 설정을 추가합니다. 경로는 이 저장소의 실제 절대 경로로 바꿉니다.

```json
{
  "mcpServers": {
    "mcbe-wiki": {
      "command": "node",
      "args": ["/absolute/path/to/wiki/scripts/wiki-mcp.mjs"]
    }
  }
}
```

[읽기 전용 서버](scripts/wiki-mcp.mjs)는 시작할 때 로컬 JSON을 한 번 읽습니다. 인덱스를 갱신하면 서버를 다시 시작하세요. 마인크래프트를 실행하지 않고도 조회할 수 있습니다.

- **기술과 증상 검색**에는 `search_techniques`, `search_references`, `find_known_issues`를 사용합니다.
- **근거와 호환성 확인**에는 `get_claim`, `find_compatible_versions`, `find_conflicts`를 사용합니다.
- **재현 절차 조회**에는 `get_reproduction_steps`에 팩 ID `hud-bus`나 실험 변형 ID `R131-B`를 넘겨 보세요.

[AI로 애드온 만들기](https://wiki.mcbe.dev/guides/ai-addon-workflow/) · [질문 예시](https://wiki.mcbe.dev/tools/ai-task-prompts/) · [MCP 설정과 조회 예](AGENTS.md#local-wiki-mcp) · [통신 테스트](scripts/wiki-mcp.test.mjs)

## 실험 재현하기

[HUD Bus 실험](https://wiki.mcbe.dev/design/hud-routing/)에서는 상태와 알림을 보내는 방식을 비교했습니다. [Windows 1.26.71.1 기록](trials/hud-bus/windows-1.26.71.1.txt)에서 `full`은 400틱 동안 제목을 100회 보냈습니다. 정기 갱신 사이에 값이 그대로면 전송을 건너뛰는 `dirty`는 56회였습니다. 이 수치는 송신 횟수입니다. 화면에 나타나기까지 걸리는 시간은 별도로 측정해야 합니다.

```sh
node scripts/regression.mjs --bus trials/hud-bus/windows-1.26.71.1.txt
node scripts/recheck.mjs 1.26.70.3 1.26.71.1 COL-34 hud-bus --kit > retest.json
```

첫 명령은 기록된 횟수와 팩 로직의 계산 결과를 대조합니다. 두 번째 명령은 지정한 규칙과 팩의 재시험 계획을 만듭니다. `pending`은 앞으로 시험할 항목입니다. 새로 실측하려면 [시험 절차](trials/README.md)와 [Bedrock MCP 실행 스크립트](scripts/measure-bus.mjs)를 확인하세요. 이 스크립트는 미리 열어 둔 시험 월드에서 명령을 실행합니다.

<details>
<summary>게임 없이 HUD 전송 순서 비교하기</summary>

`node --test scripts/hud-queue.test.mjs`를 실행하고 `stale`, `backlog`, `minPerChannel`을 비교하세요. [대기열 실험](https://wiki.mcbe.dev/design/json-ui-performance/hud-queue/)에서 키별로 대기 중인 값을 교체하면 오래된 값이 전송되지 않는 이유와, 순환 방식이 채널별로 틱을 배분하는 과정을 설명합니다.

</details>

## 위키에 기여하기

저장소 루트에서 Node.js 22 이상과 npm을 사용합니다. 아래 두 가지 설치 방식 중 하나를 선택합니다. `npm ci`를 실행하면 기존 `node_modules`가 교체됩니다.

| 목적 | 설치 | 실행 |
| --- | --- | --- |
| 문서 편집과 검사 | `npm ci --omit=dev` | `npm test`와 `npm run check` |
| 사이트 미리 보기와 빌드 | `npm ci --include=dev` | 한국어는 `npm start`, 영어는 `npm start -- --locale en` |

`npm start`와 `npm run build`는 먼저 `npm run prepare-site`를 실행합니다. 이 과정에서 출처를 병합하고 문서와 인덱스를 다시 생성한 뒤 다운로드용 팩을 만듭니다. Git에서 추적하는 생성 파일이 바뀌면 함께 커밋하세요.

<details>
<summary>문서, 규칙, 근거와 인덱스 수정 위치</summary>

| 변경 대상 | 수정과 확인 방법 |
| --- | --- |
| 가이드와 실험 | [docs/](docs/)에 한국어로 작성하고 [current/](i18n/en/docusaurus-plugin-content-docs/current/) 아래 같은 경로에 영어로 작성합니다. 양쪽의 [가이드](docs/guides/index.mdx) 또는 [실험](docs/design/index.mdx) 목록에 연결합니다. |
| 탐색 메뉴 | [topic-sidebar.mjs](src/plugins/topic-sidebar.mjs)와 [영문 분류명](i18n/en/docusaurus-plugin-content-docs/current.json)을 수정합니다. |
| 공통 예제 | [src/examples/](src/examples/)에 코드 블록을 한 번만 작성해 두 언어에서 불러옵니다. 유효한 JSON이나 객체 속성은 `json`, 주석이 있으면 `jsonc`, 불완전한 발췌문은 제목을 단 `text`를 씁니다. |
| 규칙과 출처 | [JSON UI 규칙](rules/) 수정 후 `npm run gen-rules`를 실행합니다. 다른 규칙은 [rules.mjs](scripts/rules.mjs)를 확인합니다. [출처](sources/)에 영문 정보도 등록하고 문서의 `sources` 필드에 ID를 적습니다. |
| 주장과 시험 | [knowledge/](knowledge/README.md)에 실험 조건, 대조군, 결과와 한계의 근거를 연결합니다. 상세 분석은 [native-notes/](native-notes/README.md)에 기록합니다. `npm run gen-knowledge`를 실행합니다. |
| 필터, 미디어와 팩 매니페스트 | [카탈로그](catalog/README.md)를 확인하고 `npm run gen-knowledge`와 `node --test scripts/catalog.test.mjs`를 실행합니다. |
| 문서 정보, 경로와 다운로드 | `npm run gen-ai`를 실행하고 [llms.txt](static/llms.txt)와 [index.json](static/ai/index.json)을 확인합니다. |

원문에는 [검증 표기](https://wiki.mcbe.dev/#verification-level-marks)를 해당 문장 뒤에 남깁니다. 확인 방법과 조건이 같을 때만 반복 표기를 합칩니다. 원자료를 바로 연결하려면 [evidence-links.json](src/data/evidence-links.json)에 양쪽 문서와 원자료에서 각각 한 번만 나오는 구절을 지정합니다. 스크린샷은 해당 내용을 직접 보여 줄 때만 연결합니다. `node --test scripts/remark-evidence.test.mjs`로 확인합니다.

인덱스를 갱신한 뒤 `npm run audit:research`로 [검증 현황 보고서](research/README.md)를 갱신하고 `npm run audit:research -- --check`로 확인합니다.

</details>

<details>
<summary>문서나 절을 옮겨도 기존 링크 유지하기</summary>

- 두 언어의 제목 단계와 순서를 맞춥니다. 두 언어 모두 같은 위치의 영문 제목 ID를 사용합니다. 영문 제목을 바꾸면 두 언어의 링크를 함께 확인합니다.
- 절을 옮길 때는 `<RuleAnchor id="old-section-id" />`로 기존 앵커를 남기고 내부 링크를 새 위치로 바꿉니다.
- 문서를 옮기면 [redirects.mjs](src/redirects.mjs)의 `REDIRECTS`에 등록합니다. 한 번 등록하면 양쪽 언어에 적용됩니다. 대체 문서가 없을 때만 `RETIRED`를 씁니다. 삭제 문서 검사에는 전체 Git 이력이 필요합니다.

</details>

<details>
<summary>시험용 애드온 패키징과 다운로드 연결</summary>

1. [hud-queue](addons/hud-queue/)처럼 `addons/<id>/bp/`와 `addons/<id>/rp/`에 팩을 둡니다.
2. 팩마다 고유한 UUID를, 아이템마다 고유한 식별자를 사용합니다. 실행 아이템에 `bwiki:test_launcher` 태그를 붙이고 플레이어가 사용할 때만 시험 메뉴를 엽니다.
3. 두 매니페스트의 버전, BP의 RP 의존성, 이름과 설명의 버전을 맞춥니다. 스크립트에 `PACK_VERSION`이 있으면 이 값도 맞춥니다. BP 이름의 예는 `[mcbe-dev-wiki]hud-queue-bp_v1.0.1`입니다.
4. `npm run build-addons`를 실행합니다. [패키징 스크립트](scripts/build-addons.mjs)가 팩을 검사하고 `static/downloads/[mcbe-dev-wiki]<id>_v<version>.mcaddon`을 만듭니다.
5. 양쪽 문서에 `<AddonDownload id="hud-queue" />`처럼 실제 ID를 직접 적고 두 실험 목록에 같은 ID를 백틱으로 감싸서 넣습니다. 별도 월드에서 시험하고 로드된 버전을 기록합니다.

</details>

### 검증과 배포

전체 설치 후 [GitHub Actions](.github/workflows/pages.yml)와 같은 순서로 실행합니다.

```sh
npm test
npm run check
npm run build
node scripts/check-built-site.mjs
```

번역 지연 등 `WARN` 항목은 따로 검토합니다. `ERR`가 있으면 [문서 검사](scripts/check.mjs)가 실패합니다. 마지막 검사에는 한국어와 영어 전체 빌드가 필요합니다. `npm run serve`로 결과를 미리 볼 수 있습니다. PR에서는 검사를 실행하고, 공개 저장소의 `main` 빌드가 성공하면 GitHub Pages에 배포합니다.

<details>
<summary>한 언어만 미리 보거나 빌드 자원 사용량 조절하기</summary>

`npm run build -- --locale ko --out-dir build-preview`로 별도 폴더에 한국어판만 빌드합니다. [빌드 스크립트](scripts/build-site.mjs)는 기본적으로 CPU 4개 이상, 메모리 8GiB 이상이면 두 언어를 병렬로 빌드합니다. `WIKI_PARALLEL=0`은 순차 실행, `WIKI_PARALLEL=1`은 병렬 실행을 강제합니다. PowerShell에서는 빌드 전에 `$env:WIKI_PARALLEL='0'`처럼 설정합니다. `WIKI_DISK_CACHE=1`로 디스크 캐시를 켜면 `node_modules/.cache/rspack`에 추가 공간을 사용합니다.

</details>

## 라이선스와 출처 표기

직접 작성한 문서와 코드, 시험용 애드온에는 [MIT 라이선스](LICENSE)를 적용합니다. 외부에서 인용한 자료에는 표시된 GPL 등 각 원본의 조건이 적용됩니다. 재배포할 때는 라이선스, [고지 사항](NOTICE.md), 인용별 출처와 라이선스 표기를 유지하세요. 개별 조건은 [라이선스 안내](https://wiki.mcbe.dev/reference/license/)와 [출처 목록](https://wiki.mcbe.dev/reference/sources/)에서 확인할 수 있습니다. `private-research`는 근거가 된 원자료를 공개할 수 없는 연구를 나타냅니다.

MCBE Dev Wiki는 Mojang 및 Microsoft와 무관한 독립 커뮤니티 프로젝트입니다.
