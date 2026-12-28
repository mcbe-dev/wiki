# 애드온 개발에 영향을 주는 검증 과제

2026-12-28 · Windows 정식판 1.26.71.1 · 로컬 크리에이티브, 드롭은 서바이벌 · 멀티플레이, LAN 끔 · 드롭 대조군 한 곳만 Upcoming Creator Features 켬

[인게임 재현 절차와 원본 행](../trials/addon-runtime/README.md) · [같은 실행 파일의 경로별 판독](../native-notes/addon-runtime/README.md) · [남은 과제](review.json)

## 선정 기준

기존 [검증표](../docs/reference/techniques.mdx), [충돌 기록](../docs/json-ui/conflicts.mdx), [지식 레코드](../knowledge/README.md)를 보고 결과에 따라 실제 팩의 코드나 배포 방법이 달라지는 질문을 골랐다. 순서는 기존 데이터가 사라져 보이는 문제, 보호·보상 로직이 깨지는 문제, 잘못된 표시나 생성 실패를 진단하는 문제 순이다. 같은 빌드에서 작동하는 대조군을 만들 수 있는 것부터 실행했다.

| 우선 | 개발자가 내릴 결정 | 이번에 확인한 범위 | 근거 |
| --- | --- | --- | --- |
| 1 | 팩을 업데이트할 때 유지할 UUID | 월드·플레이어는 헤더, 철 곡괭이는 스크립트 모듈을 따라갔다. 세 값을 안 보이게 바꿔도 원래 UUID로 다시 읽었다. 다른 팩에 쓴 동명 키는 지워지지 않았다. | [저장](../trials/addon-runtime/README.md#storage) · [판독](../native-notes/addon-runtime/storage.md) |
| 1 | 세이브를 몇 조각으로 나눌지 | 32,000바이트 키 43개를 재접속해 비교했다. 월드 1 MiB와 엔티티 128 KiB를 각각 넘었다. 단일 아이템 문자열 32,768바이트는 거부됐다. | [용량](../trials/addon-runtime/README.md#capacity) · [판독](../native-notes/addon-runtime/capacity.md) |
| 1 | 상자·기계의 잠금 정보 저장 위치 | 한 블록에서 팩마다 1,024바이트씩 채웠다. 같은 ID의 상태 전환과 저장은 값을 보존했고 교체와 직접 파괴 후 재설치는 비었다. | [블록 저장](../trials/addon-runtime/README.md#locker) · [판독](../native-notes/addon-runtime/locker.md) |
| 1 | 상자나 기계를 옮기고 다시 설치하는 법 | 서바이벌 24회에서 실험을 켠 전리품 함수와 실험 없이 직접 복사한 아이템은 두 팩의 키를 복원했다. 두 경로 모두 재접속 후에도 복원됐지만 켜짐 상태는 초기화됐다. | [드롭](../trials/addon-runtime/README.md#drops) · [복제](../trials/addon-runtime/README.md#carry) · [판독](../native-notes/addon-runtime/locker.md) |
| 2 | 지역 보호와 보상 콜백을 조합하는 법 | 3개 이벤트에서 같은 팩의 뒷 구독자가 취소를 풀었다. 의존 방향과 무관하게 앞 팩이 취소를 유지하면 뒷 팩은 실행되지 않았다. 블록 종류·상태 필터는 합집합이었고 빈 배열만 두면 전부 통과했다. 취소 전에 예외가 나면 돌이 깨졌다. 처리 도중 교체한 구독자는 다음 파괴부터 호출됐다. | [구독·예외 48회](../trials/addon-runtime/README.md#dispatch) · [취소 168회](../trials/addon-runtime/README.md#events) · [의존성 72회](../trials/addon-runtime/README.md#guard) · [필터 10회](../trials/addon-runtime/README.md#filters) · [판독](../native-notes/addon-runtime/events.md) |
| 2 | 상태별로 끊기는 클릭과 기계 동작 | 11개 구성에서 설치 28회와 클릭 84회를 확인했다. 별도 설치 32회 중 마지막 목록에 세 훅이 없는 4회는 설치 후·틱·직접 파괴 콜백이 모두 빠졌다. | [클릭](../trials/addon-runtime/README.md#blocks) · [설치·틱·파괴](../trials/addon-runtime/README.md#life) · [판독](../native-notes/addon-runtime/blocks.md) |
| 3 | 페이지 크기를 줄일 때 격자와 버튼 번호 | 20회 중 두 조건은 현재 행 수를 나타냈고 `visible`은 칸이 없었다. 혼합 7행의 마지막 버튼이 반환한 값은 3이었다. COL-34의 이전 충돌은 유지했다. | [폼](../trials/addon-runtime/README.md#forms) · [판독](../native-notes/addon-runtime/forms.md) |
| 3 | 팩을 겹쳤을 때 아이콘을 고정하는 법 | 5개 월드에서 등록표와 HUD, 2개에서 숫자 상수를 대조했다. 추가 8개에서 같은 경로의 서로 다른 식별자는 둘 다 등록됐고 중복 식별자는 앞 팩의 그림만 남았다. | [번호](../trials/addon-runtime/README.md#items) · [중복](../trials/addon-runtime/README.md#overlap) · [판독](../native-notes/addon-runtime/items.md) |
| 3 | 룰 파일명 오류가 자연 생성까지 막는지 | 일치·불일치 월드 두 개씩 각 18청크에서 전부 생성됐다. 같은 시드에서 횟수 0은 0개였다. 교체한 팩의 표식은 이전 청크 키가 있던 75곳에선 0개, 방문했어도 키가 없던 15곳에선 15개였다. | [교체](../trials/addon-runtime/README.md#upgrade) · [자연 생성](../trials/addon-runtime/README.md#generation) · [판독](../native-notes/addon-runtime/generation.md) |

## 후속 검증

- [작동 표시와 주기 변경](../trials/addon-runtime/README.md#timer)에서 주기를 3틱으로 유지해도 매 틱 또는 2틱마다 상태를 뒤집으면 표시를 바꾸는 동안 콜백이 끊겼다. 변경을 멈추면 마지막 변경 3틱 뒤 다시 왔다. [예약 경로](../native-notes/addon-runtime/blocks.md#b5-주기-선택과-다음-틱)
- [두 팩의 동기 예외](../trials/addon-runtime/README.md#fault)에서 앞 팩이 취소 전에 예외를 던지면 뒤 팩도 실행됐고 돌이 깨졌다. 취소 후에 던지면 뒤 팩은 호출되지 않았고 돌은 남았다. [다음 팩 진행 조건](../native-notes/addon-runtime/events.md#독립된-팩에서-파괴-전-신호가-끝나는-위치)
- [전리품 수량](../trials/addon-runtime/README.md#counts)에서 고정 0.5는 1,024회 모두 빈 배열이었고, 0.5~2.5는 빈 배열 342회, 1개 336회, 2개 346회였다. [두 끝값을 내림한 뒤 추첨하는 경로](../native-notes/addon-runtime/counts.md#정수-변환은-추첨보다-앞선다)

## 다음 회차를 여는 방법

1. `node scripts/find.mjs techniques --id tech-forms --full`처럼 관련 기법을 찾고 `knowledge/`에서 미결 질문과 반례를 함께 읽는다. 기술 이름이나 키워드만 바꾼 중복 과제는 합친다.
2. 빌드, 플랫폼, 실험 기능, 게임 모드, 활성 팩 순서와 요청·실행 모듈 버전을 적는다. [모듈 승격 기록](../trials/addon-runtime/results/modules.json)처럼 manifest와 로그가 다르면 둘을 모두 남긴다. 기존 데이터가 필요한 경우 닫힌 시험 월드의 사본만 사용한다.
3. 정적 판독에서 결과를 갈라놓을 조건을 찾는다. 예를 들어 훅을 등록하는 비트와 실행할 콜백 목록이 다른 단계에서 정해지는지 본다. 실측에서는 독립된 입력이나 양성 대조군을 기록하고 한 조건씩 바꾼다.
4. 실패를 지우지 않는다. 실제로 취소된 입력과 입력 자체가 없는 경우, 빈 라벨과 숫자 0, 누락된 청크와 생성되지 않은 청크, 사용 불가와 확인하지 못한 범위를 구별한다. 다른 순서로 반복하고 저장이 관련되면 월드를 닫았다가 다시 읽는다.
5. 한국어와 영어 문서, 필요한 규칙, 관찰·코드·미결 질문과 검색 키워드를 함께 고친다. 같은 빌드와 플랫폼에서 대응한 근거만 `paired`로 지정한다. [재생성·검증](README.md#다시-조사하기)과 `node --test scripts/addon-runtime.test.mjs`를 실행한다. 기록 검사는 라이브 재실행과 구별한다.

## 우선할 후속 실험

| 실제 쓰임 | 다음에 한 가지씩 바꿀 조건 | 판정에 필요한 기록 |
| --- | --- | --- |
| 여러 플레이어가 동시에 상자 회수 | 두 플레이어가 한 기계를 함께 부수거나, 인접한 기계를 각각 부숴 교차 습득 | 플레이어별 실제 파괴·드롭·습득·재설치 키, 취소 및 중복 지급 여부 |
| 장시간 작동하는 기계 | 청크 이탈 전 남은 시간이 다른 두 기계를 다시 불러옴 | 마지막 호출, 재로드 후 첫 호출, 실제 생산량 |
| 보호 구역의 채굴 보상 | 입력을 길게 유지하며 취소와 허용을 전환 | before와 after 횟수, 사라진 블록 수와 지급 수 |
| 기존 월드의 광석 업데이트 | 머문 시간을 고정하고 관찰, 블록 수정, 수정 뒤 복구를 비교 | 각 위치의 저장 키와 재방문 시 새 표식 유무 |
| 가변 메뉴와 서버팩 | 동일한 화면이 유지됐는지 확인 가능한 조건, 다른 팩토리 구조, 실제 모바일 입력 | 원본 배열, 라벨·셀, 클릭 위치, 반환 인덱스, 기기와 호스트 종류 |

여기서는 원격 서버, BDS, 모바일, 프리뷰와 실제 두 계정 사이의 결과를 판정하지 않았다. 같은 명칭의 API나 비슷한 모양의 화면만으로 해당 환경의 확인 등급을 올리지 않는다.
