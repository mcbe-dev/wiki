# Bedrock 위키 검증 현황

[조사 방법과 한계](README.md) · [규칙별 대조](reports/rules.md) · [런타임 시험](reports/runtime.md) · [연구 순서](research-backlog.json)

한국어 원문 374쪽과 영어 대응본 374쪽을 읽어 색인화했다. 한국어의 본문 200쪽, 발췌 레퍼런스 134쪽, 생성 문서 16쪽, 안내·색인 24쪽을 구분했다. 배포 팩은 60개다.

## 다음 작업

[이전 조사와 달라진 점과 교차 확인 사례](assessment.md)를 먼저 읽는다. 분야별 링크에서 완료 기준과 원자료 위치를 볼 수 있다.

A는 여러 시험을 막는 선행 조건, 재사용 가능한 근거, 구현을 바꿀 수 있는 충돌이다. B는 적용 범위 확장, C는 도구·성능 비교의 정밀화다. 표의 순서는 권고이며 같은 장비를 쓰는 작업은 함께 진행할 수 있다.

| 순서 | 분야 | 질문 | 첫 근거 |
|---|---|---|---|
| A · 1 | [JSON UI](reports/json-ui.md) | 수정한 대조군으로 실제 터치 입력 확인 | [README.md L24](../native-notes/r101-160/README.md#L24) |
| A · 2 | [Ore UI와 DDUI](reports/ore-ui.md) | 두 참가자 사이의 화면과 캐시 분리 | [forms-maps-actors.md L120](../native-notes/r101-160/forms-maps-actors.md#L120) |
| A · 3 | [JSON UI](reports/json-ui.md) | 같은 네이티브 화면의 길이 갱신과 별도 팩토리 대조 | [06-collections-and-factory.json L469](../rules/06-collections-and-factory.json#L469) |
| A · 4 | [아이템과 제작](reports/items.md) | 하위 경로·파일 대소문자와 기기별 아이템 순서 | [conflicts.mdx L31](../docs/json-ui/conflicts.mdx#L31) |
| A · 5 | [서버와 프로토콜](reports/server.md) | 서버 팩 강제와 클라이언트 확인 창 분리 | [server-software.mdx L64](../docs/server/server-software.mdx#L64) |
| A · 6 | [블록](reports/blocks.md) | 재진입 정산과 동시 인출이 겹칠 때 수량 보존 | [blocks.mdx L221](../docs/content/blocks.mdx#L221) |
| A · 7 | [Script API와 명령](reports/scripting.md) | 연속 채굴 중 보호 상태가 바뀔 때의 보상 | [events.mdx L253](../docs/scripting/events.mdx#L253) |
| A · 8 | [JSON UI](reports/json-ui.md) | 이미 존재하는 화면 속성 실측을 먼저 연결 | [10-screen-hosts-and-data.json L836](../rules/10-screen-hosts-and-data.json#L836) |
| B · 9 | [서버 UI와 인벤토리](reports/server-ui.md) | 인벤토리 위젯과 실제 입력 구별 | [slot-dock.mdx L20](../docs/design/invui/slot-dock.mdx#L20) |
| B · 10 | [팩과 버전](reports/basics.md) | manifest 3 작성자 필드의 전달 경로 차이 | [manifest.mdx L36](../docs/basics/manifest.mdx#L36) |
| B · 11 | [엔티티](reports/entities.md) | 다른 플레이어가 보는 탑승자 보정 | [README.md L5](../addons/rider-link-kit/README.md#L5) |
| B · 12 | [월드 생성과 차원](reports/worldgen.md) | 월드 업데이트 때 방문한 청크가 저장되는 조건 | [worldgen-and-features.mdx L37](../docs/content/worldgen-and-features.mdx#L37) |
| B · 13 | [Molang](reports/molang.md) | 폐기 쿼리와 1인칭 변수 비교 | [molang.mdx L764](../docs/rendering/molang.mdx#L764) |
| B · 14 | [애니메이션](reports/animation.md) | 저틱 환경에서 바퀴 회전과 이동 거리 | [motion-kart.mdx L88](../docs/guides/motion-kart.mdx#L88) |
| B · 15 | [파티클](reports/particles.md) | 입자 접촉의 대조 범위 확장 | [particle-contact.mdx L49](../docs/design/particle-contact.mdx#L49) |
| B · 16 | [렌더링과 사운드](reports/rendering.md) | 색 전환 기준점과 설정 화면 관측 | [color-grading.md L103](../native-notes/r161-190/color-grading.md#L103) |
| B · 17 | [공통 색인과 복합 연구](reports/shared.md) | UI 실험별로 모델 결과와 게임 관찰 분리 | [catalog-lab.mdx L12](../docs/design/json-ui-performance/catalog-lab.mdx#L12) |
| C · 18 | [도구와 AI](reports/tools.md) | 테스터와 게임의 결과 경계 기록 | [13-debugging-and-versions.json L327](../rules/13-debugging-and-versions.json#L327) |
| C · 19 | [서버와 프로토콜](reports/server.md) | 팩 용량과 접속 지연의 관계 | [performance.mdx L91](../docs/server/performance.mdx#L91) |

## 분야별 문서와 근거

앞 두 숫자는 쪽 수이고 나머지는 한국어 본문 행 수다. 한 행에 여러 주장이 있을 수 있다. 검토와 충돌은 후보이며, 두 신호가 함께 있어도 동일한 주장이나 같은 빌드를 입증하지는 않는다.

| 분야 | 전체 | 본문 | 검사 행 | 실측 | 네이티브 참조 | 같은 행 | 검토 | 충돌 |
|---|---|---|---|---|---|---|---|---|
| [팩과 버전](reports/basics.md) | 16 | 15 | 1033 | 57 | 11 | 5 | 48 | 11 |
| [블록](reports/blocks.md) | 14 | 5 | 876 | 65 | 20 | 7 | 37 | 5 |
| [아이템과 제작](reports/items.md) | 28 | 5 | 951 | 80 | 7 | 1 | 38 | 9 |
| [엔티티](reports/entities.md) | 75 | 4 | 1413 | 119 | 33 | 5 | 60 | 11 |
| [Script API와 명령](reports/scripting.md) | 17 | 13 | 2217 | 117 | 28 | 5 | 146 | 7 |
| [JSON UI](reports/json-ui.md) | 60 | 42 | 3669 | 92 | 116 | 6 | 144 | 3 |
| [서버 UI와 인벤토리](reports/server-ui.md) | 30 | 28 | 3010 | 117 | 28 | 3 | 115 | 3 |
| [Ore UI와 DDUI](reports/ore-ui.md) | 13 | 12 | 876 | 36 | 13 | 0 | 26 | 0 |
| [Molang](reports/molang.md) | 1 | 1 | 594 | 9 | 4 | 0 | 9 | 0 |
| [렌더링과 사운드](reports/rendering.md) | 23 | 22 | 2289 | 229 | 48 | 15 | 120 | 14 |
| [애니메이션](reports/animation.md) | 9 | 9 | 364 | 30 | 4 | 0 | 14 | 0 |
| [파티클](reports/particles.md) | 2 | 2 | 495 | 29 | 14 | 0 | 28 | 2 |
| [서버와 프로토콜](reports/server.md) | 16 | 15 | 2145 | 158 | 80 | 10 | 69 | 1 |
| [월드 생성과 차원](reports/worldgen.md) | 33 | 5 | 616 | 27 | 3 | 0 | 28 | 4 |
| [도구와 AI](reports/tools.md) | 11 | 10 | 1162 | 3 | 5 | 0 | 10 | 2 |
| [공통 색인과 복합 연구](reports/shared.md) | 26 | 12 | 1515 | 52 | 509 | 0 | 40 | 0 |

## 별도 집계

- [원자료 연결](materials.json)에서 네이티브 기록·애드온·실험 키트 안내표 156행을 대조했다. 첫 링크가 없거나 명시한 문서 경로가 사라진 행은 0개다.
- 양 언어의 실측·충돌·바이너리 코드·미검증 표기 유무가 다른 문서는 2쪽이다. 번역 내용이나 문장별 일치 판정은 별도다.
- 규칙 610개 중 실측 표시 586개, 코드와 실측 표시가 모두 있는 규칙 576개, 자체 측정과 클라이언트 분석 짝 573개다. 짝이 없는 37개와 충돌 3개는 서로 다른 기준이다.
- 시험 90개 중 보류 변형이 있는 ID는 43개다. 보류 267행은 89개 변형의 반복을 포함한다. 정적 판독 근거와 현장 관찰이 모두 부족한 ID는 11개다.
- 본문 167쪽에서 한계 표현 932행을 찾았다. 이 중 99행에는 실측 표시도 있다. 전체 본문에서 충돌 표시 72행을 찾았다. 두 목록은 겹칠 수 있다. [표시 원문](conflicts.json)과 [검토 후보](verification-gaps.json)는 규칙과 실험 건수에 더하지 않는다.

## 독립 안내가 필요한 주제

검색어를 미리 선정해 제목, 헤딩, 본문에서 찾은 문서 수를 셌다. 제목에 없어도 관련 구현이 존재할 수 있다. [검색어와 일치 문서](missing-topics.json)를 확인한다.

| 주제 | 제목 | 헤딩 | 본문 | 보강할 내용 |
|---|---|---|---|---|
| [PocketMine-MP 플러그인의 아이템과 폼](../docs/server/index.mdx) | 0 | 1 | 19 | BDS와 다른 아이템 등록 및 폼 응답을 작은 플러그인으로 비교한다. |
| [Nukkit 계열 플러그인 호환성](../docs/server/index.mdx) | 0 | 0 | 8 | Nukkit과 PowerNukkitX에 같은 동작을 구현하고 빌드별 차이를 적는다. |
| [Geyser에서의 팩과 입력 차이](../docs/server/server-software.mdx) | 0 | 0 | 31 | 같은 메뉴의 팩 적용과 선택 결과를 브리지 유무에 따라 비교한다. |
| [팩 제거와 재설치 뒤 저장 데이터](../docs/scripting/dynamic-properties-and-storage.mdx) | 0 | 0 | 14 | 복제 월드에서 원래 UUID와 새 UUID의 읽기 결과 및 복구 절차를 정리한다. |
| [복수 팩 호환성 검사](../docs/guides/pack-delivery-debugging.mdx) | 0 | 1 | 21 | 플레이어 정의, UI 변경, 텍스처가 겹칠 때 순서별 승자와 병합 범위를 정리한다. |
| [관전자 시점의 애니메이션 동기화](../docs/guides/rider-animation.mdx) | 0 | 0 | 2 | 3인칭 자기 화면과 원격 관찰 결과를 같은 틱 기준으로 비교한다. |
| [인벤토리 메뉴의 재접속 복구](../docs/server-ui/inventory-menus.mdx) | 0 | 0 | 0 | 테스트 월드에서 닫기와 재접속 뒤 UI 표시와 서버의 확정 상태를 대조한다. |
| [iOS 터치와 화면 배율](../docs/json-ui/input-buttons-toggles.mdx) | 0 | 0 | 21 | HUD와 컨테이너 입력의 기기별 비교표를 만든다. |
| [저사양 기기의 장시간 성능](../docs/rendering/vibrant-visuals-and-rtx.mdx) | 0 | 0 | 2 | 동일한 장면의 초기·장시간 프레임 분포를 그래픽 모드별로 남긴다. |
| [오류 문구에서 원인으로 가는 색인](../docs/basics/loading-and-debugging.mdx) | 0 | 0 | 0 | 로그 원문과 잘못된 입력, 수정 예제, 관련 가이드를 연결한다. |
| [동시 접속 수에 따른 부하 실험](../docs/server/performance.mdx) | 0 | 1 | 5 | 하드웨어, 플레이어 분산도, 청크 수와 틱 시간을 함께 공개한다. |
| [기존 월드의 생성 규칙 업데이트](../docs/content/worldgen-and-features.mdx) | 0 | 2 | 10 | 기존 청크와 신규 청크의 생성 차이를 같은 시드에서 확인한다. |
