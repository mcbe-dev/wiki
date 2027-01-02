# 애드온 동작을 다시 재는 키트

2026-12-28, Minecraft for Windows 정식판 1.26.71.1 로컬 월드. [네이티브 판독](../../native-notes/addon-runtime/README.md)과 같은 빌드에서 관찰했다. 재실행해도 아래 `results/`의 기록은 자동으로 바뀌지 않는다. 공개 전에 개인 식별 정보가 없는 실험 행만 별도 파일로 정리한다.

## vitrine

[Vitrine](vitrine/README.md) · 바닐라 전시물에 검을 쓰고 취소 이벤트와 제거를 따로 기록했다. 전시용 유리를 직접 조합해 설치하고 폭발 범위, 재입장과 회수를 대조했다. [측정값](results/vitrine.json) · [판독](../../native-notes/addon-runtime/vitrine.md)

## spur

[Spur](spur/README.md) · 동쪽 가루의 갈래, 소비자 입력과 돌 너머 출력을 비교했다. 방향 전환 뒤 1·10·60틱 상태와 일반판 제작 및 램프 화면을 기록했다. [측정값](results/spur.json) · [판독](../../native-notes/addon-runtime/spur.md)

## giltwing

[Giltwing](giltwing/README.md) · 컨테이너가 실제로 열렸을 때 경첩을 올리고 닫히면 내렸다. 열기 취소, 빠른 재열기, 재접속 뒤 내용물 회수를 대조했다. [측정값](results/giltwing.json) · [판독](../../native-notes/addon-runtime/giltwing.md)

## splitstone

[Splitstone](splitstone/README.md) · 금테 자수정 타일을 직접 조합하고 섬세한 손길과 일반 곡괭이로 캤다. 파괴 전후의 드롭, 옆 물건, 마모와 마지막 사용을 대조했다. [측정값](results/splitstone.json) · [판독](../../native-notes/addon-runtime/splitstone.md)

## outpost

[Outpost](outpost/README.md) · 사이드바에서 세 이름과 점수를 짝지어 순위가 바뀌거나 동점일 때에도 HUD 막대가 원래 자리에 남는지 확인했다. [측정값](results/outpost.json) · [판독](../../native-notes/addon-runtime/outpost.md)

## sift

[Sift](sift/README.md) · `/sift:filter`로 습득 종류를 정하고 일부만 들어가는 칸과 가득 찬 칸, 블록 드롭과 직접 버린 물건을 비교했다. [수량](results/sift.json) · [필드](../../native-notes/addon-runtime/sift.md)

## solwing

[Solwing](solwing/README.md) · 동일한 아이템의 두 스택을 양손에 들고 서로 다른 색과 날개 모양을 전환했다. [필드](../../native-notes/addon-runtime/solwing.md)

## tideboard

[회전판 위의 세 버튼](tideboard/README.md) · [실측 130행](results/tideboard.json) · [네이티브 판독](../../native-notes/addon-runtime/tideboard.md). 두 번째 순회에서 45회와 빈칸 10회를 맞췄다. 첫 순회에서 이벤트 한 건이 기록되지 않았다.

## press

[Crumb](press/README.md)으로 제작대에서 그릇 개수와 연속 제작을 비교하고 자동 제작기의 수거 통을 비우거나 채워 본다.

## quarry

[채굴 일지](quarry/README.md)에서 한 칸에 담은 20자리 수량 아홉 개를 실시간으로 읽고 채굴 후 재입장한다. [표시값과 대조](results/quarry.json).

## glasswork

[Glasswork](glasswork/README.md)에서 철 도끼의 마법과 물약의 효과·이름에 맞춰 손에 든 모델을 교체한다. [실측 기록](results/glasswork.json).

## shaftline

[원목을 조준해 갱도 건너기](shaftline/README.md) · [도착 8회, 사전 거절 7회, 중단 5회](results/shaftline.json). 공중에서 견인을 중단할 때 발판을 확인한 뒤 느린 낙하를 적용했다.

## pantry

[Pantry](pantry/README.md)로 자동 제작기의 다음 결과를 읽는다. 같은 재료의 좌우 배치와 우선순위를 바꿔 [실제 제작과 비교](results/pantry.json)했다.

## trilock

[Trilock](trilock/README.md)의 세 표시등에 자재 보유 상태를 저장했다. [별도 HUD 실험](results/trilock.json)에서는 같은 종류의 아이템에서 RGB 세 값을 읽어 다른 아이콘을 표시했다.

## stepcast

[Stepcast](stepcast/README.md)로 직선 계단 세 단을 네 방향에서 오르내렸다. [이동 좌표와 판정](results/stepcast.json)에서는 중심 레이 하나로 실제 발 높이를 결정하기 어려운 지점을 구분했다.

## slipway

[Slipway](slipway/README.md)에서 일반 상자와 27칸 엔티티의 소지품을 실제로 옮기고 개명한 아이템으로 위치를 바꾼다. [픽셀 좌표와 여백 클릭](results/slipway.json).

## windspire

[Windspire](windspire/README.md)에서 카메라를 기준으로 풍차를 네 단계로 표시하고 경계 양쪽을 왕복했다. [거리별 스크린샷 판독](results/windspire.json).

## keyring

[Keyring](keyring/README.md)으로 아이템 태그 해금과 제한 제작 규칙에서 증표로 여는 제작법을 대조했다. [월드별 기록](results/keyring.json).

## gradeleaf

[Gradeleaf](gradeleaf/README.md)에서 제목 색 또는 설명 표식에 따라 커서를 따라다니는 툴팁 카드를 바꾼다. [소지품과 상자 화면](results/gradeleaf.json).

## crossgear

[Crossgear](crossgear/README.md) 카트에서 직접 변속하고 벽에 막히거나 감속했을 때 자동으로 낮아지는 단수를 확인한다. [주행 기록](results/crossgear.json)과 [Tachplate 수평 속력 측정](results/tachplate.json)을 구분한다.

## emberclock

[경험치 막대 위에 불꽃 표시하기](emberclock/README.md) · [플립북 8조건과 두 판의 캡처](results/emberclock.json) · [네이티브 판독](../../native-notes/addon-runtime/emberclock.md). Windows 정식판 1.26.71.1 로컬 생존에서 실험 기능을 끄고 RP만 사용했다. 왼쪽 판은 레벨이 0에서 123으로 바뀌어도 같은 X에 남았다.

## bellhop

[Bellhop](bellhop/README.md)에서 손에 든 블록의 크기와 기준점을 맞춘다. 일반판의 위장 발판 2층과 실험판 3층 이동, 막힘과 재접속을 [측정 기록](results/bellhop.json)에서 구분한다.

## northmark

[Northmark](northmark/README.md)에서 실행 중 좌표를 정하고 두 스택의 여백을 바꿔 표식 하나를 옮긴다. [29개 상태](results/northmark.json), 재입장과 아이템 교환, 같은 색을 가진 다른 아이템을 대조했다.

## veil

[HUD 좌표 행과 채팅 헤더 가리기](veil/README.md) · [UI 프로필·종이 인형·팩 활성 대조](results/veil.json). 좌표 행을 빼거나 안내 문구로 교체하고 채팅에 따로 보이는 숫자도 가린다. 복사 기능은 남는다.

## flume

[Flume](flume/README.md)는 위아래·옆면에서 호퍼를 연결한 커스텀 상자다. [전력 잠금, 포화, 메타데이터 보존 기록](results/flume.json)을 기본 통과 대조한다.

## railglass

[Railglass](railglass/README.md)는 기본 광산 수레에 주행 속력과 수레별 누적 거리를 표시한다. [두 수레 동시 표시와 판별 기록](results/railglass.json)에서 일반 RP와 실험용 계측 결과를 구분했다.

## signalbox

[Signalbox](signalbox/README.md) 열린 보관함에서 레드스톤 신호로 내용물 교환과 창 닫힘 조건을 대조한 [기록](results/signalbox.json)

## routebadge

[RouteBadge](routebadge/README.md) 같은 번역 제목의 보관함에서 원문 키로 안내를 가르는 [호환성 대조](results/routebadge.json)

## hearthpin

[Hearthpin](hearthpin/README.md)으로 좌표 세 곳을 기억한다. [기록](results/hearthpin.json)에서 전용 서버 재접속, 시선과 경험치, 두 팩의 한도와 등록 순서를 대조한다.

## twin

[Twin](twin/README.md)은 점수 두 개를 한 번에 보내고 별도 안내만 사라지게 한다. [기록](results/twin.json)에서 전송 전후와 입력 범위를 대조한다.

## trailbell

[Trailbell](trailbell/README.md)에서 종 두 개로 길잡이를 각자의 깃발에 보낸다. [기록](results/trailbell.json)에는 벽 우회, 목적지 변경과 막힌 곳 대조가 있다.

## camp-list

[Camp List](camp-list/README.md)는 한 폼의 일부 토글을 체크박스로 그린다. [기록](results/camp-list.json)에서 기본 폼의 응답과 대조한다.

## finial

[Finial](finial/README.md)은 부엉이를 바닥 중앙에 네 방향으로 배치하고 회수한다. [기록](results/finial.json)에서 엔티티 형식 다섯 개와 회전 경계를 비교한다.

## 준비

- Node.js 22 이상. 저장소 루트에서 `npm ci --omit=dev`로 검사·압축 의존성을 설치할 수 있다. 이미 전체 사이트 의존성이 설치되어 있으면 그대로 쓴다.
- **폐기 가능한 시험 월드 전용**이다. 월드와 플레이어, 아이템의 속성을 지우고 선택 슬롯, 위치, 블록, 엔티티를 바꾸며 폭발도 일으킨다. 원래 월드를 직접 바꾸거나 실제 플레이 중인 월드에 시험 팩을 끼우지 않는다.
- 평지 크리에이티브, 명령 허용, 실험 기능·멀티플레이·LAN 끔, 다른 월드 팩 없음. [드롭 시험](#drops)에서는 새 월드 한 개에만 Upcoming Creator Features를 켜며 스크립트가 두 월드의 플레이어를 서바이벌로 바꾼다. 첫 슬롯을 비운다. 플레이어는 한 명이다. manifest 형식은 2다. `min_engine_version`은 로더의 하한이다. 아래 빌드에서의 성공을 더 오래된 빌드로 확대하지 않는다.
- Windows Bedrock MCP의 입력 전달로 실제 설치·클릭·파괴를 수행했다. 스크립트 명령은 준비와 판독에 사용했다. 중복·누락을 구별하려고 응답 행의 틱과 입력 이벤트를 같이 기록했다. MCP 없이도 채팅에 명령을 넣고 마우스로 재현할 수 있다.

저장소 루트의 PowerShell 예시다. `$lab`은 게임을 저장하고 나간 뒤의 전용 시험 월드 폴더로 지정한다. `$out`은 새 폴더로 잡는다.

```powershell
$out = Join-Path $env:TEMP ("addon-runtime-" + [guid]::NewGuid())
$lab = 'D:\Lab\closed-creative-world'
node trials/addon-runtime/packs.mjs $out
node trials/addon-runtime/world.mjs "$out\block-matrix" $lab "$out\matrix.mcworld"
Invoke-Item -LiteralPath "$out\matrix.mcworld"
node --test scripts/addon-runtime.test.mjs
```

`packs.mjs`는 각 조건의 팩, 활성화 순서 JSON을 만든다. 기존 조건 폴더가 있으면 중단한다. `world.mjs`는 지정된 조건과 닫힌 시험 월드의 설정을 새 이름으로 묶는다. 지원하는 little-endian `level.dat`의 이름, 마지막 플레이 시각과 길이를 바꾼다. 기본은 새 DB다. 자연 생성 시험에서만 `--terrain`으로 무한 월드와 고정 시드 122871을 지정한다. `--terrain=-122871`처럼 부호 있는 64비트 정수 시드로 바꿀 수 있다. `--upcoming`은 실험 기록이 비어 있는 시험용 설정 사본에 Upcoming Creator Features만 켠다. 두 옵션 모두 DB 복사와 함께 쓸 수 없다. 저장값과 기존 청크 교체 시험에는 **기준 데이터를 기록하고 저장한 월드**를 원본으로 `--copy-db`를 붙인다. 기존 파일을 덮어쓰지 않는다. DB 복사본에는 월드 및 플레이어 정보가 들어갈 수 있으므로 공유하지 않는다.

```powershell
node trials/addon-runtime/world.mjs "$out\seed" $lab "$out\seed.mcworld"
# seed.mcworld를 가져와 아래 명령을 실행하고 저장한 뒤 해당 월드 폴더를 지정한다.
$saved = 'D:\Lab\closed-seed-world'
node trials/addon-runtime/world.mjs "$out\script" $saved "$out\new-script.mcworld" --copy-db
```

초기 시험에서도 같은 설정과 팩 구성을 별도 압축 스크립트로 가져왔다. 조건이 바뀔 때마다 구별되는 월드 이름과 새 경로를 쓴다. 같은 조건의 재접속은 저장하고 나갔다가 같은 월드를 다시 연다. 실행 중인 클라이언트에서 같은 월드 폴더의 팩을 덮어쓴 예비 시험은 제외했다.

## 기록과 판정

각 절 첫 줄은 **manifest가 요청한 모듈 버전**이다. [콘텐츠 로그 발췌](results/modules.json)에서 `@minecraft/server` 2.6.0은 2.12.0으로, 폼의 `@minecraft/server-ui` 2.0.0은 2.4.0으로 올라갔다. 블록과 저장 장치, 드롭, 의존성·필터·구독 교체 시험에서는 서버 모듈 2.12.0을 직접 요청했다. 이 결과를 2.6.0이나 2.0.0만 제공하는 옛 클라이언트에 적용하지 않는다.

스크립트는 `AW ` 뒤에 JSON을 붙여 채팅과 콘텐츠 로그에 쓴다. 초기 참가 직후의 `ready`에서 팩과 역할을 확인한다. 게임 내 메시지 수신분을 한 번만 세고, 종료 후 `world_behavior_packs.json`과 팩 manifest를 대조한다. `tick`은 각 월드의 게임 틱이다. 다른 월드와의 시간 차로 사용하지 않는다. [검사 코드](../../scripts/addon-runtime.test.mjs)는 기존 기록의 산술, 표의 조합과 입력 누락을 검사한다. 게임을 다시 실행하는 테스트는 아니다.

입장할 때 `%multiplayer.packErrors` 번역 메시지를 관찰했다. 활성 팩이 없는 `z1`에서도 같았다. 단일 블록 팩에서는 등록했지만 쓰지 않은 훅의 경고도 있었다. 두 메시지의 인과 관계와 공통 경고의 발신 팩은 특정하지 못했다. 준비 응답, 적용된 구성과 실제 콜백이 있는 경우에 한해 표에 넣었다. [경고 경로](../../native-notes/addon-runtime/README.md#join-warning).

## storage

`@minecraft/server` 2.6.0, 엔진 하한 1.26.30. [팩 코드](storage.js) · [원본 행과 저장 로그 발췌](results/storage.json) · [제외한 두 예비 시험](results/storage-held.json) · [UUID 판독](../../native-notes/addon-runtime/storage.md)

1. `seed`에서 `/scriptevent aw:store seed seed` 후 `/scriptevent aw:store seed read`. 월드·플레이어·슬롯 0의 이름 붙인 철 곡괭이 순서로 `aw:shared`에 a1·a2·a3, `aw:a`에 1·2·3을 쓴다. 곡괭이는 슬롯에 다시 넣어 확인한다. 저장하고 나간다.
2. 별도 복제본마다 `/scriptevent aw:store all read`를 먼저 실행한다. `version`, `data`, `script`, `header`, `other`는 판독 후 `/scriptevent aw:store <조건명> stamp`로 별도 키를 쓴다. `null`은 이 키 조회의 `undefined`를 기록한 값이다. 응답 자체가 없는 경우와 구분한다.

| 기록 | 조건 | 원본 | 월드 · 플레이어 · 곡괭이에서 처음 읽은 값 |
| --- | --- | --- | --- |
| v1 | version, 1.0.0 → 1.0.1 | seed | a1 · a2 · a3 |
| d1 | data 모듈 UUID만 교체 | seed | a1 · a2 · a3 |
| s1 | script 모듈 UUID만 교체 | seed | a1 · a2 · 없음 |
| h1 | header UUID만 교체 | seed | 없음 · 없음 · a3 |
| o1 | other, UUID 세 개 교체 | seed | 없음 · 없음 · 없음 |
| r1 | restore, 기존 UUID로 복원 | o1 | a1 · a2 · a3 |
| z1 | removed, 팩 없이 저장 | seed | 스크립트 응답 없음 |
| r2 | restore | z1 | a1 · a2 · a3 |

3. `both`는 기준 저장본의 사본이다. 활성화 순서는 store(A) → second(B)다. `/scriptevent aw:store b write`로 B의 같은 키에 b1·b2·b3을 쓴다. A에서 `/scriptevent aw:store a clearWorld`, `clearPlayer`, `clearItem` 순으로 실행하고 매번 두 팩을 모두 읽는다. `b1`은 그 실행, `b2`는 저장 후 재확인이다. A가 지운 대상만 한 단계씩 비었고 B는 다시 연 뒤에도 세 값이 남았다.
4. `save.seen`은 닫힌 시험 월드의 `db/*.log`에서 little-endian compound 시작 바이트 `0a 24 00`과 ASCII UUID 36바이트를 찾은 뒤 이어지는 문자열·double 타입의 `aw:` 키만 추린 중복 없는 발췌다. 전체 DB를 재생하거나 최신 상태를 결정한 자료로 쓰지 않는다. 최신값은 재접속 후 API가 반환한 값으로 판정했다. 같은 경로를 덮어쓴 두 예비 시험에서는 실행 코드가 바뀌었어도 세 값이 모두 보였고 헤더 교체 시 활성 목록에 이전 UUID가 남았다.

## capacity

`@minecraft/server` 2.6.0, 엔진 하한 1.26.30. [팩 코드](capacity.js) · [기록](results/capacity.json) · [등록과 쓰기의 차이](../../native-notes/addon-runtime/capacity.md)

새 `capacity` 월드에서 `/scriptevent aw:capacity write`를 한 번 실행한다. 저장하고 나갔다가 같은 월드를 열고 `/scriptevent aw:capacity read`를 실행한다. `good`은 원문 32,000바이트 전체가 일치한 키 수다. 키 6바이트와 문자열당 2바이트를 더해 월드 33개는 1,056,264, 플레이어와 갑옷 거치대 5개씩은 각각 160,040바이트였다. 다시 연 뒤에도 총 43개가 일치했다.

서로 다른 두 철 곡괭이로 다섯 키와 단일 문자열 교체를 분리했다. 32,767바이트에서 32,768바이트로 교체하면 예외가 발생했고 길이는 32,767이었다. 둘 다 인벤토리·드롭·네트워크를 거치지 않았다.

## blocks

`@minecraft/server` 2.12.0, 블록 형식과 엔진 하한 1.26.30. [조건 생성](packs.mjs) · [콜백](blocks.js) · [기록](results/blocks.json) · [선택과 병합](../../native-notes/addon-runtime/blocks.md)

1. `block-matrix`의 `/scriptevent aw:block add`로 시험 블록을 받고 같은 방향을 보면서 우클릭으로 놓는다. `/scriptevent aw:block empty`로 선택 슬롯을 비우고 실제 배치, `beforeOnPlayerPlace`, `onPlace`를 기록한다.
2. 빈손으로 한 번 우클릭하고 `/scriptevent aw:block read`를 실행한다. `/scriptevent aw:block toggle`로 `setPermutation`을 실행해 켠 뒤 다시 한 번 빈손 클릭과 read를 반복한다. 한 번 더 toggle하고 클릭과 read를 반복한다. `change`의 첫 상태는 `previousPermutation`, 다음은 콜백에서 읽은 현재 상태다.
3. `add` 자리에 `layouts`의 각 ID를 넣어 두 번씩 확인한다. 별도 `block-base`, `block-add`, `block-repeat`에서도 두 번씩 확인한다. 첫 입력 한 번과 빈손을 확인한 28회(설치 28, 상태 변경 56, 클릭 84)를 사용했다. 독립 팩은 나머지 블록 정의만 빼고 동일한 등록 코드를 실행했다. 예비 1회, 입력 중복 2회, 클릭 누락 1회와 설치 누락 1회는 `excluded`에 이유를 남겼다.

A는 기본, 조건 A는 같은 ID에 다른 `params.label`을 준다. B와 D는 다른 ID, C는 `onPlayerInteract`가 없고 v는 밝기만 바꾼다. 동시에 일치할 때는 마지막 커스텀 목록을 찾는다. `missing`(C)과 `gate`(B → C)는 켤 때 A와 C의 변경 훅이 실행됐지만 켜진 상태에서 클릭 훅은 하나도 실행되지 않았다. `restore`(A와 C)는 상태 A의 클릭 훅을 한 번 받았다. [전체 표](../../docs/content/blocks.mdx#custom-component-dispatch).

## events

`@minecraft/server` 2.6.0, 엔진 하한 1.26.30. [스크립트](events.js) · [활성 목록](results/event-packs.json) · [168회 결과](results/events.json) · [예비·제외 기록](results/events-held.json) · [취소 분기](../../native-notes/addon-runtime/events.md)

- e1·e2는 `one-AB`와 `one-BA`다. 한 스크립트 모듈에서 두 콜백의 구독 순서만 뒤집는다. e3·e4는 `two-AB`와 `two-BA`다. 두 팩의 UUID는 그대로 두고 `world_behavior_packs.json`의 순서를 뒤집는다. A가 준비·판독·after 구독을 맡아 B가 먼저 호출되는 경우에도 같은 위치에서 결과를 읽는다.
- `/scriptevent aw:cancel blast 10 1`을 실행한다. `blast`는 4틱 뒤 유리 한 칸을 중심으로 `createExplosion`을 호출한다. `break`로 바꾸면 정면의 돌을 한 번 직접 부순다. `use`는 꺼진 레버를 한 번 사용한다. 각 경우 `/scriptevent aw:cancel read`로 최종 블록과 after 횟수를 읽은 뒤 다음 시험으로 간다.
- 두 글자는 **항상 A, B 순**이다. `1`은 true 대입, `0`은 false 대입, `-`는 미변경이다. 1회차는 `--`, `1-`, `-1`, `10`, `01`, `00`, `11` 순이며 2회차는 역순이다. 4구성 × 3이벤트 × 7조합 × 2회다. 예비 3회, 입력 누락 1회, 반복 23회, 길게 누른 상호작용 2회는 별도 파일에 남겼다. 반복·누락은 콜백 중복과 입력 플래그로 검출했고 정상 단일 입력이 들어올 때 다시 측정했다.
- 한 팩에서 앞 구독자가 true를 쓴 경우에도 다음 구독자가 같은 객체를 받았다. 실행 순서로 true → false인 12회는 모두 허용됐다. 두 팩에서 앞 팩이 true를 남긴 36회는 첫 팩만 호출됐다. 전체 60회 허용, 108회 취소다. 허용 시 대상은 공기 또는 켜진 레버였고 after가 한 번 왔다. 취소 시 원래 블록이 유지되고 after는 0회였다. 마지막 e4의 최종 행을 수집한 뒤 월드 종료 중 클라이언트가 응답하지 않았다. 이 시험은 종료 전의 판독까지가 근거다. 재접속 지속성을 판정하지 않았다.

## locker

`@minecraft/server` 2.12.0, 블록 형식과 엔진 하한 1.26.50. [스크립트](locker.js) · [아홉 묶음](results/locker.json) · [비용 계산식](../../native-notes/addon-runtime/locker.md)

각 명령 앞에 `/scriptevent aw:locker `를 붙인다. 예를 들어 `reset A 1`로 A가 두 팩이 읽을 블록을 설치한다. 두 블록 모두 `minecraft:block_entity.dynamic_properties`를 켰다. 모든 조건은 활성 순서 A → B다.

1. `locker-seed`의 l1에서 `reset A 1`, `read both 1`, `bounds A 1`, `bounds B 2` 순서로 실행한다. 쓰기마다 요청과 판독, 교체 전후 비용, 예외를 기록한다. 문자열의 `requested`와 `read`는 JS 길이이고 `bytes`는 컴포넌트의 합계다. 987자 ASCII와 한글 '가' 329자가 같은 비용이다. `match`는 실제 값을 비교한다.
2. `fill both 2` 후 `drop A 2`, `drop B 2`를 진행하며 각 단계마다 `read both 2`로 확인한다. 두 팩이 동시에 1,024바이트를 채웠고 A의 키를 지워도 B의 987자가 남았다.
3. `store both 3` 후 `switch A 3`과 `read both 3`을 세 번 반복한다. 저장하고 다시 들어가 `read both 4`를 실행한다. 이 저장본을 `--copy-db`로 세 번 독립 복사한다. l2는 `locker-script`, l3는 `locker-header`, l4는 원래 `locker-seed`다. 각 사본에서 `read both 1`을 실행한다. l3의 A에서만 값을 읽을 수 없었다.
4. l4에서 회차 번호를 2와 3으로 바꿔 두 번 실행한다. `reset A 2`, `store both 2`, `switch A 2`, `replace A 2`, `restore A 2`, `store both 2`, 직접 좌클릭으로 파괴, `restore A 2` 순이다. 전환과 파괴 직후마다 `read both 2`를 실행한다. 파괴 전 두 팩 모두 당시 값을 읽었고 파괴 후 위치에는 공기가 있었다. 블록을 되놓으면 두 팩 모두 비었다. 아이템 드롭에 값을 옮기지는 않았다.

## forms

`@minecraft/server` 2.6.0, `@minecraft/server-ui` 2.0.0, 엔진 하한 1.26.30. [폼 만들기](forms.js) · [세 격자](form-ui.mjs) · [요청, 화면, 응답 20건](results/forms.json) · [판독](../../native-notes/addon-runtime/forms.md)

1. `forms`에서 `/scriptevent aw:form new 30 1`을 실행한다. 같은 팩토리 창에 가로 격자를 세 개 놓았다. A는 `always`, V는 `visible`, W는 `always_when_visible`이다. 같은 전역 길이 값을 각 조건으로 라벨과 `#maximum_grid_items`에 준다. 각 칸 안의 글자 바인딩은 모두 `always`다.
2. `30 → 4 → 30 → 4 → 30 → 93 → 4 → mixed → mixed → 4` 순서대로 1~10회차는 `new`, 11~20회차는 `reuse`로 연다. `reuse`는 크기별 폼 객체를 처음 만든 뒤에만 재사용한다. `cached`가 참인 행은 6건이다. 화면 객체를 재사용했는지는 미확인이다.
3. 전송된 `ModalFormRequest`의 `elements`에서 길이와 버튼 수를 세고, 각 회차의 화면에서 숫자 라벨을 읽는다. 빈 라벨은 `null`이다. UI 트리의 보이는 `aw_cell_A/V/W` 수를 따로 센다. 홀수 회차는 A, 짝수는 W의 마지막 칸을 직접 클릭한다. 첫 회차에는 클릭이 전달되지 않아 같은 폼에서 한 번 더 눌렀다. 준비용 30행 폼 하나는 20건에서 제외했다.
4. 응답의 `hex`는 해당 `ModalFormResponse`의 본문이다. 여기서는 폼 ID, 값 유무, 문자열 길이가 각 1바이트이며 이어지는 JSON 정수를 `selection`과 비교했다. 다른 크기의 패킷에 고정 위치를 가정하지 않는다. 혼합 폼은 헤더·버튼·라벨·버튼·구분선·버튼·버튼 순서다. 마지막 칸의 행 인덱스는 6이고 버튼 인덱스는 3이다.

[30행](results/screens/form-new-1.jpg) · [93행](results/screens/form-new-6.jpg) · [바로 다음 4행](results/screens/form-new-7.jpg) · [혼합 폼 재사용](../../static/img/design/addon-runtime/form-reuse-19.jpg). 가운데 V는 모든 화면에서 라벨과 칸이 비었다.

## items

아이템 형식·엔진 하한 1.26.30, `@minecraft/server` 2.6.0. [아이콘과 배치](item-ui.mjs) · [등록표 비교](results/items.json) · [숫자 상수 비교](results/item-constants.json) · [등록과 옛 번호 조회](../../native-notes/addon-runtime/items.md)

1. 각각 새 월드로 `items-none`, `items-A`, `items-AB`, `items-BA`, `items-none`을 연다. 순서대로 i0~i4다. `none`은 준비 확인 스크립트만 있다. A는 amber 하나, B는 zinc, jade, blue다. B의 파일 이름 순서는 식별자 알파벳 순서와 반대다. `active`는 저장한 월드의 활성 목록에서 헤더를 팩 이름으로 치환한 값이고 `ready`는 각 팩의 준비 신호다.
2. 각 월드 입장 시 받은 `ItemRegistry`에서 `Items`의 `Name`을 키로 `RuntimeID`를 기록했다. `seq`는 이 세션의 패킷 번호다. i0의 모든 이름에 대해 새 값에서 원래 값을 뺀 빈도표가 `delta`다. `added`는 새 번호 순서, `missing`은 없어진 이름, `outside`는 기준 850~888 밖에서 번호가 바뀐 이름이다. `positions`에는 실제로 비교한 표 중 850 이상과 시험 아이템만 남겼다. 일반 스크립트로 이 패킷을 읽는 기능을 제안하지 않는다.
3. HUD의 Bound는 `(#runtime * 65536)`을 바인딩하고 Literal은 계산된 숫자 상수를 정의에 썼다. Name 행은 기준표의 이름을 `#item_name`에 직접 쓰고 `#item_id_aux`에 0을 뒀다. 889 이후 Name 행은 A, B 순으로 고정한 커스텀 이름 대조군이다. `check`의 열 순서대로 읽은 아이콘을 `bound`, `literal`, `names`에 적었다. 여기서 `diamond` 등은 보이는 **텍스처**다. 예를 들어 숫자 854의 아이콘이 다이아몬드여도 실제 등록된 이름은 A가 먼저면 `aw:amber`다.
4. 커스텀 아이템이 없는 `items-legacy`와 `items-readback`을 차례대로 연다. i5는 옆 컨트롤의 상수를 표시할 라벨이 비었다. i6는 라벨 자체에도 같은 상수를 놓고 `('n' + (#item_id_aux / 65536))`으로 출력했다. 바인딩 대상과 접두 글자를 함께 바꿨으므로 첫 라벨이 빈 원인은 분리하지 못했다. `fields[].label`은 화면에서 읽은 값, `bound`와 `literal`은 등록표와 아이콘으로 대조한 이름이다. 256과 257에는 현재 등록 항목이 없고 257을 상수로 넣으면 299인 철 곡괭이가 보였다. 512는 그대로였고 513은 방패(358)로 바뀌었다.

[기준](results/screens/items-i0.jpg) · [A](results/screens/items-i1.jpg) · [A → B](../../static/img/design/addon-runtime/items-i2.jpg) · [B → A](results/screens/items-i3.jpg) · [다시 기준](results/screens/items-i4.jpg) · [첫 라벨 공란](results/screens/items-i5.jpg) · [변환된 상수 읽기](../../static/img/design/addon-runtime/items-i6.jpg)

## generation

룰 1.13.0, 피처 1.21.0, 엔진 하한 1.26.30, `@minecraft/server` 요청 2.6.0. [생성기](packs.mjs) · [판독 스크립트](generation.js) · [수집 결과](results/generation.json) · [파일명 비교 코드](../../native-notes/addon-runtime/generation.md)

새 월드를 만들 때 반드시 `--terrain`으로 무한 월드와 시드 122871을 사용한다. `gen-matched`(g1), `gen-mismatch`(g2), `gen-control`(g3), `gen-mismatch`(g4), `gen-matched`(g5) 순이다. 월드를 닫은 뒤 생성기와 시드, 활성 목록, 설치된 파일 이름과 내용을 대조했다. 일치·불일치 팩의 룰 내용은 바이트까지 같다. 대조군은 일치 팩의 `iterations`만 0이다. 매번 같은 위치를 재사용하므로 서로 독립적인 90개 지형으로 해석할 수 없다.

1. `/scriptevent aw:gen move east 1`로 원점 (16384, 8192)인 청크로 이동한다. `/scriptevent aw:gen scan east 1`과 `/scriptevent aw:gen scan east 2`로 Y=286의 48×48칸을 두 번 모두 읽는다. `read`가 2,304 미만이면 기다렸다가 같은 명령을 반복한다. g1 서쪽 첫 판독은 1,024칸이어서 `held`에 남겼다.
2. east를 west로 바꿔 (-16384, -8192)에서도 같은 순서로 확인한다. `found`의 값은 원점 기준 [X, Z]다. 청크마다 한 개라면 X가 -12, 4, 20이고 Z가 -10, 6, 22인 아홉 조합이 나온다. 이 단계까지 표식을 지우거나 명령으로 놓지 않는다.
3. `/scriptevent aw:gen clear west 3`으로 서쪽 표식을 지운 뒤 `/scriptevent aw:gen scan west 4`로 0개인지 확인한다. 이후에만 `/place featurerule aw:marker_rule -16384 0 -8192`를 실행하고 `/scriptevent aw:gen scan west 5`로 확인한다. 횟수 1에서는 [4, 6] 한 칸만 다시 채워졌고, 횟수 0에서는 `commands.place.invalidposition.error`와 0개였다.
4. 콘텐츠 로그를 쓸 때까지 기다려 각 `AW` 응답의 틱과 본문을 대조했다. `logRows`는 준비 응답을 제외하고 일치한 행 수다. `diagnostics`에는 해당 월드 이름과 `marker_rule`이 들어 있는 FeatureRegistry 진단만 넣었다. g2, g4에서 파일명 오류가 각 한 번이었다. 공통 입장 경고는 이 판정에 사용하지 않았다.

## overlap

아이템 형식·엔진 하한 1.26.30, `@minecraft/server` 요청 2.6.0. [파일명과 식별자](item-ui.mjs) · [8개 월드 기록](results/item-overlap.json) · [이미 등록된 이름 처리](../../native-notes/addon-runtime/items.md)

`items-AC`부터 아래 두 순서를 각각 별도 월드로 연다. A는 `items/probe.json`에 `aw:amber`를 정의하고 다이아몬드 아이콘을 쓴다. 비교 팩은 에메랄드 아이콘을 쓴다. 테스트 전용으로 같은 이름 공간을 사용했다. `numeric`은 HUD의 854, 855 열에서 Bound와 Literal이 일치한 아이콘이고, `named`는 Name 행의 `aw:amber`, `aw:mint`다. 두 번째 이름을 아예 배치하지 않은 칸은 `null`로 뒀다. `warnings`는 두 팩을 발견한 시점부터 준비 신호 직전까지 콘텐츠 로그에 실제로 나온 `aw:amber` 아이템 경고다.

| 비교 팩 | 경로 | 식별자 | 화면 | 추가 등록 | 사과 |
| --- | --- | --- | --- | ---: | ---: |
| C | different.json | aw:mint | [AC](results/screens/items-jac.jpg) · [CA](results/screens/items-jca.jpg) | 2 | 889 |
| D | different.json | aw:amber | [AD](results/screens/items-jad.jpg) · [DA](results/screens/items-jda.jpg) | 1 | 888 |
| E | probe.json | aw:mint | [AE](results/screens/items-jae.jpg) · [EA](results/screens/items-jea.jpg) | 2 | 889 |
| F | probe.json | aw:amber | [AF](results/screens/items-jaf.jpg) · [FA](results/screens/items-jfa.jpg) | 1 | 888 |

같은 식별자에서만 경고가 한 번씩 나왔다. 두 팩의 순서에 따라 854의 그림이 바뀌었다. 이름이 겹칠 때에는 이름으로 요청한 칸에서도 우선 팩의 아이콘이 보였다. 아이템의 다른 컴포넌트가 어느 팩을 따르는지는 이 아이콘으로 판정하지 않는다.

## life

`@minecraft/server` 2.12.0, 엔진 하한과 블록 형식 1.26.30. [코드](life.js) · [배치](packs.mjs) · [입력과 틱별 기록](results/life.json) · [훅별 분기 B4](../../native-notes/addon-runtime/blocks.md)

1. 새 `block-life` 월드에서 `/scriptevent aw:life add 1 1`을 보낸다. 인수는 구성, 요청 상태(0/1), 회차다. 정면의 돌에 우클릭해 한 번 놓는다. 꺼진 기본 상태에서 시작하며 1일 때만 `beforeOnPlayerPlace`에서 `permutationToPlace`를 바꾼다.
2. `/scriptevent aw:life sample`로 손을 비우고 24틱 뒤까지 기다린다. 대상과 바로 옆의 대조 블록에 같은 `minecraft:tick`(3틱마다 반복)을 붙였다. `control`은 대조 블록의 틱 번호, `pulses`는 대상의 틱 번호, 매개변수 라벨, 상태를 순서대로 담는다. 두 블록의 시작 틱은 다를 수 있다.
3. 왼쪽 클릭으로 대상만 부수고 `/scriptevent aw:life read`를 보낸다. `placing`은 변경 전후의 설치 예정 상태, `place`와 `break`는 블록 훅이다. `placed`, `before`, `after`는 월드 이벤트다. 파괴 후 원본 퍼뮤테이션과 그 위치의 현재 블록을 따로 기록한다.
4. `base add same repeat missing restore gate front` 각각에 대해 0, 1 순서로 실행하고 두 번째는 전체 역순으로 반복했다. `missing`과 `add` 예비 시험은 `excluded`에 남겼다. [클릭 시험](#blocks)과 달리 이 팩의 C는 `onPlayerInteract`만 구현한다.

32개 입력 모두 월드의 설치와 파괴가 한 번씩 확인됐다. 켜진 `missing`과 `gate` 4회는 세 훅 모두 없었다. 나머지는 호출된 ID마다 설치 후와 직접 파괴 각각 한 번, 3틱 간격으로 8번의 틱을 기록했다. 따라서 `onPlace`와 `onPlayerBreak`는 각각 34회, `onTick`은 272회, 옆 대조 블록은 256회다. 꺼진 상태의 설치 전 훅은 32회 모두 기본 A였다. [구성별 결과](../../docs/content/blocks.mdx#placing-an-active-machine).

## guard

`@minecraft/server` 2.12.0, 엔진 하한 1.26.30. [구독부](guard.js) · [팩과 활성 순서](results/guard-packs.json) · [원본](results/guard.json) · [구독자별 필터](../../native-notes/addon-runtime/events.md)

- 두 팩에 각각 파괴 전 구독자 하나를 두고 A에 유리 전용 구독자를 두 번째로 등록한다. 이 구독자는 앞의 보호를 해제하는 실수를 재현하기 위해 무조건 `cancel = false`를 쓴다. 실제 보호 코드에 적용하지 않는다.
- q1–q6은 `guard-none-AB`, `guard-none-BA`, `guard-A-AB`, `guard-A-BA`, `guard-B-AB`, `guard-B-BA`다. 가운데 글자는 상대를 dependencies에 명시한 팩이다. 마지막 두 글자는 `world_behavior_packs.json`에 넣은 순서다. 각 월드를 저장한 뒤 활성 목록을 다시 읽고, 입장 시 두 구독자의 `ready`와 실제 파괴 전 호출 순서를 별도로 비교한다.
- `/scriptevent aw:guard stone 10 1`을 실행하고 한 번 부순 뒤 `/scriptevent aw:guard read`를 보낸다. 돌과 유리(`glass`)에 `--`, `10`, `01` 순으로 실행하고 두 번째는 전체 역순으로 반복한다. 두 문자는 [앞 시험](#events)과 같은 A·B 고정 순서다. 입력당 일반 콜백과 필터 콜백은 각각 한 번까지만 허용한다.
- 예비 1회, 반복 5회와 누락 1회를 `excluded`로 구분했다. 나머지 72회 중 36회는 허용(공기, after 한 번), 36회는 취소(그대로, after 없음)였다. A가 true, B가 false인 조건에서 돌 12회는 취소됐고, 유리 12회는 A의 필터 구독자가 같은 객체의 true를 읽고 취소를 풀었다. B가 먼저 true를 남긴 12회에는 A 전체가 실행되지 않았다. 양쪽 의존 방향에서도 활성 목록의 첫 팩부터 호출됐다.

## filters

`@minecraft/server` 2.12.0, 엔진 하한 1.26.30. [코드](filters.js) · [구독과 입력별 원본](results/filters.json) · [구독자별 필터](../../native-notes/addon-runtime/events.md)

1. 새 `filters` 월드에서 `ready`의 구독 성공 18개와 오류 배열을 확인한다. 각 필터를 파괴 전후에 하나씩 등록한다. 모든 콜백은 읽기만 한다.
2. `/scriptevent aw:filters stone 1`로 정면 블록을 지정한다. 왼쪽 클릭으로 직접 부순 뒤 `/scriptevent aw:filters read`를 실행한다. `stone glass x y z` 순서와 역순으로 반복한다. `x y z`는 참나무 원목의 `pillar_axis`다.
3. `events`는 틱, 전후, 필터명, 파괴 직전 ID, 축, 현재 위치의 ID 순서다. 무필터인 `all`이 앞뒤로 한 번씩 실행되고 공기가 됐을 때만 단일 입력으로 인정한다. 예비 1회는 제외했다. `glass`와 `x`를 함께 묶은 `different`는 둘 중 하나에 맞으면, X축 원목과 원목 전체를 묶은 `same`은 모든 원목에 실행됐다. 빈 배열 세 조합은 각각 10회 전부 통과했고 공기 전용 구독은 파괴 후에도 실행되지 않았다. [필터별 표](../../docs/scripting/events.mdx#combining-block-types-and-permutations).

## carry

크리에이티브, 실험 기능 끔, 엔진 하한과 블록 형식 1.26.50, `@minecraft/server` 2.12.0. [코드](carry.js) · [기록](results/carry.json) · [실행 파일의 withData 분기](../../native-notes/addon-runtime/locker.md)

1. 새 `carry` 월드에서 `/scriptevent aw:carry setup data 1`을 보낸 뒤 `/scriptevent aw:carry write`를 보낸다. A가 켜진 블록 하나를 놓고 두 팩이 자기 저장 영역의 같은 키에 다른 값을 쓴다. 직접 한 번 부순 뒤 `/scriptevent aw:carry read`로 최종 블록과 손에 든 아이템을 확인한다.
2. A가 before에서 후보 아이템을 만들고 after에서만 빈손에 한 번 지급한다. `plain`은 `block.getItemStack(1, false)`, `permutation`은 `block.permutation.getItemStack(1)`, `data`는 `block.getItemStack(1, true)`다. `clone`은 data의 복사본, `full`은 두 팩에서 각각 문자열 987바이트를 채운 data, `deny`는 B가 파괴를 취소한 data다.
3. 지급됐다면 정면에 한 번 놓는다. `/scriptevent aw:carry finish`로 다시 읽는다. 여섯 조건을 양쪽 순서로 반복했다. 별도 `data saved`는 아이템을 든 채 월드를 닫고 다시 열었다. `/scriptevent aw:carry resume data saved` 후 놓고 finish했다. 예비 1회는 제외했다.

취소한 2회는 원본이 남고 지급은 없었다. 재설치 10회와 재접속 후 1회에서 켜짐은 꺼짐이 됐고 두 팩 모두 값이 비었다. `(+DATA)`는 withData를 켰을 때만 붙고 일반 아이템 속성 키는 비었다. 이 단계의 키 목록은 `ItemStack.getDynamicPropertyIds()`다. 아이템 전용 블록 컴포넌트를 직접 읽은 기록은 [서바이벌 대조](#drops)를 본다.

## drops

로컬 서바이벌, 블록 형식과 엔진 하한 1.26.70, 서버 모듈 2.12.0. [스크립트](drops.js) · [전리품 테이블 생성](packs.mjs) · [실험 끔](results/drop-off.json) · [Upcoming Creator Features만 켬](results/drop-on.json) · [제외 기록](results/drop-pilots.json) · [전리품 함수와 아이템 쓰기](../../native-notes/addon-runtime/locker.md)

같은 `drops` 팩을 새 월드 둘에 적용한다. 기본 옵션은 실험 끔(drop1), `--upcoming`은 실험 하나만 켠 신규 월드(drop2)다. 저장 후 두 월드의 실험 플래그와 활성 순서를 확인했다. 예비 시험에서 블록 형식 1.26.70에 이전 필드 `seconds_to_destroy`를 쓴 정의가 거부됐다. 이 월드는 결과에서 제외하고 `base_time_to_destroy`로 고친 새 월드에서 재측정했다. 입장 시점에 스크립트 실행 시간 경고가 있었으므로 성능이나 틱 지연을 추정하지 않는다.

1. 처음에는 전용 크리에이티브 평지에서 시작한다. `/scriptevent aw:drops setup enabled 1`로 생존 모드, 평화로움, 블록 드롭 켬으로 설정한다. A가 켜진 시험 블록을 놓는다. `/scriptevent aw:drops write`로 A와 B가 같은 키에 서로 다른 값을 쓴다. 두 `write`의 게임 모드와 원본 일치를 확인한다.
2. 맨손으로 한 번 직접 부순 뒤 `/scriptevent aw:drops ground`로 바닥에 떨어진 아이템을 읽는다. 파괴가 취소된 경우에는 바로 finish로 간다. 그 외에는 대상이 공기이고 양쪽에서 같은 종류와 수량 1개를 읽었을 때만 수집한다.
3. `/scriptevent aw:drops collect`로 떨어진 위치에 이동해 줍고 `/scriptevent aw:drops return`으로 돌아온다. 슬롯에 없으면 같은 한 개가 바닥에 남았는지 확인한다. 첫 회수에 실패한 한 입력은 `excluded: pickup`에 남겼다. 혼자 있는 시험 구역에서 아이템이 하나뿐임을 재확인한 뒤 그 위치로 직접 이동해 마쳤고 전체 입력을 다시 측정했다.
4. `copy`에서만 `/scriptevent aw:drops edit A`, `/scriptevent aw:drops edit B`를 차례로 실행한다. before에서 보관한 값을 after가 한 번 들어온 경우에만 각 팩의 아이템 컴포넌트에 쓴다. 두 팩은 각각 슬롯을 새로 읽고 사본을 변경한 뒤 되쓴다. `/scriptevent aw:drops held`로 확인하고 한 번 직접 놓은 뒤 `/scriptevent aw:drops finish`로 손·블록·주변 드롭을 확인한다.
5. `plain`은 전리품 함수가 없다. `disabled`와 `enabled`는 함수의 `dynamic_properties`가 각각 false와 true다. `full`은 enabled에 팩당 987바이트, `copy`는 plain을 주운 뒤 명시적으로 복사, `deny`는 enabled를 B가 취소한다. 이 순서와 역순으로 두 번씩 실행한다. 각각의 월드에서 추가로 실험 끔은 `copy saved`, 켬은 `enabled saved`로 손에 든 상태까지 진행한다. 저장 후 같은 월드에 재접속해 `/scriptevent aw:drops resume copy saved` 또는 `/scriptevent aw:drops resume enabled saved`를 보내고 held, 설치, finish를 반복한다.

24회 중 취소한 4회는 두 팩의 원래 값이 남고 after와 드롭은 없었다. 나머지 20회는 드롭 한 개를 주워 사용했고 설치 뒤 손과 바닥이 비었다. 실험 끔에서 `carry_over_block_entity_data` 거부 진단이 두 번 기록됐으며 별도 플래그로 켠 경우에는 없었다. 팩마다 서로 다른 문자열을 원문과 비교했다. 20자보다 긴 경우 원본 대신 길이와 일치 여부를 기록했다. 값이 복원된 경우에도 `aw:on`은 꺼졌다. 추가 재접속 2회는 두 경로에서 각각 두 값 모두 복원됐다. [결과 표와 슬롯에 쓰는 예](../../docs/scripting/dynamic-properties-and-storage.mdx#moving-a-machine-or-chest-as-an-item).

이 시험의 수집 방법은 비어 있는 전용 공간과 한 명의 플레이어를 전제로 한다. 멀티플레이에서 가장 가까운 드롭을 특정 사람의 것으로 간주하거나 아이템을 추가 발급하는 예제로 쓰지 않는다.

## upgrade

[변경 전 청크 키](results/chunk-source.json) · [교체 후 게임 행](results/chunk-update.json) · [판독기](chunk-log.mjs) · [실행 파일에서 저장소와 장식 작업을 구분한 근거](../../native-notes/addon-runtime/generation.md#저장된-청크와-새-배치)

1. [generation](#generation)의 명령 대조까지 끝낸 다섯 월드를 저장하고 나간다. 각 월드에 `node trials/addon-runtime/chunk-log.mjs "<닫힌 시험 월드>"`를 실행한다. 이 판독기는 압축 테이블 없이 숫자 이름의 로그 파일 하나뿐인 이번 시험용 DB에만 쓴다. 다른 구성에서는 중단한다. 32 KiB 조각 경계와 체크섬을 검사하고 기록된 순서대로 쓰기와 삭제를 반영한다. 월드를 바꾸거나 저장 DB에 접속하지 않는다.
2. 지상 차원에서 정한 네 구역의 청크 좌표를 리틀엔디언 32비트 두 개로 읽고 9·10바이트 키 중 남은 수를 센다. `tag2c`와 `tag36`은 접미사별 값이며 이 시험에서 각각 42와 2였다. `diamond`는 Y=286을 포함한 구역 키 `2f11`의 값에 `minecraft:diamond_block` 바이트가 있는지 기록한 것이다. 그 문자열만으로 정확한 위치를 단정할 수 없어 이전·이후 인게임 좌표도 대조했다.
3. 각 원본을 `--copy-db`로 복사한다. 예를 들어 `node trials/addon-runtime/world.mjs "$out/gen-upgrade" "$g2" "$out/u2.mcworld" --copy-db`로 만든다. 원래 저장 자료와 아카이브의 DB 파일 세 개가 바이트 단위로 일치하는지 확인했다. `u0`은 기본 시험 월드에서 `--terrain`으로 만들고 DB를 넣지 않는다. 모두 같은 시드와 활성 팩을 사용한다. 각 아카이브를 가져와 새 사본을 연다.
4. `u2, u3, u1, u0, u4, u5` 순서다. `u2, u1, u4`는 east, west, north (8192, -16384), south (-8192, 16384) 순서, 나머지는 역순으로 읽는다. `/scriptevent aw:gen move east 1` 뒤 `/scriptevent aw:gen survey east 1`과 `/scriptevent aw:gen survey east 2`를 실행한다. 구역 이름만 바꿔 반복한다. `read`가 2,304가 될 때까지 같은 번호로 다시 실행한다. `excluded`가 있는 행은 집계에서 제외한다. `found`는 다이아몬드, `emerald`는 에메랄드 위치다. 이 단계에는 `clear`나 `/place`가 없다.
5. `u5`를 닫고 다시 열어 순서를 뒤집고 같은 네 구역을 읽는다. `reentry`는 이때의 기록이다. 각 사본에서 준비 행을 제외한 응답을 콘텐츠 로그와 비교한다. `logRows`에는 부분 판독과 재입장 기록도 포함한다. 총 122행 중 이동 28행, 완전한 판독 56행, 부분 판독 38행이었다. u5를 다시 열어도 네 구역의 위치가 같았다.

| 사본 | 이전 구성 | 동쪽 다이아몬드 / 에메랄드 | 서쪽 다이아몬드 / 에메랄드 | 북쪽과 남쪽 에메랄드 합계 |
| --- | --- | --- | --- | --- |
| u1, u5 각각 | 파일명 일치, 횟수 1 | 9 / 0 | 1 / 0 | 18 |
| u2 | 파일명 불일치, 횟수 1 | 2 / 7 | 1 / 0 | 18 |
| u3 | 파일명 일치, 횟수 0 | 0 / 0 | 0 / 8 | 18 |
| u4 | 파일명 불일치, 횟수 1 | 9 / 0 | 1 / 0 | 18 |
| u0 | 새 대조 월드 | 0 / 9 | 0 / 9 | 18 |

u1·u5는 배치 설정에서 놓는 블록만 바뀌었다. u2·u4는 파일명을 일치시켰고 u3은 횟수도 1로 바꿨다. 이 구분은 파일명 변경이나 횟수 변경 자체가 이전 청크를 초기화했다는 해석을 피하기 위해 필요하다. 동서 90곳 중 원본에 키가 있는 75곳은 이전 표식 33곳과 빈 위치 42곳이 유지됐다. 키가 없던 15곳은 u2 동쪽 7곳과 u3 서쪽 8곳이었다. 북쪽과 남쪽은 원본에서 방문하지 않았다. 월드와 좌표를 재사용했으므로 합계를 독립적인 청크 수나 저장 확률로 해석할 수 없다.

## dispatch

실험 기능을 끈 로컬 크리에이티브, 팩 하나, `@minecraft/server` 2.12.0. [동기 예외와 구독 교체](dispatch.js) · [실측](results/dispatch.json) · [제외한 묶음](results/dispatch-held.json) · [로그 대조](results/dispatch-log.json) · [순회와 대기 목록](../../native-notes/addon-runtime/events.md#파괴-콜백-도중의-구독-변경)

1. 새 평지 월드에 `dispatch`를 활성화한다. `/scriptevent aw:dispatch pass 1 1`을 보낸 뒤 `armed`의 돌을 한 번 직접 부수려고 시도한다. 입력을 놓고 잠시 기다렸다가 `/scriptevent aw:dispatch read`를 보낸다. `result`의 마지막 블록과 `trace`를 확인한다. 각 행의 `arm`과 `start`는 준비 응답의 틱과 초기 종류이며 `trace` 원소는 순서대로 틱, 콜백 이름 또는 교체 기록, 취소값이다. 취소 필드가 없는 경우 마지막 값은 null이다.
2. 마지막 숫자를 2, 3으로 바꿔 매번 준비와 직접 입력, 판독을 반복한다. 1에서만 구독자를 초기화하고 조건별 동작을 수행한다. 2와 3에서 같은 구독 목록을 이어 쓴다. `guard`와 `reward`가 각 신호의 첫 구독자다. `old`, `tail`은 각각 두 번째와 세 번째다. `cancel`은 guard 내부의 대입 직후, `replaced`는 구독 교체가 끝난 때를 기록한다. 보상을 실제로 지급하지 않는다.
3. `pass`, `deny`, `early`, `late`, `reward`, `swap`, `defer`, `reload` 순서로 진행한 뒤 가운데 숫자를 2로 하고 역순으로 진행한다. pass는 기록만 하고 deny는 첫 시도를 취소한다. early는 쓰기 전 예외, late는 취소 후 예외, reward는 after 첫 콜백 예외다. 콘텐츠 로그의 `AW dispatch` 오류는 이 조건에서 의도한 것이다.
4. swap은 after 도중 old를 해제하고 새 함수를 구독한다. defer는 같은 동작을 `system.run`으로 미룬다. reload는 before에서 예약해 before 구독자를 바꾼다. 팩이나 월드 전체를 다시 읽는 명령은 실행하지 않았다. 예약한 콜백이 다음 게임 틱으로 넘어간다고 전제하지 않는다.
5. `guard`가 입력당 한 번인 묶음만 채택한다. early의 세 번째 입력에 콜백이 없던 묶음과 late의 첫 입력에서 세 번 들어온 묶음을 제외하고 각각 1부터 다시 실행했다. 준비·판독 104행과 의도한 예외 10건을 콘텐츠 로그에서 대조했다. 제외한 묶음과 중복 호출도 여기에 포함한다.

48건 중 취소한 4건은 돌이 남고 after가 없었다. early는 돌이 깨졌고 late는 남았다. 두 조건 모두 뒤의 before가 실행됐다. reward의 뒤에 등록한 두 after도 실행됐다. swap의 첫 입력에서는 교체를 기록하고도 기존 old와 tail이 왔다. 다음 두 입력부터 tail, new 순으로 실행됐다. defer와 reload도 대상 신호의 다음 입력부터 순서가 바뀌었다. [실제 팩에서 적용할 때](../../docs/scripting/events.mdx#callback-failures-and-subscription-changes).

## fault

[팩 코드](fault.js) · [입력별 두 팩의 기록](results/fault.json) · [오류 대조](results/fault-log.json) · [신호 복귀 분기](../../native-notes/addon-runtime/events.md#독립된-팩에서-파괴-전-신호가-끝나는-위치)

Windows 1.26.71.1 로컬 크리에이티브, 실험 기능 끔, 서버 모듈 2.12.0. 별도 인스턴스에 `fault-AB`와 `fault-BA`를 각각 새 평지 월드로 가져온다. 같은 두 헤더와 모듈을 쓰고 활성 목록만 뒤집었다. 저장된 활성 순서를 manifest와 대조했다.

1. `/scriptevent aw:fault A allow 1`로 돌을 준비한다. 두 팩의 armed를 본 뒤 맨손으로 한 번 직접 부수려고 시도하고 `/scriptevent aw:fault read`로 두 result를 받는다. A는 준비를 맡고 지정한 역할만 취소하거나 예외를 낸다. before에는 진입과 반환 또는 예외 직전의 취소값을 기록한다. after는 원래 블록 종류를 기록한다.
2. 활성 순서대로 역할을 하나씩 지정하고 각 역할에서 allow, early, deny, late를 시험한다. early는 쓰기 전 예외, deny는 취소, late는 취소 후 예외다. 회차를 2로 바꾸고 각 역할의 조건 순서를 뒤집는다.
3. 35회 중 중복 입력 3건은 `excluded`에 남기고 같은 조건을 다시 실행했다. 두 팩의 준비·결과 140행과 의도한 예외 22건은 중복분을 포함한 콘텐츠 로그 대조 수다. 중복을 제외한 32건은 허용 16, 취소 16이었다. 앞 팩이 취소한 8건만 뒷 팩의 before가 비었다. 허용하면 두 팩 모두 after를 한 번씩 받았고 취소하면 모두 받지 못했다.

## timer

[팩 코드](timer.js) · [배치 및 재입장 기록](results/timer.json) · [연속 전환 기록](results/timer-rapid.json) · [주기 선택 경로](../../native-notes/addon-runtime/blocks.md#b5-주기-선택과-다음-틱)

같은 빌드와 환경에서 `timer`를 사용한다. 블록 형식과 엔진 하한은 1.26.30이다. 여덟 블록의 공통 컴포넌트에 같은 onTick을 두고 주기를 고정했다. fast와 slow는 각각 3틱과 9틱이다. steady는 두 상태 모두 3틱, switch와 reverse는 꺼졌을 때 3틱, 켰을 때 9틱이다. sleep, wake, pulse는 켰을 때만 9틱이다. reverse, sleep, pulse만 켜진 채 시작한다.

1. `/scriptevent aw:timer 1 10`을 보낸다. 기존 블록을 지우고 15틱 뒤 동시에 배치한다. 다음 명령은 sample 8개가 모두 온 뒤에만 보낸다. 첫 숫자는 1부터 8까지 회차이고 두 번째는 순서대로 10, 11, 13, 16, 16, 13, 11, 10이다. 배치 기준 해당 틱과 17틱 뒤에 상태를 뒤집는다. pulse만 2틱 뒤에 다시 켠다. calls와 changes는 각각 호출과 변경 시점의 상대 틱 및 상태다.
2. 8회가 끝난 뒤 저장하고 같은 월드에 두 번 재접속한다. 각 입장 후 56틱 이상 기다린다. 재입장 때에는 다시 배치하지 않고 initialSpawn을 기준으로 기록한다. 로그 대조 수에는 재입장의 ready도 포함한다. 첫 회차는 새 월드에서 시작한다.
3. 별도 새 월드에서 마지막 숫자만 1, 2, 3, 4, 4, 3, 2, 1로 바꾼다. 10틱부터 40틱 미만까지 이 간격으로 steady와 switch를 뒤집고 reverse에는 현재 값을 다시 쓴다. fast와 slow는 건드리지 않는다. 틱 번호는 system.currentTick 기준이며 실제 경과 시간과 다르다.

## batch

[시험 코드](batch.js) · [응답 68행](results/batch.json) · [검사와 쓰기](../../native-notes/addon-runtime/capacity.md#일괄-쓰기의-두-번-순회)

새 평지에서 `batch`만 활성화한다. 서버 모듈 2.12.0. 첫 두 슬롯을 덮어쓰므로 시험 월드에서만 실행한다. `/scriptevent aw:batch 1`로 left, mid, right 순서로 쓰고 `/scriptevent aw:batch 2`로 역순을 시험한다. 매 조건마다 단건 쓰기로 세 키를 모두 1로 되돌린다. 결과 배열은 항상 원래 키 순서다. 오류는 종류를 남겼고 문자열은 길이와 x 반복 원문 일치 여부로 나타냈다.

ok는 숫자, first·middle·last는 해당 위치만 32,768바이트, split은 각 12,000바이트, limit은 가운데만 32,767바이트다. delete는 첫 키 삭제, mixed는 첫 키 삭제와 가운데 32,768바이트를 결합한다. 월드·플레이어·슬롯 0의 사본·슬롯 1에 각 여덟 조건을 적용한다. 사본은 마지막에만 슬롯에 되쓴다. 두 번째 회차 후 저장하고 나갔다가 다시 열어 `/scriptevent aw:batch read`로 마지막 mixed의 결과를 읽는다. 재입장으로 큰 문자열의 저장이나 자동 복구를 시험한 것은 아니다.

## counts

[테이블 생성](packs.mjs) · [호출 코드](counts.js) · [개별 추첨](results/counts.json) · [정수 변환 순서](../../native-notes/addon-runtime/counts.md)

Windows 정식판 1.26.71.1에서 위 준비 조건대로 새 로컬 평지에 `counts`만 활성화한다. 최소 엔진 1.26.30, 서버 모듈 2.12.0. `/scriptevent aw:counts 1`의 done을 기다리고 `/scriptevent aw:counts 2`로 테이블 순서를 뒤집는다.

각 테이블은 풀 하나에 한 번만 뽑는 돌 한 종류를 넣고 `set_count`만 바꾼다. `world.getLootTableManager()`에서 `getLootTable('aw/' + name)`으로 찾아 도구 없이 `generateLootFromTable(table)`을 테이블당 512번 호출한다. `system.runJob`에서 32회마다 양보한다. 두 회차 합계는 12종 × 512회 × 2 = 12,288회다. draws 24행의 문자열은 호출 순서대로 빈 배열을 `-`, 한 스택의 수량을 `1` 또는 `2`로 기록한다. done 두 행은 집계에서 뺀다. 다시 실행하면 횟수 분포는 달라질 수 있다.

## stacks

[테이블 생성](packs.mjs) · [측정 코드](rewards.js) · [결과](results/stacks.json) · [수량 대입 경로](../../native-notes/addon-runtime/counts.md#한-항목에서-수량을-두-번-설정할-때)

위 준비 조건의 Windows 로컬 평지에서 `stacks`만 활성화한다. 최소 엔진 1.26.30, 서버 모듈 2.12.0. `/scriptevent aw:stacks 1`의 done을 기다린 뒤 `/scriptevent aw:stacks 2`로 순서를 뒤집는다. 콘텐츠 로그에서 AW로 시작하는 JSON을 읽는다. 두 회차에 테이블 16종을 각 4번씩 도구 없이 `generateLootFromTable`에 전달했다. draws의 각 호출은 반환 순서대로 [종류, 수량, 스택 상한, 소모량, 최대 내구도]의 배열이다. 내구도가 없으면 뒤 두 필드는 null이다.

돌·엔더 진주·철 곡괭이 한 종류만 든 풀에서 1개, 상한, 상한+1, 상한×2+1을 비교한다. 곡괭이의 1개와 상한은 같은 조건이다. twice는 상한을 두 번 추첨하고 replace와 reverse는 한 번의 추첨에서 두 set_count를 순서만 바꿔 적용한다. 실제 컨테이너나 인벤토리로 옮기지 않았다.

## wear

[테이블 생성](packs.mjs) · [호출 코드](rewards.js) · [결과](results/wear.json) · [소모량 계산](../../native-notes/addon-runtime/wear.md)

기본 준비 조건으로 새 평지에 `wear`만 활성화한다. 최소 엔진 1.26.30, 서버 모듈 2.12.0. `/scriptevent aw:wear 1`이 끝나면 `/scriptevent aw:wear 2`로 역순 실행한다. [스택 실험](#stacks)과 같은 필드로 기록한다. 조건 20개 × 4회 × 두 순서로 총 160회 호출했다.

풀 하나에서 곡괭이 하나를 뽑는다. 철과 다이아몬드 각각 이름 끝의 백분율을 100으로 나눠 damage로 넣었다. base는 함수 생략, fixed는 양 끝값 0.25, twice는 0.25 다음 0.75를 적용한다. 생성 직후의 내구도 컴포넌트를 읽고 사용하거나 인벤토리에 넣지 않는다.

## labels

[테이블 생성](packs.mjs) · [호출 코드](rewards.js) · [결과](results/labels.json) · [태그 교체](../../native-notes/addon-runtime/labels.md)

기본 준비 조건에서 `labels`만 활성화한다. 최소 엔진 1.26.30, 서버 모듈 2.12.0. `/scriptevent aw:labels 1`의 done 뒤에 `/scriptevent aw:labels 2`를 실행한다. 단일 풀, 한 항목, 한 번 추첨이다. 테이블 16종을 순방향과 역방향으로 각각 4번씩 호출한다. 콘텐츠 로그 AW 행의 draws는 호출별 반환 배열이다. 각 스택은 [종류, 수량, nameTag, getLore()]로 읽고 이름이 없으면 JSON 배열에 null로 남는다.

base는 함수 생략, both는 이름과 두 줄 설명, rename·rewrite·empty는 그 뒤 이름이나 설명을 다시 지정한다. same·small·full은 표시 설정 뒤 1·2·64개로 바꾼다. single은 1개 설정 후 표시하고 repeated는 2개로 두 번 지정하는 사이에 표시한다. before·after·middle은 65개 설정과 두 표시 함수의 순서를 바꾼다. pearls와 tools는 수량을 먼저, tools_before는 나중에 쓴다. HUD나 번역 결과를 판독하지 않는다.

## gates

[테이블 생성](packs.mjs) · [호출 코드](rewards.js) · [결과](results/gates.json) · [조건 판독과 확률 비교](../../native-notes/addon-runtime/gates.md)

위 준비 조건에서 `gates`만 활성화한다. 최소 엔진 1.26.30, 서버 모듈 2.12.0. `/scriptevent aw:gates 1`을 실행하고 done 뒤에 `/scriptevent aw:gates 2`로 역순 실행한다. 단일 풀에서 돌 한 항목을 한 번 추첨한다. [스택 시험](#stacks)과 같은 필드로 기록한다. 조건 16개 × 회차당 4회 × 두 순서로 128회다.

pool과 entry는 수량을 3 다음 7로 설정하고 풀이나 항목에 조건을 둔다. function은 수량을 3으로 정하는 유일한 함수에 조건을 둔다. last는 무조건 3을 정하고 7을 설정하는 두 번째 함수에만 조건을 둔다. 각 위치에서 random_chance 값은 off가 [0], on이 [1], mixed가 [1, 0], reversed가 [0, 1]이다. 빈 배열과 기본 수량 1을 구분한다.

## reach

[시험 코드](reach.js) · [결과](results/reach.json) · [네이티브 판독](../../native-notes/addon-runtime/reach.md)

위 준비 조건의 새 평지에서 `reach`만 활성화한다. 최소 엔진 1.26.30, 서버 모듈 2.12.0. `/scriptevent aw:reach 1`의 done 뒤에 `/scriptevent aw:reach 2`로 순서를 뒤집는다. (0.5, 70.5, 0.5)에서 한 번에 돌 하나의 중심을 조준한다. delta는 원점 블록에서 표적까지의 정수 차이다. 공기인 위치만 쓰고 매번 원래 퍼뮤테이션을 복원한다.

방향 길이 1과 2 각각에 대해 maxDistance만 0.25부터 16까지 0.25씩 늘린다. hits의 첫 글자가 0.25이고 1은 표적 적중, 0은 미검출이다. first는 최초 적중 입력, 면, 블록 내 좌표다. 다른 장애물은 오류로 중단한다. 9방향 × 2길이 × 64입력 × 2순서의 총 2,304회다.

## brew

**소모용 월드 전용.** 시작과 검사 과정에서 플레이어 인벤토리를 반복해서 비운다. Windows 정식판 1.26.71.1, 위 공통 설정에서 `brew` BP만 사용한다. 안정 서버 모듈 2.12.0, 아이템 형식 1.21.90, 레시피 형식 1.20.10이다.

1. 오버월드 (0, 65, 4)부터 (3, 65, 4)까지 공기이고 아래에 받침이 있는 상태에서 근처에 선다. `/scriptevent aw:brew start`로 양조대 네 개에 설탕·베이스·연료를 넣는다. 0·2는 mix, 1·3은 container, 앞 두 개는 최대 1, 뒤는 64다.
2. `/scriptevent aw:brew report`로 1번 칸 네 곳이 모두 결과물로 바뀐 것을 확인하고 `/scriptevent aw:brew test`를 실행한다. 실제 기록에서 24971틱은 완료 전 대조군뿐이고 25096틱에 네 결과를 확인했다. 25112틱에 각 결과를 복사해 비교한 뒤 단축바에 남겼다.
3. 저장 후 재입장해 `/scriptevent aw:brew reload`를 실행한다. 크리에이티브에서 `AWBrewresult`로 검색해 네 종류를 각각 한 개씩 첫 네 칸에 두고 `/scriptevent aw:brew creative`로 대조한다. 마지막으로 test를 반복했다.
4. 게임을 다시 열고 이 시험 월드에서 `/clear @s` 후 각 양조대 화면에서 결과를 마우스로 단축바 0~3번에 직접 옮긴다. 저장 후 재입장해 reload를 실행한다. 이 두 번째 세션만 `session=ui`로 표시했다.

[기록](results/brew.json)의 fresh와 self는 각각 새 키와 슬롯에서 다시 읽은 키의 [find, findLast, contains]다. 배열의 undefined는 JSON에서 null로 기록된다. byType은 종류만 대조한 위치, stack은 두 방향의 isStackableWith다. [스크립트](brew.js) · [네이티브 판독과 저장 기록](../../native-notes/addon-runtime/brew.md)

## switchboard

전용 평지 두 곳에서 예비와 본 실험을 분리했다. Windows 정식판 1.26.71.1, 크리에이티브, 실험·LAN·멀티플레이 끔, `switchboard` BP 하나, 블록 형식과 최소 엔진 1.26.30, 안정 서버 모듈 2.12.0. **선택 슬롯을 비우고 발판과 조준 블록을 교체하므로 소모용 월드에서만 사용한다.**

1. 플레이어가 오버월드에서 `/scriptevent aw:switch 0`을 실행한다. (0.5, 64, 0.5)에서 (0, 65, 3)의 고정된 면을 본다. [스크립트](switchboard.js)는 명령마다 공기로 교체한 뒤 같은 블록을 배치한다. 모든 상태에서 같은 컴포넌트와 1틱 루프를 유지한다.
2. 명령의 마지막 인자를 `0 2 1 4 same stale guard` 순서로 하나씩 바꾸고 역순으로 반복한다. 각 명령 직후 약 800ms 기다려 오른쪽 버튼을 10회 누른다. MCP feed로 i=0~9에 대해 105ms 누르고 `340 + (79*i % 239)`ms 뗐다. 마지막은 `/scriptevent aw:switch stop`이다. 실제 틱 간격은 다를 수 있다.
3. 0은 쓰기 중지, 숫자 n은 시작 틱과의 차가 n의 배수인 때 현재 표시 상태를 반전한다. same은 같은 값을 쓰고 stale은 직전 표시 쓰기 때 보관한 전체 상태에서 반전한다. guard는 before가 관측된 틱에만 반전을 건너뛴다. 클릭은 현재 상태에서 스위치만 반전한다.
4. [본 기록](results/switchboard.json)의 from과 to는 인접한 CommandRequest 번호다. 이 구간의 송신 InventoryTransaction 중 ActionType 0, 목표 좌표를 확인했다. hits는 [패킷 번호, 시작 명령 후 ms, 요청 BlockRuntimeID, TriggerType, 같은 구간의 직전·직후 대상 좌표 Layer 0 수신 UpdateBlock ID 각 하나]다. 없는 값은 null이다. 전체 패킷이나 사용자 식별 정보는 포함하지 않는다.
5. events는 [서버 스크립트 틱, 단계, 상태, 부가값]이다. 상태 하위 비트는 스위치, 다음 비트는 표시다. before와 after의 부가값은 isFirstEvent, use와 write는 쓰기 전 상태다. later는 2틱 후 판독이다. gaps는 연속 onTick 사이 1틱이 아닌 횟수, errors는 표시 쓰기 직후 불일치 횟수다. 각 구간에서 요청과 이벤트를 따로 세었다. 두 시계를 맞춰 개별 요청을 특정하지 않았다.

예비 월드의 75ms 입력에서는 2틱 조건 두 구간에 before가 없었다. 송신 요청 수를 확인한 본 실험에서는 0/10과 2/10이었다. 예비 기록은 집계에서 제외했다. 본 실험도 140회 입력 시도, 136건의 송신 요청(TriggerType 1이 135건, 2가 1건), 96건의 before(최초 95건)를 구분한다. [네이티브 판독](../../native-notes/addon-runtime/switchboard.md)

## retain

Windows 1.26.71.1, 클래식 UI, 1920×1061 클라이언트, GUI 480×266, 마우스·키보드. 위 공통 설정으로 `retain` BP와 RP만 넣는다. 안정 서버 2.12.0, 서버 UI 2.0.0. 인벤토리에는 RP가 `crafting.recipe_inventory_screen_content`에 패널을 추가한다. [BP](retain.js)는 별도 모달 폼만 처리한다. [네이티브 판독](../../native-notes/addon-runtime/retain.md) · [스크립트 기록](results/retain.json)

아래 그림은 게임 화면에서 MCP로 해당 영역만 캡처했다. 인벤토리는 위에서부터 A·B·C·D다. A·B는 같은 이름, C는 A의 상태를 읽는 뷰 바인딩, D는 기본값 true다.

| 순서 | 조작과 실제 화면 |
| --- | --- |
| 크리에이티브 | [처음](results/retain/start.png) → [A](results/retain/a.png) → [B와 D도 클릭](results/retain/abd.png) → [인벤토리 키로 닫고 다시 열기](results/retain/reopen.png) |
| 같은 월드 | [A와 D를 바꾼 뒤](results/retain/tab.png) → [Esc로 닫고 다시 열기](results/retain/esc.png) |
| `/gamemode survival @s` | [처음](results/retain/survival.png) → [A·B·D 클릭](results/retain/sset.png) → [인벤토리 키로 닫고 다시 열기](results/retain/sreopen.png) |
| 설정 폼 | 인벤토리를 닫고 `/scriptevent aw:retain show`로 매번 연다. [처음](results/retain/initial.png) → [켜고 Save](results/retain/enabled.png) → [다시 열기](results/retain/saved.png) → [끄고 Esc](results/retain/changed.png) → [다시 열기](results/retain/canceled.png) |
| 화면 분리 | 폼을 Esc로 닫고 [인벤토리 열기](results/retain/postform.png) → [A 클릭](results/retain/prequit.png) → Esc, 저장 후 나가기, 게임 프로세스 종료 |
| 같은 계정·월드 재시작 | [인벤토리](results/retain/restart.png) → 닫고 [폼 열기](results/retain/restored.png) → 끄고 Save → [다시 열기](results/retain/cleared.png) → Esc |
| 역순 대조 | 인벤토리에서 [B](results/retain/b.png) → [A](results/retain/ba.png) → [A 재클릭](results/retain/back.png) → [Esc 후 다시 열기](results/retain/final.png) |

매번 인벤토리를 닫은 다음 HUD로 돌아온 뒤 다시 열었다. 폼의 미설정 값은 null로 기록하고 기본값 false를 전달했다. session 1과 2는 서로 다른 프로세스다. 다른 계정, 포켓 UI 및 원격 서버는 측정하지 않았다.

## hover

Windows 정식판 1.26.71.1, 로컬 크리에이티브 평지, 실험·멀티플레이·LAN 끔, 클래식 UI, 1920×1061, GUI 480×266. `hover` BP와 RP만 활성화했다. 서버 모듈 2.12.0. 새 월드에서만 실행한다. [준비 코드](hover.js)는 발판과 작은 상자를 만들고 다섯 칸을 바꾼다. [화면 정의](hover-ui.mjs) · [네이티브 판독](../../native-notes/addon-runtime/hover.md)

1. 오버월드에서 `/scriptevent aw:hover start` 후 정면의 상자를 연다. 0·1·3·8칸에 각각 TRUE, NEXT, EIGHT, FIXED라는 종이가 있고 2칸은 비었다. 3칸만 8장이다. 재배치가 필요하면 닫고 `/scriptevent aw:hover reset`을 실행한다. 본 측정은 예비 화면에서 reset 후 최종 RP를 다시 불러오고 상자를 열어 시작했다.
2. [처음](results/hover/start.png) → 빈 2칸 [왼쪽 누름](results/hover/emptyLDown.png)·[놓음](results/hover/emptyLUp.png) → [오른쪽 누름](results/hover/emptyRDown.png)·[놓음](results/hover/emptyRUp.png).
3. 3칸 [오른쪽 누름](results/hover/fullRDown.png)·[놓음](results/hover/fullRUp.png) → [왼쪽으로 합침](results/hover/merge.png) → 0칸 [왼쪽 누름](results/hover/fullLDown.png)·[놓음](results/hover/fullLUp.png) → [2칸에 놓기](results/hover/move.png).
4. Esc로 HUD 복귀 후 [같은 상자 열기](results/hover/reopen.png) → [1칸 집기](results/hover/nextPick.png) → [0칸에 놓기](results/hover/new.png). 빈 0칸에서 노란 줄의 이전 값이 다시 관측됐다. 영구 저장을 증명하지 않는다.
5. 게임패드 방향키로 빈 1칸에 맞춰 A [누름](results/hover/padEmptyDown.png)·[놓음](results/hover/padEmptyUp.png) → 오른쪽 2칸에서 A [누름](results/hover/padFullDown.png)·[놓음](results/hover/padFullUp.png) → [A로 돌려놓기](results/hover/padBack.png). Bedrock MCP 입력으로 마우스는 누름·놓음 뒤 각각 350ms, 패드는 각각 약 630ms 이상 기다려 촬영했다. 모든 프레임을 검사하지 않았다.

[판독표](results/hover/observations.json)는 캡처에서 읽은 0·1·2·3·8칸 순서다. raw는 서식을 제거한 흰 글자, old는 마지막 비어 있지 않은 노란 글자, aux는 숫자, show는 빈 칸을 숨긴 녹색 글자다. null은 값이 보이지 않았다는 표시다. 원본 문자열 바이트 덤프가 아니다. 아이템 이름 TRUE가 식에서 true로 표시된 것도 구분했다. 화면별 텍스트 유무는 세 글자색으로 재검사했다.

## potion

Windows 정식판 1.26.71.1, 클래식 UI와 마우스, 실험 기능·멀티플레이·LAN을 끈 새 평지 월드 두 개에서 각각 `potion`, `firepair` BP 하나만 활성화했다. 두 팩은 [기록 스크립트](potion.js)(안정 `@minecraft/server` 2.12.0)를 공유한다. 레시피 형식은 1.20.10이다.

1. **빈 실험 월드 전용**이다. 지급할 때 인벤토리를 비운다. `/gamemode survival @s` 후 `/scriptevent aw:potion pair 12 12`를 실행한다. 각 행의 `test`가 이벤트 인자다. 0은 물병, 12와 13은 마시는 화염 저항(3600, 9600틱), 21은 회복, s12와 l12는 투척·잔류 화염 저항이다.
2. 인벤토리 2×2 윗줄에 순서대로 한 병씩 놓고 추가 재료가 있으면 왼쪽 아래에 놓는다. 출력 칸을 클릭하고 단축바 다섯째 칸에 놓는다. Esc로 닫고 `/scriptevent aw:potion read`로 확인한다. 다음 입력 전에 기록을 저장한다.
3. [potion](results/potion.json)과 [firepair](results/firepair.json)의 첫 행은 각 월드의 CraftingData에서 식별자로 찾은 재료 이름·데이터와 레시피 네트워크 ID다. 재료 수는 각각 1이다. 데이터는 ZigZag VarInt(18, 1A, FE FF 03을 각각 12, 13, 32767로 해석), ID는 crafting_table과 플래그 뒤의 VarUInt로 읽었다. ID는 월드 간에 재사용된다.
4. `start`와 `stop` 사이 ItemStackRequest의 제작 칸(컨테이너 13) 위치를 `slots`, 제작 요청 ID를 `craft`에 적었다. `before`와 `after`의 각 스택은 0부터 센 칸, 아이템, 개수, 효과 ID, 틱, 전달 방식 순이다. 유효한 제작 12회 모두 결과 하나만 남고 빈 병도 남지 않았다. 결과 위치는 첫 월드 15번(0번 칸)을 제외하면 4번 칸이었다. 거부된 경우에는 닫은 뒤 지급 직후와 같았다.

| 팩과 입력 | 성공한 배치 | 거부한 배치 |
| --- | --- | --- |
| potion pair, 12 두 개 | [12 12](results/potion/single-pair-12-12.png) 두 번 | [12 13](results/potion/single-pair-12-13.png), 13 12, [13 13](results/potion/single-pair-13-13.png), 21 21, 0 0, s12 s12, l12 l12, 12 s12 |
| potion stick, 모양 있는 12 두 개와 막대 | [12 12](results/potion/single-stick-12-12.png) | 12 13, 13 13, 21 21 |
| potion sugar, 13 두 개와 설탕 | [13 13](results/potion/single-sugar-13-13.png) | 12 12, 12 13 |
| potion coal, data 생략과 석탄 | [12 13](results/potion/single-coal-12-13.png), 21 21, [0 0](results/potion/single-coal-0-0.png) | s12 s12 |
| potion feather, 문자열 `minecraft:potion_type:fire_resistance` 두 개와 깃털 | [12 12](results/potion/single-feather-12-12.png) | 13 13, 12 13, 21 21 |
| firepair pair, 12+12, 12+13, 13+13 동시 등록 | 12 12, [12 13](results/potion/mixed-pair-12-13.png), [13 12](results/potion/mixed-pair-13-12.png), 13 13 | [12 21](results/potion/mixed-pair-12-21.png), [13 s12](results/potion/mixed-pair-13-s12.png), 21 21 |

첫 월드 31회 중 6회, 둘째 9회 중 2회는 배치 누락으로 제외하고 같은 조건을 다시 시도했다. 특히 첫 월드 22번은 깃털이 빠져 pair가 제작됐다. 유효 32회 중 성공 12회, 거부 20회다. [네이티브 비교 경로](../../native-notes/addon-runtime/potion.md)는 정적 분석이다. 레시피 책, 직접 양조한 물약, 원격 서버는 확인하지 않았다.

## filetool

Windows 정식판 1.26.71.1, 클래식 UI, 마우스, 안정 `@minecraft/server` 2.12.0. 별도 평지 월드 두 개에서 실험 기능·멀티플레이·LAN 끔, 각 월드 BP 하나, RP 없음과 저장된 월드 플래그를 확인했다. [생성기](packs.mjs)의 filetool과 filereturn은 같은 [지급·기록 코드](wear.js)를 쓴다. 두 로그의 pack 값은 공통으로 filetool이며 **파일명**이 월드 구분이다. 아이템과 블록 형식은 1.26.70, 조합식은 1.20.10이다.

### 재현 순서

1. **폐기할 월드 전용**이다. read를 제외한 준비 명령은 인벤토리를 비우고 앞쪽 블록을 교체한다. 평지에서 `/gamemode survival @s`를 실행한다. `/scriptevent aw:wear table`로 시작하고 마지막 인자를 아래 표에 맞춰 바꾼다. 최대 중첩 1, 내구도 10인 aw:file의 이름은 Rust File, 손상값은 기본 3이다.
2. 앞의 블록을 우클릭한다. 제작대에서는 단축바 첫 두 스택을 조합창 맨 윗줄 왼쪽부터 놓고 결과를 꺼낸다. 화면을 닫은 뒤 `/scriptevent aw:wear read`로 다시 읽는다. stone은 돌을 넣고 첫 결과를 꺼낸다. 철 블록에서는 도구를 든 채 한 번 우클릭하고 read로 확인한다.
3. 각 JSON 첫 행은 Recipes 오류이고 이후는 시간순 스크립트 로그다. items는 0부터 센 칸, 종류, 수량, 이름, 손상값이다. filler는 흙 64개가 든 칸 수, empty는 빈칸 수다. craft는 구독 이벤트이며 interact는 예약한 처리 직후의 기록이다. before와 after의 틱 사이에서 이벤트를 대조했다.

### 모양 없는 조합과 별도 블록

[filetool 기록](results/filetool.json)의 첫 bench 시도(25241–25449)는 도구를 올리지 못해 판정에서 제외했다. 아래 bench는 재시도다.

| 입력 | 결과 |
| --- | --- |
| table, bench | 일반 제작대와 [전용 태그 제작대](results/filetool/bench2-grid.png)에서 이름 붙은 도구와 가죽 투구를 소비하고 [철 투구 하나](results/filetool/bench2.png)를 받았다. |
| extra | 두 결과에 대한 진단이 남았고 [철 부츠만](results/filetool/extra.png) 받았다. 이 오류는 대조 목적으로 넣었다. |
| batch | 석탄 4개와 도구 하나로 직접 배치와 책 자동 채우기를 각각 시도했다. 두 경우 다이아몬드 하나와 석탄 3개가 남았다. |
| stone | [조약돌](results/filetool/stone.png)을 받았고 26469틱에 craft 한 건이 찍혔다. 위 제작대 결과에 대응하는 craft 기록은 없었다. |
| use, full | 도구는 이름을 유지하고 손상값 3 → 4, 바로 오른쪽 투구는 철 투구로 교체됐다. [나머지 34칸을 채운 경우](results/filetool/full.png)도 같았다. |
| last, wrong | 손상값 9에서는 도구가 사라졌고 철 투구만 남았다. 가죽 투구 대신 석탄을 둔 대조에서는 아무것도 바뀌지 않았다. |

### 모양 있는 조합의 두 번째 결과

[filereturn 기록](results/filereturn.json)에서 table은 [기본값 반환](results/filetool/shaped.png), extra는 [data 4 반환](results/filetool/fixed.png)이다. 양쪽 모두 이름이 사라졌다. batch에서 [첫 제작](results/filetool/repeat1.png) 후 다시 지급하지 않고 같은 제작대를 열어 [두 번째 제작](results/filetool/repeat2.png)을 했다. 25169틱과 25368틱의 손상값은 모두 4이고 다이아몬드는 1 → 2였다.

별도 batch에서 책을 사용했고, 마지막에는 `/give @s aw:file 3`으로 도구를 추가한 뒤 read로 네 개를 확인했다. [책에서 선택한 직후](results/filetool/four.png) 한 세트만 채워졌고 결과를 꺼낸 뒤 26172틱에 다이아몬드는 하나였다. Shift 입력을 보냈지만 일괄 제작 요청이 실제로 처리됐다는 근거는 없다. 자동 제작기, 원격 서버, 동시 조작은 미측정이다. [결과 목록과 이벤트 등록 판독](../../native-notes/addon-runtime/filetool.md)을 함께 본다.

## pistontrace

Windows 정식판 1.26.71.1, 안정 `@minecraft/server` 2.12.0, 블록 형식 1.26.70. 두 개의 새 평지 크리에이티브 월드에서 각각 pistontrace BP 하나, RP 없음, 실험 기능·LAN·멀티플레이 끔을 저장 파일로 확인했다. [스크립트](pistontrace.js)와 [네이티브 판독](../../native-notes/addon-runtime/pistontrace.md)을 함께 본다.

### 재현

1. **폐기할 평지 전용**이다. 명령은 발밑과 같은 높이에서 플레이어 기준 X +3~+7, Z −15~+15 범위에 장치를 설치하고 바닥을 교체한다. 다른 블록과 아이템이 없는 곳에 선다. 첫 월드에서 `/scriptevent aw:piston run`을 한 번 보낸다. [기본 드롭 로그](results/pistontrace.json)와 [수축 후 배치](results/pistontrace.png)에서 오른쪽 끝이 direct다. 사진은 측정 종료 후 관전 모드로 바꿔 촬영했다.
2. 두 번째 월드에서 `/gamerule doTileDrops false` 다음 `/scriptevent aw:piston sync`를 보낸다. [드롭 차단 로그](results/pistonsync.json)를 확인한다. 첫 실측 이후 대조군을 4틱 늦추는 sync 분기를 추가했다. run은 원래처럼 전원 공급 직후 대조군을 처리한다.
3. 각 줄은 +X를 향하며 Z 간격은 3이다. direct 본체를 원점으로 좌표를 기록한다. 시작 10틱 뒤 전원 공급을 t=0으로 두고 t=1, 2, 5, 10, 20에 다시 읽는다. t=10 판독 직후 전원을 끈다. line은 각 줄의 X 0~3에 있는 종류와 aw:mark 값이다. break의 current는 콜백이 읽은 현재 블록이고 old와 mark는 파괴 전 순열이다. source와 actor의 null은 값이 없었다는 뜻이다. drop은 생성 시점의 아이템과 내림한 상대 좌표다.

### 두 실행의 대조

| 줄 | 관찰 |
| --- | --- |
| direct, sticky | popped 블록의 onBreak에서 일반·끈끈이 피스톤 본체를 읽었다. X=1은 이미 팔이고 확장 시 연결 목록은 비었다. |
| chain | X=1 돌 뒤 X=2의 popped 블록도 원인은 X=0 본체다. X=2는 콜백에서 moving_block, t=10에 돌이다. 연결 좌표는 X=1만 반환했다. |
| move, pull | push_pull 블록은 두 줄 모두 X=2로 갔다. 수축 후 일반은 X=2, 끈끈이는 X=1에서 mark가 true였다. 파괴 기록은 없다. |
| stop | immovable은 제자리에 남았고 pistonActivate도 없었다. |
| torch, torchChain, air | 횃불은 직접 밀거나 돌을 통해 밀면 사라졌다. 직접 민 경우는 빈 줄처럼 연결 좌표가 없었고 돌 뒤의 횃불은 돌 위치만 나왔다. |
| command, silent | 각각 setblock air destroy와 setType으로 popped 블록을 제거했다. 두 줄 모두 onBreak가 왔고 원인 블록은 없었다. 첫 월드 t=0, 둘째 t=4다. |

각 월드에서 확장 8건(t=4), 수축 8건(t=14), onBreak 5건(피스톤 3, 대조 2), playerBreakBlock 0건이었다. 첫 월드는 에메랄드 4개(피스톤 3, command 1)와 횃불 2개가 각각 한 번 생성됐고 둘째는 아이템 생성 0건이었다. 4틱은 이 장치에서 관찰한 지연이다. sync는 같은 틱의 독립적인 파괴를 구별하는 대조이며 같은 좌표에서 충돌하는 쓰기는 시험하지 않았다. 다른 방향, 슬라임 부착, 원격 서버는 미측정이다.

## torchpower

Windows 정식판 1.26.71.1, 안정 `@minecraft/server` 2.12.0, 블록 형식 1.26.70. [전력 기록 코드](torchpower.js) · [네이티브 판독](../../native-notes/addon-runtime/torchpower.md). 실험 기능·LAN·멀티플레이를 끈 새 평지 크리에이티브 월드 두 곳에서 각각 torchpower BP 하나와 월드 RP 없음을 확인했다.

### 재현과 기록

1. **빈 실험 월드 전용**이다. 플레이어를 평지의 (0.5, −60, 0.5)에 두고 `/scriptevent aw:torches run`을 한 번 실행한다. X −15부터 5칸씩 7열, Z −17부터 5칸씩 8행에 Y −57 높이로 대상을 설치한다. 옆 램프는 +Z, 남북 입력에서는 +X에 있다. 전원 설치는 상대 12틱, 제거는 36틱이다.
2. [원본 대조](results/torches.json)와 [필터 추가 후 반복](results/torchfilter.json)의 read는 8·13·16·24·37·44·56틱에 대상, 옆 램프, 전원의 종류와 getRedstonePower()를 기록했다. null은 조회값 없음이다. face는 전원의 torch_facing_direction이다. event에는 이전·현재 입력과 대상 조회값이 있고 반복에서만 filtered를 추가했다. 장치를 직접 바꾸지 않고 보정값만 기록했다.
3. 첫 월드에서는 회로가 꺼진 후 [바닐라 램프](results/torch-handlamp.png)와 [base](results/torch-handbase.png)의 동쪽 면에 횃불을 각각 마우스로 붙였다. `/scriptevent aw:torches check`로 east 전체를 읽었다. 두 대상의 서쪽에 레드스톤 블록을 추가하고 제거한 뒤 마지막으로 횃불을 제거했다. 각 단계에서 같은 명령을 보냈다. hand 385·538·589·730틱 순으로 대상 램프는 0·15·0·0, base는 15·15·15·0이었다. base의 수동 입력 이벤트는 355틱 한 번이다.
4. 예비 배치에서 횃불 위치 방향을 그대로 상태로 쓰니 지지 블록이 없어 24틱에 공기가 됐다. 이 실행은 비교에서 제외했다. 본 실험은 횃불에서 지지 블록을 보는 방향을 지정했고 손 배치도 동쪽에서 west를 확인했다.

### 판독

- lamp는 바닐라 램프다. base는 min_power 1, propagates_power false, 전도 설정 생략이다. pass는 전파만 true, solid는 redstone_conductor만 true, both는 둘 다 true다. zero는 최소 입력을 0으로, off는 전도 설정을 명시적으로 false로 바꿨다.
- east, west, south, north는 대상 벽에 붙인 횃불이다. side는 동쪽 돌 위에 세운 횃불, above와 below는 대상 바로 위와 아래에 세운 횃불, block은 동쪽 레드스톤 블록이다.
- 두 월드에서 56개 배치의 24틱 판독이 일치했다. 벽 부착 4방향에서 대상 램프 0, 커스텀 6종 전부 15였다. side, below, block은 모두 15, above는 모두 0이었다. 별도 램프는 below의 lamp, pass, both에서만 켜졌다.
- 필터 실행에서 커스텀 24개 벽 입력이 15에서 0으로 보정됐고 side, below, block의 18개는 15를 유지했다. zero는 초기 0과 전원이 들어온 7행의 하강 이벤트를 받았다. 나머지 열에는 하강 이벤트가 없었다. 필터는 단일 전원과 로드된 이웃을 가정한다. 중첩된 신호 분리, 청크 재로드, 원격 서버는 미검증이다.

## edges

Windows 정식판 1.26.71.1, 새 평지 크리에이티브, 실험 기능·LAN·멀티플레이 끔, edges RP만 적용. 입자 형식 1.10.0, particles_alpha, 저장소 json-ui-claims의 흰색 16×16 텍스처다. [생성기](packs.mjs) · [네이티브 판독](../../native-notes/addon-runtime/edges.md)

폐기할 월드에서 아래 순서로 배경과 카메라를 준비한다. 넓은 범위의 블록이 교체된다. 마지막 세 명령은 약 0.42초 간격으로 실행했다. 첫 카메라는 (-3, -49, -5)에서 (0, -52, 1)을 향했다. 입자가 사라진 뒤 아래 근접 카메라로 반복해 HUD 없는 960×531 프레임을 저장했다.

```text
/time set noon
/fill -12 -60 8 15 -37 8 black_concrete
/fill 9 -60 -6 9 -37 7 black_concrete
/fill -12 -55 -5 8 -55 7 black_concrete
/camera @s set minecraft:free pos -1 -50 -2 facing 0 -51.65 1
/particle aw:late -2 -52 0
/particle aw:spawn 1 -52 1.5
/particle aw:pulse 0 -52 1
```

[초기](results/edgeEarly.png)와 [후기](results/edgeLate.png)는 마지막 명령 후 약 0.4초와 4초에 촬영했다. 시각은 입력 간격 기준이다. [색별 경계](results/edges.json)는 왼쪽 위부터 센 최소 X, 최소 Y, 최대 X, 최대 Y, 픽셀 수다. RGB 8비트에서 높음은 200 초과, 낮음은 50 미만이다.

- spawn(낮음, 높음, 높음)은 192개 요청으로 모서리를 그렸다. 두 프레임 모두 2,278픽셀이다. late(R>200, 55<G<180, B<60)는 같은 수를 요청했지만 한 점 크기인 60픽셀로 유지됐다. 겹친 입자의 수는 판독하지 않았다.
- pulse는 렌더 식이 바꾼 변수를 X 오프셋, 크기와 색에서 읽었다. 빨강(높음, 낮음, 낮음) 90픽셀에서 초록(낮음, 높음, 낮음) 1,722픽셀로 바뀌었다. 두 경계의 중심은 (480, 302.5)였다. 이동 모션이나 매 프레임 호출 횟수는 측정하지 않았다.

## daylight

Windows 정식판 1.26.71.1, 실험 기능·LAN·멀티플레이 끔. 별도 평지 월드의 월드 팩 목록과 플래그를 확인했다. daylight는 RP만, clockactors와 cloudfade는 각각 해당 시나리오의 BP와 RP를 함께 사용했다. 같은 RP UUID를 쓰므로 섞지 않는다. [파일 생성기](packs.mjs) · [네이티브 판독](../../native-notes/addon-runtime/daylight.md) · [RGB 중앙값](results/daylight.json)

1. 빈 월드에서 `/gamerule dodaylightcycle false`, `/time set noon`, `/fill -10 -60 5 10 -40 5 black_concrete`, `/camera @s set minecraft:free pos 0 -51.5 -5 rot 0 0`을 실행한다. HUD를 숨긴다.
2. daylight에서 `/particle aw:clock_0 2 -52 0`, `/particle aw:clock_1 0 -52 0`, `/particle aw:clock_2 -2 -52 0`을 차례로 실행한다. 나머지 두 월드는 같은 좌표로 각각 `/summon aw:source_0`, `aw:source_1`, `aw:source_2`를 실행한다. 애니메이션 0.1초에서 한 번 방출한다. 입자 수명은 90초다.
3. 위쪽은 부모, 아래쪽은 왼쪽부터 emitter, emitter_bound, particle 자식이다. 마지막 열의 자식은 manual이다. 부모 생성 이벤트에 연결했다. 처음 정오와 `/time set`에 12000, 18000, 0, 6000을 순서대로 넣은 뒤 약 1.5초 후마다 화면을 저장했다. 새로 방출하지 않았다.

| 배치 | 정오 | 일몰 | 자정 | 일출 | 다시 정오 |
| --- | --- | --- | --- | --- | --- |
| 명령 | [화면](results/dayNoon.png) | [화면](results/daySunset.png) | [화면](results/dayNight.png) | [화면](results/dayRise.png) | [화면](results/dayReturn.png) |
| 엔티티 | [화면](results/actorNoon.png) | [화면](results/actorSunset.png) | [화면](results/actorNight.png) | [화면](results/actorRise.png) | [화면](results/actorReturn.png) |
| 구름 색과 알파 | [화면](results/cloudNoon.png) | [화면](results/cloudSunset.png) | [화면](results/cloudNight.png) | [화면](results/cloudRise.png) | [화면](results/cloudReturn.png) |

640×354 PNG에서 X 197, 320, 443과 Y 144, 201을 중심으로 7×7 픽셀의 채널별 중앙값을 읽었다. 첫 두 배치는 R에 선형 커브, G에 직접 쿼리, B에 부모 0.3과 자식 1을 넣었다. 명령 배치의 R과 G는 전부 0이다. 엔티티 배치의 부모 세 개와 가운데 자식은 R과 G가 각각 119 → 180 → 0 → 59 → 119로 변했다. [가운데 엔티티를 2블록 올린 뒤](results/actorMove.png)에도 이미 방출한 두 사각형은 원래 위치에서 일몰 색을 보였다. 흰 작은 표식이 엔티티다.

cloudfade에서는 자식만 particles_blend와 시각별 색·알파 식으로 바꿨다. 뒤 벽을 sea_lantern으로 교체했다. 가운데 자식은 [정오](results/lightNoon.png)에 두 배경 모두 (240,240,240), [자정](results/lightNight.png)에 검은 벽 (7,7,29), 밝은 벽 (194,202,215)였다. 이는 합성 후 RGB이며 알파 자체를 역산하지 않았다.

## positions

Windows 정식판 1.26.71.1, 로컬 평지 크리에이티브, LAN·멀티플레이·실험 기능 끔. clocks BP, positions BP(안정 `@minecraft/server` 2.12.0), positions RP를 확인했다. [스크립트](positions.js) · [네이티브 판독](../../native-notes/addon-runtime/positions.md) · [색 판독](results/positions.json)

**빈 월드 전용**이다. 배경을 교체하며 fixed와 script 대조에서 의도적으로 몰랑 오류가 반복된다. 이 두 효과는 배포용으로 쓰지 않는다. 정오에 HUD를 숨기고 각 행에서 카메라와 배경을 고정한다.

| 장면 | 검은 콘크리트 fill 범위 | free 카메라 pos, rot 0 0 | 입력 좌표 | 이벤트 인자 |
| --- | --- | --- | --- | --- |
| [원점](results/posZero.png) | −8 −8 4 ~ 8 8 4 | 1 1 −6 | 0 0 0 | zero |
| [원점 밖](results/posFar.png) | 1 −54 12 ~ 17 −39 12 | 9 −47 2 | 8 −48 8 | far |

각 좌표로 `/particle aw:fixed`, `/summon aw:source_0`을 실행하고 `/scriptevent aw:position zero` 또는 `/scriptevent aw:position far`를 실행했다. 두 번째 장면에서 `/tp @e[type=aw:source_0] -8 -32 -8` 후 [다시 촬영](results/posMove.png)했다. 정수 명령 인자와 스크립트의 실수 좌표가 동일한 지점을 가리킨다고 가정하지 않았다.

위에서부터 명령, 엔티티 애니메이션, 스크립트 직접 방출, 스크립트 좌표 전달 순이다. X 오프셋은 1, Y는 2.5부터 한 칸씩 줄어든다. RGB 입력은 (0.5+X/32, 0.5+Y/128, 0.5+Z/32)다. 640×354 PNG에서 (320,100), (422,151), (348,205), (348,260)을 중심으로 7×7 중앙값을 읽었다. 엔티티는 (183,29,183)에서 (63,59,63)으로 바뀌었고 명시적 전달은 (180,29,180)으로 유지됐다. 픽셀에서 정확한 실수 좌표를 역산하지 않았다.

콘텐츠 로그에서 `query.position called without an entity specified.`가 fixed.particle.json의 축마다 1,098회, script.particle.json의 축마다 942회 기록됐다. 횟수는 실행 시간에 따라 달라질 수 있다. 두 대조는 세 화면 모두 (119,119,119)였다.

## walls

Windows 정식판 1.26.71.1 로컬 평지, 실험 기능 끔, 생성한 walls RP만 활성화. [정적 분석](../../native-notes/addon-runtime/walls.md) · [판독값](results/walls.json)

1. 정오에 `/fill -9 -60 5 9 -39 5 black_concrete`로 배경을 세운다. `/camera @s set minecraft:free pos 0 -50 -6 rot 0 0`으로 고정하고 HUD를 숨긴다.
2. 위에서 아래로 alpha, blend, opaque, 왼쪽부터 plain, disable, always, greater, write 순이다. 0부터 센 행 i와 열 j에 대해 `/particle aw:행_열 X Y 0`을 한 번씩 실행한다. X는 2 − 1.25j, Y는 −49 − 1.25i다. 정수는 소수점 없이 입력한다. 수명 90초 안에 다음 장면을 비교한다.
3. `/fill -4 -54 -2 4 -46 -2 stone`의 재료를 바꾼다. [시작](results/wallOpen.png) → [돌](results/wallStone.png) → [검은색 콘크리트](results/wallDark.png) → [공기](results/wallClear.png)에서 청록색 픽셀은 15622 → 0 → 0 → 15622였다.
4. [절반만 돌](results/wallHalf.png)은 끝 X를 −1로 바꿨다. 앞 두 열의 중심 6곳이 보였다. [유리](results/wallGlass.png)는 전체 폭으로 채웠다. 중심 15곳이 보였지만 청록색 면적은 13014픽셀이었다.
5. 전체를 다시 돌로 채우고 `/particle aw:alpha_plain 0.125 -50.125 -3.0`으로 [벽 앞](results/wallFront.png)에 하나를 더 놓았다. 가운데 표식 위치에 더 큰 사각형이 보였다. 원래 입자가 벽을 통과했다는 증거로 세지 않았다.

800px 너비 원본에서 R ＜ 50, G와 B 각각 ＞ 180인 픽셀을 셌다. grid는 x = 272, 384, 464, 544, 592와 y = 156, 236, 316의 교점이다. 이 실험의 새 콘텐츠 로그는 확인되지 않았다.

## rails

Windows 정식판 1.26.71.1 로컬 평지, 실험 기능 끔, 생성한 rails BP·RP 한 쌍, 안정 `@minecraft/server` 2.12.0. [정적 분석](../../native-notes/addon-runtime/rails.md) · [배치 코드](rails.js) · [판독값과 좌표](results/rails.json)

1. 정오에 `/fill -10 -53 -6 10 -53 6 black_concrete`, `/camera @s set minecraft:free pos 0.5 -44.0 0.5 rot 90 0`을 실행하고 HUD를 숨긴다.
2. `/scriptevent aw:rails open`으로 시작한다. 화면 왼쪽부터 Y 회전 270°, 180°, 90°, 0°인 두 규칙 블록, 마지막은 0°인 한 규칙 블록이다. 모두 가로대 세 개를 쓴다. 가운데 본에는 규칙이 없다.
3. 이벤트 인자를 [open](results/railOpen.png), [other](results/railOther.png), [east](results/railEast.png), [north](results/railNorth.png), [west](results/railWest.png), [south](results/railSouth.png), [open 재실행](results/railClear.png) 순으로 바꾼다. other는 동쪽에 다른 ID를 놓는다. 네 방향은 해당 방향에 같은 ID의 회전 0° 블록을 놓는다.
4. 1000px 너비 화면에서 중심 X는 90, 295, 500, 705, 910이고 Y는 276이다. 첫째·셋째는 X, 나머지는 Y에 −21, 0, 21을 더한 곳마다 7×7 영역에서 R ＞ 180, G ＞ 120인 픽셀을 셌다. 각 영역에서 49 또는 0을 얻었다. 이웃 블록은 세지 않았다.
5. open에서 `/summon armor_stand -2.5 -49 0.18`로 바깥 본 위에 거치대 하나를 떨어뜨린다. open, east, off를 각각 실행하고 1초 이상 뒤에 `/scriptevent aw:rails height`로 발 위치를 기록한다. 전체 충돌 상자에서 Y = −51, −51, 블록 제거 뒤 −52였다.

## extra

Windows 정식판 1.26.71.1 로컬 크리에이티브 평지, 실험 기능 끔, 클래식 UI, extra BP와 RP만 적용. [준비·판독](extra.js) · [화면 정의 생성](packs.mjs) · [기록](results/extra.json) · [네이티브](../../native-notes/addon-runtime/extra.md)

1. 새 월드에서 `/scriptevent aw:extra start` 후 정면의 큰 상자를 연다. 안정 `@minecraft/server` 2.12.0으로 52번에 에메랄드 4개, 53번에 다이아몬드 7개를 넣었다. [시작](results/extraStart.png) 화면 왼쪽 네 칸은 각각 52~55번이다.
2. 53번에서 [다이아몬드 3개를 커서에 든 상태](results/extraPick.png)로 [54](results/extraNext.png), [55](results/extraLast.png)를 차례로 왼쪽 클릭한다. 두 번 모두 커서에 그대로 남았다. 실험은 커서에 나눠 든 시점부터 비교한다.
3. 같은 방식으로 [52](results/extraSwap.png), [53](results/extraPlace.png), [52](results/extraMerge.png)를 누른다. 본래 격자 마지막 두 칸에서도 교환되고 합쳐졌다. 닫은 뒤 `/scriptevent aw:extra saved`를 실행하고 1초 이상 기다려 저장 종료한다.
4. 같은 월드에 다시 들어와 start 없이 `/scriptevent aw:extra reload`를 실행하고 [다시 연다](results/extraReload.png). 52번 다이아몬드 7개, 53번 에메랄드 4개였다. [52에서 일부 집기](results/extraHold.png) → [54](results/extraAgain.png) → [55](results/extraAgainLast.png) → [52로 복귀](results/extraReturn.png) 후 닫고 `/scriptevent aw:extra final`로 기록한다.
5. JSON 앞 네 줄은 콘텐츠 로그의 상태별 size와 getItem(52~55) 결과다. Error는 예외의 name이다. cyan은 480px 너비 화면의 추가 네 칸, 본래 두 칸, 커서 순으로 R ＜ 160, G ＞ 190, B ＞ 170인 픽셀 수다. 중심은 (126, 96/120/144/168), (295/313, 143), (135, 191)이며 각 축 −7부터 +6까지 센다. 수량은 로그에서 확인한다.

## spin

Windows 정식판 1.26.71.1 로컬 크리에이티브 평지, 실험 기능·LAN·멀티플레이 끔. spin BP와 RP만 활성화했다. 블록 1.26.70, 안정 `@minecraft/server` 2.12.0. [배치와 상태 판독](spin.js) · [화면 판독](spin-read.py) · [기록](results/spin.json) · [정적 분석](../../native-notes/addon-runtime/spin.md)

1. 빈 실험 월드에서 정오에 `/tp @s 9 -58 1`, `/fill -10 -53 -6 10 -53 6 black_concrete`, `/camera @s set minecraft:free pos 0.0 -44.0 0.0 rot 90 0` 순으로 준비한다. HUD를 숨긴다. 이벤트 명령은 `/scriptevent aw:spin center`의 마지막 인자만 바꾼다.
2. [center](results/spinCenter.png)로 표식의 기준점을 잡고 [corners](results/spinCorners.png)로 축을 읽는다. 왼쪽 위 빨강은 (4, −52, 2), 오른쪽 위 파랑은 (−5, −52, 2), 왼쪽 아래 초록은 (4, −52, −3)이다. 화면 아래는 북쪽이고 왼쪽은 동쪽이다.
3. [grid](results/spinGrid.png)는 왼쪽 위부터 행 우선으로 q 하나에 f를 0~14까지 넣는다. [order](results/spinOrder.png)는 같은 순서로 시선 각도를 0°부터 6°씩 올린다. 각 셀의 위에서 +Z, +X, −Z, −X 방향으로 5/16칸 떨어진 곳과 중앙에 수직 광선을 쏜다. cells의 세 번째 값이 이 순서대로 맞음(1)과 빗나감(0)을 기록한다. 선택 상자만 있고 충돌은 껐다.
4. 저장 종료 후 같은 월드에서 카메라를 다시 고정하고 [read](results/spinRead.png)를 실행한다. 블록을 다시 놓지 않는다. 60개 상태·광선과 화면이 order와 일치했다. Python 3.10 이상에 Pillow, NumPy를 설치하고 저장소 루트에서 `python trials/addon-runtime/spin-read.py`를 실행하면 표식의 픽셀 중심에서 각도를 다시 구한다. 1800px 폭에서 grid의 최대 오차는 1.13°, order와 read는 0.89°였다. 이는 화면 판독 오차를 포함한다.
5. `/camera @s clear` 후 `/scriptevent aw:spin yaw -3`처럼 request 값을 순서대로 넣는다. 이 명령은 발판을 만들고 직전 블록을 치우며 플레이어의 위치·시선과 손의 아이템을 바꾼다. 매번 발판을 한 번 우클릭한다. yaw는 beforeOnPlayerPlace가 실제로 읽은 값이다. q·f는 onPlace에서 다시 읽은 상태다. 총 24쌍이 일치했다.

예비 시험에서 두 회전이 같은 부호라고 가정해 q를 −k mod 4, f를 (k − 15q)/4 mod 15로 놓자 첫 세 방향이 약 0°, −175°, 12°로 튀었다. 이 식은 폐기했다. 최종 식은 24f − 90q가 6k와 한 바퀴 단위로 같도록 한다. 0°일 때 표식은 모델 원점에서 +Z 쪽에 두었고 광선을 위한 선택 상자는 블록 기준 −Z에 놓았다.

### 역회전 대조

같은 팩 구성으로 별도 평지에서 `/fill -4 -53 -3 5 -53 3 black_concrete`와 `/camera @s set minecraft:free pos 1.0 -49.0 0.5 rot 90 0`을 실행한다. `/scriptevent aw:spin cycle`로 두 표식을 서로 반대 방향으로 2틱마다 한 단계씩 돌린다. 종료 후 같은 명령으로 한 번 더 반복했다. [두 번째 시작 전](results/spinZero.png) · [진행 중](results/spinTurn.png) · [반 바퀴 이후](results/spinBack.png) · [한 바퀴 후](results/spinEnd.png). 중간 캡처 시점은 틱과 동기화하지 않았다. 마지막 두 cycle 행의 states는 매번 쓰기 전에 읽은 정방향과 역방향의 [q, f] 쌍이다. 두 실행 모두 120틱 뒤 두 블록이 [0, 0]으로 돌아왔다. 대량 설치 성능은 측정하지 않았다.

## registry

Windows 정식판 1.26.71.1, 안정 `@minecraft/server` 2.12.0, 새 로컬 평지 4개. 실험 기능·멀티플레이·LAN 끔, 월드 RP 없음. [두 팩의 송수신](registry.js) · [필터 교체와 명령 결과](routes.js) · [실측](results/registry.json) · [정적 분석](../../native-notes/addon-runtime/registry.md)

1. registry(ask, offer), registryrev(offer, ask), registryone(ask만)을 각각 연다. 저장 종료 후 각 월드 팩 목록의 UUID와 순서를 대조했다. 처음 세 월드에서 각각 `/scriptevent aw:registry start`를 한 번 실행하고 done까지 60틱을 기다린다. 요청 두 개는 같은 틱에 보냈다. now와 late는 한 번만 실행하는 실험의 고정 요청 번호다.
2. offer는 now에 다른 버전, 다른 번호, 정상 두 건을 순서대로 보낸다. ask는 요청별로 첫 정상 답만 채택한다. 대기 목록은 8틱에 닫고 late의 답은 12틱 후 전송한다. ask만 있는 경우와 구분하려면 마감 기록과 별도로 수신 이력을 본다. 로그 tick은 월드마다 초기 기준이 다르다.
3. 20틱 후 ID와 필터를 대조한다. api는 system.sendScriptEvent, cmd는 Dimension.runCommand다. all은 필터 생략, empty는 빈 배열, first-coop은 같은 함수를 coop, bee 순서로 두 번 구독한 경우다. first-bee는 역순이다. labels는 실제로 호출된 콜백 목록이다. sent는 호출이 예외 없이 끝났다는 뜻으로만 쓴다.
4. 42틱 후 a는 ASCII, k는 한글에 필요하면 ASCII를 더한 평문을 보낸다. 숫자는 UTF-8 바이트 수다. received와 chars는 실제 수신과 JS 문자열 길이다. 한글 683자(2049바이트)는 API로만 전달됐다.
5. routes BP만 있는 네 번째 월드에서 `/scriptevent aw:routes go`를 한 번 실행한다. inside는 같은 신호의 콜백 안에서, outside는 별도 타이머에서 구독 해제 후 같은 함수를 새 필터로 등록한다. combined는 두 이름공간을 한 번에 구독한다. hit의 tick은 모아 둔 결과를 출력한 시각이다. success는 명령의 successCount다. 2047·2048·2049바이트와 구분자 세 조건을 재확인했다. 26틱 후 done이 기록된다.

협력 팩의 응답을 모으는 실험이다. 모든 설치 팩 열거, 발신자 인증, 외부 라이브러리 호환성은 검사하지 않았다.

## aim

Windows 정식판 1.26.71.1, 로컬 크리에이티브 평지, 실험 기능·LAN·멀티플레이 끔. 월드마다 BP 한 개, 월드 RP 없음. 엔티티 형식 1.26.0, 안정 `@minecraft/server` 2.12.0. [조작 순서](aim.js) · [번호 복사](aimcopy.js) · [틱별 기록](results/aim.json) · [네이티브](../../native-notes/addon-runtime/aim.md)

1. aim을 넣은 새 월드 두 곳에서 각각 `/scriptevent aw:aim start`를 한 번 실행하고 560틱 기다렸다. run 1·2의 t는 시작 후 틱이다. H와 R은 정지한 공격자, A·B·C는 대상이다. 탐색 거리 8, scan_interval 10, must_see true, must_see_forget_duration 1초, reselect_targets true로 두었다. 커스텀 엔티티의 시각 표현은 사용하지 않았다.
2. 한 대상의 번호를 두 액터에 같은 값으로 썼다. `scriptevent`의 sourceEntity, 점수, 환경 센서의 has_target을 옮긴 aw:lock, 안정 스크립트의 target 속성 유무를 기록했다. 센서와 명령이 같은 틱에 바뀌지 않는 예도 유지했다. step 행에서 조작하고 상태가 달라질 때 추가로 기록했다.
3. 55틱 벽 → 76틱 이탈, 155틱 거리 이동 → 156틱 이탈, 235틱 B 추가 → 236틱 획득, 315틱 remove → 316틱 self만, 395틱 kill → 396틱 target과 self가 두 월드에서 같았다. 공유한 C의 점수는 둘 다 7이었지만 H와 R에 기록된 순서는 서로 바뀌었다. other를 실행자로 한 신호는 없었다.
4. 새 월드에 aimcopy만 넣고 `/scriptevent aw:aimcopy start`를 한 번 실행한다. 420틱 동안 70틱마다 서로 다른 목표, 공유 목표, 한쪽만 번호가 있는 공유 목표를 반복한다. row는 [센서 값, 복사된 점수] 네 쌍이다. 각 구간의 10틱에 대상을 만들고 40틱에 판독한 뒤 45틱에 제거하고 65틱에 확인한다. 복사할 양수 번호가 없으면 0이므로 0만으로 목표 부재를 판정할 수 없다.
5. 별도 새 월드의 aimcopy에서 `/scriptevent aw:aimcopy crowd`로 210틱 동안 같은 시간표를 세 번 돌린다. 좌우 16마리씩 총 32마리다. 목표를 만들고 11과 22를 배정한다. 점수 변화를 매 틱 확인하고 바뀔 때와 고정 판독 시점에 기록한다. 이전 틱과 비교해 양쪽에 모두 신규 양수 점수가 있는 틱을 셌다. 중간 한 틱 안에서의 명령 간 순서는 판독하지 않았다.

예비 실행은 scan_interval 1에 성능 관련 콘텐츠 오류가 났고, 첫 점수를 받기 전 엔티티의 getScore가 Failed to resolve identity를 던졌다. 간격을 10으로 바꾸고 scoreboardIdentity가 있을 때만 읽었다. 예비 실행은 집계에서 제외했다.

## vault

2026-12-29 Windows 정식판 1.26.71.1, 클래식 UI, 새 로컬 크리에이티브 평지 두 곳, 멀티플레이·LAN·실험 끔, vault BP 하나, 안정 `@minecraft/server` 2.12.0. [스크립트](vault.js) · [두 실행의 로그](results/vault.json) · [네이티브](../../native-notes/addon-runtime/vault.md)

**폐기할 월드 전용.** 돌 곡괭이 한 개가 0번에 있고 나머지가 빈 상태에서 시작한다. 0·3·6,65,3의 빈 좌표 세 곳에 보관함을 만들고 내부를 여러 번 비운다. full은 바닥과 인벤토리도 채운다. 아래 메시지는 `/scriptevent aw:vault start`처럼 보낸다.

1. 두 월드에서 각각 start 후 5틱 이상 기다린다. test 행의 before·after는 [원본 5번, 대상 0번, 대상 1번]이며 각 칸은 [typeId, 수량] 또는 null이다. rest는 반환 스택, error는 예외 이름이다. 16가지 대조를 두 번 진행했다. 동일 슬롯 이동은 변화가 없고 범위 밖 이동은 Error였다. 같은 상자에 transferItem을 쓰면 재배치됐다. 셜커 대조 3건은 호출 직후에만 읽고 비웠다. 그때 예외가 없었으며 중첩 보존 여부를 시험하지 않았다.
2. [room 입고](results/vaultDeposit.png)에서 상자를 연 뒤 아무것도 집지 않고 Esc로 닫고 closed를 보냈다. swap으로 에메랄드와 자리를 바꿔 [확인](results/vaultSwap.png)하고 저장 후 월드를 나갔다. 같은 월드에서 reload를 보내고 [다시 열어](results/vaultReopen.png) 0번을 좌클릭해 [커서에 든 채](results/vaultCarry.png) Esc로 닫았다. escape, 1초 이상 뒤 settled를 보냈다. [단축바에 돌아온 상태](results/vaultAfter.png)를 확인하고 다시 저장·재진입해 last를 보냈다. [두 번째 재진입](results/vaultLast.png)
3. full 월드에서는 start 뒤 swap, full을 순서대로 보내고 빈칸 0개를 확인했다. [가득 찬 인벤토리](results/vaultFull.png)에서 [같은 동작](results/vaultFullCarry.png)으로 닫고 escape, settled를 보냈다. [상자](results/vaultFullAfter.png)와 [바닥](results/vaultFloor.png)을 대조했다. `/replaceitem entity @s slot.hotbar 8 air`로 돌 한 묶음을 비우고 `/tp @s 0.5 64 2.3`으로 다가간 뒤 recovered를 보냈다. [회수 후](results/vaultRecovered.png)
4. stage 행은 명령 처리 시점의 관측이다. found는 플레이어와 두 일반 상자에서 찾은 다이아몬드 곡괭이, drops는 첫 상자 반경 8의 해당 아이템 엔티티 수다. 첫 실행 후 두 번째 실행에 full 준비와 바닥 스택의 상세 기록을 더했다. 두 월드 모두 원본 장비 1개에 대해서만 비교했다. 이름이나 일련번호를 다시 만드는 방식은 사용하지 않았다. owner는 월드 속성과 명령 실행자 ID의 일치 여부에 한정된다. 별도 계정의 접근 권한과 동시성은 검증하지 않았다.

### vaultpair

2026-12-29 Windows BDS 1.26.71.1, 새 평지 월드 두 곳, 크리에이티브 모의 플레이어 둘, 치트와 Beta APIs 켬. 각 월드에 vaultpair BP 하나만 사용했다. 안정 `@minecraft/server` 2.12.0, `@minecraft/server-gametest` 1.0.0-beta다. [시나리오](vaultpair.js) · [기록](results/vaultpair.json) · [BDS 네이티브](../../native-notes/addon-runtime/vault.md#bds)

폐기용 월드의 명령 콘솔에서 `scriptevent aw:vaultpair start`를 한 번 보낸다. (2,201,2)가 공기인 곳에 단일 상자를 만들고 27·36·36칸을 읽는다. 두 플레이어의 ID가 다르고 0번 칸이 비었는지 먼저 확인한다. 상자와 바닥이 남으므로 매번 새 월드를 쓴다.

- 네 조건을 8회씩 반복하고 두 요청의 예약 순서를 매회 바꿨다. take는 한 장비의 회수, put은 한 칸으로 입고, filled는 예약 직후 첫 요청자의 목적지 채우기, replaced는 예약 직후 원본을 다른 장비로 교체하기다.
- before와 atDispatch, after는 상자·플레이어 0·플레이어 1의 0번 칸에 있는 일련번호다. before는 예약 전, atDispatch는 의도한 교체 직후, after는 예약 3틱 뒤다. calls는 실행 순서로 [플레이어 번호, 예약 이후 틱, 함수 반환값]이다. all은 세 컨테이너 전체에서 찾은 일련번호, drops는 반경 5 안의 아이템 엔티티 수다.
- 두 월드 64쌍 모두 두 콜백이 예약 1틱 뒤에 실행됐다. atDispatch와 all의 일련번호별 개수는 같고 drops는 0이었다. 한 콜백 안에 대기 구간을 두지 않았다. 물리적인 상자 화면을 열지 않았으며, 서로 다른 계정의 네트워크 입력, 접근권, 원자성이나 장애 복구를 입증하지 않는다.

## bench

2026-12-29 Windows 정식판 1.26.71.1 로컬 평지 두 곳, 멀티플레이·LAN·실험 끔, bench BP와 RP 각 하나, 안정 `@minecraft/server` 2.12.0. [입력 및 처리](bench.js) · [모의 플레이어](benchpair.js) · [상태와 모델 생성](packs.mjs) · [입력별 기록](results/bench.json) · [네이티브](../../native-notes/addon-runtime/bench.md)

**빈 시험 월드에서만 실행한다.** 마우스 조작이며 0번에 곡괭이 한 개만 둔다. `/scriptevent aw:bench start`로 높이 63에 발판과 (0,64,2)에 제작대를 만들고 1번에 철괴 12개, 3번에 이름을 붙인 철괴 1개를 넣는다. 메시지 피드백을 끈다. 아래 단어들은 같은 명령의 start 자리에 넣는다. 선택과 각도만 맞춘 다음 실제 우클릭으로 상호작용한다. view0은 가운데를 본다. 0~3은 북서·북동·남서·남동 순이다. put은 1번, take는 2번, name은 3번, side와 break는 0번 슬롯을 고른다. take가 빈손인지 확인한다. 이름이 붙은 철괴도 bag의 총수에 포함된다.

1. creative에서 [빈 탁자](results/benchEmpty.png)에 put0으로 길게 한 번 눌러 [한 칸](results/benchOne.png)을 채운다. put0을 다시 누르고 name1, side0, take0을 이어서 시험한다. put0~put3으로 [네 칸](results/benchFour.png)을 채우고 나갔다가 [다시 들어와](results/benchReload.png) rejoin으로 상태와 변경 번호를 읽는다. side0으로 [철 다락문 한 개](results/benchOutput.png)를 만들고 한 번 더 누른다.
2. head0은 조준 높이를 발 +1.62에서 getHeadLocation으로 바꾼다. 이 월드의 머리 높이는 발 +1.52였다. [실제 다른 칸에 놓인 결과](results/benchHead.png)의 z는 0.5214였다. 이때 take2는 이미 다락문이 있는 슬롯이어서 회수가 되지 않았다. checkClear라는 관측 이름에 관계없이 상태 4가 남았다. put0~put3을 누르고 break1을 조준해 좌클릭했다. [철괴 4개](results/benchBreak.png)가 나온 뒤 (0.5,64,2.5)로 이동해 주웠다.
3. survival은 start 후 `/gamemode survival @s`로 전환했다. put3을 길게 누르고 take3으로 회수했다. put0~put3으로 [네 칸](results/benchSurvival.png)을 채웠다. full로 남은 칸을 모두 돌로 채우고 side0으로 [지급 거절](results/benchFull.png)을 대조했다. `/replaceitem entity @s slot.hotbar 8 air`로 한 칸을 비우고 side0으로 [재시도](results/benchRetry.png)했다. put1과 put2로 [두 칸](results/benchTwo.png)을 채우고 break3에서 좌클릭을 유지했다. [철괴 두 개와 조약돌](results/benchMined.png)이 나왔다. 채굴 입력이 뒤쪽 발판까지 이어졌다. 철괴를 [회수한 뒤](results/benchPicked.png) 조약돌은 남았다.
4. t는 각 월드의 틱이고 req는 스크립트 재시작 때 1로 돌아간다. aim은 조준 명령, point는 이벤트의 실제 x·y·z, ray는 같은 콜백에서 읽은 시선 레이의 면과 x·y·z다. held는 isFirstEvent가 거짓인 행이다. 연속으로 동일한 로그만 count로 묶었고 생략 시 1이다. 입력 유지 시간과 이벤트 수는 부하에 따라 달라져 빈도 추정에는 쓰지 않는다. stage는 해당 메시지로 읽은 스냅샷, bag은 플레이어별 [철괴, 철 다락문], drops는 주변 아이템이다. 코드가 한 칸에 평범한 철괴 한 개만 받으므로 블록 상태에서 수량을 복원할 수 있다.

### benchpair

Windows BDS 1.26.71.1, 매번 새 평지에 benchpair BP와 bench RP 한 쌍, Beta APIs와 치트 켬. 안정 서버 모듈 2.12.0, `@minecraft/server-gametest` 1.0.0-beta. 콘솔에서 `scriptevent aw:benchpair start`를 보낸다. 시나리오마다 상자 대신 시험용 제작대를 쓰고 두 모의 플레이어의 가방과 제작대를 초기화한다.

- pair1·pair2는 start를 서로 다른 월드에서 측정했다. 빈손의 interactWithBlock과 빈 슬롯의 useItemInSlotOnBlock은 모두 false였고 before도 오지 않았다. 올리기는 철괴, 회수와 제작은 막대기로 useItemInSlotOnBlock을 썼다. 순서를 바꿔 14틱마다 한 쌍을 보냈다. 각 쌍의 ack는 모의 호출 반환값, result는 스크립트 판정이다. 두 true가 두 번의 지급을 뜻하지 않는다.
- full·retry·remove는 클릭 없이 같은 처리 함수를 호출한 대조다. 첫 수신자가 가득 차면 네 칸을 복원하고 번호는 전진한다. 뒤의 요청은 changed이며 새 요청으로 재시도했다. setType으로 제거하면 출력을 주지 않지만 플레이어 파괴가 아니므로 재료도 돌려주지 않는다. 마지막은 실제 모의 플레이어 A의 제작 호출과 B의 breakBlock을 같은 틱에 실행했다.
- fast에서는 7틱 간격으로 24쌍 중 12쌍만 이벤트가 왔다. pace에서는 14틱 이상 띄워 새 묶음을 시작하고 1·2·4·6·7·8·9·10·11·12·14틱을 대조했다. split은 A가 두 번째 제작대(2,64,2)와 다른 슬롯으로 바꾸고 B가 그곳에 같은 틱에 처음 사용한다. A의 9틱 요청은 false, B는 true였다. 10틱에는 둘 다 true였다. stopUsingItem과 stopInteracting을 호출했다. 이 간격은 실제 마우스의 재입력 제한이 아니다.
- 예비 실행은 format 1.26.70의 충돌 박스에서 origin·size, 음수 min, 채굴 시간의 seconds_to_destroy 때문에 등록되지 않았다. min [0,0,0]·max [16,14,16]과 base_time_to_destroy로 바꿨다. 초기 setRotation만으로는 입력 좌표가 그대로였고 머리 높이로 조준하면 경계를 넘었다. 별도 월드에서 이동과 함께 회전을 정하고 이벤트의 실제 면과 좌표를 다시 읽었다. 이 예비 실행들은 집계에서 뺐다.

## levels

[타입 대조 도구](api-check.mjs) · [다섯 표본](api-cases/) · [인게임 스크립트](levels.js) · [결과](results/levels.json) · [등록과 승격](../../native-notes/addon-runtime/levels.md)

**선언 검사**. 저장소 루트에 `npm ci --include=dev`로 TypeScript까지 설치한다. Node.js 24.22.0, TypeScript 5.6.3에서 다음과 같이 실행했다. 스캔할 프로젝트에서 npm을 실행할 필요는 없다.

```powershell
$dir = Join-Path $env:TEMP ("mcbe-types-" + [guid]::NewGuid())
$cli = 'trials/addon-runtime/api-check.mjs'
node $cli --init $dir
npm install --prefix $dir --legacy-peer-deps --ignore-scripts --no-audit --no-fund
Get-ChildItem trials/addon-runtime/api-cases -Filter *.ts | ForEach-Object {
  node $cli $dir $_.FullName --json
}
node $cli $dir trials/addon-runtime/api-cases --json
```

- `--init`은 새 디렉터리에만 쓴다. `@minecraft/server` 1.0.0–1.19.0과 2.0.0–2.12.0을 마이너마다 별칭으로 고정한다. 공통 선언은 `@minecraft/common` 1.3.0과 `@minecraft/vanilla-data` 1.26.70이다. JSON의 `errorsByVersion`은 위 순서대로 중복을 뺀 진단 번호다. 빈 배열이 통과다. 다른 디렉터리에 새로 설치한 뒤 각 파일 33개 결과와 합본의 JSON을 다시 비교해 모두 일치했다.
- 입력은 JS, MJS, TS, MTS 파일이나 디렉터리다. 하위 심볼릭 링크, .git, node_modules는 건너뛴다. ES2022, ESNext, Bundler, strict, checkJs, noEmit, skipLibCheck를 쓴다. 대상 코드나 설정 파일을 실행하지 않는다. PASS는 이 설정에서 프로젝트 소스에 오류가 없다는 뜻이다. 무시 주석, any, 외부 의존성, 경로 별칭, 런타임 권한이나 매니페스트 유효성까지 보장하지 않는다.
- 통과 구간이 있으면 종료 코드 0, 공통 구간이 없으면 1, 입력·설치 오류면 2다. 합본은 1이다. @minecraft/server를 전혀 가져오지 않는 파일, 이미 존재하는 초기화 경로는 각각 2였다. 일반 타입 오류도 구간을 끊으므로 `--json`의 진단을 확인한다.

**월드 대조**. 같은 게임의 로더와 선언을 분리했다. 위 다섯 파일을 과거 게임에서 하나씩 실행한 시험이 아니다. 공통 JS에서 이벤트 구독, `typeof`, 블록 속성 읽기를 측정했다. 각 BP의 `min_engine_version`은 [1,26,70], 블록 형식은 1.26.70이다. 콘텐츠 로그의 Scripting verbose와 warning을 켠다. 크리에이티브, 1인칭, 서서 첫 칸에 철 곡괭이를 든다.

1. `solo1`, `solo2`는 각각 BP 하나만 쓴다. `/fill -2 63 -2 6 63 6 stone`, `/setblock 3 64 3 aw:tile`을 실행한다. `/tp @s 3.5 64 1.5 8.1301 19.326` 후 한 번, `/tp @s 3.5 64 1.5 -6.3402 15.316` 후 한 번 우클릭한다. [1.x 조준](results/solo1.png), [2.x 조준](results/solo2.png). 로그에서 `promoted [@minecraft/server]`와 최초 클릭을 맞춘다.
2. `levels`(asc), `levelsback`(desc), `levelscancel`(cancel)을 각각 새 월드로 연다. 앞의 두 월드는 같은 33개 BP의 순서만 뒤집었다. 세 번째는 정순이며 각 콜백이 즉시 취소한다. 첫 시험의 무조건 취소를 키트에서는 설정으로 분리했다. `/scriptevent aw:levels start`의 ready 8을 기다리고 `/scriptevent aw:levels 00u`, `33u`, `70u`, `73s` 순서로 같은 명령의 마지막 인수를 바꾼다. 이동마다 화면이 안정되면 우클릭 한 번 후 버튼을 뗀다.
3. `api`는 요청 버전, `promotedTo`는 서버 모듈의 승격 행에 적힌 도착 버전(행이 없으면 null)이다. loadOrder와 called는 각각 초기화 순서와 같은 틱의 수신 순서다. 팩당 첫 입력을 틱별로 한 번만 기록한다. 취소 월드의 33개 구독은 성공했지만 2.0.0 요청 팩만 네 번 받았다. 이 순서를 팩 우선순위 규칙으로 쓰지 않는다.
4. `old`는 itemUseOn 구독 함수의 존재만 조사했다. `props`는 모듈 export, `component`는 해당 블록에서 얻은 get 함수의 타입이다. 2.x 중 자신의 헤더 UUID로 값을 쓴 2.12.0 요청 팩에서만 `own`이 42였다. 다른 2.x 팩의 null은 함수 부재와 다르다.

## faces

[블록과 조준 설정](levels.js) · [좌표, 별도 설치 대조와 제작대 기록](results/faces.json) · [이벤트 생성 함수](../../native-notes/addon-runtime/faces.md)

2026-12-29 Windows 정식판 1.26.71.1, 로컬 크리에이티브 평지, 실험·LAN·멀티플레이 끔. `faces`와 `facesdual`은 각기 BP 4개를 1.15.0, 1.19.0, 2.0.0, 2.12.0 요청 순으로 넣었다. [모듈 승격](#levels)으로 실제 비교는 1.19.0과 2.12.0이다. 원본 로그는 소수 다섯 자리까지 기록한다. `t`와 `pos`는 틱과 블록 정수 좌표다.

1. 철 곡괭이를 든 채 서서 1인칭을 쓴다. `/scriptevent aw:levels start` 후 ready 8을 확인한다. `/scriptevent aw:levels 00u`처럼 세 글자 인수를 바꾸며 이동마다 화면이 안정된 뒤 우클릭하고 뗀다. 첫 자리의 비트 1은 Z=−4, 2는 X=−4, 4는 Y=−40을 고른다. 나머지 축의 기본값은 (3,64,3)이다. 두 번째 숫자의 비트 1·2가 면 안 첫째·둘째 축의 목표값을 각각 0.25에서 0.75로 바꾼다. 축은 위아래 XZ, 동서 ZY, 남북 XY다. 마지막 문자는 u, d, n, s, e, w다.
2. 첫 월드(faceall)는 위치 0,3,7,4,1,2,5,6 순으로 u,n,s,e,w 각각 네 칸을 측정했다. 10u 한 곳에 콜백이 없어 첫 행에 남겼다. 같은 구성의 새 월드(faceunder)에서 10u를 다시 누르고 `/scriptevent aw:levels under`로 바닥을 내려 0부터 7까지 아랫면 d 네 칸씩을 측정했다. [00u](results/face00u.png) · [33u](results/face33u.png) · [00d](results/face00d.png)
3. 192곳에서 같은 틱의 네 콜백이 모두 첫 입력이었다. 계열 안에서 같은 수치만 묶었다. `v1`과 `v2`는 이벤트 좌표, `view1/2`는 시선 조회, `ray1/2`는 발 위 1.62에서 같은 방향으로 쏜 레이다. 두 레이의 `maxDistance`는 6이다. `v1 - pos`와 목표의 축별 차이는 최대 0.00041, 명시한 원점의 레이와 이벤트 차이는 면 안의 축에서 최대 0.00004였다. 윗면 32곳의 시선 조회는 16곳에서 북쪽 면, 16곳에서 윗면의 다른 칸을 돌려줬다. 표본 분포를 일반적인 실패율로 쓰지 않는다.
4. facesdual의 새 월드에서 30u, 72s를 곡괭이로 먼저 누른다. `/replaceitem entity @s slot.hotbar 0 minecraft:lime_wool 64`로 양털을 들고 dual의 wool 행 순서대로 누른다. 한 번마다 방금 놓은 양털을 지우고 00d 직전에 under를 실행한다. [30u 설치](results/wool30u.png). 네 팩별로 같은 틱에 한 번씩 온 before와 after를 묶었다. 첫 두 번은 after가 없었다.

### 제작대에 적용

- [bench](#bench) 로컬 월드에서 start 후 (2,64,−2), (−2,64,2), (−2,64,−2)에 제작대를 하나씩 추가했다. `/scriptevent aw:bench put0` 등으로 철괴를 선택한 뒤 각 제작대 (x,y,z)에 대해 (x+0.5,y,z−1.5)에서 높이 y+0.875의 네 점을 향하도록 텔레포트한다. 좌표는 위의 XZ 기준이고 시점은 발 위 1.62다. 12회 모두 원하는 칸만 채워졌다. [음수 위치 첫 칸](results/benchNW0.png) · [네 칸](results/benchNW3.png). benchneg는 첫 입력과 결과만 남기고 누르고 있는 동안 무시한 행은 생략했다.
- [benchpair](#benchpair)와 같은 구성의 새 Windows BDS 두 곳에서 `scriptevent aw:benchpair edges`를 실행했다. 모의 플레이어 A가 높이 0.875, 다른 축 0.25를 고정한 채 X 또는 Z를 0, 1/64, 0.499, 0.5, 0.501, 63/64, 1로 바꾼다. 기준 블록은 (0,64,2)와 (−2,64,−2)다. `edgesraw`는 부호 보정만 적용한 중간 버전이다. 재현하려면 시험 사본의 [cell](bench.js)에서 0을 거르는 첫 줄만 뺀다. `edgesfixed`는 현행 키트다.
- BDS는 양 끝에서 모두 0을 줬다. 중간 버전은 끝점 8회에도 철괴를 소비했다. 수정 뒤 끝점에서는 5개와 상태 0이 유지되고, 내부 20회에서만 4개가 남았다. 각 축의 0.5는 큰 값 쪽 칸이었다. 세 번째 BDS의 start(pairguard)에서 바뀐 예제도 두 모의 플레이어의 24쌍마다 먼저 온 요청만 반영했고, 제작 틱 파괴 후 철괴 네 개만 떨어졌다. 모의 입력은 마우스가 정확한 끝점에 도달할 수 있는지 판정하지 않는다.

## palette

[번호표와 변환기](palette.mjs) · [실측 스크립트](palette.js) · [기록](results/palette.json) · [28개 배치 확인용 화면](results/paletteWorld.png) · [네이티브 대조](../../native-notes/addon-runtime/palette.md)

2026-12-29 Windows 정식판 1.26.71.1. 로컬 크리에이티브 평지, 멀티플레이·LAN·실험 기능 끔. 모든 월드에서 BP 하나와 안정 `@minecraft/server` 2.12.0, 최소 엔진과 블록 형식 1.26.70을 썼다. 자체 번호표이며 외부 애드온 파일은 사용하지 않았다.

1. 새 palette1 월드에서 `/scriptevent aw:palette save`를 실행한다. 5종 48개를 번호 순으로 해석한 뒤 키 순서를 뒤집어도 ID, 전체 상태와 재인코딩한 번호가 모두 맞는지 본다. `xyz`가 고른 위치에 돌 1, 원목 3, aw:dial 24개만 실제로 놓는다. 버튼과 초는 스크립트 해석까지만 대조한다. 스크린샷의 색은 방향만 표시하며 단계와 활성 상태는 로그로 확인한다.
2. 같은 `aw:palette` 키에 `{version, rows}`와 `{version, codes}` 문자열을 차례로 써서 키를 만들기 전 대비 `getDynamicPropertyTotalByteCount()` 증가량을 잰다. 48개짜리 이 예제는 각각 문자 수 3760과 157, 증가량 3772와 169다. 숫자 세 개는 이후 별도 키에 쓴다. 딕셔너리는 BP에 있으며 이 비용에 포함하지 않았다.
3. save 완료 후 월드에서 나가 클라이언트를 닫는다. `world.mjs`의 `--copy-db`로 저장된 월드를 각각 복사해 palette1, palette2, palette3, palette4를 적용한다. 한 사본에는 한 버전만 둔다. 같은 헤더 UUID와 다른 BP 버전(1.0.0–1.0.3)이다. 각 사본에서 `/scriptevent aw:palette check`를 한 번 실행한다.
4. 버전 2의 사용자 정의 상태는 키 순서와 값 배열을 바꿨다. 버전 3과 4는 단계 4를 뺐고 남은 값은 각각 [7,0]과 [0,7]이다. `direct`는 과거 번호를 현재 표에 그대로 넣었을 때의 일치 여부이며 null은 범위 밖이다. `translated`는 옛 표로 푼 뒤 재인코딩한 값이며 null은 누락이다. `resolved`는 옛 상태를 현재 엔진에서 해석한 결과, `live`는 실제 배치된 블록이다. 일치 시 exact, 다르면 반환값을 기록했다. 단계가 사라진 8개는 두 결과가 모두 바뀌었다.
5. 원본을 **다시** 두 개 복사해 palette2와 palette3을 따로 적용한다. `/scriptevent aw:palette migrate` 후 저장·종료하고 같은 월드에서 `/scriptevent aw:palette verify`를 실행한다. move2는 버전 2로 저장했고 move3은 26번에서 쓰기 전에 멈췄다. verify2와 verify3의 번호를 각자 저장된 버전으로 풀면 둘 다 원본 48개가 된다. 단일 JS 콜백에서 완성한 뒤 한 번 쓰는 예제이며 중간 강제 종료 내구성은 측정하지 않았다.
6. 별도 palette1 로컬 월드와 Windows BDS 1.26.71.1(외부 접속 없음, Beta APIs 끔)의 콘솔에서 `scriptevent aw:palette variants`, `scriptevent aw:palette directions`를 각각 실행한다. 로컬 명령은 앞에 /를 붙인다. variants는 7개 값 목록의 순회와 복사를 비교한 뒤 15개 블록의 각 상태 값 곱을 생성한다. 입력 상태의 키 순서에 따라 resolve에는 객체 한 개를, withState에는 연속 변경을 적용한다. 반환 ID와 전체 상태가 맞은 수가 exact와 chained다. 331개 중 각각 183개다. 테스트한 15개에 한해 값 곱이 4096개를 넘으면 건너뛰는 자체 상한을 넣었다.
7. directions에서 상자와 문의 숫자 방향·문자열 방향을 한쪽만 지정하거나 순서를 바꾼다. oldFirst는 숫자 키를 먼저 넣은 객체, newFirst는 그 역순이다. endNew와 endOld는 withState에서 각각 문자열과 숫자로 끝낸다. 둘 다 마지막 값이 단독으로 들어갔을 때와 같았다. 상자 18쌍, 문 12쌍의 결과가 순서에 따라 달랐다. 문의 경첩·열림·상단 비트는 false로 고정했다.

초기 표에서 호환 키 stone_type과 old_log_type을 생략해 0번에서 실패한 기록을 draft에 남겼다. 초기 후보 검사도 validValues를 Set에 직접 넘겨 실패했다. 현재 variants는 그 실패를 copy, distinct, forOf로 따로 재현하고 Array.from으로 복사해 진행한다. 로컬과 BDS에서 두 시험의 정리 전 JSON 행이 일치했다. BDS에 사용한 실행 파일은 [이전 대조와 같은 정식판](../../native-notes/addon-runtime/vault.md#bds)이다.

## jobs

[큐 모듈](queue.mjs) · [설치와 취소 시험](jobs.js) · [기록](results/jobs.json) · [첫 월드 fair 종료 화면](results/jobfair.png) · [네이티브 대조](../../native-notes/addon-runtime/jobs.md)

2026-12-29 Windows 정식판 1.26.71.1, 크리에이티브 평지 두 곳, 멀티플레이·LAN·실험 기능 끔. jobs BP 하나, 최소 엔진 1.26.70과 안정 `@minecraft/server` 2.12.0. 우선순위 네 단계를 직접 구현했다. **빈 시험 월드 전용이다.** 바닥과 표시 영역을 채우고 x=-8…7, y=64…75, z=6…21 전체를 덮어쓴다. 시작할 때 두 모서리를 확인하는 것만으로는 내부를 보호하지 못한다.

1. `/scriptevent aw:jobs start`로 발판과 금 블록을 만든다. 첫 월드(up)는 같은 접두사에 fifo, priority, fair, native, nativeback, cancel을 차례로 보낸다. 둘째(down)는 fair, priority, fifo, nativeback, native, cancel 순이다. 매번 done을 확인하고 다음 명령을 보낸다.
2. 앞 세 시험에서는 명령을 보낸 뒤 금 블록을 향해 곡괭이를 든 채 약 1.3초마다 우클릭을 네 번 한다. 버튼을 놓고 다시 누른다. before에서 취소하고 첫 입력만 큐에 넣는다. 1틱부터 12틱 간격으로 자동 표시도 12개 넣는다. 우클릭은 에메랄드 블록, 자동 표시는 철 블록이다. 둘 다 최상위 단계에서 한 칸만 쓴다. 193틱에 끝나는 것은 표시를 총 16개 넣은 이 조건이다.
3. 매 틱 16회 호출하며 배경 작업은 한 번에 한 칸씩 쓴다. fifo는 앞 작업을 끝내고 다음으로 넘어간다. priority와 fair는 같은 단계에서 한 칸마다 맨 뒤로 보낸다. priority는 대기 중인 가장 높은 단계만 고른다. fair는 네 단계가 모두 바쁘면 8·4·3·1회를 배분한다. 단계 0의 일을 꼭 8회씩 끝내는 규칙은 아니다. 표시도 0의 차례를 쓴다. 취소된 작업 역시 꺼낼 때 한 차례를 쓴다. 한 콜백에서 큐를 다시 비울 수 없다.
4. native와 nativeback은 0→3과 3→0 순서로 생성기 네 개를 등록한다. 표시를 추가하지 않는다. 한 칸마다 yield하며 각 시험마다 자재를 바꾼다. 마지막 쓰기가 끝나고 별도 생성기가 모든 칸을 다시 읽어 errors와 실제 입력 시각을 기록한다. 시간은 system.currentTick 기준이고 화면에 표시될 때까지 걸리는 시간은 재지 않았다.
5. cancel은 12번 반복할 세 생성기 중 하나는 등록 직후, 하나는 자기 3번째 단계에서 clearJob으로 취소한다. 나머지는 끝까지 둔다. 25틱 뒤 finally를 기록한 것은 두 월드 모두 마지막 하나뿐이다.
6. 별도 Windows BDS 1.26.71.1 시험 월드 두 곳에서 같은 BP와 실험 기능 끔, 외부 접속 없이 콘솔로 `scriptevent aw:jobs clean`을 각각 실행했다. JS에서 선점한 자리 하나를 held로 표시하고 반납 횟수를 센다. earlyReturn과 selfReturn은 clearJob 뒤 각각 즉시, system.run에서 생성기의 return을 호출한다. earlyRelease와 selfRelease는 취소한 쪽에서 직접 반납한다. cooperate는 3번째 단계에서 생성기 안의 return으로 끝낸다. 이 예제의 finally에는 yield가 없다.

runs 각 행은 [첫 틱, 끝 틱(포함), 단계 0, 1, 2, 3, 자동, 클릭]이다. 같은 수가 이어진 틱을 합쳤으며 뒤 여섯 값은 **틱당** 쓴 수다. start는 명령을 받은 틱, end와 runs와 inputs는 시작과의 차이, t는 결과를 출력한 원래 틱이다. 정적인 재생 검사는 기록의 입력 순서와 시간으로 각 큐를 재실행한다. 기본 생성기의 처리량은 측정값만 대조한다.

## ledger

[등록·정산](ledger.js) · [동명 재입장](aliases.js) · [BDS 모의 플레이어](ledgerpair.js) · [기록](results/ledger.json) · [재입장 직후 실제 점수 표시](results/ledgerpaid.png) · [네이티브 대조](../../native-notes/addon-runtime/ledger.md)

2026-12-29 Windows 정식판과 [Windows BDS](../../native-notes/addon-runtime/vault.md#bds) 1.26.71.1, 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. 빈 시험 월드 사본만 사용한다. 로컬은 크리에이티브 평지와 멀티플레이·LAN 끔, BDS는 외부 접속 없음. 모의 플레이어 대조에만 Beta APIs를 켰다. 각 월드에는 표시된 BP 하나만 적용했다.

### 준비와 재입장

1. ledger BP를 붙인 깨끗한 두 월드에서 호스트에게 처음 점수를 주기 전에 `/scriptevent aw:ledger solo` 또는 `/scriptevent aw:ledger twin`을 한 번 보낸다. aw_owner, aw_coin, aw_gift를 새로 만든다. 플레이어 객체로 번호 7401과 잔액 20을 등록한 뒤 twin에서만 문자열로 같은 이름에 번호 7401, 잔액 900을 쓴다. 월드 DP에는 원래 참가자 번호 하나를 대조용으로 저장하며 지급 대상을 찾을 때는 aw_owner의 Player 행과 점수만 쓴다.
2. 월드를 나가 클라이언트를 닫고 저장한 원본을 보존한다. `world.mjs`와 `--copy-db`로 solo 한 개와 twin 세 개를 각각 복사한다. 독립적인 BDS에서 사본을 하나씩 열고 접속자 0명일 때 콘솔에 `scriptevent aw:ledger award`를 solo와 첫 twin에 보낸다. 새 목표에 3을 주고 기존 잔액에 7을 더한다. 동명 문자열이 있으면 그쪽에도 50을 더한다.
3. 둘째 twin에서는 award 대신 drop으로 실제 플레이어 잔액을 지운 직후 참가 여부와 점수를 읽고 11을 더한다. 셋째에서는 unpin으로 플레이어의 세 목표를 모두 지운다. 미등록인 aw_gift의 removeParticipant는 false다. finished를 확인하고 서버를 정상 종료한다.
4. BDS가 바꾼 멀티플레이 설정을 가져오지 않도록 각 사본의 닫힌 db와 원래 로컬 시험 월드의 level.dat를 새 디렉터리에 놓는다. 같은 ledger BP와 `--copy-db`로 새 월드를 만들어 호스트가 들어가 `/scriptevent aw:ledger check`를 보낸다. twin, solo, drop, gone 순으로 확인했다. 스크린샷의 세 숫자는 titleraw actionbar에서 @s의 세 목표를 직접 읽었다. 로그인한 외부 계정의 BDS 재접속을 시험하는 절차는 아니다.

결과에서 scores, direct, text는 [번호, 잔액, 보상]이다. direct는 플레이어 객체, text는 호스트 이름과 같은 문자열, before는 앞에서 얻어 둔 참가자를 다시 읽은 값이다. null은 undefined를 포함한다. throws:Error는 예외다. savedId는 최초 플레이어 번호와의 일치, bound는 현재 색인과의 일치다. alias는 표시 이름이 `%commands.scoreboard.players.offlinePlayerName`, `commands.scoreboard.players.offlinePlayerName`, 빈 문자열이면 차례로 0, 1, 2이고 나머지는 -1이다. 계정 이름과 실제 식별자 값은 기록하지 않는다.

### 동명 대조와 모의 플레이어

- aliases BP만 넣은 새 로컬 월드 여섯 곳에서 `/scriptevent aw:aliases 모드`를 한 번씩 실행하고 메뉴로 나갔다가 같은 월드에 들어간다. 첫 playerSpawn의 spawn과 `/scriptevent aw:aliases check`의 check를 최초 made와 비교한다. 운영 월드에서 실행하지 않는다. 호스트의 점수판 참가자가 이미 있으면 실행하지 않으며 case에는 대소문자를 바꿀 수 있는 이름이 필요하다.
- exact와 gone은 호스트 이름 그대로, case는 대소문자 변경, different는 뒤에 _aw를 붙인 이름으로 잔액 900과 보너스 42를 쓴다. gone만 처음에 별도 aw_anchor에 플레이어 점수 13을 줬다가 저장 전에 지운다. pin과 first는 같은 점수를 유지하되 각각 가상 참가자를 만들기 전과 후에 준다. 전부 `.aw:`를 앞에 붙인 문자열에도 잔액 755를 쓴다. 결과의 순서는 [anchor, balance, bonus]다.
- from과 player는 최초 참가자 번호와 대조했다. named는 900에 쓰인 번호, prefixed는 755에 쓰인 번호, old는 최초 플레이어 번호다. exact와 fold는 현재 표시 이름과 호스트 이름이 각각 원문, 소문자 변환 후에 일치하는지다. unchanged는 조회 전후 참가자 스냅샷 비교다. exact와 gone에서 최초 named 번호가 첫 spawn부터 Player로 이어졌다.
- 별도 BDS 두 곳에 ledgerpair BP와 Beta APIs를 적용하고 `scriptevent aw:ledgerpair start`를 보냈다. @minecraft/server-gametest 1.0.0-beta로 두 명을 만들고 같은 번호를 넣어 중복·누락 모두 보류되는지 확인한 뒤 다른 번호로 돌려놓는다. 한 명씩 끊고 15틱 뒤마다 기존 객체, 처음 얻은 참가자, 번호로 다시 찾은 참가자를 비교한다. 둘 다 나간 뒤 7과 8을 더하고 같은 이름으로 역순 생성한다. pair 1과 2는 같은 결과다. 모의 플레이어의 재생성은 실제 계정 재접속을 대신하지 못한다.

## blockguard

[시험 스크립트](blockguard.js) · [기록](results/blockguard.json) · [네이티브 대조](../../native-notes/addon-runtime/blockguard.md) · [매번 취소](results/guarddeny.png) · [첫 입력만 취소](results/guardrepeat.png) · [웅크리고 설치](results/guardplace.png) · [전원 열림](results/guardpower.png) · [좌클릭](results/guardbreak.png)

2026-12-29 Windows 정식판 1.26.71.1, 로컬 평지 크리에이티브, 멀티플레이·LAN·실험 기능 끔. blockguard 시나리오의 guard BP만 적용한다. 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. **빈 월드 전용이다.** 좌표 원점 주위의 지면과 블록을 덮어쓰며 단축바 1번을 교체한다. 동명의 명령을 쓰는 guard-A/B 다중 팩 시험과 별도다.

1. `/scriptevent aw:guard start`를 한 번 실행한다. 이어서 같은 접두사로 catalog와 survey를 보낸다. catalog는 바닐라 기본 상태 전체에서 태그가 붙은 다른 종류와 저장 블록 후보를 찾는다. survey는 문·다락문·버튼의 각 ID와 대조군 7종을 출력한다. 두 로컬 월드와 별도 Windows BDS 두 사본(각 명령 하나, 실험 기능 끔, 외부 접속 없음)에서 결과가 같아 한 벌씩만 보관했다. 기본 상태 목록과 직접 클릭한 대상 수는 다르다.
2. `/scriptevent aw:guard upper doors`처럼 대상과 정책, 필요하면 손 아이템을 지정한다. 각 명령은 직전 시험을 기록하고 다음을 준비한다. 85틱 경과 또는 stop도 기록을 마친다. upper·lower는 일반 문 위·아래, copper는 구리 문, oak·hatch는 나무·구리 다락문, button·wood는 돌·나무 버튼이다. lever, chest, barrel, trapped, metal, ender, craft는 레버·일반 상자·배럴·함정 상자·구리 상자·엔더 상자·제작대다. 방향은 스크립트가 맞춘다.
3. matrix에서 각 지점에 pass(한 번 우클릭), 종류별 취소(약 0.92초 누름), first(첫 이벤트만 취소, 같은 길이로 누름)를 적용한다. 종류별 취소는 doors, hatches, buttons, storage와 레버·제작대의 deny다. 입장 2에서는 정책 순서를 반대로 한다. 열린 창은 Esc로 닫는다. world 1의 n=1은 조준 대조다. world 2의 n=19는 나무 버튼에 첫 이벤트 없이 반복 입력만 왔고 n=23은 레버 입력 기록이 없었다. 둘은 held로 남기고, 각 시험 사이 약 1초를 더 두고 1.04초 누른 n=69·70으로 대체했다. 유효 84건은 첫 이벤트를 확인하고 길게 누른 시험은 반복 입력까지 확인했다. 열림은 실제 컨테이너 화면과 open 기록으로 대조했다. first에서 같은 블록의 첫 after까지 4틱 2건, 5틱 1건, 6틱 16건, 7틱 9건이다. world 1의 n=15에서 구리 다락문이 21틱에 exposed로 바뀌었지만 open_bit는 false로 남았다.
4. control에서 block은 손 아이템의 ID가 BlockTypes에 있으면 허용한다. sneak은 웅크리면 허용하고 wool은 웅크리고 빨간 양털을 들었을 때만 허용한다. 해당 시험은 보통 상자와 배럴의 북쪽 면에서 수행했다. empty·pick·wool은 빈손·철 곡괭이·빨간 양털이다. 상자에서 first와 웅크림·양털을 조합한 경우만 길게 누르고, 나머지는 한 번 누른다. 두 번째 월드에서 26건을 역순으로 반복했다. power는 우클릭하지 않고 대상 옆에 레드스톤 블록을 놓는다. left는 빈손 좌클릭이며 상자와 일반 문이 사라졌다. tap 두 건은 상자 한 번 취소와 길게 눌러 첫 입력만 취소한 화면 대조다.
5. 처음 조준을 맞춘 world 0은 calibration으로만 보관했다. 이때 문은 north로 놓여 측면을 보았고 전원은 y=64에 놓여 다락문이 열리지 않았다. 본 실험은 문을 east로 돌리고 전원은 y=65에 놓았다. 초기 시험과 누락을 본 집계에 포함하지 않았다.

before 행은 [명령 이후 틱, x, y, z, 종류, open 또는 pressed, 문 위쪽 여부, 첫 입력, 웅크림, 손 아이템, 면, 취소값]이다. after는 첫 입력까지만, place와 open은 문 위쪽 여부까지만 쓴다. changes는 [틱, 관찰한 네 칸]이고 final도 같은 칸들이다. 순서는 문 아래 또는 받침, 대상, 앞, 위다. 누른 동안 문이 열리고 나서 바닥을 겨누는 등 후속 before가 다른 블록을 가리킬 수 있어 첫 after의 종류와 시각을 따로 대조했다.

## armorgauge

[생성기](packs.mjs) · [Script API 측정](armorgauge.js) · [원자료](results/armorgauge.json) · [화면 판독](armor-read.py) · [네이티브 대조](../../native-notes/addon-runtime/armorgauge.md)

Windows 정식판 1.26.71.1, 실험·멀티플레이·LAN 끔. 각기 새 로컬 평지에 BP와 RP 한 쌍만 적용했다. 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0, 아이템 1.21.60, 어태처블 1.10.0, 렌더 컨트롤러 1.8.0. **일회용 월드에서만 실행한다.** 원점 주변 바닥과 벽, 플레이어 위치, 장비와 첫 슬롯을 교체하고 HUD를 숨긴다. 철 장비 표시도 대체한다.

1. `armorslots`에서 크리에이티브로 `/scriptevent aw:armor start`를 실행한다. 이후에는 마지막 단어만 바꿔 1초 이상 간격으로 실행한다. [시작](results/armorStart.png), [tools](results/armorTools.png), life, copy, [write](results/armorWrite.png), [swap](results/armorSwap.png), [fresh](results/armorFresh.png), [limit](results/armorLimit.png), iron, lock 순이다. life는 네 칸의 속성을 한 틱에 각 8번 읽는다. 복사본의 손상량만 바꾸는 copy와 다시 장착하는 write를 구분한다. limit는 손상량을 최댓값으로 직접 설정한다.
2. `/gamemode survival @s` 후 `/damage @s 4 entity_attack`을 주고 [check](results/armorLocked.png), unlock 순으로 실행한다. 같은 피해를 주고 [check](results/armorWear.png), life, reset, write를 실행한다. 피해 한 번마다 [첫 check](results/armorZero.png)와 [다음 check](results/armorGone.png)를 기록한다. 크리에이티브로 돌아와 empty, iron을 실행한다. empty는 조각한 호박과 빈 칸을 비교한다. run 1의 20개 행이 여기까지다.
3. 게임을 종료하고 같은 월드에 다시 들어가 [check](results/armorReload.png), life, reset, tools, write, fresh, limit, iron을 실행한다(run 2). rows는 머리·가슴·다리·발·주 손·보조 손 순이다. 원소는 [ID, 최대, 손상, 잔량], [ID] 또는 null이다. locked는 네 부위의 unbreakable 값이다. unchanged는 명령 직후와 8틱 뒤의 rows 비교다.
4. [armorgauge](results/armorContext.png)(run 3)에서는 같은 start로 위·아래에 max_durability와 remaining_durability를 각각 대입한다. [armorname](results/armorName.png)(run 4)은 정상 팩의 투구 아래 줄에만 item_remaining_durability를 대입한다. 철 장비 대체는 두 대조 팩 모두 생략했다. 각자 다른 월드에서 시작한 뒤 1초 안팎에 촬영했다. 오류가 반복될 수 있어 50틱 후 네 부위를 자동으로 비운다. diagnostics는 해당 오류를 중복 제거한 것이다. 오류가 난 식에서 꺼진 점은 수치 0의 증거로 쓰지 않는다.

빨강·노랑·초록·청록이 각각 한 부위다. 양끝은 고정 표식이고 긴 막대 옆부터 1, 2, 4, …, 256을 더한다. 정상 팩에서 윗줄은 `query.armor_damage_slot`의 손상량이고 아랫줄은 아이템별 고정 최댓값에서 뺀 값이다. display는 두 줄을 판독한 수치, 표식까지 없으면 null이다. 저장소 루트에서 Pillow로 `python trials/addon-runtime/armor-read.py`를 실행해 원본 750×404 화면 13장을 확인할 수 있다. 카메라와 자세가 달라지면 픽셀 좌표를 다시 맞춘다.

초기 진단에서는 락을 읽는 코드가 임시 스택에서 바로 unbreakable을 읽어 InvalidItemStackError로 중단됐다. 해당 실행은 수치 집계에서 제외하고 참조를 보관한 새 월드에서 life로 실패 형태를 재현했다. 오류가 계속 쌓였던 최초의 아이템 문맥 대조도 자동 해제 조건을 넣어 다시 실행했다.

## swing

[스크립트](swing.js) · [126회 입력 기록](results/swing.json) · [예제의 선언별 검사](results/swing-types.json) · [네이티브](../../native-notes/addon-runtime/swing.md)

Windows 정식판 1.26.71.1 로컬 평지 네 곳. 실험·멀티플레이·LAN 끔. swing BP 하나, 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. 별도 RP 없음. 원점의 바닥과 장비를 바꾸고 실험대 근처의 드롭을 정리하므로 빈 일회용 월드에서만 시험한다.

1. `/scriptevent aw:swing start`로 서바이벌로 바꾼다. 예를 들어 `/scriptevent aw:swing cow blade p80`을 보낸 뒤 0.65초 이상 기다리고 아래 입력을 한 세트 보낸다. 손을 놓고 0.55초 이상 지나 `/scriptevent aw:swing stop`으로 한 행을 남긴다. 300틱을 넘기면 자동 종료한다. 각 행의 target, hand, pattern을 이 순서로 명령에 쓴다. 각도는 마지막 인수이며 생략하면 소를 볼 때 아래 16°, 그 외에는 수평이다.
2. air는 허공, cow는 정면 2.5블록에 매 틱 위치를 고정한 소다. 체력 증가와 감속을 걸었다. cancel은 같은 대상의 피해 before만 취소하고, resist는 저항 V를 건다. mine은 돌, place는 돌에 양털 놓기, lever는 레버다. empty는 빈손, blade·stick·pick은 철검·막대기·철 곡괭이, ball·wool은 눈덩이·빨간 양털 12개다. [명중](results/swingHit.png) · [피해 취소](results/swingCancel.png) · [돌](results/swingMine.png) · [양털](results/swingPlace.png)
3. Bedrock MCP의 feed로 down과 up을 보냈다. tap은 85ms, hold는 1,510ms 유지한다. place·lever·ball은 우클릭, 나머지는 좌클릭이다. drop은 Q를 100ms 누른다. p80·p180·p320은 여덟 번 누른다. 누름과 다음 누름 전 대기 요청은 각각 40/40, 55/125, 55/265ms다. 한 세트는 한 batch로 보냈다. 이 숫자는 입력 요청이며 각 프레임이 받은 시각은 측정하지 않았다.
4. world 1의 38개 조건을 world 2에서 역순으로 반복하고 p80을 8회 추가했다. 두 월드 84회가 본시험이다. 7개 필터의 틱 목록 907건은 전체 스윙 315건에서 조건을 적용해 얻은 목록과 일치했다. world 1의 13·23·24번은 소가 시선 조회에 있었지만 명중하지 않았다. 이때 크기를 기록하지 않아 원인을 확정할 수 없다. world 2의 43번은 높이 0.65인 송아지였다.
5. world 3의 20회는 [바닐라 소 이벤트](https://github.com/Mojang/bedrock-samples/blob/main/behavior_pack/entities/cow.json)로 [성체](results/swingAdult.png)(adult)와 송아지(calf)를 지정했다. 송아지 [16°](results/swingHigh.png)와 [24°](results/swingLow.png)를 비교한다. 조건마다 한 번씩 누른 4회와 여덟 번 누른 1회를 합쳐 다섯 번이다. height는 충돌 상자 세로 전체 길이, aim은 [경과 틱, 시선 조회의 첫 엔티티가 표적인지, 발 위치 +1.62에서 같은 방향으로 조회한 목록에 있는지]다. 두 조회 모두 5블록까지 검사했다.

events는 [경과 틱, 종류, 부가값…]이다. swing은 출처·아이템·수량, hit는 종류·해당 표적 여부, beforeHurt는 피해량·취소 여부·원인, hurt는 피해량·원인이다. filters의 빈 배열은 생략한다. initial과 final은 대상의 체력이다. 5틱에 차단물을 확인한 ray와 스윙 중 aim은 구분한다. world 0은 조정용 22회다. 9번에서 양털 두 개가 놓여 10~12번 시야에 남았다. 13번 전에 치우고 세 조건을 다시 시험했다. 본시험부터는 매번 앞 세 칸을 비웠다. aim과 높이는 world 2부터 기록했다. 모든 월드에 대한 코드 검사는 같은 필드가 있는 행끼리만 비교한다.

[예제](../../src/examples/SwingStart.mdx)의 JS 코드만 별도 파일로 저장하고 [버전 대조](#levels)의 캐시를 사용해 `node trials/addon-runtime/api-check.mjs CACHE swing-example.js --json`으로 검사했다. 이 선언 검사에는 전체 실측 스크립트가 포함되지 않는다. 게임의 이전 빌드를 실행한 결과로 해석하지 않는다.

## ricofmt

[결과 128행](results/ricofmt.json) · [실측 스크립트](ricofmt.js) · [판독기와 스키마](../../native-notes/addon-runtime/ricofmt.md)

2026-12-29 Windows 정식판과 [Windows BDS](../../native-notes/addon-runtime/vault.md#bds) 1.26.71.1. 같은 일회용 평지의 별도 사본에 ricofmt BP 하나만 적용했다. 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0, 실험 기능 끔. 로컬은 멀티플레이·LAN 끔, BDS는 외부 접속 없이 실행했다. 원점 주변의 바닥과 플레이어 위치를 바꾼다.

1. `packs.mjs`의 ricofmt는 16개 엔티티 `format_version`에 숫자(scalar), min/max(pair), range_min/range_max(range), 배열(array)을 각각 쓴다. 모든 끝값은 6이다. 형식을 가르는 인접 값도 넣었다. 이 문자열들은 16개의 출시 빌드를 뜻하지 않는다.
2. **의도한 오류가 있는 팩이다.** 로드 시 `impact_damage.damage`의 형식 오류가 있는 정의 12개를 확인한다. 나머지 정의로 실험을 계속한다. 이 오류 사례들을 실제 배포 팩에 포함하지 않는다. 로컬은 채팅에 `/scriptevent aw:ricofmt start`, BDS는 콘솔에 맨 앞 슬래시를 빼고 한 번 보낸다.
3. 각 조합에서 방어구 거치대를 소유자로 지정하고, 정지한 체력 100짜리 새 표적을 3블록 앞에 생성한다. 중력 0, 관성 1, z축 속도 1로 쏜다. 7틱 동안 그 표적에 대한 `projectileHitEntity` 횟수(contacts)와 `entityHurt.damage` 배열(hurt), 마지막 체력(health)을 기록한다. 다음 조합 전에 남은 두 엔티티를 치운다. spawn은 컴포넌트가 있으면 true, 생성 실패 시 예외 이름이다. 이때 health를 생략한다.
4. `[ricofmt]`의 64행과 fmtDone을 확인한다. 월드별로 env를 붙이고 로드 오류는 엔티티별로 경로와 중복을 뺀 문구를 errors에 합쳤다. 1.26.50·51·60·70에서 scalar와 array는 객체 요구, range는 두 키가 스키마에 없다는 진단이 나왔다. 나머지 52개는 각 환경에서 생성됐다. 12개는 피해 0, 나머지 40개는 6이었다. 첫 예비 시험은 로드 오류에서 실행 도구가 중단돼 집계에서 제외했다.

## ricochet

[95행](results/ricochet.json) · [실행](ricochet.js) · [반사 함수](rebound.js) · [위키 예제](../../src/examples/Ricochet.mdx) · [네이티브](../../native-notes/addon-runtime/ricochet.md)

2026-12-29 Windows 정식판과 [Windows BDS](../../native-notes/addon-runtime/vault.md#bds) 1.26.71.1. ricochet BP와 RP 한 쌍, 최소 엔진과 BP 엔티티 1.26.70, 안정 `@minecraft/server` 2.12.0. 실험 기능 끔. 로컬 크리에이티브 평지는 멀티플레이·LAN 끔, BDS는 외부 접속 없음. `rebound.js`는 [타입 검사](#levels)에서 33개 중 2.0.0~2.12.0을 통과했다. 원점에 밀폐된 방을 만들고 시각과 카메라, HUD 및 플레이어 위치를 바꾸므로 일회용 월드에서만 쓴다.

1. `/scriptevent aw:ric probe`처럼 한 번에 한 명령을 보내고 `[ricochet]`의 ricDone을 기다린다. 로컬은 salvo, owner, player, speed, probe, demo 순서로 실행했다. BDS 콘솔에서는 슬래시 없이 각기 새 사본에서 owner, probe, speed, salvo를 실행했다. 두 환경의 공통 43개 행은 env를 제외하고 일치했다. 로컬 전용 9행과 함께 보관한다.
2. probe 첫 세 발은 기본, 정의에 if_no_damage_dealt, 스크립트로 true다. stick은 stick_in_ground, vanish는 remove_on_hit이다. 6·7은 마지막 표본으로 재발사, 8은 이벤트 방향, 9·10은 마지막 속도로 새 투사체를 쏜다. 11은 바닥, 12는 중력 0.05와 공기 관성 0.96이다. await 직후의 마지막 속도도 충돌 틱에 이미 줄어든 경우가 있다. vanish는 무효화 전 마지막 표본만 남았다.
3. speed 1~6은 여섯 면, 7·8은 같은 개체, 9·10은 교체, 11은 바깥으로 옮기지 않은 대조군, 12는 85% 감쇠 3회, 13·14는 속력 0.33·4.8이다. 최초 위치는 (0.5,69.5,0.5), 표적은 (1,68.8,3), 방 내부는 축마다 7칸이다. 표적은 monster 계열 고정 엔티티다. 발사는 스크립트가 담당한다. 몹 AI의 자동 조준은 시험하지 않았다.
4. owner(소)와 player(로컬 플레이어)는 1~4번을 반사 경로, 5~8번을 직선 경로로 쏜다. 각 네 발은 dart, arrow, snow, legacy 순이다. dart는 런타임 ID가 없고 기본 물리 설정이다. 나머지는 isolated_physics를 false로 지정했다. 런타임 ID는 순서대로 minecraft:arrow, minecraft:snowball, 생략이다. legacy 반사 경로는 첫 틱 x 이동이 1.528이고 벽 접촉 이벤트와 표적 피해가 없었다. 직선은 맞았다. 이 세 묶음의 24발 중 명중한 21발에서만 사수 귀속을 비교했다.
5. salvo는 위키 예제와 같은 JS로 소가 한 틱에 여덟 발을 쏜다. hits는 [경과 틱, 면, 출처 일치], after는 [다음 틱, vx, vy, vz], end는 무효를 처음 관찰한 틱이다. salvoTarget은 표적의 최종 체력이다. 엄격한 타입 검사에 맞춰 컴포넌트 누락을 처리한 최종본으로 두 환경에서 이 명령을 각각 다시 실행했다. 9개 행이 전부 같아 한 벌씩만 담았다.
6. demo는 소가 느리게 한 발 쏜다. [접근](results/ricBefore.png) · [벽 근처](results/ricWall.png) · [반사 후](results/ricAfter.png) · [표적 근처](results/ricNear.png) · [통과 뒤](results/ricPast.png). 청록색은 투사체, 빨간색은 표적이다. 화면은 같은 결과를 낸 첫 로컬 실행에서 찍었고 틱과 동기화하지 않았다. 서쪽 면 접촉 27틱과 피해 44틱은 로그로 판정한다.

salvo 외의 path는 [경과 틱, 투사체 순번, x, y, z, vx, vy, vz], launched는 [틱, 위치, 요청 벡터, 직후 속도, 반사 플래그, 소유자 일치]다. hits의 at과 vector는 이벤트, position과 velocity는 투사체에서 읽었다. reuse는 [재발사 벡터, 직후 속도]다. entity는 [틱, 엔티티 종류, 표적 일치, 출처 일치, 위치, 방향], damage는 [틱, 양, 원인, 사수 일치, 투사체 일치, damagingEntity 종류]다. 좌표와 속도는 소수 다섯 자리까지 기록했다.

예비 시험에서 바닐라 투사체 런타임 ID와 함께 isolated_physics를 기본값으로 두면 효과가 없다는 진단을 확인했다. 처음에는 투사체가 사라지는 즉시 관측을 끝내 remove_on_hit의 후속 콜백을 놓쳤다. 한 틱 더 기다리고 유효성을 다시 확인하는 본시험만 집계했다.

## tint

[결과](results/tint.json) · [스크립트](tint.js) · [화면 판독](tint-read.py) · [BP·RP 예제](../../src/examples/ScoreTint.mdx) · [네이티브](../../native-notes/addon-runtime/tint.md)

2026-12-29 Windows 정식판 1.26.71.1. 실험 기능·멀티플레이·LAN 끔. 로컬 크리에이티브 평지 사본마다 아래 BP와 RP 한 쌍만 적용했다. 최소 엔진과 플레이어 엔티티 1.26.70, BP 컨트롤러 1.20.70, 아이템 1.21.60, 어태처블 1.10.0, RP 컨트롤러 1.8.0. 기존 [플레이어 정의](../../addons/rider-link-kit/bp/entities/player.json)의 속성을 교체하고 [착용 대조군](../../addons/re12-probes/fixtures/worn-attachable-controls)의 단색 PNG를 썼다. 플레이어 정의, 장비, 카메라와 원점 부근 블록 등을 바꾸므로 일회용 월드에만 적용한다.

### 스크립트 없는 tintplain

스크립트 모듈과 API 의존성이 없다. 아래 명령을 차례로 채팅에 보낸다.

```mcfunction
/gamerule sendcommandfeedback false
/time set noon
/gamerule dodaylightcycle false
/fill -3 63 -3 3 63 3 black_concrete
/fill -4 64 -4 4 72 -4 black_concrete
/tp @s 0.5 64 0.5 0 0
/camera @s set minecraft:free pos 0.5 66.95 3.5 rot 0 180
/hud @s hide all
/scoreboard objectives add aw_dye dummy
/replaceitem entity @s slot.armor.chest 0 aw:tint_chest
```

1. `/scoreboard players set @s aw_dye 0`에서 점수를 0, 1, 2, 3, −5, 2 순으로 바꾼다. `/scoreboard players reset @s aw_dye`, 1 설정, `/scoreboard objectives remove aw_dye`도 비교한다. 각 입력 후 2초 안팎에 촬영했다. 실험 중 0·1·2를 먼저 예행했고 삭제 장면은 명령 피드백이 사라진 뒤 찍었다. 목표를 다시 만들어 2 → 삭제 → 1도 반복했다.
2. 위쪽 흰 블록 둘은 독립적인 명령 조건이다. 매번 `/fill -1 68 -4 1 68 -4 black_concrete`로 지운다. 점수 3이면 `/execute if score @s aw_dye matches 3 run setblock -1 68 -4 white_concrete`와 `/execute if entity @s[has_property={aw:event=2}] run setblock 1 68 -4 white_concrete`로 확인한다. 삭제 후에는 첫 조건을 `unless score @s aw_dye matches -99..99`로 썼다. 이는 시험한 점수 범위에 해당하는 값이 남지 않았는지만 가린다.
3. [0](results/tintPlainZero.png) · [1](results/tintPlainOne.png) · [2](results/tintPlainTwo.png) · [3](results/tintPlainHigh.png) · [−5](results/tintPlainLow.png) · [점수 삭제](results/tintPlainUnset.png) · [목표 삭제](results/tintPlainDrop.png). plain 행은 명령 입력과 두 조건, 실제 화면을 기록했다. 새 콘텐츠 로그가 없어 스크립트로 읽은 값은 없다.

### 안정 API 대조

tint와 tintbad는 안정 `@minecraft/server` 2.12.0이다. `/scriptevent aw:tint start`로 시작해 같은 명령의 마지막 단어만 바꾼다. 각 단계는 최소 8틱 기다린다. 시험 스크립트의 paint는 같은 틱 중복 비교 문제를 재현한다. [위키의 갱신 예제](../../src/examples/ScoreDye.mdx)는 비교를 빼고 마지막 점수를 한 번 쓴다. 1.x에서는 isValid가 메서드이므로 타입 검사 통과만으로 같은 처리를 보장하지 않는다.

- score 1~14는 start, 0, 2, -1, 3, 4, 5, -5, 1, clear, unset, 2, drop, 2다. clear는 덮어쓰기만 해제하고 unset은 참가자를 지우며 drop은 목표를 지운다. 이후 `/scoreboard players set @s aw_dye 1`을 보내고 check, sync 순으로 기록한다. `/scoreboard objectives add aw_keep dummy`, `/scoreboard players set @s aw_keep 9` 뒤 unset, 1을 보낸다. 19~26은 16777215부터 16777221까지와 2147483647이다. 1을 설정하고 저장 후 재입장해 check, 2로 마친다.
- before, immediate, next, end는 각각 변경 전, 같은 콜백, 1틱과 8틱 뒤의 [스크립트 제한값, BP 제한값, 원점수(±100 제한), 개인 표시의 기본값, 비동기화 값, BP 나머지]다. direct는 참가자 객체 대신 플레이어로 직접 조회한 결과다. undefined는 null, 예외는 이름만 남겼다. 예비 시험에서는 마지막 점수 삭제 후 직접 조회부터 실패해 뒤 15번도 중단됐다. 재설정 뒤 복구했다. 본시험은 유효한 참가자를 먼저 확인하고 직접 조회는 별도로 감쌌다.
- 화면 왼쪽부터 머리·가슴·다리·발이다. 앞 네 속성에 대응하며 마지막은 본인 화면에만 다른 인덱스를 지정했다. colors는 빨강 0, 초록 1, 파랑 2다. [점수 4](results/tintFour.png) · [외부 변경](results/tintExternal.png) · [갱신](results/tintSync.png) · [저장 전](results/tintSaved.png) · [재입장](results/tintReload.png). 실제 타 계정 관찰은 없었다.
- tintbad는 오류 대조군이다. start, 2, 0 사이에 43틱 이상 기다린다. [점수 2](results/tintBadTwo.png)에서 세 번째는 RP 점수 쿼리, 네 번째는 비동기화 속성이다. BP의 잘못된 이벤트도 따로 호출한다. errors의 수는 로그 줄 수이며 렌더링 중 반복된다. 처음 두 표시와 서버 기록은 대조군에서도 정상이다.
- 새 tint 월드에서 start 다음 burst를 한 번 보낸다. base로 5틱 기다린 다음 같은 틱에 a와 b를 각각 쓴다. path는 [시작, 두 번 쓴 직후, 이후 1~5틱]이고 각 표본은 [기존 속성과 매번 비교, BP 전환, 두 번 모두 쓰기, 마지막만 쓰기]다. 이때 개인 덮어쓰기를 해제한다. 5틱 안에 최종값을 읽었는지와 처음 읽은 틱을 구분한다.

Pillow가 설치된 환경에서 `python trials/addon-runtime/tint-read.py`로 33장 105개 표식을 다시 읽는다. 같은 자유 카메라의 480×259 PNG에서 표식 내부 각 9×11픽셀의 색을 확인한다. 이 방법으로 첫 렌더 프레임의 시각을 판단하지 않는다.

## rideyaw

[측정 행과 화면 각도](results/rideyaw.json) · [키와 플래그 판독](../../native-notes/addon-runtime/rideyaw.md) · [스크립트](rideyaw.js)

Windows 정식판 1.26.71.1 로컬과 Windows BDS 1.26.71.1. 실험 기능을 모두 끈 별도 평지 월드마다 생성한 BP와 RP 한 쌍만 썼다. 팩 최저 엔진은 1.26.70, `@minecraft/server` 의존성은 안정판 2.12.0이다. BDS는 플레이어 없이 진행했다. 로컬 명령은 플레이어 본인, BDS는 콘솔에서 `/scriptevent aw:rideyaw 단계`를 보낸다. `yawDone`을 기다린다. 0,64,0 근처 바닥을 교체하고 카메라·HUD·게임 규칙을 바꾸며 주변의 시험용 패밀리를 지운다. 실제 플레이 월드에 넣지 않는다.

### 회전과 화면

1. `rideyaw` 월드. BDS는 all, 로컬은 guest, locked, visual, head, match 중 하나로 각 판을 시작한다. 각 시작은 base 자세를 포함한다. 이후 east, west, wrap, tilt, zero를 차례로 보낸다. 각 판은 원래 승객, 승객의 `rotation_locked_to_vehicle`, 루트 Y에 `q.ride_body_y_rotation - q.body_y_rotation`, 승객의 `body_rotation_always_follows_head`, 두 쿼리의 차를 반대로 쓴 경우다. 생성물에서 `visual`과 `match`는 식을 구별하는 이름이다.
2. 탈것과 승객에 따로 `setRotation`을 호출하고 26틱 뒤 읽었다. 자세는 스크립트의 views에 있는 [탈것 yaw, 승객 yaw, 탈것 pitch]다. 로그의 cart와 rider는 [pitch, yaw], aim은 시선 벡터에서 환산한 yaw, delta는 승객 위치에서 탈것 위치를 뺀 값이다. i는 생성 순서다. 15개의 한 자리 탈것을 각각 시험한다. 모든 좌석이 한 탈것에 붙은 실험은 아니다.
3. sweep은 15개 탈것을 매 틱 35도씩 72회 회전시킨다. before는 쓰자마자 읽은 탈것, prev는 같은 시점에 순번을 바꿔 가며 읽은 승객이다. 한 틱 뒤 같은 쌍의 자세를 표본으로 남기고 전체 15마리에서 요청한 yaw와 일치한 수를 same에 적었다. 로컬과 BDS의 72행이 같았다.
4. 다른 로컬 판에서 pass 또는 ride로 시작해 같은 자세 순서를 쓴다. 두 경우 모두 처음 137도로 설정한 후 승객에 다시 쓰지 않는다. pass는 `addRider`, ride는 `/ride`다. players는 로컬 플레이어에게 두 차례 방향을 쓰고 각각 직후와 10틱 뒤를 기록한다. 양쪽 모두 10틱 후 방향은 탑승 직후로 돌아왔다.

### 형식과 입력

- `ridefmt` 월드. BDS의 bounds는 pass, ride, fmt, edge, old, edgefix, oldfix의 base와 east를 기록한다. 로컬은 각 이름으로 판을 시작한 뒤 east를 보낸다. edge는 인덱스 i를 5로 나눈 나머지 순서대로 탈것 형식 1.21.90, 1.26.59, 1.26.60, 1.26.69, 1.26.70이다. 세 줄의 [제한, 회전]은 [0, 45], [120, 45], [90, `q.has_rider ? -90 : 90`]이다. old는 원래 15종을 1.26.59로 바꾼다. fix를 붙인 판은 승객에 회전 잠금을 추가한다. 승객 정의는 1.26.70이다.
- fmt는 같은 5종에 [0, 45]를 준다. 차례로 배열, 객체 하나, 배열에 탈것의 지상 입력과 이동 컴포넌트를 추가한 판이다. **7·8·9의 객체형 실패는 의도한 대조군**이다. `ridenames`는 별도 월드에서 names를 보낸다. 탈것 형식을 1.26.70으로 고정하고 승객 정의 12종에서 새 이름, 옛 이름, 생략을 시험한다. 옛 이름 12개가 스키마에서 거부된다. 두 월드의 실패 행은 생성 예외와 해당 유형의 콘텐츠 로그를 대조했다.
- 실제 로컬 플레이어는 자유 카메라를 해제하고 p 또는 r 뒤에 번호를 붙여 각각 `addRider` 또는 `/ride`로 태운다. `ridefmt`에서는 e, o, f가 edge, old, fmt다. 예를 들어 e1과 e2를 비교한다. 탑승을 확인하고 수평 마우스 +480카운트 뒤 plus, −960 뒤 minus, 이후 spin을 보낸다. 각 입력 뒤 약 0.47초 기다리고 spin은 탈것만 90도로 돌려 10틱을 기다린다. 다음 번호 전에 완료를 확인하고 마지막에 off를 보낸다. 감도에 따라 입력 결과는 달라진다. o1은 두 번째 입력 뒤에도 첫 각도가 그대로여서 반대편 한계를 추정하지 않았다. f11·f12는 탈것 자체가 조종 입력에 반응할 수 있는 조건이다.
- both는 로컬과 BDS에서 일치한 행을 한 번만 담았다. pose 450개, sweep 72개, seat 성공 204개와 실패 3개, name 36개다. local은 로컬 전용 입력 34판 × 4개, 쓰기 15판 × 4개, pass·ride의 나머지 네 자세 120개다. 중복된 자세와 같은 설정의 사전 시험은 횟수에 더하지 않았다.

### 화면 재판독

OpenCV와 NumPy가 있는 환경에서 `python trials/addon-runtime/yaw-read.py`를 실행한다. 로컬에서 1220×657로 캡처한 PNG 44장의 654쌍을 읽는다. 카메라 (0.5, 79, 0.5), pitch 90, yaw 0이다. 오른쪽 아래 i=0에서 왼쪽으로 5칸씩 올라간다. 같은 높이에 놓은 중심과 앞쪽의 두 빨간 표식은 탈것, 초록 표식은 승객이다. 중심에서 각 표식의 픽셀 무게중심을 향하는 각도를 소수 둘째 자리까지 적었다. bearings는 i 순서의 [탈것, 승객]이며 fmt의 세 누락 칸은 제외했다. 위 판독은 화면상의 근사치이며 틱마다 캡처하거나 모든 프레임을 비교하지 않았다.

## pushlab

[틱별 기록 977행](results/pushlab.json) · [시험 스크립트](pushlab.js) · [블록 밀림과 충돌 검사](../../native-notes/addon-runtime/pushlab.md)

Windows 정식판 1.26.71.1 로컬과 같은 빌드 Windows BDS에서 각각 네 월드를 썼다. 월드마다 동명의 BP 하나, RP 없음, 실험 기능 끔, 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0이다. 위 준비 절차로 생성한다. 로컬에서는 플레이어가, BDS에서는 접속자 없이 콘솔에서 아래 명령을 실행한다. 콘솔에서는 첫 슬래시를 뺀다. BDS는 코드가 시험용 ticking area를 열고 닫는다. 로그에서 `[pushlab]`과 마지막 `pushDone`을 확인한다.

| 월드 | 명령 | 대조 |
| --- | --- | --- |
| pushschema | `/scriptevent aw:push schema` | 11개 엔티티 형식에 밀림 설정 9개씩 |
| pushlab | `/scriptevent aw:push all` | 17개 대상, 8가지 자극, 2가지 위치 순서 |
| pushforce | `/scriptevent aw:push all` | 15개 형식과 1.26.70 반복 2개, 중심 간격 4종, 2순서 |
| pushrange | `/scriptevent aw:push all` | 형식과 설정 11조합, 중심 간격 9종, 2순서 |

- 각 BP의 [생성 코드](packs.mjs)에서 matrix의 순번이 i, 엔티티 형식이 v다. none은 생략이다. 예전 키에서 empty는 빈 객체, yes와 doNot은 두 항목이 각각 모두 참과 모두 거짓, entityOld와 blockOld는 한쪽만 참이다. 새 키에서 entity·block·both는 각 키 또는 둘 다에 빈 객체를 준다. ignore는 엔티티 프리셋의 push_mode를 none으로 둔다. noclip과 float는 두 키를 두고 각각 중력과 충돌을 모두 끄거나 중력만 끈다. loose와 touch는 require_collision_overlap을 각각 거짓과 참으로 지정한다.
- schema는 99회 중 실패 40회가 의도한 대조군이다. 생성 예외와 콘텐츠 로그의 해당 엔티티 스키마 오류를 대조한다. 오류 줄 수는 실패한 정의 수와 다르다. 새 키는 같은 실행 파일에서 형식 1.21.90, 1.26.0, 1.26.9에도 소환에 성공했다.
- 나머지는 가로 0.6, 세로 0.9인 대상의 위치 변화 delta와 속도 speed를 0·1·2·3·4·6·12틱에 [X, Y, Z] 순서로 소수 넷째 자리까지 기록한다. sender는 밀어내는 쪽의 절대 위치다. reverse는 Z축의 시험 레인 순서를 뒤집는다. X축은 그대로다. line은 마지막에 읽은 X=0, 1, 2의 블록이다.
- head는 피스톤 바로 앞, stone은 피스톤이 미는 돌 앞, stand·slime·honey는 이동할 블록 위에 대상을 둔다. 전원 연결 뒤 다섯 판 × 34개에서 머리가 전개되고 바닥이 남았는지 확인한다. impulse는 X에 0.25를 한 번 더한다. water는 벽이 있는 수로에 flowing_water를 두고 65틱 기다려 물이 닿은 X=2에 대상을 놓는다. 물이 도달하지 않은 예비 시험과 돌 바닥 때문에 슬라임·꿀 피스톤이 전개되지 않은 예비 시험은 제외했다. 유광 테라코타 바닥으로 다시 쟀다.
- overlap·close·edge·apart는 대상 왼쪽에 1.26.70의 both를 각각 0.36·0.18·0.59·0.66블록 중심 간격으로 소환한다. 숫자 test는 그 간격을 그대로 사용한다. 위치를 강제로 고정하지 않는다.
- 로컬과 BDS의 로그가 일치한 schema 99행, force 136행, range 198행은 한 번씩만 담았다. 나머지 272행씩은 local과 BDS를 모두 보존했다. 피스톤 전개 시점과 중간 경로에 차이가 있어 시간에 따른 위치가 같다고 해석할 수 없다.

## city

[399행](results/city.json) · [크기·회전 시험](citysize.js) · [원본과 대상 시험](cityrun.js) · [네이티브 판독](../../native-notes/addon-runtime/city.md) · [기존 건물에 쓰는 예](../../docs/content/worldgen-and-features.mdx#도시를-조각으로-나눠-다른-월드로-옮기기)

2026-12-29 Windows 정식판과 Windows BDS 1.26.71.1. 명령을 허용한 별도 평지 오버월드마다 동명의 BP 하나, RP 없음, 실험 기능 끔, 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. 플레이어 한 명의 로컬과 접속자 없는 BDS 콘솔에서 실행했다. 콘솔에서는 첫 슬래시를 뺀다. **실험용 citysource는 해당 범위의 모든 블록을 교체한다.** 실제로 보존할 건물에는 [계산 모듈](city-plan.mjs)과 [전송 모듈](city-tiles.js)만 사용한다.

1. 위 준비 절차대로 `$out`에 키트를 만든다. 첫 월드 citysize에서 `/scriptevent aw:citysize all`을 보낸다. `[citysize]`의 bounds는 (-32,-64,-32)에서 시작한 12개 크기와 빈 구조물, 정·역순 캡처, `structure save … false memory true`의 결과다. 각 시도 뒤 ID를 조회해 크기를 읽고 지운다. 3×1×5의 서로 다른 네 귀퉁이 색을 회전별로 찾아 북서·북동·남서·남동 순으로 X/Z 오프셋을 기록한다. sizeDone에서 틱 영역이 0으로 돌아왔다.
2. 둘째 월드 citysource에서 `/scriptevent aw:city save`로 (-101,80,-151)~(99,83,149)를 만든다. 저장 모드는 World, 엔티티 제외다. `[cityrun]`의 cityDone에서 world 20과 pack 0을 확인하고 저장 후 완전히 닫는다. 닫은 월드 폴더 또는 `db/`가 루트에 있는 신뢰할 수 있는 백업을 입력으로 쓴다. `$source`는 이 경로다.
3. 저장소 루트에서 아래 명령으로 [추출기](city-export.py)를 실행한다. [amulet-leveldb 1.1.1](https://pypi.org/project/amulet-leveldb/1.1.1/)을 Python 3.14 가상환경에서 썼다. 임시 DB 사본을 열어 `structuretemplate_awcity:p열_행` 값을 다시 인코딩하지 않고 쓴다. 마지막 조각이 빠지면 폴더를 남기지 않는다. 기존 폴더가 있어도 멈춘다. 실험에서 원본 DB의 파일별 해시는 실행 전후 동일했다.

```powershell
py -3.14 -m venv "$out/city-py"
$python = "$out/city-py/Scripts/python.exe"
& $python -m pip install amulet-leveldb==1.1.1
& $python trials/addon-runtime/city-export.py $source "$out/citytarget/behavior_packs/citytarget" awcity 201 301
node trials/addon-runtime/world.mjs "$out/citytarget" $lab "$out/placed.mcworld"
```

4. 로컬에서 캡처한 월드를 압축해 꺼낸 파일은 BDS에, BDS에서 저장한 폴더에서 꺼낸 파일은 로컬에 넣었다. 두 팩의 20개 값은 바이트 단위로 일치했다. compare에 파일명·길이·크기·SHA-256을 남겼다. 합계 985,435바이트, 모두 리틀 엔디언 NBT이며 format_version 2, compression 0, 구조물 안에 block_indices가 있다. 예비 시험에서는 반대 입력 형태로도 일치했다.
5. 셋째 월드 citytarget에서 `/scriptevent aw:city place`를 실행한다. world 0, pack 20으로 시작하고 끝난다. 배치는 [StructureManager](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/structuremanager?view=minecraft-bedrock-stable)를 쓴다. 타일별 회전식과 독립적으로, 전체에서 블록 하나의 좌표를 (x,z), (300−z,x), (200−x,300−z), (z,200−x)로 바꿔 실제 블록을 읽는다.

| 시계 방향 회전 | 최소 X, Y, Z | 단일 상자 방향 | 로컬 / BDS 틱 수 |
| --- | --- | --- | --- |
| [0°](results/city-north.png) | −731, 80, −811 | 북 | 194 / 228 |
| [90°](results/city-east.png) | 817, 80, −587 | 동 | 183 / 223 |
| [180°](results/city-south.png) | 737, 80, 697 | 남 | 179 / 218 |
| [270°](results/city-west.png) | −1151, 80, 785 | 서 | 183 / 228 |

- 각 회전마다 20종 바닥 60,501칸의 불일치 0, 모서리 80개 일치, 상자 20개 첫 칸의 자수정 수량 1~20과 이름 일치. [회전 전 경계](results/city-corner.png)와 [90° 경계](results/city-corner-east.png)의 파란 청금석은 structure_void로 유지한 자리다. 바로 옆 청금석은 공기로 지워졌다. 전체 사진은 북쪽, 확대는 남쪽이 위다. 0°와 두 확대 사진은 같은 파일로 먼저 배치한 로컬 반복에서, 다른 사진은 마지막 반복에서 찍었다. 틱 수에는 매 칸 읽기와 대기가 포함된다.
- [TickingAreaManager](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/tickingareamanager?view=minecraft-bedrock-stable)의 제거와 재생성을 같은 틱에 붙인 예비 시험에서 로컬(sameTickLocal)은 완료했다. BDS(sameTick·heartbeat)는 6개까지 진행했다. heartbeat의 80~480틱에서 25청크를 쓰는 동안 일곱째 영역 (−37,−87)~(26,−24)의 양쪽 Z 끝 중 −24 쪽 두 모서리가 계속 로드되지 않았다. 예비 코드는 제거 직후 대기와 200틱 타임아웃이 없었고 heartbeat에서는 40틱마다 네 모서리를 읽었다. 원인은 분리하지 못했다. 최종 코드는 제거와 다음 생성을 다른 틱으로 나누고 각 로드에 200틱 제한을 뒀다. 정상 완료마다 사용 청크 수가 0으로 돌아왔다.
- 별도 BDS에서 맨 끝 파일 p3_4를 빼거나(missing), p0_0으로 대체해 크기를 바꿨다(wrong). 둘 다 해당 ID를 지목한 예제의 사전 검사에서 멈췄다. 구조물 파일 자체의 손상, 동일 이름을 쓰는 두 팩, 네트워크 접속, 거대한 실제 도시와 자연 생성은 시험하지 않았다.

## statepool

[자연 생성·직접 배치·화면 대조 396행](results/statepool.json) · [키트 생성](packs.mjs) · [호출과 집계](statepool.js) · [정수 변환 및 회전](../../native-notes/addon-runtime/statepool.md)

2026-12-29 Windows 정식판 1.26.71.1 로컬과 [Windows BDS](../../native-notes/addon-runtime/vault.md#bds) 1.26.71.1, 접속자 없는 BDS 콘솔. 별도 월드에 statepool BP 하나, RP 없음, 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0, 실험 기능 모두 끔. 블록 형식 1.20.80에서 정수 상태 aw:extra_count 0~3의 재질을 금·철·에메랄드·다이아몬드로 나눴다. 방향용 aw:compass에는 placement_direction 트레이트로 minecraft:cardinal_direction을 추가했다. 풀 블록에 식물 생존 조건은 붙이지 않았다.

```powershell
node trials/addon-runtime/packs.mjs $out
node trials/addon-runtime/world.mjs "$out/statepool" $lab "$out/statepool.mcworld" --terrain
```

- 위 준비 절차의 `$out`과 `$lab`을 쓴다. 새 오버월드 시드 122871. 플레이어는 `/scriptevent aw:statepool all`, BDS 콘솔은 슬래시 없이 실행한다. 기존 블록을 지우므로 폐기할 월드에서만 쓴다. `[statepool]`과 `poolDone`을 확인한다. `small`은 자연 생성을 생략한 1회 예비 점검용이다.
- natural은 스크립트로 피처를 놓기 전에 네 곳에서 8×8청크씩 읽었다. 피처 룰 형식 1.13.0, surface_pass, 청크마다 조건별 1회, Y=286. X/Z 오프셋은 생성 순번 i가 0~7이면 (2+i,6), 8~15이면 (i−6,10)이다. 각 조건의 64칸씩 네 묶음에 대해 상태별 수와 공기·다른 블록 수를 집계했다. 같은 시드의 두 환경에서 이 64행이 일치했다. 시드가 달라지면 개수도 달라질 수 있다.
- forced는 Y=230의 16×16 격자를 매번 공기로 지우고 `Dimension.placeFeature`로 조건마다 8회전 × 256칸에 놓았다. 64번마다 한 틱 이상 넘긴 뒤 블록을 읽는다. placed는 참 반환 개수, errors는 예외 횟수, values는 상태 0·1·2·3 개수다. faces의 각 행은 해당 숫자 상태의 북·동·남·서 개수다. 매회 반환과 실제 블록 개수가 맞았다. 자연 생성 네 곳을 확인한 뒤 실행한 직접 배치의 분포는 두 환경에서 달랐다.
- plain은 이름 하나에 가중치 1, fixed는 상태 2 단일 기술자다. equal·norot·current·facing·straight는 네 상태의 가중치를 모두 1로 뒀다. 회전은 plain, fixed, equal, heavy, current, facing만 켰다. current만 피처 형식 1.26.70, 나머지는 1.21.40이다. facing·straight만 방향 블록이다. 배치·생존 조건 검사는 모든 피처에서 참이다.

| 조건 | 순서대로 준 가중치 | 자연 생성 256칸 | 로컬 직접 배치 2,048칸 | BDS 직접 배치 2,048칸 |
| --- | --- | --- | --- | --- |
| equal | 1, 1, 1, 1 | 60/65/65/66 | 494/497/545/512 | 507/537/501/503 |
| heavy | 1, 1, 1, 9 | 19/26/24/187 | 181/166/163/1538 | 178/169/177/1524 |
| one | 0, 0, 0, 1 | 모두 3 | 모두 3 | 모두 3 |
| zero·quarter | 모두 0 또는 모두 0.25 | 모두 공기 | 모두 거짓, 공기 | 모두 거짓, 공기 |
| half | 0.5, 0.5, 1, 2 | 모두 2 | 모두 2 | 모두 2 |
| scaled | 1, 1, 2, 4 | 45/27/60/124 | 244/286/522/996 | 239/266/509/1034 |
| fraction | 1.5, 1.5, 1, 2 | 49/105/102/0 | 416/839/793/0 | 393/816/839/0 |
| double | 3, 3, 2, 4 | 63/68/38/87 | 525/548/290/685 | 518/507/330/693 |
| reverse | 2, 1, 0.5, 0.5 | 180/76/0/0 | 1343/705/0/0 | 1382/666/0/0 |

[plain·fixed](results/statepool-base.png) · [equal·heavy](../../static/img/design/addon-runtime/statepool-weight.png) · [half·fraction](results/statepool-decimal.png) · [scaled·double](results/statepool-integer.png)

screen은 로컬의 마지막 직접 배치(run 7)에서 각 쌍의 왼쪽과 오른쪽이다. 측정이 끝난 뒤 Y=229에 검은 바탕을 깔고 위에서 수직으로 보았다. 864×465 PNG의 X 시작은 13 또는 457, Y 시작은 35다. 각 축에서 `round((칸 번호 + 0.5) × 394 / 16)`을 더해 중심 11×11픽셀의 평균 RGB를 읽었다. R−B가 50 초과면 금, G−B와 G−R 모두 50 초과면 에메랄드, B−R이 50 초과면 다이아몬드, 남은 칸은 철로 집계했다. 8개 판의 상태별 개수가 해당 로그와 모두 일치했다. 이 기준은 이 화면에 한정한다.

## rockpatch

2026-12-29 KST. Windows 정식판 로컬 월드와 접속자 없는 Windows BDS 1.26.71.1에서 지면에 생기는 바위를 비교했다. 실험 기능 끔, 새 무한 오버월드, 행동 팩 한 개, 리소스 팩 없음. 엔진 하한 1.26.70, 피처 1.21.40, 룰 1.13.0. [피처와 룰 생성기](outcrop.mjs) · [측정 코드](rockpatch.js) · [2,075행](results/rockpatch.json) · [부착 조건 800행](results/rockbench.json) · [네이티브 판독](../../native-notes/addon-runtime/rockpatch.md)

```powershell
node trials/addon-runtime/world.mjs "$out\rockplain" $lab "$out\boulders.mcworld" --terrain
node trials/addon-runtime/world.mjs "$out\rockoffset" $lab "$out\measured.mcworld" --terrain
node trials/addon-runtime/world.mjs "$out\rockmap" $lab "$out\negative.mcworld" --terrain=-122871
node trials/addon-runtime/outcrop-log.mjs "$out\measured.log" local 122871
```

- 위 준비 단계의 `$lab`과 `$out`을 사용한다. 매 조건마다 독립된 새 월드를 만든다. `rockplain`에는 데이터 모듈만 있다. 모래 위 바위를 보려면 관전자로 `/tp @s -16325 79 -8185`를 실행하고 청크가 그려지기를 기다린다. 작은 파일 일곱 개를 다른 곳에 복사할 때에는 `rockplain/behavior_packs/rockplain` 안에 있는 `manifest.json`이 팩 루트에 오게 한다. 한 월드에 여러 조건을 동시에 넣으면 피처 ID가 충돌한다.
- 측정용 팩만 `@minecraft/server` 2.12.0을 쓴다. `/scriptevent aw:rockpatch all`을 1회 실행한다. 서버 콘솔에서는 앞의 슬래시를 뺀다. `small`은 첫 지역만 보는 예비 검사다. `rockDone` 뒤에 저장하고 종료한 콘텐츠 로그 또는 서버 출력을 `measured.log` 위치에 둔다. [판독기](outcrop-log.mjs)의 두 번째 인자는 `local` 또는 `bds`다. 시드는 닫은 월드의 `level.dat`에서 확인한 정수다. 준비가 끝난 열을 읽으며, 조사 스크립트가 피처를 직접 놓지 않는다.
- (16384,8192), (−16384,−8192), (8192,−16384), (−8192,16384)에서 각각 X와 Z가 증가하는 64×64열을 읽었다. 4×4청크가 한 구역이다. 로드 완료 후 한 틱을 더 넘기고 각 구역을 해제했다. 실행 전후 ticking area 청크 수는 0이었다. 각 조건의 `regions` 행에 실행 정보가 있다. `run`은 환경/시드/조건이다. 같은 256행은 `sameRows`로 한 번만 저장했다. 위치별로 같은 항목만 가리키며 지지 블록 개수는 각 실행에 따로 기록한다.

### 좌표와 시드

- `rockmap`은 공중에서 Y=280, 286, 292, 298부터 세 칸씩 읽는다. `masks`의 금·에메랄드·다이아몬드·철 순서로, 열당 한 자리 16진수의 하위 비트가 아래 칸이다. 금은 월드 좌표, 에메랄드는 두 축을 각 청크의 0~15로 환산한 값, 다이아몬드는 월드 X에 16을 더한 값, 철은 1회 고정이다. 시드 122871에서 로컬과 BDS의 네 배열이 일치했다.
- 철은 16,384열 전체에 있었다. `q.noise` 입력은 X와 Z를 10으로 나눈 값이다. 0.35를 빼고 6을 곱해 내림한 뒤 0~3 범위로 제한했다. 금은 0/1/2/3칸이 차례로 13,962/1,574/618/230열이다. 다이아몬드와 동쪽 16칸의 금을 비교할 수 있는 12,288쌍이 모두 같았다. 금끼리 16칸 옮겨 비교하면 동쪽 3,166쌍, 남쪽 3,180쌍이 달랐다. 에메랄드끼리는 두 방향 모두 차이가 없었다.
- BDS 시드 −122871에서도 `rockmap` 배열은 같았다. `rockbase`는 피처가 없는 측정 대조군이다. 두 시드에서 `getTopmostBlock`의 높이가 달랐던 곳은 16,112열이었다. 최상단에 조약돌이 나온 곳은 양쪽 모두 0열이었다. `rockoffset`에서 돌이 보인 열은 1,450개와 758개였다. `q.noise` 자체의 실수 비트, 모든 시드의 호환성, 생성 속도는 측정하지 않았다.
- `rockgrid`는 네 칸을 읽었다. 범위와 반복 횟수는 `[0,2]×3`, `[1,2]×2`, `[1,3]×2`, `[0,1]×2`다. 모든 열의 마스크가 각각 7, 3, 6, 3이라 `uniformMasks`로 요약했다. 두 번째는 0·1, 세 번째는 1·2가 찼다.
- 예비 실행에서 `scatter_feature`의 배치 필드를 바로 루트에 쓰면 이 형식에서 로드 오류가 났다. `distribution`에 넣었다. 또 철 위의 눈을 처음에 비정상 표식으로 처리했다. 최종본은 해당 표식만 비트로 세고 다른 블록은 `extra`에 별도로 기록한다. 시드 122871과 −122871의 `rockmap`에서 눈층은 각각 3,670개와 9,578개였다.

### 지면과 층수

`final_pass`에서 `q.heightmap(v.worldx, v.worldz)`를 썼다. 바닥돌과 윗돌 모두 공기만 교체하며 조약돌과 이끼 낀 조약돌을 가중치 3과 1로 놓는다. `height`는 최상단에서 아래로 연속된 두 돌의 개수, `moss`는 그중 이끼 낀 수, `support`는 바로 아래 블록의 집계다. 나무 아래에 가린 돌, 시도 자체가 없었던 곳과 배치에 실패한 곳은 이 판독만으로 구분할 수 없다.

| 시드 122871에서 바꾼 항목 | 1층 | 2층 | 3층 | 물 바로 위 | 이끼 낀 돌 |
| --- | ---: | ---: | ---: | ---: | ---: |
| rockraw, 지면 검사 없음 | 1272 | 504 | 158 | 236 | 716 |
| rockland, 매번 지면 검사 | 1450 | 0 | 0 | 0 | 377 |
| rockstack, 첫 돌만 검사하고 윗돌 [1,2] | 955 | 495 | 0 | 0 | 521 |
| rocksteps, 첫 돌만 검사하고 +1, +2를 따로 지정 | 955 | 360 | 135 | 0 | 562 |
| rockoffset, 첫 돌만 검사하고 [0,2]와 grid_offset 1 | 955 | 360 | 135 | 0 | 562 |

두 환경의 열별 높이와 이끼 낀 수가 일치했다. 지지 블록 분포까지 같지는 않았다. 예를 들어 `rockoffset`의 잔디 블록과 흙은 로컬 806/11, BDS 813/4였다. 바닥돌을 `aggregate_feature`의 첫 피처로 놓고 `first_failure`를 사용했다. 뒤쪽 항목이 실패했을 때 동작하거나 모든 장애물 위에서 층이 이어진다고 보장하지 않는다.

[지면 검사 생략](results/rockpatch-water.png) · [같은 수면에서 첫 돌 검사](results/rockpatch-filtered.png) · [모든 층 검사](results/rockpatch-single.png) · [오프셋 사용](../../static/img/design/addon-runtime/rockpatch-ridge.png) · [높이 두 개를 따로 지정](results/rockpatch-steps.png)

스크립트 없는 `rockplain`과 팩이 전혀 없는 `removed` BDS에서 `tickingarea add`로 해당 청크를 로드한 뒤 `testforblock`으로 각 19칸을 확인하고 영역을 제거했다. (−16325, −8185), (−16324, −8185), (−16323, −8183) 각각 Y=69의 모래 위 세 칸은 팩을 쓰면 조약돌, 없으면 공기였다. Y=73은 모두 공기다. (16440, 8194)에서 Y=62는 물, 그 위 세 칸은 모두 공기였다.

### 바닥 조건의 범위

[rockbench](rockbench.js)는 별도 시험 월드에서 `/scriptevent aw:rockbench all`로 실행한다. 실험장 X=0~63, Z=0~107, Y=228~231의 블록을 바꾸므로 폐기할 월드에서만 쓴다. 룰을 생략한 BDS 예비 실행에서는 `aw:foot_stone_a`가 레지스트리에 없었다. 최종본은 `iterations: 0`으로 연결한다.

- `direct`는 Y=230에서 `placeFeature`를 호출해 반환값과 금 블록 수를 센 결과다. 조건당 16회, 바닥 15종과 돌을 동쪽·북쪽·위에 둔 추가 배치 12종, 피처 7개, 형식 2개(a=1.21.40, b=1.26.70)로 환경별 6,048회다. 1,664회 성공했다. 두 환경의 378행이 일치했다. 아래에 장벽을 한 칸 더 둬 모래와 자갈이 떨어지지 않게 했다.
- `stone`은 이름만, `empty`는 빈 상태, `legacy`는 `stone_type: "stone"`, `deny`는 이름에 여섯 암석 제외를 추가했다. `diorite`와 `rock`은 섬록암과 조약돌 단독, `ground`는 바닥돌 목록이다. 돌 이름만 주면 일반 돌, 안산암, 화강암, 섬록암과 세 윤나는 변형이 통과했다. 빈 상태도 같았다. legacy와 deny는 일반 돌만 통과했다. 옆이나 위에 돌을 더해도 결과가 바뀌지 않았다.
- `terrain`은 `rockplain`의 `features/outcrop_stone.json`만 바꾼 BDS 대조군이다. `filter`에 따라 원래 목록, stone만 제거, 단일 이름, legacy, deny를 사용했다. 매번 새 월드에서 `tickingarea add -8192 0 16384 -8129 0 16447 awrock true`로 로드했다. 각 행의 X·Y·Z와 Y+1을 `testforblock`으로 확인한 뒤 영역을 지웠다. 시드 122871에서 legacy와 deny는 모두 섬록암 위를 비우고 일반 돌 위에 놓았다. **(−8140,100,16411)의 자갈 위에는 두 방법 모두 조약돌이 남았다.** 고정 시험대의 자갈에서는 0회였다. 판정 당시 바닥을 추적하지 않았으므로 원인은 미확정이다.

## pinlab

[타이틀 좌표 팩](title-pin.mjs) · [151개 관측](results/pinlab.json) · [네이티브](../../native-notes/addon-runtime/pinlab.md) · [8개 대조군](../../static/img/design/addon-runtime/pinlab-right.png) · [128×64 패널](results/pinlab-hud-right.png)

Windows 정식판 1.26.71.1, 평지 월드 두 개, 실험 기능 꺼짐. 위의 `packs.mjs`가 만드는 `pinlab`과 `xyhud`를 하나씩 별도 월드에 넣는다. 둘 다 리소스 팩만 사용하며 `min_engine_version`은 1.26.70이다. 두 팩을 동시에 켜지 않는다. 채팅에서 `/title @s times 0 240 0`을 적용하고 `command` 순서대로 `/title @s title XY:048008`처럼 보낸다. `clear`는 `/title @s clear`다. 출력의 `index`는 0부터 시작한다. 이전 제목을 지우고 설정을 바꾼다.

1. 클라이언트는 1920×1034다. `(gfx_guiscale_offset, gfx_ui_profile)`을 (0,0), (−1,0), (−2,0), (0,1)로 바꾸면 GUI는 각각 480×259, 640×345, 960×518, 480×259였다. 두 번째 프로필도 Windows다. 종료할 때 원래의 (0,0)으로 복구했다.
2. `tile`과 `image`는 보이는 UI 트리의 클라이언트 사각형 [왼쪽, 위, 너비, 높이]다. `position`은 이미지 좌상단과 바탕 좌상단의 차를 각 축의 바탕 크기로 나누고 논리 크기를 곱해 반올림한 값이다. 원래 클라이언트 좌표의 오차는 축마다 1픽셀 이내다. `png`가 있는 10행은 같은 입력의 1024×551 캡처다. 보이는 표식 51개의 중심색도 대조했다.
3. `pinlab` 20입력×4설정. 첫 줄은 상시 HUD, 타이틀 팩토리, 오른쪽 위 앵커, 고정 배열이다. 둘째 줄은 X 숫자와 원문을 각각 `#offset`에 넣기, 중앙 앵커, 기능 끄기다. 정상 범위 14입력과 `XY:072008`, `XY:-08024`, `XY:ABCD`를 대조했다. [범위 초과](results/pinlab-over.png)와 [지운 직후](results/pinlab-clear.png)의 상시 표식을 함께 본다. `NOTICE`는 일반 제목이다.
4. `xyhud` 16입력×4설정. 8×8 표식이 128×64 안에 남도록 `xyTitle(x,y)`는 유한한 좌표를 반올림해 [0,120]과 [0,56]에 제한한다. 리소스 팩에 스크립트가 들어가지 않는다. `XY:112016`, [`XY:008048`](results/pinlab-hud-left.png), [`HELLO`](results/pinlab-news.png)를 비교한다. 설정마다 13개 좌표와 지우기 2회, 일반 제목 1회를 기록했다.
5. 마지막 7행 `phase=lifetime`은 기본 설정에서의 별도 순서다. `commands`를 차례로 보내며 빈 배열은 추가 명령이 없다는 뜻이다. `sinceCommandReturnMs`는 마지막 채팅 호출과 약 420ms의 고정 대기를 마친 뒤부터 UI 조회를 요청하기 전까지의 경과 시간이다. 렌더 프레임이나 서버 틱 측정값이 아니다. 6틱 유지로 보낸 표식은 1,505ms와 7,854ms 관측에서 남아 있었고 명시적으로 지우자 사라졌다. `titleraw`로 보낸 (27,42)는 액션바를 쓴 뒤에도 남았고 일반 제목으로 교체하자 사라졌다. 마지막에 제목을 지우고 시간을 초기화했다.

## alphatest

Windows 정식판 1.26.71.1 로컬 평지 월드, 클래식 UI. 실험·멀티플레이·LAN 꺼짐. [부모 이미지와 입력 표시줄](alpha-chest.mjs) · [153개 관측](results/alphatest.json) · [코드 판독](../../native-notes/addon-runtime/alphatest.md).

1. `alphatest` 리소스 팩만 설치한다. 작은 상자를 시험판으로 덮는 구성이다. 실제 아이템을 넣지 말고 빈 시험 월드에서 `/setblock 0 63 0 stone`, `/tp @s 0.5 64 0.5 0 3`, `/setblock 0 65 3 chest` 후 정면 상자를 연다. 색이 있는 칸의 가운데를 왼쪽 클릭한다. 오른쪽 위 Switch는 비교 조건을 전환한다.
2. 기준 배율, −1, −2에서 각각 7번 상자를 새로 열었다. 1920×1034 클라이언트의 GUI는 480×259, 640×345, 960×518이었다. 매번 마스터와 8개 토글이 모두 꺼진 상태로 시작했다. 테스트 종료 후 배율을 복구했다. `point`는 마우스를 옮긴 클라이언트 픽셀, `board`는 UI 트리의 [왼쪽, 위, 너비, 높이]다. `preMs`와 `postMs`는 클릭 앞뒤에 추가한 대기값이다. `open`행에는 클릭이 없다.
3. `round: 0`은 17회 클릭한다. [처음](results/alphatest-off.png) → [전파한 투명 버튼 클릭](../../static/img/design/addon-runtime/alphatest-hit.png) → [보임을 끈 위치 클릭](results/alphatest-hide.png) → [나머지 6칸](results/alphatest-active.png) → [마스터 켜기](results/alphatest-on.png) → [안 보이는 camel 클릭](results/alphatest-invisible.png). visible과 pass를 누른 뒤 마스터를 끈다. [숨은 visible 다시 누르기](results/alphatest-retain.png) → [마스터 켜기](results/alphatest-restore.png) → visible을 끄고 마스터를 끈다.
4. `round: 1~3`은 각각 6회로, zero를 먼저 누르기, 포인터 이동 뒤 대기 늘리기, bound를 더 먼저 누르기를 비교했다. `round: 4~6`은 처음 세 클릭(pass, visible, zero)과 대기값을 그대로 반복했다. 작은 두 배율에서 첫 회차의 zero 클릭이 한 번씩 반영되지 않았다([배율 −1](results/alphatest-three.png), [배율 −2](results/alphatest-two.png)). 같은 순서를 반복한 9회에서는 모두 반응했다. 입력이 누락된 원인은 구별하지 못했다.

`keys`와 `outer`는 숨은 항목을 제외한 UI 트리의 자식 토글과 부모 이미지다. sibling은 배경과 토글이 형제다. `checked`는 각 토글의 `#toggle_state`로 보임을 바꾸는 별도 표시줄을 읽었다. `colors`의 세 문자는 차례대로 테두리, 버튼 가운데, 상태 표시줄이다. 파랑 B, 민트 M, 주황 Y, 어두운 바탕 -로 기록했다. 각 칸 가운데에서 왼쪽 24, 가운데, 아래 22.5 GUI 단위 지점을 1024×551 캡처로 환산했다. 총 153장 중 10장을 수록했다.

pass는 항상 전파, camel은 마스터가 켜진 동안만 `#propagateAlpha`로 전파하고 snake는 같은 조건에서 `#propagate_alpha`를 쓴다. bound는 숫자 `#alpha`에, visible은 부모의 `#visible`에 마스터 상태를 연결했다. alpha가 0이어도 버튼이 입력을 받는 사례와, 숨겨도 상태가 유지되는 사례를 구분한다. 바탕 자체가 사라지지 않는 다른 화면, 게임패드, 모바일은 확인하지 않았다.

## skystrip

Windows 정식판 1.26.71.1, 로컬 평지 월드, 실험·멀티플레이·LAN 끔, 클래식 UI. 각 월드에는 아래 RP 하나만 켰다. 클라이언트 1920×1034, GUI 배율 설정 0, −1, −2에서 각각 480×259, 640×345, 960×518. [그림 세 장](valley-textures.mjs)과 [상자 화면](valley-chest.mjs)을 생성한다. `skystrip`이 최종판이다. 서버, 포켓 UI와 모바일 터치는 확인하지 않았다.

[관측 1,382행](results/skystrip.json)의 `point`는 마우스 입력의 클라이언트 픽셀이고 `cell`은 화면 트리에 보이는 `pp_view_열_행`이다. 값이 null이면 중앙 그림만 남았다. `window`, `sky`, `far`, `near`는 실제 표시된 컨트롤의 왼쪽, 위, 너비, 높이(클라이언트 픽셀)다. `png`는 수록한 1024×551 화면 54장에만 있다. 49장에서 텍스처의 (93,45), (43,72), (66,132) 중심을 각 이미지 사각형에 투영해 달, 탑, 등불의 밝은 부분 147곳을 대조했다. 나머지는 표식 화면 두 장과 명령 결과 세 장이다.

1. 작은 상자를 열고 `skytrace`로 [왼쪽 위](results/skystrip-tracefirst.png)에서 시작해 각 행의 진행 방향을 바꿔 63개 중심을 지난다. 가장자리와 중앙 부근 34개 점을 더 찍고 [그림 밖](results/skystrip-traceexit.png)으로 이동한다. 98회 모두 `input_panel`의 중심은 포인터에서 가로 0, 세로 2 클라이언트 픽셀 이내였다. `follows_cursor`를 준 일반 이미지와 중앙 버튼 자식의 `#visible`을 읽은 별도 표식은 그대로였다.
2. `skyprops`에서 [왼쪽](results/skystrip-posleft.png)과 [오른쪽](results/skystrip-posright.png)을 포함해 12회 이동하고 세 지점에서 좌클릭을 누르고 뗐다. 18회 모두 추종 패널과 전역의 `#on_screen_position_x`·`#on_screen_position_y`, 전역의 `#mouse_x`·`#mouse_y`, `#cursor_x`·`#cursor_y`로 움직이려던 표식은 시작점에 남았다. `#known_x`·`#known_y`에 넣은 80과 48은 같은 식으로 가로 80, 세로 48 클라이언트 픽셀만큼 움직였다. 값이 없을 때와 0일 때를 구별할 수 없으며, 모든 화면에 일반화하지 않는다.
3. `skystrip`에서 `high`는 `valleyChest(false, 40, false)`, `low`는 `valleyChest(false, 2, false)`, `guard`는 `valleyChest()`로 생성했다. 앞의 두 가지를 재현하려면 `packs.mjs`에서 해당 이름의 호출만 바꾼다. 각 구성에서 세 배율로 1번의 98점을 반복했다. `guard`의 [왼쪽 위](results/skystrip-guardwest.png), [오른쪽 아래](results/skystrip-guardeast.png), [−1](results/skystrip-guardthree.png), [−2](results/skystrip-guardtwo.png), [밖](results/skystrip-guardout.png). 세 구성에서 중심 189회 중 각각 189, 188, 189회가 맞았다. `low` 배율 −2의 57번 (586,645)에서 (1,8) 대신 직전 (0,8)이 남았다. 이동 후 추가 대기 140 ms와 340 ms로 63점씩 [재시도](results/skystrip-retry.png)한 126회는 전부 맞았다. 원인은 미확정이다. `guard`의 81번(위에서 GUI 16)은 배율 0에서 (3,1), −1과 −2에서 (3,0)이었다. 좌표별 판정은 중심에서 비교한다.
4. 첫 칸에 사과 세 개, 마지막 칸에 레드스톤을 넣고 배율 0에서 사과를 집는다. 마우스를 (177,722)로 보내면 커서 아이콘의 레이어는 43이다. [전경 54](results/skystrip-tallpanel.png)에서는 사과가 가려지고 [옆으로 나오면](results/skystrip-tallside.png) 다시 보였다. [전경 16](../../static/img/design/addon-runtime/skystrip-lowpanel.png)에서는 그림 위에도 사과가 보였고 [둘째 칸에 넣었다](results/skystrip-lowafter.png). `low`와 `guard`에서 둘째 칸을 마우스로 가리킨 뒤 방향키 왼쪽 5회, 위 3회, 왼쪽 1회로 [첫 칸](results/skystrip-gpadedge.png)에 머무는지 확인했다. 오른쪽, A, 왼쪽, A, 오른쪽으로 [첫 칸에 옮겼다](results/skystrip-gpadright.png). 게임패드 입력은 Windows의 별도 시험 인스턴스에 보냈다.
5. **아이템이 떨어지는 대조군은 일회용 월드에서만 실행한다.** `low`에서 [그림 위](results/skystrip-noholdover.png)를 좌클릭하자 [바닥에 사과가 보였다](results/skystrip-noholdaway.png). 상자를 닫고 [아이템 엔티티](results/skystrip-floor.png)를 확인한 뒤 가까운 아이템을 회수해 [사과 3개](results/skystrip-reclaim.png)를 확인했다. 첫 시도 후 바닥을 넓히고 같은 동작을 반복해 캡처했다.
6. `guard`에서 버튼마다 두 가지 `pressed` 매핑을 주고 테두리 뒤에 같은 매핑의 `input_panel`을 추가했다. 사과를 집고 [같은 지점을 클릭한 뒤](results/skystrip-shieldaway.png) [옆 칸에 넣었다](results/skystrip-shieldaway2.png). 그림 안 두 번, 테두리 네 방향, 경계와 마지막 칸까지 총 여덟 번 첫째와 둘째 칸을 오갔다. `sweep-click`은 사과를 한 번 집어 63개 구역마다 좌우 클릭을 하고 [마지막 구역](results/skystrip-sweepend.png)을 거쳐 [둘째 칸](results/skystrip-sweepaway.png)에 놓았다. [핫바로 옮긴 뒤](results/skystrip-inventoryafter.png) `execute if entity @s[hasitem={item=apple,quantity=3}] unless entity @e[type=item] run title @s title ALL_3_SAFE`로 [수량과 바닥](results/skystrip-itemcheck.png)을 확인했다.
7. `drag`에서는 첫 칸에서 누르고 [그림에서 떼자](results/skystrip-dragrelease.png) 두 개는 첫 칸, [한 개는 커서](results/skystrip-dragafter.png)에 남았다. [합쳐서](results/skystrip-dragjoin.png) 세 개를 다시 집고 그림 안에서 왼쪽과 오른쪽으로 [각각 누른 채 이동](results/skystrip-dragart.png)한 뒤 [둘째 칸에 넣었다](results/skystrip-dragput.png). 프레임 바깥까지 클릭을 막아 주는 구성은 아니다.

[네이티브 입력 경로](../../native-notes/addon-runtime/skystrip.md) · [이전 상자 투명도 대조](#alphatest)

## present

Windows 정식판 1.26.71.1, 한국어, 1920×1034. 실험과 멀티플레이를 끈 독립적인 평지 월드 8개에서 각 BP와 RP 한 쌍만 사용했다. [원자료](results/present.json)에는 창 열기 94회, UI 조회 185회, 스크립트 상태 108개와 아이템 이동 요청의 동작 41개가 있다. 창 번호는 월드마다 다시 시작한다. 좌표는 클라이언트 픽셀의 왼쪽 위 x, y, 너비, 높이다. `content`는 그 창에서 처음 받은 InventoryContent의 슬롯 수와 비어 있지 않은 [인덱스, 수량]이다. `states`는 서버 스크립트의 생성 직후, 변경, 닫은 뒤 명시적 조회 기록이다. 중간 변화는 3틱 간격으로 표본을 얻었다.

### 스크립트 없는 예제로 시작하기

`giftdual` 월드에서 다음 명령을 한 줄씩 실행한다. 땅 높이를 y=63으로 맞추고 각 상자를 정면에서 우클릭한다. 첫째와 둘째에 넣은 물건을 확인하려면 화면을 닫고 다시 연다. [팩 생성](packs.mjs) · [화면 생성](present-ui.mjs)

```mcfunction
/summon aw:present_1 "Small Present" 0.5 64 3.5
/summon aw:present_3 "Big Present" 4.5 64 3.5
/summon aw:present_27 "Small Present" 8.5 64 3.5
/setblock 12 65 3 chest
```

- `giftbare`의 [이름 없는 창](results/present-bare1.png)에서는 `@e[type=aw:present_1,name="Small Present"]`가 [일치하지 않았다](results/present-barename.png). 여기에 `minecraft:nameable`을 넣은 `giftkit`에서는 [일치했다](results/present-kitname.png). 첫 대조군은 처음 생성할 때 팩 이름이 giftkit이었다. 재현용 생성기는 이 대조군의 식별자를 giftbare로 분리했다.
- `giftkit`은 클래식에서 [한 칸](results/present-kit1reopen.png)과 [세 칸](results/present-kit3reopen.png)이 맞지만 포켓의 [오른쪽은 27칸](results/present-prescan3.png)이었다. `pocket1/3/27/read`는 클래식 컨트롤만 찾았으므로 칸 수를 기록하지 않았다. `prescan`에서 새로 열고 `pocket_ui_container_item`을 좌우로 나누어 셌다.
- `giftdual`은 작은 상자 화면에서 받아 둔 제목과 용량을 포켓 패널에서도 비교한다. [클래식](results/present-dual3reopen.png)과 [포켓](../../static/img/design/addon-runtime/present-touch3.png)에서 GUI 배율 오프셋 0, −1, −2로 반복했다. 양쪽 모두 1칸과 3칸만 줄고, [이름이 같은 27칸](results/present-touch27.png)과 [일반 상자](results/present-touchchest.png)는 27칸이었다. 포켓 왼쪽에는 매번 36칸이 남았다. [이름 뒤에 Plus](results/present-touchsuffix.png)를 붙이거나 [작은 이름을 3칸에](results/present-touchswap.png) 쓰면 기본 27칸이다. 이름이 달라져도 줄여야 한다면 용량만 검사한다.
- 클래식에서 첫 상자에 다이아몬드 2개, 둘째에 당근 3개, 석탄 4개, 레드스톤 5개를 차례로 넣었다. 포켓에서 가운데 석탄을 마우스로 왼쪽 첫 칸에 [옮기고](results/present-touchoutafter.png) [다시 연 뒤](results/present-touchback.png) 돌려놨다. [마지막으로 열었을 때](results/present-touchfinal.png) 수신 목록은 다시 3, 4, 5였다. `touch`는 Windows 포켓 프로필을 가리킨다. 실제 터치 기기는 포함하지 않았다.

### 실제 용량, 제목과 빠른 이동을 따로 보기

다음 다섯 팩은 `@minecraft/server` 2.12.0을 쓴다. [계측 스크립트](present.js)는 각 경우에 플레이어 인벤토리를 비우고 앞서 만든 상자를 교체한다. **빈 인벤토리로 시작하는 일회용 시험 월드에서만 실행한다.** `/scriptevent aw:present 3 big ends`를 보내고 우클릭한다. 닫은 뒤 `/scriptevent aw:present read vars3`처럼 고유한 꼬리표를 붙인다. `ends`는 0번에 사과, 자리가 있으면 마지막에 금괴, 용량이 22보다 크면 21번에 에메랄드를 둔다. `empty`는 빈 상자다. 이름은 `Entity.nameTag`에 썼고 이 팩들에는 `nameable`이 없다.

| 팩 | 바꾼 조건 | 관측 |
| --- | --- | --- |
| giftbase | 기본 UI. 용량 1, 3, 5, 9, 10, 18, 22, 26, 27, 28, 54 | [1칸](results/present-base1.png)부터 [54칸](results/present-base54.png)까지 모두 작은 상자 27칸. 실제 범위를 벗어난 [두 번째](results/present-base1check.png)와 [네 번째](results/present-base3reject.png) 칸 클릭에서 그 칸으로 넣는 요청이 없었다. |
| giftvars | 같은 11개 용량에서 크기와 행 플래그를 표시. 제목을 식에 직접 넣어 부분 일치 검사 | [3칸](results/present-vars3.png)은 1행, [10칸](results/present-vars10.png)은 2행, [54칸](results/present-vars54.png)은 6행. 숫자와 올림한 행 수는 전부 맞았지만 제목 조건으로 줄어든 격자는 없었다. |
| giftalias | 부모에 복사한 제목으로 부분 일치 검사 | [3칸](results/present-alias3.png)은 맞았다. [Small Present Plus](results/present-aliassuffix.png)와 같은 이름의 27칸도 1칸으로 줄었다. |
| giftfit | 크기만 비교 | [이름이 다른 3칸](results/present-fitplain.png)과 [동명의 27칸](results/present-fitwide.png)도 실제 크기에 맞았다. |
| giftmatch | 복사한 이름이 같고 크기도 맞을 때만 적용 | [3칸](results/present-match3.png)과 [이름이 바뀐 3칸](results/present-matchswap.png)이 다르다. [동명의 27칸](results/present-matchwide.png)은 유지됐다. |

게임패드 Y로 핫바 인덱스 5의 다이아몬드 2개를 보내면 3칸 상자는 [비어 있던 1번](results/present-fit3y.png)을 채웠고, 다음 당근은 [플레이어 인벤토리 9번](results/present-fit3full.png)으로 갔다. `giftalias`에서 `27 small ends`로 열어 같은 동작을 하자 [한 칸만 보이는 상태](results/present-alias27y.png)에서도 요청은 28/5에서 7/1로 갔다. [다시 열었을 때](results/present-aliasreopen.png) 수신 목록과 서버의 1번에 다이아몬드 2개가 남았다. 요청의 숫자 쌍은 컨테이너 종류와 0부터 센 인덱스다. `shift`는 키를 누르고 마우스 입력을 보낸 기록으로, 커서로 집는 요청이 나와 빠른 이동의 근거에서 제외했다.

[네이티브 크기와 제목 변수, 그리드 읽기](../../native-notes/addon-runtime/present.md)

## folded

Windows 정식판 1.26.71.1, 한국어, 1920×1034. 실험과 멀티플레이를 끈 평지 월드 5개에서 BP와 RP 한 쌍씩 시험했다. [원자료](results/folded.json)는 창 열기 52회, UI 조회 158회, 서버 상태 59개, 이동 요청의 동작 13개와 스크린샷 80장을 담는다. `content`와 `states`의 형식은 [선물 상자](#present)와 같다. `actions[].rects`는 보이는 셀의 클라이언트 픽셀 좌표다. `visible`은 같은 배율과 같은 프로필로 펼친 27개 셀의 위치에 대응시킨 인덱스다. 접힌 상태에서는 포켓의 UI 조회에서 숨은 칸을 요청해도 다섯 칸만 반환돼 보이는 순서로 다시 번호를 매기지 않았다. 포켓에서 다섯 칸의 종이 수량과 22번 이동 요청도 확인했다.

### 스크립트 없는 예제

`giftstore`만 적용한 시험 월드에 `/summon aw:store_27 "Store Room" 0.5 64 3.5`로 소환한다. 발밑이 y=63인 평지에서 `/tp @s 0.5 64 0.5 0 14`로 바라보고 우클릭한다. 이름은 대소문자와 공백까지 맞춘다. [생성기](folded-chest.mjs)가 상자 화면용 `foldedChest`와 포켓용 `foldedPocket`을 만든다.

1. [접힌 상태](results/folded-storefirst.png)에서 핫바 인덱스 5의 다이아몬드 두 개를 보이는 첫 칸에 넣는다. 펼쳐서 핫바 6의 당근 세 개를 맨 앞에 넣는다. [전체 화면](results/folded-storefirstaway.png)에서 인덱스 0과 22가 채워진다.
2. [다시 열면](results/folded-storereopen.png) 다이아몬드만 보인다. [펼치면](results/folded-storereopensee.png) 당근도 남아 있다. 포켓의 [접힌 화면](results/folded-storepocket.png)과 [펼친 화면](results/folded-storepocketsee.png)에서도 확인한다. GUI 배율 오프셋 0, −1, −2에서 두 프로필을 대조한다.
3. [다른 이름](results/folded-storesuffix.png)과 [일반 상자](results/folded-storechest.png)에는 토글이 없다. 포켓에서 [일반 상자](results/folded-storepchest.png)를 열어도 오른쪽 27칸, 왼쪽 36칸이다. 이 방법은 **이름과 용량**을 검사하므로 두 값이 같은 다른 보관함에도 적용될 수 있다.

### 조건과 입력을 바꾼 대조군

나머지 네 팩은 `@minecraft/server` 2.12.0을 사용한다. [계측 스크립트](present.js)가 상자와 플레이어 소지품을 재설정하므로 **일회용 월드의 빈 플레이어로만** 실행한다. `/scriptevent aw:present 27 folded full`로 0~26번 칸에 종이 1~27개를 넣는다. `27 folded open`은 0~21번을 비운다. 매번 창을 닫고 `/scriptevent aw:present read foldstart`처럼 다른 꼬리표로 서버 상태를 읽는다.

| 팩 | 바꾼 곳 | 결과 |
| --- | --- | --- |
| giftfold | 클래식 격자 뒤에 토글 삽입 | [5칸](results/folded-foldstart.png)에서 [27칸](results/folded-foldstartshow.png)으로 전환되지만 첫 열기에 `fold_cell`이 `fold_switch`를 찾지 못했다는 UI 오류 1건. [포켓](results/folded-foldpocket.png)은 그대로 27칸 |
| giftboth | 클래식 격자 앞에 토글 삽입, 포켓은 헤더에 추가 | [클래식](../../static/img/design/addon-runtime/folded-bothclassic.png)과 [포켓](../../static/img/design/addon-runtime/folded-bothpocket.png) 모두 5→27→5→27, 다시 열면 5. 두 번째 월드에서 해당 오류 없음 |
| giftmissing | 셀의 `collection_details` 제거 | [0칸](results/folded-missing.png)과 [27칸](results/folded-missingswitch.png)으로 바뀌고 [다시 열면 0칸](results/folded-missingagain.png) |
| giftexpand | 기본값 `true` | [접은 뒤](results/folded-expandshut.png) 닫아도 [27칸으로 다시 열림](results/folded-expandagain.png) |

- `giftfold`에서 0번과 21번 자리를 누른 뒤 22번을 눌렀다. 처음 두 클릭은 슬롯 이동 요청이 없었고 [23개 묶음](results/folded-foldreopenaway.png)은 7/22에서 커서를 거쳐 28/0으로 갔다. 펼치고 21번의 [22개를 집어 접은 뒤](results/folded-foldmovehide.png) 빈 22번에 넣었다. [다시 연 결과](results/folded-foldmovedshow.png)와 마지막 스크립트 기록 모두 21번이 비고 22번에 22개였다.
- 같은 팩에서 마지막 다섯 칸만 채웠다. [핫바 5번에 포커스](results/folded-foldquickd3.png)를 두고 [게임패드 Y](results/folded-foldquicky.png)를 누른 요청은 28/5에서 7/0으로 향했다. [펼쳐 확인](results/folded-foldquicksee.png)한 뒤 다시 닫고 열었다. [0번 다이아몬드](results/folded-foldaftersee.png)는 수신 목록과 서버 기록에도 두 개였다.
- `giftboth`의 포켓 화면에서 0번과 21번 자리를 누르고 22번을 플레이어 쪽으로 [옮긴 뒤](results/folded-bothcarryout.png) 다시 열어 집었다. 펼치고 접은 뒤 [원래 칸에 놓고](results/folded-bothreturnaway.png) [재확인](results/folded-bothback.png)했다. 양방향 모두 7/22와 12/0 사이를 커서를 거쳐 이동했다. [배율 −1](results/folded-bothmed.png)과 [−2](results/folded-bothmin.png)에서도 수량 23~27만 보였다.
- 클래식에서 게임패드 방향키로 [토글에 포커스](results/folded-bothmixtarget.png)를 주고 [A로 펼친 뒤](results/folded-bothmixa.png) 약 1.8초 [그대로 뒀다](results/folded-bothmixidle.png). 클릭 없이 [마우스를 움직이자](results/folded-bothmixback.png) 5칸으로 돌아갔다. 반대로 [마우스로 펼치고 포인터만 옮긴 상태](results/folded-bothreverseaway.png)는 27칸이지만 [방향키를 누르면](results/folded-bothreversepad.png) 5칸이었다. `giftexpand`에서 [접고 포인터를 옮긴 뒤](results/folded-expandagainaway.png) [방향키를 눌렀을 때](results/folded-expandagainpad.png)는 27칸이었다. 입력을 바꿔도 상태가 유지된다고 가정하지 않는다.

[네이티브 인덱스와 기본 상태](../../native-notes/addon-runtime/folded.md) · [일반 토글 대조](#retain)

## framequery

Windows 정식판 로컬과 무인 BDS 1.26.71.1 각각에서 실험을 끄고 `framequery` BP와 RP만 넣었다. 엔티티 형식 1.21.90, 최소 엔진 1.26.70, `@minecraft/server` 2.12.0. 평지 시험 월드에서 `(2,65,3)`과 `(-5,65,-7)` 주위를 비운다. 화면 대조용으로만 `2 64 3`에 다이아몬드 블록, `3 64 3`에 철 블록을 놓았다. 크리에이티브 플레이어 또는 BDS 콘솔에서 `scriptevent aw:frame run`을 한 번 실행한다. 서버에서는 `aw_frame` ticking area를 만들었다가 해제한다. 생성한 마커는 각 장면 후 제거한다.

[스크립트](framequery.js)는 중력과 물리 충돌을 끈 마커의 생성 순서도 뒤집는다. [기록](results/framequery.json)은 두 실행에서 `done` 이전 187행이 모두 같아 합쳐 두었다. `shape`의 각 행은 이름, 기준점, 실제 AABB 중심, 반길이 순서다. 점은 `base` 상대 좌표다. 11장면마다 12개 변위와 소수·정수 위치 4개를 조회해 호스트별로 개체 포함 여부 1,644 + 548건을 대조했다. `first`는 원래 배열의 첫 개체, `hits`는 이 시험에서 만든 개체만 이름순으로 정렬한 값이다.

1. `positive`와 `negative`에서 `lowTouch`와 `highTouch`의 면 접촉을 `lowGap`과 `highGap`의 1/256칸 틈과 비교한다. `zero`와 `block0` 사이에 경계 포함 여부가 바뀐다.
2. `wide`의 몸이 넘어온 마커, `absent`의 빈 목적지, `double`의 중복을 [기준점 검사](find-marker.mjs)에 넣는다. `block0`과 `block1`의 `unique`가 각각 같은 결과를 내는지 본다.
3. 마지막 `door`에서 [변위만 바꾼 결과](../../static/img/design/addon-runtime/framequery-volume.png)와 [기준점 조건을 붙인 결과](results/framequery-anchor.png)를 대조한다. `windowsPng`는 로컬에서만 찍었다. 실제 문 파괴를 흉내 내는 팩은 아니며 `remove()`는 시험 정리에만 쓴다.

## thinfoot

Windows 정식판 1.26.71.1 로컬 서바이벌, 실험 꺼짐. `thinfoot` BP/RP만 활성화한다. `@minecraft/server` 2.12.0, 블록 형식과 최소 엔진 1.26.70. **새 평지에서만** 실행한다. `/scriptevent aw:feet setup`이 `-3 62 -4`에서 `3 67 39`까지 바닥과 공기로 덮고 Y=63에 판을 놓는다. 충돌 높이는 진행 방향으로 없음, 1, 3, 3.125, 3.2, 3.25, 4, 8, 0.125, 0.25, 0.3125px다. 충돌 없는 장식은 그림만 0.25px다.

1. `/scriptevent aw:feet drop`으로 각 판 위 Y=65.5에서 25틱씩 떨어지고 마지막 20틱은 3px 두 칸의 경계에 선다. `landed` 이후에 다음 순서로 넘어간다. `off`는 직전 칸에서 떠난 이벤트일 수 있으므로 `mat` 값을 확인한다.
2. [출발](results/thinfoot-start.png)은 `/scriptevent aw:feet walk`, 앞으로 8.50초 [직진](results/thinfoot-walk.png)한다. `/scriptevent aw:feet return`으로 카운터를 초기화하고 8.55초 [후진](../../static/img/design/addon-runtime/thinfoot-return.png)한다. 키를 누른 시간은 참고치다. 마지막 판까지 완주하고 멈춘다.
3. `/scriptevent aw:feet jump`의 [3px](results/thinfoot-jump1.png)에서 두 번 [점프](results/thinfoot-jump3.png)하고 `/scriptevent aw:feet flat`의 [충돌 없는 장식](results/thinfoot-flat1.png)에서 [반복](results/thinfoot-flat3.png)한다. `/scriptevent aw:feet end`로 끝낸다.

[측정기](thinfoot.js)는 매 틱 검사하고 [기록](results/thinfoot.json)에 결과가 바뀔 때와 이벤트가 발생할 때만 썼다. `one/thin/skip`은 단일 조회의 기본값/false/true, `all/thick`은 복수 조회의 false/true다. `entered`는 발밑 지지 블록 중 새로 밟은 판, `center`는 발 중심으로 새로 들어온 칸이다. 두 방식을 [같은 함수](new-steps.mjs)에 독립적으로 적용했다. 한 칸이 겹칠 때를 위한 중복 제거와 플레이어별 사용법은 [예제](../../src/examples/ThinFloor.mdx)에 있다.

## rolecmd

Windows 정식판 1.26.71.1에서 `rolecmd` BP만 사용하고 실험 기능을 껐다. 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. 새 시험 월드에서만 호출한다. 예제는 모든 플레이어가 본인의 직업 태그를 바꿀 수 있도록 한다. 기존 팩과 `job.*` 태그를 공유하지 않는다.

1. 명령을 허용하고 `/scriptevent aw:rolecheck start`로 직업 두 개와 유지할 태그 두 개를 넣는다. `/aw:class set @s mage`를 [실행](../../static/img/design/addon-runtime/rolecmd-mage.png)한다. 이후 채팅창에서 `/aw:job ranger`를 [두 번](results/rolecmd-ranger.png), `/aw:class set @a[tag=test.local] guard`를 [한 번](results/rolecmd-guard.png) 실행한다.
2. [기록](results/rolecmd.json)의 Windows `command` 행을 따라 유효하지 않은 값과 대상 없음을 비교한다. 각 입력 전에 `/scriptevent aw:rolecheck 이름`으로 구간과 현재 태그를 남긴다. `end`로 마지막 태그를 기록한다. 콜백을 호출한 입력은 `event`, 예약 후 개별 적용은 `applied`로 구분한다. `/aw:job @s mage`는 문법 오류로 콜백에 들어오지 않았다.
3. 전용 서버 1.26.71.1은 별도 `rolepair` BP, Beta APIs 켜짐, `@minecraft/server-gametest` 1.0.0-beta로 같은 [명령 등록](job-command.js)과 [교체 함수](roles.mjs)를 사용했다. 연결된 이용자가 없는 시험 월드에서 콘솔로 `scriptevent aw:rolepair run`을 실행한다. [진행 코드](rolepair.js)는 권한 값 0인 모의 플레이어 두 명을 만들고 각 명령 5틱 뒤 두 사람의 태그를 기록한 뒤 퇴장시킨다. `@a`가 있으므로 다른 플레이어가 있는 월드에서 실행하지 않는다.
4. `BDS-precheck`는 초기 시험 중 `badAction` 부분만 남겼다. `action !== 'set'` 검사를 넣기 전에는 `swap`이 두 명을 실제로 바꿨다. 현재 코드는 이를 거부한다. 정상 입력과 잘못된 입력 모두 `before`, `count`, `after`를 따로 본다. BDS의 `runCommand` 결과로 실제 일반 회원의 입력 권한을 판정하지 않는다.

## allyhit

`player.json`을 넣지 않은 두 행동 팩을 **서로 다른 새 평지**에서 실행했다. 모두 정식판 1.26.71.1, 최소 엔진 1.26.70, `@minecraft/server` 2.12.0이다. [공통 기록기](allyhit.js), [팀 조건](ally.mjs), [전체 기록](results/allyhit.json)에서 `before`는 값을 바꾸기 직전의 체력과 피해량, `cancel/output`은 수정 뒤의 설정, `hit`는 `entityHitEntity`, `after`는 `afterEvents.entityHurt`다. `armor/weapon`은 장비의 누적 소모량이다. `getEquipment`로 받은 스택을 변수에 보관한 채 내구도를 읽는다. 처음에 중간 스택을 보관하지 않은 연쇄 호출은 `Failed to get property 'damage'`로 중단되어 결과에서 제외했다.

1. Windows `allyhit`만 켜고 실험 꺼짐, 서바이벌, 자연 회복 꺼짐. `/scriptevent aw:ally allow`는 소를 스크립트 피해의 원인으로 넣는다. 처음 실행에서 반환값이 false여서 난이도를 보통·평화로움·보통으로 바꿔 반복했다. 평화로움에서는 이벤트가 없었고 보통에서는 4가 들어왔다. `run` 4~6은 보통에서 [allow](results/allyhit-allow.png), [cancel](../../static/img/design/addon-runtime/allyhit-cancel.png), [zero](results/allyhit-zero.png)다. 각 요청 후 13틱 동안 관측했다. `self`와 `ground`로 자신과 낙하 원인도 비교했다. 자신의 체력을 20으로 바꾸는 시험이므로 실제 플레이 월드에서 실행하지 않는다.
2. BDS `allypair`만 켜고 Beta APIs와 `@minecraft/server-gametest` 1.0.0-beta를 사용했다. 평화로움, 자연 회복 꺼짐, 일반 접속자 없음. 콘솔에서 `scriptevent aw:allypair run`을 쓴다. [진행 코드](allypair.js)가 원점 근처에 19×19 바닥과 빈 공간을 만든다. 모의 플레이어 둘이 2칸 거리에서 철검을 휘두르거나 6칸 거리에서 활을 26틱 당겨 놓는다. 첫 플레이어는 빨강, 두 번째는 상대·같은 팀·미지정으로 바꾼다. `zero` 계열에서는 팀과 무관하게 피해만 0으로 바꾼다.
3. `run` 1의 15조건을 `run` 2에서 반복하고 체력 10의 `survive`를 추가했다. 공통 조건 중 활을 제외한 121행이 일치했다. 화살 피해는 매번 달랐다. `lethalAlly`는 체력 3에서 같은 팀의 철검 공격을 취소한다. `cancelThenLive`, `zeroThenLive`, `liveTwice`는 검을 쓰지 않고 4씩 2틱 간격으로 두 번 요청했다. `zeroTwice`는 두 번 모두 0으로 바꾼 대조군이다. 반환값, 각 이벤트와 최종 체력을 따로 비교한다.

## weave

Windows 정식판 1.26.71.1에서 여섯 개의 새 로컬 평지 월드를 열었다. 실험 꺼짐, 안정 `@minecraft/server` 2.12.0, 최소 엔진 1.26.70, 플레이어 BP 형식 1.26.70, RP 형식 1.26.0이다. [정의 생성기](weave-layers.mjs)는 저장소의 `rider-link-kit`에서 탑승자 전용 속성과 연결을 걷어내고 A(`plumes`)와 B(`crest`)를 같은 원본에서 만든다. [기록](results/weave.json)의 `bp`는 공통 스크립트 `weave` 다음의 플레이어 팩, `rp`는 리소스 팩이다. 각 월드를 닫고 두 팩 배열을 매니페스트 UUID에 대조했다.

- `weaveab`와 `weaveba`는 두 배열을 함께 바꾼다. [A부터](results/weave-ab.png)와 [B부터](results/weave-ba.png)를 비교한다. `weavealt`는 B의 파일명을 `other.json`과 `other.entity.json`으로 바꿨지만 [A만 남았다](results/weave-alt.png).
- `weaveclient`와 `weavereverse`는 통합한 행동 정의 하나를 고정하고 RP만 바꿨다. 속성 두 개가 켜져도 [날개와 자세만](results/weave-client.png) 또는 [왕관만](results/weave-reverse.png) 나타났다.
- `weaveboth`는 통합한 두 정의를 쓴다. `/scriptevent aw:wearset none`의 마지막 인수를 [none](results/weave-none.png), [wing](results/weave-wing.png), [crown](results/weave-crown.png), [both](../../static/img/design/addon-runtime/weave-both.png)로 바꾼다. `start`는 초기값만 읽는다.

카메라 대조는 `/tp @s 0.5 -60 0.5 0 0` 뒤 `/camera @s set minecraft:free pos -0.8 -58.5 3.9 facing 0.5 -58.9 0.5`를 사용했다. [스크립트](weave.js)가 이벤트 6틱 뒤 속성을 읽었다. `visible`은 사진에서 판독한 외형이다. 마치면 `/camera @s clear`로 되돌린다.

[병합 CLI](merge-player.mjs)에 각 종류별 공통 원본과 두 수정본을 주면 새 경로에만 쓴다. `serverPlayer([])`와 `clientPlayer([])`를 원본으로 쓰고 `weaveab`의 대응 파일들을 넣어 [병합한 결과](player-merge.mjs)가 `weaveboth`에서 시험한 파일과 양쪽 모두 바이트 단위로 일치했다. `scripts.animate`와 `render_controllers`는 원본 뒤에 붙인 부분만 병합하며 같은 이름에 다른 값을 넣으면 중단한다. 외부 파일·UUID·동시 제어의 의미를 자동으로 해결하지 않는다.

## boxstore

Windows 정식판 로컬과 무인 BDS 1.26.71.1, 실험 꺼짐, 최소 엔진 1.26.70, `@minecraft/server` 2.12.0. 새 평지에 `boxstore` BP 하나만 쓴다. **시험용 월드 전용이다.** (-5,64,0)부터 (10,66,6) 부근의 블록을 교체하고 아이템을 복사한다. 서버는 콘솔에서 실행하며 시험 중 ticking area를 쓴다.

1. 플레이어는 `/tp @s 4.5 65 2 0 28` 후 `/scriptevent aw:archive run`, 콘솔은 슬래시 없이 이벤트만 실행한다. `done`까지 기다린다. 셜커를 깨서 얻은 드롭, 책, 곡괭이, 꾸러미의 원본과 `clone`을 비교한다. `destroy`와 `place` 목록은 정렬했다. 책의 두 배열에서 해당 형식이 아닌 위치는 JSON으로 쓰면 `null`이다.
2. 게임이나 BDS를 정상 종료하고 같은 월드를 새 프로세스에서 연다. 같은 위치로 이동한 뒤 `/scriptevent aw:archive read`. [실측](results/boxstore.json)에서 `session` 1·2의 `present`는 Memory, World 순이다. `disk`와 `again`은 별도 배치다. `brief`는 종류와 수량만 저장한 대조군이다. `Box`로 끝나는 행은 각각 위쪽 발사기로 다시 놓은 셜커다.
3. Windows 화면 대조는 `read`가 끝난 뒤 `/scriptevent aw:archive preview`를 한 번 실행하고 (4,65,4)의 통을 연다. 첫 줄이 World, 세 번째 줄이 brief다. [게임 재시작](results/boxstore-read.png) · [곡괭이](results/boxstore-pick.png) · [서명 책](results/boxstore-book.png) · [꾸러미](results/boxstore-bundle.png) · [채운 셜커](../../static/img/design/addon-runtime/boxstore-filled.png) · [빈 셜커](results/boxstore-empty.png).
4. 닫은 월드 사본은 [city와 같은 환경](#city)에서 `python trials/addon-runtime/boxstore-db.py <저장된월드경로>`로 검사한다. [보조 코드](boxstore-db.py)는 임시 사본에 한해 LevelDB를 연다. `db`는 키별 값의 길이와 문자열 출현 횟수다. 별도의 [정적 분석](../../native-notes/addon-runtime/boxstore.md)에서 저장 분기를 확인했다.

## journals

Windows 정식판 로컬과 무인 BDS 1.26.71.1, 새 평지, 실험 꺼짐, `journals` BP 하나, 최소 엔진 1.26.70, `@minecraft/server` 2.12.0. [독립 저장 예제](snapshots.mjs)와 [실행 스크립트](journals.js)를 사용한다. 이 팩이 쓰는 키 일부를 의도적으로 훼손하므로 새 시험 월드에서만 실행한다. 저장마다 `done`을 기다린다. 콘솔에서는 슬래시를 뺀다.

1. `/scriptevent aw:ledger run`. `one` 키의 값을 교체하고 삭제한 뒤 한글 키도 비교한다. 프로필 2,000개를 100개씩 쓰고 지운 뒤 한 번에 24,000바이트까지 담은 버전을 만든다. [첫 화면](results/journals-packed.png)의 107,780은 JSON만 센 값이다. 첫 조각 직후 쓰기를 중단한 B와 작은 대조군 5개를 준비한다.
2. 정상 종료하고 같은 월드를 새 프로세스에서 연다. `/scriptevent aw:ledger read`. [가운데 화면](../../static/img/design/addon-runtime/journals-read.png)의 차례는 정상, 조각 누락, 같은 길이 한 글자 교체, 헤더 파손, 양쪽 조각 누락이다. 작은 대조는 조각당 128바이트를 쓴다. `blocked 1`은 두 버전을 모두 읽을 수 없는 경우다. 큰 기록은 첫 버전에서 다시 시작해 변경 1건·삭제 1건·추가 1건을 저장한다.
3. 정상 종료 후 다시 열고 `/scriptevent aw:ledger verify`. [최종 화면](results/journals-verify.png)과 [로그](results/journals.json)의 `exact`로 전체 항목의 JSON 일치를 확인한다. `repaired` 총량에는 소형 대조군과 이전 기록도 포함된다. 문서의 단독·묶음 비교에는 이를 포함하지 않는다.

실제 비정상 종료나 다른 구현의 성능을 시험하지 않았다. [네이티브 집계 경로](../../native-notes/addon-runtime/journals.md)와 별개로 `node --test --test-name-pattern=journals scripts/addon-runtime.test.mjs`는 쓰기 중단, 같은 저장소 재사용 시 여분 조각 삭제, 세대 번호 오염과 양쪽 손상 시 보호를 검사한다.

## nozzle

Windows 정식판 로컬 1.26.71.1, 실험·멀티플레이 꺼짐, 최소 엔진 1.26.70, `@minecraft/server` 2.12.0, 파티클 형식 1.10.0. `nozzle` BP와 RP 한 쌍만 썼다. [생성기](nozzle-effects.mjs) · [스크립트](nozzle.js) · [실측 로그](results/nozzle.json) · [네이티브 판독](../../native-notes/addon-runtime/nozzle.md). 세 월드에서 순서대로 기본 조합, 속도 대조, 수량 격자를 시험했다. 뒤의 월드에는 앞선 파일을 유지하고 새 효과 ID를 추가했다.

준비 명령은 **새 평지 시험 월드에서만** 쓴다. 벽과 바닥을 교체한다. 정오로 고정한다.

```mcfunction
fill -24 -63 12 24 -36 12 black_concrete
fill -2 -55 -2 2 -55 2 smooth_stone
tp @s 0.5 -54 0.5 0 0
camera @s set minecraft:free pos 0.5 -52.5 0.5 rot 0 0
hud @s hide all
```

각 조건 직전 같은 `tp`로 돌아와 `/scriptevent aw:nozzle grid`처럼 한 번 실행한다. 이벤트가 실행되면 플레이어만 `/tp @s 0.5 -54 -1.5 0 0`으로 물려 카메라 안에 몸이 들어가지 않도록 한다. 끝나면 `/camera @s clear`와 `/hud @s reset all`을 쓴다. 장면 사이에는 18초 이상 둔다. 첫 월드에서 처음 찍은 화면은 카메라와 플레이어가 겹쳐 제외했다.

- `grid` 왼쪽부터 직접, emitter, emitter_bound, particle, particle_with_velocity. [스크립트](../../static/img/design/addon-runtime/nozzle-grid.png)와 [명령](results/nozzle-command.png)의 PNG가 일치했다. 명령 목록은 로그의 `command`가 `grid`인 행에 있다. X 정수에는 소수점까지 썼다. 각 열의 위쪽은 Manual 8, 아래쪽은 Instant 3이다.
- `caps` [처음](results/nozzle-five.png)에는 여덟 묶음 각 5개의 금색 부모가 있다. 2.5초에 만료되고 [그 뒤](../../static/img/design/addon-runtime/nozzle-limit.png) 윗줄에만 청록색 자식이 1·2·4·5개다. 어떤 위치가 남는지는 판단하지 않았다. [추가 대조](results/nozzle-shared.png)는 같은 ID, 상한 2로 부모 둘을 부른 윗줄과 직접 다섯 번 부른 아랫줄이다. `same effect` 명령을 순서대로 썼다.
- `flow` [부모](results/nozzle-parent.png)가 수명 1초, 위로 속도 1로 움직인다. [앞](results/nozzle-early.png)과 [뒤](../../static/img/design/addon-runtime/nozzle-late.png)의 중심 차이를 비교한다. 첫째·셋째·넷째 열은 X가 가까운 점들 중 위와 아래를 나눈다. 둘째 열은 아래쪽 자식이 위쪽을 따라잡기 전이므로 같은 방법으로 대응시켰다. `motion`은 초기 속도 0만 비교한 예비 실행이다.
- `999`, `1000`, `1001`, `1500`, `1999`, `2000`, `2001`, `2400`을 각 한 번씩 사용한다. 순서는 로그의 `trial: 3`을 따른다. 부모는 초당 400, 최대 동시 450, 수명 0.25초로 6초간 방출한다. 만료 때마다 같은 위치에 Manual 자식을 요청한다. [2,400 반복 중](results/nozzle-active.png)과 [반복 후](results/nozzle-retest.png), [수명 종료](results/nozzle-end.png)를 비교한다. 조작과 촬영에 걸린 시간은 기기에 따라 달라진다.

[색 영역 판독](particle-spots.py)은 OpenCV 5.1.0의 BGR 범위와 8방향 연결 영역 5픽셀 이상을 사용했다. 저장소 루트에서 `python trials/addon-runtime/particle-spots.py static/img/design/addon-runtime/nozzle-2400.png`처럼 실행한다. `XY`는 중심 x, y, 면적 순이다. `afterMs`는 호출을 보낸 도구가 돌아온 뒤 촬영 요청부터 응답까지의 대략적인 구간이다. 게임 시계와 일치하지 않으며 첫 월드에서는 명령 뒤 약 420ms를 더 기다린 후 기준 시각을 잡았다. 화면에 없는 점을 메모리에서 해제됐다고 판정하지 않는다.

## vapour

[효과와 애니메이션](trail-effects.mjs) · [측정 스크립트](vapour.js) · [기록](results/vapour.json) · [네이티브](../../native-notes/addon-runtime/vapour.md)

Windows 정식판 1.26.71.1, 로컬 평지, 실험 꺼짐, `@minecraft/server` 2.12.0. 별도 새 월드에 `vapourbad` 또는 `vapour`의 BP·RP 한 쌍만 적용한다. 두 시나리오는 팩 ID가 같으므로 함께 쓰지 않는다. 제보의 원본 파일은 확보하지 못해 동작 요소별로 새 팩을 작성했다. 월드 준비, 고정 카메라, 호출 전후 플레이어 위치 및 복구는 [nozzle](#nozzle)을 따른다. `/gamerule doweathercycle false`와 `/weather clear`로 날씨를 고정한다. `/scriptevent aw:trail direct 160`처럼 조건과 길이를 지정한다. 처리 중 다음 요청은 무시한다. 청록색 점과 작은 금색 점은 [색 영역 판독](particle-spots.py)으로 구분했다.

| 조건 | 애니메이션 | 부모 | 청록색 점 |
| --- | --- | --- | --- |
| control | 0.5초 반복 | 회색 액터만 | 없음 |
| finite | 0.5초 반복 | Instant 1개, 활성 0.25초 | Manual 8, 활성 0.25초 |
| omitted | finite와 동일 | 동일 | Manual 빈 객체. 의도적인 오류 |
| loop | 0.5초 반복 | Instant 1개, 0.5초 루프 | Manual 8, 활성 0.25초 |
| single | 한 번 | loop와 동일 | Manual 8, 활성 0.25초 |
| long | 한 번 | loop와 동일 | Manual 8, 활성 70초 |
| steady | 한 번 | 초당 2개, 상한 8, 활성 70초 | Manual 8, 활성 70초 |
| direct | 한 번 | 초당 2개, 상한 8, 활성 70초 | 처음부터 청록색이며 자식 없음 |

- 160틱 예비 시험의 첫 월드에서 `finite`, `omitted`, `single`, `loop`, `single`을 실행했다. `omitted`에서 발생한 콘텐츠 오류는 기록의 `diagnostic`에 있다. 동일한 시점에 [생략](results/vapour-omitted.png)과 [짧은 자식](../../static/img/design/addon-runtime/vapour-short.png)은 같은 화면이었다. `single`을 다시 실행하니 [초기](results/vapour-early.png)에 점이 나타나고 [2.61초 부근](results/vapour-gap.png)에 끊겼다. `afterMs`는 호출 응답 후 촬영 요청과 응답 사이의 범위다.
- 두 번째 월드에서는 오류가 나는 정의를 빼고 `long`, `steady`, `direct`를 160틱씩 확인했다. 이후 회차마다 5조건을 각각 1,200틱 실행했다. 앞쪽 회차의 `direct`에서 비가 보였다. `v3`에서는 자리 비움 안내도 떴다. 측정 중 스크린샷을 네 번씩 찍은 `v2`와 `v3`은 예비 기록으로 남겼다. [비가 온 화면](results/vapour-rain.png)과 [제거 뒤 화면](results/vapour-empty.png)을 포함했다. 다른 시험 서버가 실행된 시간도 이 예비 구간에만 겹친다.
- 비교 표의 `v4`와 `v5`는 날씨를 맑음으로 고정한 같은 월드와 프로세스에서 각각 정순과 역순으로 실행했다. 조건마다 시작 전에 카메라 입력과 점프로 자리 비움 안내를 해제했다. 비교 중에는 스크린샷을 찍지 않았다. 8개 액터가 X축을 따라 152틱 주기로 왕복한다. 스크립트는 종료 시 액터를 지우고 같은 종류의 잔여 수를 기록한다. 입자는 이 수에 포함되지 않는다.
- 새 조건마다 [sample-trail.ps1](sample-trail.ps1)을 게임 PID와 `-Seconds 120`으로 시작하고 약 20초 뒤 이벤트를 보낸다. `samples`의 각 행은 명령 응답 기준 경과 ms, 프로세스 전용 KiB, 작업 집합 KiB, 첫 표본 이후 누적 CPU ms다. `dispatchMs`는 응답 대기 시간이다. `PrivateMemorySize64`와 `WorkingSet64`는 프로세스 전체 값이다. 격리된 방출기의 메모리나 프레임 속도를 재지 않는다.
- [trail-summary.mjs](trail-summary.mjs)는 [-9, 0), [5, 14), [50, 59), [85, 94)초 구간의 중앙값을 사용한다. 시작 전 수치를 빼고 1,024로 나눠 MiB로 환산한 두 열은 전용 메모리와 작업 집합 순이다. 같은 프로세스가 계속 실행됐으므로 앞 실행의 캐시나 할당기 보유분이 남을 수 있다.

```sh
node --input-type=module -e "import {summarizeTrail} from './trials/addon-runtime/trail-summary.mjs'; import fs from 'node:fs'; for (const r of JSON.parse(fs.readFileSync('trials/addon-runtime/results/vapour.json'))) if (r.samples && r.measured) console.log(r.round, r.mode, summarizeTrail(r.samples))"
```

## relaydot

애니메이션 방출 키와 입자, 스크립트 맵 간 값 전달. Windows 정식판 1.26.71.1 로컬 평지 두 곳, 실험 끔, `@minecraft/server` 2.12.0. `relaydot`은 생성 시점과 제거 후의 오류를 의도적으로 재현한다. 먼저 `relayguard` 한 쌍만 적용한 새 월드에서 시험한다. 두 조건은 같은 UUID를 쓰므로 함께 설치하지 않는다.

1. [효과와 마커](relay-effects.mjs), [명령 처리](relaydot.js). 크리에이티브로 빈 공간에 떠서 +Z를 본다. 촬영은 `0.5 -54 0.5`, 자유 카메라 `0.5 -52.5 0.5 rot 0 0`, 검은 콘크리트 벽 z=12. `/scriptevent aw:signal start`로 두 마커를 만든 뒤 플레이어를 카메라 뒤로 옮긴다.
2. 3초 이상 기다려 여덟 줄을 확인한다. 같은 명령의 마지막 단어를 `swap`, `restore`, `clear` 순으로 바꾸고 각 단계 약 1.35초 이후에 기록한다. 90초 안에 끝낸다. `clear`는 마커만 지우며 잔상은 각자 만료된다. 다시 시작하기 전에 잔상이 사라져야 한다.
3. [결과](results/relaydot.json)에는 `props`와 `count`, 표시 색, 제거 전후 오류 수를 함께 남겼다. `live`·`update`는 오류 수의 부분합이다. 원본 대조는 별도 로컬 월드 `relaydot`에서 한다. 로그가 반복되므로 확인 뒤 월드를 나간다. 오류 건수는 시간당 발생률이 아니다.

`python trials/addon-runtime/relay-read.py <PNG 경로들>`로 1120×603 화면의 두 열을 재판독한다(opencv-python). `pairs`의 원소는 위부터 직접 변수, 키의 변수 복사, 키의 속성 복사, 색 식, 방출기 생성, 방출기 갱신, 상수, 맵이다. 왼쪽부터 G=금색(0), C=청록색(1), P=분홍색(-1). `sliderDx`는 흰색 슬라이더 머리의 열 중심 대비 픽셀 편차다. [시작](../../static/img/design/addon-runtime/relaydot-start.png) · [반전](../../static/img/design/addon-runtime/relaydot-swap.png) · [복원](results/relaydot-restore.png) · [제거](../../static/img/design/addon-runtime/relaydot-clear.png). 오류 대조는 `results/relaydot-raw-*.png`. [정적 판독](../../native-notes/addon-runtime/relaydot.md).

## arcgate

두 고리와 입체 문양을 만드는 독립 예제. 원본 편집 파일은 사용하지 않았다. Windows 정식판 1.26.71.1 로컬 평지, 실험 끔, 입자 형식 1.10.0. [효과](gate-effects.mjs) · [스크립트](arcgate.js) · [전체 좌표·촬영 구간](results/arcgate.json) · [정적 판독](../../native-notes/addon-runtime/arcgate.md).

- `arcpack`은 리소스 팩 전용이다. `arcgate`는 `@minecraft/server` 2.12.0을 포함한 대조군으로 compact와 그 전용 자식 셋이 빠진다. 둘은 UUID가 같으므로 따로 설치한다.
- 빈 공간에서 `/particle aw:gate_flat 0.5 -52.5 7.5`로 시작한다. 마지막 이름을 `deep`, `halo`, `ornament`, `compact`, `motion`, `local`로 바꾼다. flat, deep, motion, local은 13초, 나머지는 18초 동안 유지되므로 이전 것이 사라진 뒤 실행한다. 중심에서 거리 7, 뒤쪽과 왼쪽에 검은 콘크리트 벽을 뒀다. `/camera @s set minecraft:free pos` 다음에 결과의 `cameras` 값을 붙인다. 완료 후 `/camera @s clear`.
- 스크립트 월드의 대조는 플레이어 위치 `0.5 -54 0.5`에서 `/scriptevent aw:gate deep`처럼 실행한다. 첫 flat 호출은 명령 응답 형식을 확인하다 화면을 놓쳐 예비로 기록했다. 만료 후 다시 실행했다. RP 전용 월드는 저장한 팩 목록과 화면으로 판정했다. 별도 콘텐츠 로그가 없어 무오류 여부는 판정하지 않았다.
- `python trials/addon-runtime/particle-spots.py <PNG 경로들>`로 원본 1100×592 화면을 읽는다. `aquaXY`와 `goldXY`는 색 영역의 무게중심 x, y와 픽셀 수다. `ms`는 명령 제출에 대한 응답 뒤 캡처를 요청하고 수신한 시점의 범위다. RP 전용 이동 대조는 명령 호출 직전을 기준으로 한다. 틱이나 말단 지연을 뺀 입자 나이는 아니다. 스크립트의 motion은 첫 촬영 요청이 6.8초까지 늦었고 일부 빈 화면이 있었다. 해당 시계열은 `comparable: false`로 남기고 정시 촬영 쌍에서 제외했다.
- [평면 측면](../../static/img/design/addon-runtime/arcgate-flat-side.png) · [입체 측면](../../static/img/design/addon-runtime/arcgate-deep-side.png) · [고리 측면](../../static/img/design/addon-runtime/arcgate-halo-side.png) · [간소형](../../static/img/design/addon-runtime/arcgate-compact-front.png) · [장식형](../../static/img/design/addon-runtime/arcgate-ornament-angle.png). 나머지는 `results/arcgate-*.png`. 각 문양의 요청 수는 생성 이벤트의 자식까지 합산했다. 색 영역과 호출 수를 혼동하지 않는다.

## ochre

평원 대체, 행동 파일의 버전 판독, 클라이언트 색을 분리한다. Windows 로컬 및 Windows BDS 1.26.71.1, 새 일반 지형 `--terrain`, 시드 122871, 실험 끔. BDS는 빈 허용 목록, LAN 표시 끔, 콘솔에서 명령만 실행했다. [정의](ochre-files.mjs) · [조사 스크립트](ochre.js) · [격자 판독](biome-grid.mjs) · [수치](results/ochre.json) · [네이티브](../../native-notes/addon-runtime/ochre.md).

### 새 월드

`ochrepack`은 계측이 없는 BP·RP 쌍이다. 크리에이티브에서 `/tp @s -352 75 -352 0 0` 후 `/locate biome aw:ochre_meadow`로 [좌표를 확인](../../static/img/design/addon-runtime/ochre-locate.png)했다. 예상한 대로 [주황색 지표](results/ochre-pack-view.png)가 보였다. 다음 여덟 조건은 별도 월드마다 `@minecraft/server` 2.12.0 조사 팩을 넣었다. 같은 UUID의 버전을 겹쳐 설치하지 않는다.

| 생성 폴더 | 차이 | 화면 |
| --- | --- | --- |
| `ochrebase` | 조사 팩만 | [지표](../../static/img/design/addon-runtime/ochrebase-view.png) · [하늘](results/ochrebase-sky.png) · [강](results/ochrebase-river.png) |
| `ochre` | BP 1.26.30, RP 1.21.120, amount 1 | [지표](../../static/img/design/addon-runtime/ochre-view.png) · [하늘](../../static/img/design/addon-runtime/ochre-sky.png) · [강](results/ochre-river.png) |
| `ochrehalf` | amount 0.5 | [지표](../../static/img/design/addon-runtime/ochrehalf-view.png) · [하늘](results/ochrehalf-sky.png) |
| `ochrebp` | RP 제거 | [지표](results/ochrebp-view.png) · [하늘](../../static/img/design/addon-runtime/ochrebp-sky.png) · [강](results/ochrebp-river.png) |
| `ochreres` | BP 바이옴 제거 | [하늘](results/ochreres-sky.png) |
| `ochrereg` | 대체 컴포넌트 제거 | [화면](results/ochrereg-view.png) |
| `ochreold` | BP 형식 1.21.110 | [화면](results/ochreold-view.png) |
| `ochreearly` | BP 형식 1.21.100, 의도한 판독 오류 | [화면](results/ochreearly-view.png) |

1. `/scriptevent aw:ochre run`으로 등록 목록과 512곳을 조사한다. BDS 콘솔에서는 맨 앞 슬래시를 뺀다. `BiomeTypes.get`과 `getAll`은 등록 여부, `getBiome`은 Y=74와 최상단 위치의 실제 ID다. `getTopmostBlock`의 Y와 블록, 바로 아래 블록도 읽는다. 표면에 보이는 물이나 식물 색과 구분한다. 임시 틱 영역의 청크 수는 조사 전후 모두 0이었다.
2. (-384,-384)와 (-768,0)에서 각각 64×64블록을 4칸 간격으로 읽는다. `survey`별 행에 `[고정 높이 ID, 최상단 ID, 높이, 최상단 블록, 아래 블록]`을 저장했다. ID와 블록은 구역별 사전의 인덱스다. 예를 들어 `decodeMeadow(rows.filter(r => r.survey === 'Windows-ochre')).get('-748,56')`로 한 곳을 읽는다. `run`은 조건별 집계, `saved`는 기존 월드 집계다.
3. 측정 뒤 플레이어를 해당 구역으로 옮기고 정오·맑음으로 고정한다. `/camera @s set minecraft:free pos` 뒤에 결과 파일의 `cameras` 항목을 붙인다. `python trials/addon-runtime/ochre-sky.py <하늘 PNG 경로들>`로 980픽셀 폭 화면의 x=32~131, y=40~79 영역에서 RGB 중앙값을 읽는다(opencv-python). 소스의 색 코드 자체나 생물군계 물색의 독립 검증은 아니다.

### 저장된 청크

- `ochreseed`는 **새 폐기용 월드 전용**이다. `/scriptevent aw:ochrestamp place`로 첫 구역에만 청크 16곳에 각각 [에메랄드 블록](results/ochre-before-mark.png)을 하나씩 놓는다. [코드](ochre-mark.js)는 4칸 표본 사이의 공기 위치 Y=180만 쓴다. 이 장면에 보이는 표식은 카메라 시야에 제한되므로 개수는 읽기 로그로 판정한다. 다른 구역에 가지 말고 저장·종료한다.
- 종료한 월드의 복사본에 `ochreinspect`를 적용한다. Windows에서는 `world.mjs`의 `--copy-db`로 닫힌 실험 월드에서 생성했다. 별도 BDS에서는 닫힌 서버의 level.dat과 db를 새 폴더로 복사하고 팩 및 두 월드 팩 목록을 교체했다. `/scriptevent aw:ochrestamp read` 뒤 `/scriptevent aw:ochre run`을 실행한다. [상공](../../static/img/design/addon-runtime/ochre-after-mark.png) · [지표](results/ochre-after-view.png) · [하늘](results/ochre-after-sky.png) · [다른 구역](results/ochre-after-river.png).
- 두 플랫폼 모두 표식 16개가 남았고 첫 구역의 새 ID는 0, 다른 구역은 206이었다. 별도 대조로 조사만 한 BDS 복사본은 417곳, 조사·촬영한 Windows 월드를 BDS에 복제한 경우는 385곳이 새 ID였다. 이 두 회차에는 청크별 저장 확인 표식이 없다. 방문이나 일시 로딩만으로 영구 저장 여부를 판정하지 않는다.

## glance

Windows 정식판 1.26.71.1 로컬, 실험 기능 끔, 치트 켬, `@minecraft/server` 2.12.0. 같은 월드에 변형을 겹치지 않는다. [팩 정의](owl-files.mjs) · [소환 스크립트](glance.js) · [수치와 오류 개수](results/glance.json) · [지연 분기](../../native-notes/addon-runtime/glance.md)

### 예제 실행

- `glancecycle` BP와 RP의 한 쌍을 선택한다. 평평하고 빈 곳에서 `/scriptevent aw:owl start`로 3마리를 소환하고 남쪽(+Z)을 본다. 왼쪽은 한 번 뽑은 대기, 가운데는 1.4초, 오른쪽은 대기 상태에 다시 들어갈 때마다 0.6~3.2초를 뽑는다. 같은 세션에서 `start`를 다시 실행하면 이전 셋을 교체하고 `stop`으로 제거한다. 시험용 액터 참조는 재접속을 넘어 저장하지 않는다.
- 재측정할 때에는 새 시험용 평지에 `/fill -24 -63 12 24 -36 12 black_concrete`, `/fill -2 -55 -2 2 -55 2 smooth_stone`으로 배경과 발판을 만든다. `/tp @s 0.5 -54 0.5 0 0`, `/camera @s set minecraft:free pos 0.5 -52.5 0.5 rot 0 0`, `/hud @s hide all` 뒤 소환하고 `/tp @s 0.5 -54 -1.5 0 0`으로 물러난다. 끝나면 `/camera @s clear`와 `/hud @s reset`으로 되돌린다.
- 1.4초 동안 머리만 0°, 65°, 65°, 0°로 움직이는 키를 0, 0.25, 1.05, 1.4초에 두었다. 몸통은 1초 주기로 상하로 움직이며 날개를 흔든다. `glance`는 오른쪽 대기 상태의 첫 전환 시 정의되지 않은 `variable.pause` 오류를 소환마다 하나씩 남기는 대조군이다. `glanceclean`은 이 개체의 `scripts.initialize`만 추가했다. `glancefixed`의 세 동작은 모두 루프이고 지연은 생략, 1.4초, 0.45초다.

### 촬영과 판독

[부리와 가슴](owl-read.py)은 620×334 PNG에서 주황색과 청록색의 픽셀 중심을 읽는다. 촬영 시작은 소환 명령 뒤 카메라에서 플레이어를 옮긴 직후다. [집계](owl-turns.mjs)의 입력은 `[요청 ms, 응답 ms, 왼쪽, 가운데, 오른쪽]`이며 각 열은 `[부리 X, 가슴 Y]`다. 초기 회전 보간 1.6초를 빼고, 기준 X(150.5, 309.5, 468.5)보다 9픽셀 넘게 왼쪽이면 고개를 돌린 표본으로 셌다. 연속한 양성 표본이 2장 이상이고 요청 간격이 각각 520ms 이하일 때 한 구간이다. 시작은 첫 양성 요청 시각이다. 스크린샷별 좌표와 구간 집계를 보존하고 원본 화면은 아래에 일부를 골라 남겼다.

| 회차 | 구성 | 촬영 전체 / 분석 | 고개를 돌린 화면 수(왼쪽·가운데·오른쪽) | 연속 구간 | 최대 요청 간격 |
| --- | --- | ---: | --- | --- | ---: |
| A | glance | 193 / 186 | 1·2·71 | 0·0·14 | 1,125ms |
| B | 다시 소환 | 190 / 183 | 1·2·71 | 0·0·15 | 4,937ms |
| D | glancefixed | 132 / 126 | 108·1·3 | 19·0·0 | 2,528ms |
| E | glanceclean | 165 / 158 | 1·1·53 | 0·0·11 | 416ms |
| F | glancecycle | 206 / 199 | 99·89·67 | 21·19·14 | 467ms |
| G | 다시 소환 | 172 / 165 | 50·74·65 | 11·15·13 | 3,812ms |

C는 지연 대조군의 예비 측정으로 한 요청에 10.169초가 걸려 표에서 뺐다. E에서 오른쪽의 관측 시작 간격은 2,472~4,511ms, F에서 왼쪽은 2,192~2,565ms, 오른쪽은 2,283~4,510ms였다. F와 G의 세 열 모두 고개를 돌린 화면과 나머지 화면 각각에서 가슴 Y 범위가 약 177~188이었다. 화면 간격과 부리 판정 때문에 한 동작이 나뉘거나 누락될 수 있다. 표에 있는 구간 수는 전체 재생 횟수나 난수 분포 추정치로 쓰지 않는다.

[D027 · 7059–7315](results/glance-nodefer.png) · [E012 · 3118–3357](results/glance-entry.png) · [E016 · 4108–4350](results/glance-return.png) · [F114 · 28651–29060](results/glance-neutral.png) · [F079 · 19743–19980](results/glance-left.png) · [F029 · 7268–7502](results/glance-middle.png) · [F017 · 4273–4499](results/glance-three.png) · [G042 · 11281–11499](results/glance-respawn.png) · [F047 · 11762–11998](../../static/img/design/addon-runtime/glance-right.png)

### 반복 지연식 계수

`glancemeter`는 `start_delay` 2.4초를 두고 지연식이 반환할 값을 각각 0, 0.45, 0.6~3.2초로 정했다. 위에서 아래로 지연식 실행 수, 0.25초 타임라인 통과 수, 지연식에서 읽은 `q.anim_time`, 반환 지연이다. 아래 두 줄은 100을 곱해 반올림했다. 모두 하위 네 자리이며 `pre_animation`에서 표시할 숫자를 계산한다. [판독기](owl-digits.py)에 1200×646 PNG를 넘긴다.

| 회차 | 요청–응답(ms) 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | [3005–3290](results/glance-owm3.png) | [5017–5495](results/glance-owm5.png) | [7011–7430](results/glance-owm7.png) | [10016–10290](results/glance-owm10.png) | [15005–43403](results/glance-owm15.png) | [43409–73658](results/glance-owm20.png) | [73665–103656](results/glance-owm26.png) | [103662–133693](results/glance-owm32.png) |
| B | [3013–3273](results/glance-owb3.png) | [5002–5260](results/glance-owb5.png) | [7008–7251](results/glance-owb7.png) | [10007–10280](results/glance-owb10.png) | [15015–15258](results/glance-owb15.png) | [20015–20364](results/glance-owb20.png) | [26014–27267](results/glance-owb26.png) | [32014–32259](../../static/img/design/addon-runtime/glance-owb32.png) |

소환 명령 반환부터 잰 벽시계 시간이다. A 후반부는 응답이 크게 지연돼 화면 안의 카운터끼리만 비교한다. B의 네 번째 화면은 375/6, 14/1, 4/1이며 마지막은 1693/21, 61/2, 18/1이다. 오른쪽의 반환 지연은 두 번째 화면의 2.29초에서 네 번째 2.92초로 바뀌었고 두 경우 모두 타임라인은 1이다. 계수식을 제거한 D와 함께 해석한다.

## clockface

Windows 정식판 1.26.71.1 로컬과 같은 버전의 Windows BDS, 실험 기능 끔, 치트 켬, `@minecraft/server` 2.12.0. 클라이언트 한 대와 동일 계정으로 순서대로 접속했다. 각 팩은 별도 평지에서 측정했다. [원시 수치와 타임라인](results/clockface.json) · [정적 판독](../../native-notes/addon-runtime/clockface.md)

### 시간을 비교하는 표시판

1. `clockface`에서 [표시판](clock-files.mjs)과 [스크립트](clockface.js)를 사용한다. [glance](#glance)의 배경·발판·맑은 낮·카메라 조건을 쓴다. `/tp @s 0.5 -54 0.5 0 0`으로 자리를 잡고 `/scriptevent aw:clock add`를 약 6초 간격으로 두 번 실행한다. `/execute as @e[type=aw:clock_board] at @s run tp @s ~ ~ ~ 180 0`으로 정면을 맞춘 뒤 `/tp @s 0.5 -54 -1.5 0 0`으로 물러난다. BDS에서는 접속자 1명을 대상으로 콘솔에서 플레이어 명령을 `execute as @a at @s run` 뒤에 보냈다. 인증과 허용 목록이 켜진 로컬 전용 서버를 사용했다.
2. `/scriptevent aw:clock read`로 `aw:value`와 `aw:latch`를 같은 틱에 쓰고 4틱 뒤 속성을 읽었다. RP는 첫 프레임 또는 latch 변경 시 `q.time_stamp`, `round(q.life_time × 20)`, `round(q.time_of_day × 24000)`, 받은 정수(전송 틱)를 위에서 아래로 고정한다. 각 줄은 하위 다섯 자리다. 이 실험에서 전송 틱은 100,000 미만이다. [7세그먼트 판독](clock-read.py)은 opencv-python으로 1200×646 원본의 각 위치를 읽는다.
3. A에서 낮밤 진행을 끄고 정오를 두 번 읽은 뒤 `/time set midnight`, `/time add 2400`, 낮밤 진행 켜기·끄기를 비교했다. 게임을 재시작하고 B, 같은 프로세스에서 월드를 다시 열고 C를 쟀다. C3 뒤 카메라를 풀고 X=1024.5로 이동해 약 13초 이상 기다린 뒤 돌아왔다. D에서는 BDS에 접속하고 두 개체를 새로 소환했다. D3 직전 자정으로, D4 직전 정오로 바꿨다. 서버를 유지한 채 두 번 더 접속했다. 각 환경의 마지막에는 `/scriptevent aw:clock clear`를 실행해 남은 표시판이 0인지 확인했다.

| 회차 | 환경 | 화면 | 전송 틱 − 클라이언트 표시 |
| --- | --- | --- | ---: |
| A | 로컬 첫 진입 | [a1](results/clock-a1.png) · [a2](results/clock-a2.png) · [a3](results/clock-a3.png) · [a4](results/clock-a4.png) · [a5](results/clock-a5.png) · [a6](results/clock-a6.png) | 26,933 |
| B | 프로세스 재시작 | [b0](results/clock-b0.png) · [b1](results/clock-b1.png) · [b2](results/clock-b2.png) · [b3](results/clock-b3.png) · [b4](results/clock-b4.png) | 28,424 |
| C | 같은 프로세스의 월드 재진입 | [c0](results/clock-c0.png) · [c1](results/clock-c1.png) · [c2](results/clock-c2.png) · [c3](results/clock-c3.png) · [c4back](results/clock-c4back.png) · [c5](results/clock-c5.png) · [c6](results/clock-c6.png) | 30,039 |
| D | BDS 첫 접속 | [d1](results/clock-d1.png) · [d2](results/clock-d2.png) · [d3](results/clock-d3.png) · [d4](results/clock-d4.png) · [d5](../../static/img/design/addon-runtime/clock-d5.png) | 30,375 |
| E | 같은 BDS 재접속 | [e0](../../static/img/design/addon-runtime/clock-e0.png) · [e1](../../static/img/design/addon-runtime/clock-e1.png) · [e2](results/clock-e2.png) · [e3](results/clock-e3.png) · [e4](results/clock-e4.png) | 32,008 |
| F | 같은 BDS 세 번째 접속 | [f0](results/clock-f0.png) · [f1](results/clock-f1.png) · [f2](results/clock-f2.png) · [f3](results/clock-f3.png) · [f4](results/clock-f4.png) · [f5](results/clock-f5.png) | 32,904~32,905 |

전체 34장에서 두 개체의 첫 줄은 일치했다. 새 전송 29회에서 두 개체의 마지막 줄도 해당 전송 틱과 일치했다. B0, C0, C4back, E0, F0은 새 읽기 전 화면이므로 차이를 계산하지 않는다. 일주기 수치는 `(day + 6000) % 24000`과 비교했다. A5는 일주기 진행 중 전송보다 1 앞섰고 나머지 28개는 같았다. A1의 두 생존 시간 차이는 136, D1은 121이었다. 재접속 후 첫 화면에서는 둘이 같았다. 접속별 차이는 관측값이며 상수 보정이나 지연 시간으로 일반화할 수 없다.

BDS 준비 중 기본 모듈 설정을 빠뜨려 스크립트를 불러오지 못한 복사본은 제외했다. 새 복사본에서 첫 연결은 클라이언트의 Door 화면에서 중단됐다. 클라이언트를 다시 시작한 뒤 D~F를 측정했다. 게임 오류 없이 끝난 세 접속의 로그에서 표시판 명령 응답 17건을 확인했다. 독립된 두 계정의 동시 관측은 하지 않았다.

### 한 바퀴를 나눈 두 바늘

`twodials`의 [스크립트](twodials.js)와 [RP·BP 정의](dial-files.mjs)는 오버월드 전용이다. `/scriptevent aw:dial start`로 남쪽에 시계를 놓고 `step`, `smooth`, `hold`, `resume`을 차례로 같은 명령의 인자로 사용한다. `stop`은 주변 20블록 안의 이 시험용 시계만 제거한다. `start`도 같은 범위의 이전 시계를 교체한다. 모드는 주변에만 적용한다. 서버는 로드된 시험 시계의 정수 단계를 20틱 경계에서 계산한다. 생성·재개·모드 변경·정지 때에도 정수를 쓴다. `hold`는 마지막 정수에 멈춘다. 스크립트 로그의 `settled`는 3틱 뒤라 경계를 넘으면 다음 값일 수 있다.

- 주황은 `q.time_stamp`, 청록은 동기화한 `aw:step`이다. 청록은 `smooth`일 때 새 숫자를 받을 때마다 소수 진행량을 0으로 되돌리고 다음 숫자가 오기 전까지 최대 한 칸만 더 진행한다. 표시 숫자 자체는 정수다. 오래 끊기면 멈추고, 늦게 받은 값이 바뀌면 위치가 튈 수 있다.
- `stb`, `smb`는 각각 BDS의 계단식과 보간 16장씩, `wrb`는 재접속 후 59 → 0 경계 19장이다. `stl`, `sml`은 로컬 16장과 11장이다. [숫자·각도 판독](dial-read.py)은 12시에서 시계 방향으로 끝점의 각도를 잰다. [집계](dial-series.mjs)는 인접한 각도 차이를 −180° 이상 180° 미만으로 접고 0.1° 미만 변화를 정지로 센다. 촬영 요청과 응답 시각은 각 회차 시작부터 ms 단위다. 예비 모델은 바늘 방향이 반대로 표시돼 회전 부호를 바꾼 뒤 재측정했다.
- BDS에서 청록 바늘의 정지 구간은 계단식 15쌍 중 10쌍, 보간 15쌍 중 0쌍이다. 경계 회차의 첫 요청이 약 1초 걸려 56 다음은 58이었다. 59와 0의 전후 표본을 따로 남겼다. 58로 멈춘 채 재접속하니 주황만 48에서 1로 바뀌었다. 아래는 선별한 화면이다.

[dial-bd0](results/clock-dial-bd0.png) · [dial-bd1](results/clock-dial-bd1.png) · [dial-bd2](results/clock-dial-bd2.png) · [dial-bd3](../../static/img/design/addon-runtime/clock-dial-bd3.png) · [dial-be0](../../static/img/design/addon-runtime/clock-dial-be0.png) · [dial-be1](results/clock-dial-be1.png) · [dial-stb000](results/clock-dial-stb000.png) · [dial-stb001](results/clock-dial-stb001.png) · [dial-stb002](results/clock-dial-stb002.png) · [dial-smb000](results/clock-dial-smb000.png) · [dial-smb001](results/clock-dial-smb001.png) · [dial-smb002](results/clock-dial-smb002.png) · [dial-wrb007](results/clock-dial-wrb007.png) · [dial-wrb008](results/clock-dial-wrb008.png)

## picktwo

Windows 정식판 1.26.71.1, 클래식 UI, 마우스와 키보드, 실험 기능이 꺼진 로컬 평지에 BP와 RP를 한 쌍씩 적용했다. [로그와 그리드 판독](results/picktwo.json) · [네이티브 분기](../../native-notes/addon-runtime/picktwo.md) · [슬롯과 이벤트](picktwo.js) · [전환과 취소](confirm-flow.mjs).

[Chest-UI](https://github.com/Herobrine643928/Chest-UI/tree/115d95c8239a0ee2f578a9a7710699a8f6627f26) 원작과 유지보수는 Herobrine64와 LeGend077, 패턴은 Aex66이다. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)의 해당 커밋을 포함한 로컬 Git 복사본과 **새 출력 경로**로 [생성기](chest-kit.mjs)를 실행한다. 생성기는 이 커밋에서 직접 읽고 진입점과 BP 식별자를 교체한다. 원본 라이선스, 출처, 변경 내역을 두 팩에 각각 넣는다.

```sh
node trials/addon-runtime/chest-kit.mjs /path/to/Chest-UI /new/path
```

일반 `packs.mjs`와 분리해 두었다. 비교용 8개 폴더는 원본 RP의 UUID와 매니페스트를 유지하므로 기존 팩이 없는 별도의 시험 월드에서 한 조합씩만 사용한다. 배포용 `pickdemo`는 BP·RP 및 모듈 모두 고유 UUID를 쓰며 BP만 RP를 의존한다. 다른 상자 UI 팩과 섞지 않는다. 각 폴더에 있는 두 팩과 월드 활성 목록을 함께 쓴다.

1. 플레이어로 `/scriptevent aw:pick 0`, `1`, `10`, `safe`를 차례로 실행한다. 명령 마지막 인자만 바꾼다. 각각 54칸의 10·12·14·16번을 누른 뒤 확인창의 11번을 누른다. 27칸이 보이지 않으면 화면 상태와 숨김을 포함한 패널을 확인한 뒤 Esc를 누른다. `pickquote`는 0과 10만 했다.
2. 표의 1.x는 `@minecraft/server` 1.18.0, `@minecraft/server-ui` 1.3.0, BP 최소 엔진 1.21.0이다. 2.x는 2.12.0, 2.0.0, BP 최소 엔진 1.26.70이다. RP 최소 엔진은 `pickdemo`만 1.26.70으로 올렸다. `safe`는 1틱 대기, 매 페이지 `UserBusy`에만 5틱 뒤 최대 세 번 추가 시도한다. 요청 대기 0·1·10·1과 달리 첫 응답과 두 번째 호출의 틱 차는 1.x에서 0·2·11·2, 2.x에서 0·1·10·1이었다. 이 값에는 다음 화면이 그려질 때까지의 시간이 포함되지 않는다.
3. 27칸을 켜는 변경은 `RP/ui/_global_variables.json`의 `$disable_27_slots_layout` 한 값이다. 54칸은 항상 켜져 있다. 서식 변경은 `chest_server_form.json`의 내구도 식 `%.14s`와 `%.12s`에 따옴표를 붙인다. 아이콘 변경은 같은 파일과 `chest_inventory_system.json`, `furnace_server_form.json`의 `#item_id_aux` 입력을 `(#form_button_texture - 0)`으로 바꾼다.

| 조합 | 모듈 | 27칸 | 서식 변경 | 아이콘 변경 | 표준 확정 | 전체 식 오류 |
| --- | --- | --- | --- | --- | ---: | ---: |
| picktwo | 1.x | 끔 | 없음 | 없음 | 0/4 | 4,896 |
| pickmodern | 2.x | 끔 | 없음 | 없음 | 0/4 | 4,896 |
| pick27old | 1.x | 켬 | 없음 | 없음 | 4/4 | 7,272 |
| pick27 | 2.x | 켬 | 없음 | 없음 | 4/4 | 7,272 |
| pickquote | 2.x | 끔 | 적용 | 없음 | 0/2 | 2,448 |
| pickfixed | 2.x | 켬 | 적용 | 없음 | 4/4 | 7,272 |
| pickaux | 2.x | 켬 | 없음 | 적용 | 4/4 | 0 |
| pickclean | 2.x | 켬 | 적용 | 적용 | 4/4 | 0 |
| pickdemo | 2.x | 켬 | 적용 | 적용 | 4/4 | 0 |

월드별 종료 후 콘텐츠 로그의 오류 행은 전부 `JSON UI parse failure: Invalid expression.`이었다. 출력 수는 화면 수와 함께 기록한다. 그리드 클릭 수나 중복 없는 오류 종류 수가 아니다. `pickdemo`는 아래 추가 입력도 포함한다. 각 조합의 첫 행은 설정과 로그 수, 나머지는 실행 번호별 응답이다. `panels`는 [칸 수, 숨김, 좌표 미설정]이다. 첫 조합 첫 선택창은 선택 기록만 참고하고 패널 원시값은 비워 뒀다. `pickclean` 첫 회는 처음 클릭 때 여전히 54칸이어서 같은 항목을 다시 눌렀다. `beforeRetry`는 그 사이 기록이다.

- [54칸 선택](results/picktwo-main.png) → [숨은 확인창](../../static/img/design/addon-runtime/picktwo-blank.png)과 [27칸을 켠 같은 선택](../../static/img/design/addon-runtime/picktwo-confirm.png)은 모두 10틱 요청이다. 후자에서만 11번 응답과 14번 확정이 왔다.
- `pickdemo` 실행 5·6은 `/scriptevent aw:pick twice`로 한 틱에 두 번 요청했다. 6은 잠금으로 막히고 5는 10 → 15 → [16 재선택](results/picktwo-back.png) → 11 순으로 16만 확정했다. 7·8은 종료 49와 장식 1, 9·10은 확인창과 목록에서 Esc로 닫았다.
- 11·12는 [인벤토리](results/picktwo-busy.png)를 연 채 플레이어 명령을 직접 보냈다. 11은 네 번 모두 `UserBusy`였고 12는 첫 점유 응답 뒤 인벤토리를 닫아 두 번째 호출에서 49를 골랐다. 13·16·17은 10틱 사이에 인벤토리 키 입력을 시도했으나 27칸 폼이 열려 Esc로 닫았다. 14는 선택창의 11번이 눌린 오입력이다. **확인창에서** `UserBusy`가 오는 경우는 단위 시험으로만 확인했다.
- 15는 서바이벌에서 [다이아몬드 검 사용](../../static/img/design/addon-runtime/picktwo-sword.png)으로 열었다. 같은 좌표를 누를 때 검 툴팁만 남아 포인터를 밖으로 뺐다가 14번을 다시 가리켰다. [27칸 확인](results/picktwo-verify.png) 뒤 14번이 한 번 기록됐다. 아이템을 지급하거나 재화를 차감하지 않는다.

## fluid-lanes

2026-12-29 Windows 정식판 1.26.71.1. `@minecraft/server` 2.12.0, 엔진 하한 1.26.70. [복사기](fluid-lanes.mjs) · [실험 코드](fluid-lanes.js) · [두 조건 118행](results/fluid-lanes.json) · [물의 처리 순서](../../native-notes/addon-runtime/fluid-lanes.md) · [검사](../../scripts/fluid-lanes.test.mjs)

별도 빈 폴더에 아래 두 시나리오를 만든다. `$lab`은 위 준비 절과 같은 닫힌 평지 크리에이티브 월드다. 각 월드에는 시험용 BP와 RP 한 쌍만 활성화한다. `--above`는 [공유 예제](../../src/examples/FluidRenewal.mdx)로 원천 판정 한 곳을 바꾼다. 두 조건의 팩 UUID는 원본 및 서로 간에 겹치지 않는다.

```powershell
node trials/addon-runtime/fluid-lanes.mjs "$out\lanes"
node trials/addon-runtime/fluid-lanes.mjs "$out\lanes-above" --above
node trials/addon-runtime/world.mjs "$out\lanes" $lab "$out\lanes.mcworld"
node trials/addon-runtime/world.mjs "$out\lanes-above" $lab "$out\lanes-above.mcworld"
node --test scripts/fluid-lanes.test.mjs
```

각 새 월드에서 플레이어가 `/scriptevent aw:lanes run`을 한 번 입력한다. 원점 근처로 이동해 시설을 만들고 무작위 틱과 몹 생성, 시간·날씨 변화를 끈다. `AW lanes` 뒤 JSON을 `done`까지 받은 후 저장하고 나간다. 두 월드 모두 수신 59행과 종료 후 콘텐츠 로그 59행이 일치했다. 초기에 폭포의 위치 표식이 수조와 겹친 실행은 오류에서 중단했고 기록에 넣지 않았다.

- `seed`부터 `afterRest`까지 2×2 수조를 북서·북동·남서·남동 순으로 읽는다. `top` 배열은 원천 하나, 같은 줄 두 개, 대각선 두 개, 대각선과 빈 두 자리 아래 구멍, 그 구멍을 원천으로 채운 경우다. `below`는 마지막 두 수조의 구멍 두 칸이다. `S` 원천, `~` 흐름, `v` 낙하, `.` 공기다. 100틱 뒤 세 번째 수조의 북서 한 칸을 비운다. 80틱 뒤 북쪽 한 줄, 다시 80틱 뒤 남쪽 한 줄을 비워 100틱 뒤 읽는다.
- `fed`와 `stopped`는 옆만, 위만, 옆과 바로 위, 옆과 두 칸 위, 옆과 바로 위에 바닥 구멍을 더한 경우다. 각 문자열은 서쪽·바로 위·가운데·바로 아래 순이며 `-`는 측정 대상 밖이다. 120틱 공급하고 두 공급원을 같이 지워 160틱 후 판독한다. 세 번째 조합에서 산성액은 원본 `008-` → `...-`, 보완판 `000-` → `1.0-`였다. 보완판과 물은 이 조합에서만 새 원천이 남았다.
- 좌우 낙차까지의 거리는 `legend.dropsWestEast` 순서이며 0은 낙차 없음이다. `first`는 처음 20틱 동안 한 틱 간격으로 읽은 첫 도달 시점과 좌우 두 칸이다. `top` 8개 문자열은 원천 좌우 일곱 칸과 가운데를 서쪽부터 읽은 값이다. `below`는 좌우 낙차 아래다. `distance`가 붙은 행은 윗단의 수평 거리 1 또는 7, 낙하 세 칸, 바닥 옆 여덟 칸이다. 단계는 16진수 한 자리로 기록해 `f`는 15다. 물은 실제 `liquid_depth`, 커스텀 액체는 배치된 블록의 역할과 대조한 스크립트 수위다.
- `spread`는 160틱 후, `empty`는 위 원천을 지운 뒤 240틱 후, `repeat`는 다시 부은 뒤 160틱 후다. [수로](../../static/img/content/custom-fluid/lanes.jpg)와 [폭포](../../static/img/content/custom-fluid/falls.jpg)는 원본 재주입 뒤의 화면이다. 입장한 두 월드의 시작 틱을 각각 빼면 59행 중 산성액의 `fed`와 `stopped`만 다르다. 이 배치에서는 양동이, BDS, 모바일, 멀티플레이를 시험하지 않았다.

## holdtag

Windows 정식판 1.26.71.1, 로컬 크리에이티브 평지, 실험·멀티플레이 끔, `@minecraft/server` 2.12.0, 엔진 하한 1.26.70. [태그 처리](holdtag.js) · [상태 표시](holdtag-meter.js) · [팩 생성기](holdtag.mjs) · [관측기](holdtag-probe.js) · [첫 갱신 전 검사](holdtag-first.js) · [입력·태그·이벤트 기록](results/holdtag.json) · [네이티브 판독](../../native-notes/addon-runtime/holdtag.md) · [기록 검사](../../scripts/holdtag.test.mjs)

`node trials/addon-runtime/holdtag.mjs "$out/holdtag"`를 새 경로에 실행한다. 처음 써 볼 때는 **HoldTag.mcpack**만 가져와 새 월드에서 행동 팩을 켠다. [점프 키를 눌렀을 때](../../static/img/design/addon-runtime/holdtag-starter.jpg)와 [놓은 뒤](../../static/img/design/addon-runtime/holdtag-off.jpg)를 비교한다. 이 두 화면은 같은 파일을 월드에 직접 포함한 `starter`에서 얻었다. `.mcpack` 가져오기 화면은 시험하지 않았다. `holdtag-meter.js`는 2틱마다 액션바를 쓴다. 표시가 필요 없으면 그 파일의 import를 뺀다.

### 시험용 월드와 기록 읽기

키를 재배치하거나 메뉴로 바꾸는 실험 RP는 전용 월드에서만 쓴다. 위의 `world.mjs` 절차에 `"$out/holdtag/hud"` 같은 조건 폴더를 지정한다. 네 조건은 모두 BP 하나와 RP 하나다. `hud`는 숫자 키 1–6 매핑을 교체하고 `pointer`는 추가로 `should_steal_mouse: false`를 준다. `early`는 `hud`에서 버튼 위치를 내리고 첫 갱신 전 관측기를 더한다. `menu`는 `early`에 `should_steal_mouse: false`, `is_showing_menu: true`, `absorbs_input: true`를 함께 준다. 네 조건 모두 `always_accepts_input: true`다. 설정 하나씩의 효과는 분리하지 않았다.

각 입력 전 `/scriptevent aw:hold native-jump`처럼 기록 이름을 주고, 입력 뒤 `/scriptevent aw:hold stop`으로 닫는다. `read`는 즉시 한 행을 추가하고 `dump`는 모아 둔 행을 채팅으로 보낸다. 이 실험은 Bedrock MCP의 키·마우스·가상 패드 입력과 채팅창을 열지 않는 명령 전송을 사용했다. 직접 시험할 때도 키를 누른 상태에서 채팅창을 열면 입력 조건이 달라진다. 화면 전환 중의 `read`는 생략하고 시작·종료 사이의 틱 기록을 보거나 별도 명령 블록을 쓴다.

- `inputs`와 `tags`의 두 자리는 점프·웅크리기 순이다. `1`은 Pressed 또는 태그 있음이다. `samples`는 [첫 틱, `입력/태그/0부터 센 칸`, 연속 틱 수]로 묶었다. 31구간의 1,595틱에서 갱신 뒤 두 비트가 모두 입력과 일치했다. `button`은 `playerButtonInput`의 전환이고 `slot`은 `playerHotbarSelectedSlotChange`다. `stop`의 `events`는 버튼 전환만 센다.
- 종료 후 `AW-HOLD` 콘텐츠 로그 163행과 채팅 수신 기록을 맞췄다. 갱신 전 `before` 4행은 파일에만 남겼고 나머지 159행은 일치했다. `active`는 저장하고 나간 월드의 BP·RP ID 순이며 `null`은 RP가 없는 경우다. 여러 월드의 틱은 서로 비교하지 않는다.

### 키와 HUD 버튼 대조

1. `hud`에서 숫자 4를 눌러 8번 칸으로 바뀌는지 보고, 2·3·1을 길게 눌렀다 놓는다. 각각 `button.jump`, `button.sneak`, `button.aw_hold` 밑줄은 켜지지만 버튼 이벤트는 0회였다. 숫자 6은 인벤토리를 열었다. `early`에서도 [실제 점프 키](../../static/img/design/addon-runtime/holdtag-control.jpg), [숫자 2](../../static/img/design/addon-runtime/holdtag-global.jpg), [숫자 4](../../static/img/design/addon-runtime/holdtag-bar.jpg) 순서로 대조했다. 초록 밑줄은 UI가 대상 ID를 받은 이력이다. 손을 뗀 뒤에도 남았다.
2. `pointer`에서 8번 칸 버튼과 Jump를 차례로 마우스로 누르면 주황 hover만 보였고 선택은 그대로였다. 숫자 4는 선택을 바꿨다. `menu`에서는 마우스로 Slot 8 → [Jump](../../static/img/design/addon-runtime/holdtag-click.jpg) → Sneak → [Custom](../../static/img/design/addon-runtime/holdtag-custom.jpg) → Slot 5 순으로 눌렀다. 파란 pressed 상태와 밑줄, 1 → 8 → 5번 칸 전환을 확인했다. 가운데 세 번의 이벤트는 모두 0회였다. 이 메뉴 설정에서는 일반 점프·웅크리기 키도 이벤트가 없었고 Bag 클릭 후 밑줄은 켜졌지만 HUD가 유지됐다.
3. `hud`에서 Space, Shift, 두 키 겹치기와 Windows 가상 패드 A·B를 시험했다. 단독 입력마다 Pressed와 Released가 하나씩 왔다. 겹치기는 `00 → 10 → 11 → 01 → 00`이었다. `brief`는 10·15·20·25·30·35ms를 요청해 540ms씩 간격을 뒀다. 32,229틱에는 두 이벤트가 모두 왔지만 상태와 태그는 모두 `00`이었다. 이 수치를 물리 키의 감지 시간으로 해석하지 않는다.
4. `inv-jump`와 `inv-sneak`에서 키 누름 → E로 연 인벤토리 → 키 놓음 → Esc로 복귀 순서로 매 단계 `read`를 보냈다. `held-inv-*`는 열린 동안 키를 떼지 않고 복귀한 뒤 놓았다. 네 번 모두 열기 전만 해당 태그가 있었고 창을 연 뒤 첫 판독에서 사라졌다. 창 안에서 새로 두 키를 누른 `in-menu`도 이벤트가 없었다.

### 저장된 태그 제거

`hud`에서는 점프를 누른 채, `early`에서는 웅크리기를 누른 채 저장하고 나갔다. 메인 메뉴에서 키를 놓고 같은 월드를 열었다. 이어 별도 고장 재현으로 각 월드의 `/scriptevent aw:hold seed`를 실행하고 다시 저장·재입장했다. 이 명령은 해당 세션에만 갱신 뒤 두 태그를 강제로 붙인다. 초보용 팩에는 없다.

`early`에서 첫 재입장의 27,845틱과 강제 저장 후 재입장의 28,270틱을 비교한다. 갱신 전 `before`에서 각각 `01`, `11`이었고 같은 틱의 `first`에서 이미 `00`이었다. 두 번 모두 `spawn` 관측도 그 다음이었다. 이 순서에서 매 틱 비교만으로 먼저 지워졌고, 스폰 콜백 단독의 효과는 측정하지 않았다. `hud`는 사전 관측기가 없어 복귀 후 꺼짐까지만 확인했다. 종료 순간에 해제 이벤트가 항상 온다거나 저장 전 태그가 지워진다고 가정하지 않는다. 모바일 터치·원격 서버·실제 다중 접속은 미검증이다.

## arm-pose

[생성기](arm-pose.mjs) · [스크립트](arm-pose.js) · [틱과 화면 수치](results/arm-pose.json) · [원본 캡처 쌍](../../static/img/design/addon-runtime/arm-pose/) · [판독기](arm-pose-read.py) · [네이티브](../../native-notes/addon-runtime/arm-pose.md)

Windows 정식판 1.26.71.1 로컬 평지, 실험·멀티플레이·LAN 끔. 전용 BP/RP 각 하나, 최소 엔진과 아이템 형식 1.26.70, 안정 `@minecraft/server` 2.12.0. 플레이어·바닐라 애니메이션을 덮어쓰지 않는다. 월드의 원점 부근 블록, 게임 규칙, 시간·날씨, 모드, 장비와 효과를 바꾸므로 명령을 켠 빈 일회용 월드에서만 재현한다.

1. `node trials/addon-runtime/arm-pose.mjs OUT`으로 새 폴더에 한 쌍을 만든다. `node trials/addon-runtime/world.mjs OUT SEED ArmPose.mcworld`로 가져오거나 두 팩만 활성화한다. `/scriptevent aw:pose start`로 서바이벌 시험대를 준비한다.
2. `/scriptevent aw:pose short fp air`에서 세 인수를 바꾼다. `fp`는 1인칭, `tp`는 3인칭 정면, `air`는 허공, `fatigue`는 채굴 피로 I로 허공 공격, `cow`는 2.5블록 앞 성체 소를 16° 아래로 겨냥한다. 시작 후 6틱에 첫 칸에 장비를 넣고 `add`, `lock`, `sweep`은 6틱 뒤에 재생한다. 명령 뒤 1.35초 이상 기다려 입력 전 화면을 확인한다. 왼쪽 단추를 76ms 누른다. 단발 전후 사진에서 `hit`는 입력 후 화면이다. 명중 여부는 로그에서 읽는다.
3. `zero`, `short`, `two`, `normal`은 각각 0, 0.05, 0.1, 0.3초다. `c.owning_entity -> v.attack_time`의 최댓값이 양수이면 끝이 주황색으로 남는다. 흰 띠 바깥의 가는 청록 띠는 기본 시간이 0.05초에 가까운 경우, 가는 주황 띠는 효과 적용 후 시간이 늘어난 경우다. 짧은 시험은 손을 뗀 뒤 약 0.37~0.47초를 기다려 캡처를 요청했다. 27566틱의 `zero`는 공격 전 이미 주황색이어서 제외했다. `hand`로 바꾼 뒤 28173틱에 다시 시작했다. 효과 없는 0과 0.05초는 두 시점에서 끝이 청록으로 유지됐고 채굴 피로 I에서는 주황색으로 바뀌었다. 0.1·0.3초는 효과 없이도 바뀌었다.
4. `hand`, `parent`, `add`, `lock`, `sweep`은 2초이며 현재 값만 표시한다. `parent`는 소유자 설정에 0을 쓴다. `add`와 `lock`은 같은 본과 값으로 덮어쓰기만 다르다. `sweep`은 장착 중 진행도로 팔을 이동한다. `flick`은 0.05초 아이템으로 공격 이벤트에서 별도 0.85초 키프레임을 보낸다. 손을 뗀 뒤 `flick`은 약 80ms, 나머지는 약 470ms 후 캡처를 요청하고 1.1초와 1.65초 이상 뒤 각각 돌아온 모습을 확인했다. 요청 시점과 렌더 시점은 다르다. 채굴 피로 I에서 `lock`을 한 번 휘두르고 동작이 끝난 뒤 숫자 2로 `hand`를 들어 다시 휘둘렀다.
5. `cow`에서 `zero`, `short`, `normal`, `flick`, `lock`을 각각 한 번 시험했다. `tp air`에서 76ms 누르고 124ms 떼기를 여덟 번씩 반복하면 `short`, `normal`, `hand`, `flick`에 각각 8, 8, 2, 8회의 `Attack`이 기록됐다. 마지막 `local tp air`는 어태처블에서 `v.attack_time`을 직접 읽어 의도적으로 오류를 내는 대조군이다. 이전까지 오류가 없다가 이때 진행도와 뒤의 세 변수에서 미정의 오류가 났다. `/scriptevent aw:pose stop`으로 카메라와 HUD를 돌리고 월드를 닫아 `[pose]` 로그를 확인한다. 블록·인벤토리·게임 규칙은 복구하지 않는다.

FOV 60, 손 표시 켬. `crops`는 원화면 1930×1067에서 좌상단 x·y, 가로·세로, 결과 가로·세로다. `python trials/addon-runtime/arm-pose-read.py static/img/design/addon-runtime/arm-pose`(Pillow와 NumPy)로 공개한 32장의 주황색 픽셀 수와 흰 띠 중심을 읽는다. 흰 띠가 안 잡힌 1인칭은 중심 비교에서 뺐다. 주황색 픽셀은 얇은 효과 띠도 포함하므로 같은 조건의 전후 수와 끝 색을 함께 본다. `node --test scripts/arm-pose.test.mjs`는 팩 구성, 공용 예제, 기록된 수치와 이벤트를 검사한다.

## timber

[목재 한 종류로 블록 여섯 개 만들기](../../docs/guides/custom-block-addon.mdx) · [생성기](timber/build.mjs) · [실측](results/timber.json) · [분기](../../native-notes/addon-runtime/timber.md)

Windows 정식판 1.26.71.1 한국어, 로컬 평지, 실험 기능 끔, 서버 모듈 2.12.0, BP와 RP 각각 하나. 블록 형식 1.26.70, 제작법 1.20.10. `$lab`은 종료한 실험용 평지 월드이고 `$out`은 작업용 폴더다. 계측 월드는 인벤토리와 바닥 아이템을 지우고 지형, 게임 모드, 규칙과 카메라를 바꾼다. 새 일회용 월드에서 혼자 실행한다.

```powershell
node trials/addon-runtime/timber/build.mjs trials/addon-runtime/timber/wood.json "$out\timber" --lab
node trials/addon-runtime/world.mjs "$out\timber" $lab "$out\timber.mcworld"
node --test scripts/timber.test.mjs
```

1. 아래 인수 앞에 매번 `/scriptevent aw:timber `를 붙인다. `ready`는 중심 (0,65,0)에 원목을 매번 복구한다. matrix의 순서는 원래 면, 대상 기본 면, `setType` 문자열, `setType` 객체, `setPermutation`과 `withState`, `setPermutation`과 `resolve`다.
2. `place log up` 후 조준을 바꾸지 않고 우클릭해 놓고 `equip axe` 후 우클릭, `read`를 실행한다. down, east, west, north, south도 반복한다. south에서 한 번 더 쓰고 읽는다. down은 두 번 모두 준비 시 조준 결과가 없었다. `placed` 이벤트의 위치와 `equip-axe`의 상태로 설치를 판정한다.
3. `place log west`로 다시 설치해 `equip wrong`과 `equip attach`를 순서대로 시험한다. 매번 우클릭 뒤 읽는다. `place wood north`와 `equip last`, `place wood east`와 `equip creative`도 같은 순서로 시험한다.
4. `break log east`, `break stripped_log west`, `break wood north`, `break stripped_wood south`, `break planks`, `break mosaic`을 차례로 실행한다. 각각 철제 도끼로 직접 캐고 3틱 뒤의 `ground`가 찍힐 때까지 기다린다.
5. `craft log 4`, `craft log 1`, `craft stripped_log 1`, `craft wood 1`, `craft stripped_wood 1`, `craft stripped_log 4`, `craft planks 4`로 준비한다. 매번 제작대를 열고 재료를 한 칸 또는 2×2에 나눠 놓는다. 결과를 꺼내 단축 슬롯에 넣고 닫은 뒤 `read`로 전 슬롯을 검사한다. `playerCraftRecipe` 로그는 없었다. 재료만 남은 세 시도도 기록하고 새 재료로 다시 시도했다.
6. `place log down`을 한 번 더 실행하고 설치 전에도 `read`를 호출했다. 설치 후 철제 도끼를 650ms 눌러 손상도가 1인지 확인했다. `gallery` 실행 후 `/fill -25 64 14 25 83 14 gray_concrete`, `/camera @s set minecraft:free pos 0.5 73 -8 facing 0.5 66 0.5`로 촬영했다. `/camera @s clear`와 `/hud @s reset`으로 복구한다.

`AW timber` 91행은 종료 뒤 콘텐츠 로그와 일치했고 오류는 없었다. 조준을 수정하기 전의 예비 월드는 집계에서 뺐다. 별도 출력 폴더에 `--lab`을 빼고 생성한 두 팩으로 또 하나의 월드를 만들었다. 돌 바닥 위 (0,65,0)에 `/setblock 0 65 0 grove:rosewood_log ["minecraft:block_face"="east"]`로 놓고 서바이벌에서 북쪽 면에 철제 도끼를 한 번 썼다. `/execute if block 0 65 0 grove:rosewood_stripped_log ["minecraft:block_face"="east"] run tellraw @s {"rawtext":[{"text":"rosewood_stripped_log east"}]}`는 성공하고 down 조건은 실패했다. 배포 압축 파일의 실제 가져오기와 영문 UI는 시험하지 않았다.

## heart-desk

Windows 정식판 1.26.71.1, 로컬 평지 1인, 실험·멀티플레이 끔, 안정 `@minecraft/server` 2.12.0과 `@minecraft/server-ui` 2.4.0. 엔진 하한 1.26.70, 아이템·조합법 형식 1.21.90. [팩 생성기](heart-desk.mjs) · [메뉴](heart-desk/desk.js) · [잔액과 지급](heart-desk/withdraw.js) · [계측](heart-desk/lab.js) · [측정값](results/heart-desk.json) · [네이티브 판독](../../native-notes/addon-runtime/heart-desk.md) · [기록 검사](../../scripts/heart-desk.test.mjs)

### 책과 조합법

`node trials/addon-runtime/heart-desk.mjs "$out/heart-desk"`를 새 경로에 실행한다. **HeartDesk.mcpack**은 실험 명령을 뺀 행동 팩이다. 새 월드에 이 팩만 켠다. 계측판과는 함께 쓰지 않는다. 두 팩은 같은 아이템 ID를 쓴다. 처음에는 배포 파일과 같은 내용을 포함한 `desk` 월드에서 실행했다. 가져오기 UI는 시험하지 않았다.

1. 명령을 허용하고 `/gamemode survival @s`, `/give @s aw:heart_book`, `/give @s paper 1`을 차례로 쓴다. 책을 들고 허공에 사용한다. [메뉴](../../static/img/design/addon-runtime/heart-home.jpg)의 0은 인출, 1은 [조합법](../../static/img/design/addon-runtime/heart-recipe.jpg), 2는 닫기다. 조합법에서 0을 누르면 돌아간다.
2. 메뉴의 0을 누르면 [확인 창](../../static/img/design/addon-runtime/heart-confirm.jpg)이 뜬다. 여기서 0은 돌아가기, 1은 토큰 한 개 지급이다. 받은 [하트 토큰](../../static/img/design/addon-runtime/heart-paid.jpg)과 [책을 다시 열었을 때의 잔액](../../static/img/design/addon-runtime/heart-starter.jpg)을 확인한다. 실제 조합에는 `aw:heart_token` 한 개와 종이 한 장이 필요하다.
3. 최초 시험에서 메뉴 분류를 생략한 책은 `/give`로 받지 못했다. 책에 `menu_category`를 주고 체력 검사 예외를 잡도록 고친 뒤 새 월드에서 측정했다. 배포본과 계측본의 각 월드에 활성화된 BP 하나와 RP 없음, 저장된 행동 팩 파일 7개가 생성본과 같음을 확인했다. 그림 중 지급·잔액 두 장은 배포본 구성, 나머지 네 장은 계측본이다.

### 실패와 중복 응답 대조

별도 폐기용 월드에서만 `desklab`을 사용한다. 위 `world.mjs` 절차에 `"$out/heart-desk/desklab"`을 넣고 책과 종이 한 개를 준비한다. `naturalregeneration` 게임 규칙은 끈다. 아래 명령은 모두 `/scriptevent aw:desk ` 뒤에 붙인다. 폼을 띄운 중간에 보내는 명령은 Bedrock MCP의 채팅창을 열지 않는 명령 전송으로 보냈다. 명령 블록에서 재현할 때는 `execute as`로 시험할 플레이어가 실행 주체가 되도록 한다. `read`는 그때의 잔액과 가방을 기록하고 `dump`는 저장된 행을 채팅으로 보내고 비운다. 콘텐츠 로그에는 `AW-DESK` 뒤에 JSON이 찍힌다.

| 명령과 조작 순서 | 결과 |
| --- | --- |
| `begin health` 후 `health` | 현재/최대가 20/20일 때 18을 쓰면 18/20, 28을 쓰면 `ArgumentOutOfBoundsError`와 18/20. 20으로 복원하고 `health_boost` I을 80틱 부여했다. 5틱 뒤 20/24, 100틱 뒤 20/20. |
| `begin recipe` 후 책 → 1 → 0 → 2. `close-home`, `close-recipe`, `close-confirm`은 각각 첫 화면·조합법·확인에서 Esc. `back`은 0 → 0 → 2 | 세 Esc는 `UserClosed`였다. 잔액 2와 빈칸 34개, 토큰 0개 유지. 각 조건 앞에 `begin`을 붙인다. |
| `begin blocked` 후 책 → 0 → `fill` → 1 → `read` → `free` | 남은 칸을 시험용 흙으로 채워 확인 시점 빈칸이 0이었다. 차감 없이 `full`. `free`가 시험용 흙만 지웠다. |
| `begin badslot badslot` 후 책 → 0 → 1 | 의도한 칸 대신 `bag.size`번에 지급했다. `Error`가 났고 원래 칸이 비어서 잔액 속성을 지운 상태로 복구했다. |
| `begin stale` 후 책 → 0 → `change` → 1 → `read` → `restore` | 확인 전 잔액을 1로 바꾸자 `stale`이 됐다. 값 1 유지, 지급 없음. 이후 `restore`로 실험 전 상태를 복원했다. |
| `begin issue repeat` 후 책 → `open` → 0 → 1 | 중복 열기는 `busy`로 막혔다. 확인 처리 함수를 시험 코드가 한 번 더 호출했다. 첫 결과 `paid`, 두 번째 `duplicate`. 잔액 1, 토큰 1개. 패킷 재전송 시험은 아니다. |
| `begin craft` 후 [2×2 제작](../../static/img/design/addon-runtime/heart-craft.jpg) → 결과를 가방으로 옮긴 뒤 `read` | 토큰 1, 종이 1, 이름 태그 0에서 각각 0, 0, 1이 됐다. 잔액 1 유지. |
| `begin pending` 후 책 → 0 → 저장 종료 → 재입장 → `read` | 저장 종료로 넘어가며 `UserClosed`가 기록됐다. 다음 스폰에서 잔액과 아이템은 조합 직후와 같았다. |
| `begin postwrite afterwrite` 후 책 → 0 → 0 → 0 → 1 | 첫 확인 시도는 실제 응답이 0이었다. 돌아온 메뉴에서 다시 확인하고 1을 선택했다. 정상 칸에 지급 직후 실험 코드에서 예외를 냈다. 읽어 보니 토큰이 있어 잔액 0 유지. |
| `begin empty` 후 책 → 0, `begin zerorecipe` 후 책 → 1 → 0 → 2 | 잔액이 0이면 인출할 수 없었다. 조합법을 읽어도 잔액 0, 토큰 1, 이름 태그 1 유지. |

종료 후 콘텐츠 로그 109행에서 접두사를 제거했다. `craft`와 `pending`은 채팅으로 보내기 전에 종료했다. 나머지 102행은 채팅 수신 기록과 일치했다. `stored: null`은 속성이 없는 상태다. `credits`는 이때 2를 쓴다. `tokens`, `paper`, `output`은 가방 수량이며 조합 칸에 든 아이템은 세지 않는다. 다른 아이템이 발견되거나 읽기에 실패하면 자동 재지급하지 않는다. 갑작스러운 종료·원격 멀티플레이·다른 팩과의 동시 변경·플레이어 정의 교체는 실측하지 않았다. 늦은 응답과 두 플레이어의 독립성은 Node 모의 시험이다.

## sightmark

[글](../../docs/rendering/far-entities.mdx#tracking-and-the-camera-box) · [패킷 순서와 화면 계측](results/sightmark.json) · [판독기](sight-read.py) · [네이티브](../../native-notes/addon-runtime/sightmark.md)

Windows 정식판 1.26.71.1, 오버월드 평지, 크리에이티브, 실험·멀티플레이 끔, 시야각 설정 60, `gfx_viewdistance` 저장값 720. 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. 새 월드마다 해당 BP와 RP 하나씩만 활성화했다. 명령과 좌표는 일회용 시험 월드용이다. 벽·바닥과 틱 구역, 시간·날씨·HUD·위치를 바꾸므로 다른 월드에는 시험 절차를 적용하지 않는다.

### 전송과 카메라를 분리하기

1. [`twodials`](twodials.js)와 [폭 0.1인 시계판](dial-files.mjs)을 쓴다. `node trials/addon-runtime/packs.mjs OUT`으로 생성한 `OUT/twodials`의 두 팩만 켠다. 틱 구역 `/tickingarea add circle 0 -60 14 2 awrange`를 둔다. `/tp @s 0.5 -60 7.5 0 0`, `/scriptevent aw:dial start`, `/scriptevent aw:dial hold`로 (0.5, −58.5, 14.5)에 시계판을 고정한다. 좌표를 쓸 때 정수 X·Z가 블록 가운데로 보정되는 명령에 주의한다.
2. `first`(시뮬레이션 거리 4), `wide`(8), `fresh`(4)의 `walk`는 플레이어를 (x, −60, z)로 옮겨 판을 보게 한다. `shift`는 판의 Z도 `actorZ`로 옮긴다. `distance`는 수평 거리다. `index`는 그 이동에 해당하는 `MovePlayer`의 캡처 번호다. 매 이동 직후부터 다음 이동 전까지 같은 고유 ID에 대한 `RemoveActor` 번호를 `removed`에, 가장 최근 `AddActor` 또는 `RemoveActor` 번호를 `lastActorPacket`에 적었다. 추가가 마지막이면 `tracked`가 참이다. 이동이 끝나고 돌아오는 대조도 포함한다. 초기 `shift` 10장은 비가 와서 화면 수치에서 제외하고 맑은 새 월드에서 반복했다. 시뮬레이션 거리는 `StartGame`의 틱 반경으로 구분했다.
3. `free`에서는 플레이어를 (12.5, −60, 10.5)에 두고 `/camera @s set minecraft:free pos 0.5 -58.5 -57.54 rot 0 0`처럼 카메라만 바꾼다. `x`와 `z`는 카메라 위치, `index`는 `CameraInstruction` 번호다. 대각선은 X와 Z를 똑같이 줄이고 판 중심을 향한다. `cz7204`와 `cz7206`은 정면 거리 72.04와 72.06이다. 같은 판의 제거 없이 화면만 바뀌었다. `/camera @s clear`로 돌아온다.
4. `chunk`의 `x`와 `z`는 **청크 좌표**다. 매회 (0.5, −60, 7.5)로 돌아와 판이 클라이언트에 있음을 확인한 다음 (16x + 8.5, −60, 16z + 8.5)로 이동한다. `near`, `move`, `back`은 이 순서의 이동 번호다. `remove`는 가운데 구간에서 처음 받은 판 제거 번호, 없으면 null이다. 판 주변 9×9와 네 축의 5청크 지점을 포함한 85곳에서 제곱합 17 이하 57곳은 남고, 18 이상 28곳은 빠졌다. 거리 8에서는 38곳만 역순으로 확인했다. 이 중 12곳에 남았다. 경계 전후 점의 관측을 넘어 다른 엔티티나 서버의 거리식을 추정하지 않는다.

### 표식으로 가림과 클릭 비교하기

1. `node trials/addon-runtime/sight-kit.mjs OUT`은 새 폴더에 [스크립트](sightmark.js), [세 광선](sight-samples.mjs), [엔티티와 모델](sight-files.mjs)을 묶는다. 보통 JSON 직렬화에서 `16.0`이 `16`이 되면 엔티티 float 속성의 기본값과 범위가 거절됐다. 예비 세 월드의 오류를 고치고 정수로 표현 가능한 실수에도 소수점을 써서 아래 측정을 시작했다.
2. `/tp @s 0.5 -60 0.5 0 -5`, `/scriptevent aw:sight demo`로 표식을 만든다. 이후 `actions`의 공백 없는 단어는 `/scriptevent aw:sight` 뒤에 붙이고 나머지는 게임 명령으로 실행한다. `report`는 설정을 바꾸지 않고 현재 상태를 출력한다. `automatic`은 4틱 주기 갱신 중 가림 값이 달라진 기록이다. `near`는 깊이 16, `center`와 `bands`는 깊이 16에서 한 줄·세 줄, `deep`은 깊이 상한 64, `terrain`은 128이다. `here`는 발보다 10블록 위를 목표로 저장한다. `sky`는 남쪽 1,024블록, 발보다 112블록 위로 설정하며 `demo`와 마찬가지로 `bands`로 시작한다. `off`는 개체와 등록을 지운다.
3. `marker-d`와 `marker-e`는 `pivot = eye`, 재배치 문턱 10을 쓴 초기판이다. d는 `terrain` 분기 추가 전이다. Z = 40인 벽의 위쪽 면을 −56, −54, −52로 바꾸고 같은 자리를 유리로도 채웠다. `samples`는 아래부터 검사한다. 머리 위치의 Y는 약 −58.48이다. Z = 60인 벽까지는 아래·가운데 광선이 각각 약 59.56, 59.73을 갔지만 위쪽은 60.00067이라 한도 밖이었다. 이때 `mask`는 4다. Z = 61이면 셋 다 한도 밖이다. 깊이 상한 128에서는 96블록 앞 표식과 72블록 지점의 벽 사이를 게임의 깊이 검사에 맡겼다. 이 모드의 `mask`는 가려져도 7이다.
4. `click`의 `eye`와 `raised`는 각각 초기판과 배포용 팩이다. (0.5, −60, 0.5)에서 `demo`, `near`를 실행한다. 시점은 yaw 0, pitch 0이다. (0, −59, 3)에 에메랄드 블록을 놓고 왼쪽 단추를 눌렀다가 떼고 `execute if block`으로 공기와 에메랄드 블록을 각각 확인했다. `status`는 일치한 쪽이다. Z가 −1.5일 때는 표식을 새로 만들지 않고 두 블록 뒤로 물러났다. `active: false`는 `off` 대조다. 초기판은 두 자리에서 블록이 남았다. 위로 16블록 띄운 판과 표식이 없는 대조에서는 모두 깨졌다. 공격 대상 자체의 ID는 확인하지 않았다.
5. `marker-g`는 `click` 뒤 같은 배포용 팩으로 50장을 더 읽었다. `compare`가 있는 45장은 초기 두 월드의 대응 장면과 `area` 및 `box`가 같았다. Y = 305에서도 머리보다 아래로 프록시를 옮기고 `terrain`으로 표식을 볼 수 있었다. 모든 본실험 월드에서 `[sightmark]` 종료 로그를 확인했고 콘텐츠 오류는 없었다. 운영체제에서 배포 파일을 가져오는 화면과 다른 접속자의 표시 여부는 시험하지 않았다.
6. `python trials/addon-runtime/sight-read.py IMAGE.png ...`에 `photo`로 지정된 파일을 넣는다. [본문용 화면](../../static/img/design/addon-runtime/)과 [추가 화면](results/)에 나눠 두었다. 시계판은 1337×720에서 어두운 파란색, 표식은 1220×657에서 남색과 호박색을 지정 영역 안에서 읽었다. `area`는 색에 맞은 픽셀 수, `box`는 그 점들의 좌상단과 우하단 좌표다. 색이 빠진 부분까지 합친 실제 면적이나 정확한 가시율로 해석하면 안 된다. 클릭 화면 820×442는 육안 대조용이다.

## foothold

Windows 정식판 1.26.71.1 로컬 생존 월드, 실험 기능 모두 끔, `@minecraft/server` 안정판 2.12.0, BP·RP 한 쌍. [시험장](foothold-lab.js) · [입력과 이동](foothold.js) · [발판 판정](foothold-plan.mjs) · [261개 행](results/foothold.json) · [네이티브 대조](../../native-notes/addon-runtime/foothold.md)

**일반 예제**는 `node trials/addon-runtime/foothold.mjs Foothold.mcaddon --demo`로 만든다. BP와 RP를 모두 적용하고 `/give @s aw:grip 1`로 지급해 주 손에 든다. 생존에서 매끄러운 돌 바닥 한가운데 서서 동서남북 중 한 방향을 수평으로 본다. 한 칸 앞이 비었을 때 웅크리면 두 칸 구른다. 바로 앞에 주황색 콘크리트를 한 칸 쌓고 점프하면 넘어가고 두 칸을 쌓으면 그 위에 선다. 발판과 앞뒤 공간을 확보한다. 시험대 코드와 명령은 배포 예제에 들어가지 않는다. 배포용 BP·RP 파일도 별도 월드에 그대로 활성화해 지급과 세 동작을 확인했다. OS 파일 가져오기 화면은 시험하지 않았다.

**실측 재현은 새 폐기용 월드에서만 한다.** 시작 명령이 원점 근처 블록, 첫 아이템 칸, 게임 규칙, 시간, 날씨, 게임 모드, 카메라와 HUD를 바꾼다. `inside`는 플레이어를 블록 안으로 옮기므로 일반 플레이에 쓰지 않는다.

1. `node trials/addon-runtime/foothold.mjs <새-출력-폴더>`로 시험용 팩을 만들고 `world.mjs`로 로컬 월드에 넣는다. 생존 입력은 키보드로 전달했다. `/scriptevent aw:route start`는 Y=64, Z=0.5, X=0.5에서 +Z를 보게 한다. 이하 명령은 `/scriptevent aw:route` 뒤에 붙인다. `side`는 낮은 측면 카메라, `high`는 두 칸 벽용 카메라다. 지형 변경은 스태미나를 초기화하지 않는다.
2. `flat`에서 웅크리기 145ms를 세 번 누르고 사이에 90ms, 510ms를 두었다. 관측값은 시작, 이동 중 무시, 종료 후 6틱 시점의 쿨타임 거절 순이다. `vault`에서 점프와 웅크리기를 함께 145ms 누르니 한 번 넘었다. 곧바로 `wall`에서 점프하면 1만 남아 거절된다. 160틱 뒤 6이 된 뒤 다시 누르면 벽 위에 선다. `flat`에서 웅크리기 1,900ms 유지도 한 번만 실행했다. 입력 지연에 따라 같은 간격도 다른 틱에 들어올 수 있다.
3. 거절 대조는 `slant`·`pit`·`low`에서 웅크리기, `partial`·`roof`·`gap`·`tall`에서 점프다. `corner`와 `broad`는 X=0.76에서 한쪽 지지가 없는 벽과 있는 벽이다. 두 화면은 `/camera @s set minecraft:free pos 4 67.4 -2.8 facing 0.8 65.75 1.3`에서 확인했다. `close`는 구르기 세 번째 지점에서 앞을 막는다. `flat`에서 동작 중 다른 칸으로 바꾸는 대조는 두 번째 지점에서 멈췄다.
4. `inside`, `through`, `float`, `head`는 각각 벽 안, 벽 너머, 바닥 없는 곳, 머리 높이 블록 아래로 6틱 뒤 직접 이동한다. 각 20틱 이상 기다린다. 두 차례씩 시도했다. `direct`의 참과 `settled`의 12틱 뒤 좌표를 구분한다. [벽 안](../../static/img/design/addon-runtime/foothold/probe-inside.png) · [머리 높이](../../static/img/design/addon-runtime/foothold/probe-head.png) · [머리 높이 차단](../../static/img/design/addon-runtime/foothold/occupied.png) · [바닥 차단](../../static/img/design/addon-runtime/foothold/pit-stop.png) · [착지점 없음](../../static/img/design/addon-runtime/foothold/stage-gap.png) · [위가 막힘](../../static/img/design/addon-runtime/foothold/stage-roof.png)
5. `panel free`, `panel clear`, `panel stand`, `panel pig`를 차례로 실행하고 각 80틱 이상 기다린다. 9가지 배치마다 5개 옵션을 같은 틱에 시험하고 즉시 출발점으로 되돌린다. 두 플레이어 조건은 각각 아이템을 든 자유 카메라와 카메라를 해제한 빈손이다. 다른 대상은 갑옷 거치대와 돼지다. 마지막에 `stop`으로 카메라와 HUD를 복원한다. 지형과 게임 규칙은 복원하지 않는다.
6. 월드와 게임 종료 후 `node trials/addon-runtime/foothold-read.mjs <콘텐츠-로그> <새-출력.json>`으로 `[grip]` 행만 보존한다. 각 행은 틱, 장면, 이벤트, 추가 값, 마지막에 플레이어 발 X·Y·Z 세 값이다. `stop`은 사유, 이동 횟수, 남은 스태미나를 기록한다. `panel`은 배치, 목표 열 Y=64–68의 블록 유무, 5개 `[반환값, 대상의 즉시 Z]` 쌍을 기록한다. 순서는 `checkForBlocks: true`와 `keepVelocity: false`, `checkForBlocks: true` 단독, `checkForBlocks: true`와 현재 차원, `checkForBlocks: false`, 옵션 생략이다. `node --test scripts/foothold.test.mjs`로 입력 핸들러, 보호 조건, 기록된 좌표, 180회 옵션 판정과 8개 지연 대조를 확인한다. 이 빌드와 로컬 월드에서 관측한 결과로, 원격 서버나 다른 버전은 확인하지 않았다.

## menu-icons

[아이템 ID로 메뉴 아이콘 고르기](../../docs/server-ui/chest-ui.mdx) · [매핑과 폼 소스](menu-icons/README.md) · [결과](results/menu-icons.json) · [그리기 경로](../../native-notes/addon-runtime/menu-icons.md)

Windows 정식 1.26.71.1 한국어 로컬 평지 월드, 실험 기능 끔, 명령 사용, BP·RP 한 쌍. 파일 형식과 엔진 하한 1.26.70, `@minecraft/server` 2.12.0, `@minecraft/server-ui` 2.0.0 요청 후 로그에서 2.4.0으로 승격. `$vanilla`는 설치된 기본 RP 폴더이며 `$lab`은 종료한 실험용 평지 월드다.

```powershell
node trials/addon-runtime/menu-icons/build.mjs $vanilla "$out\quarry"
node trials/addon-runtime/world.mjs "$out\quarry" $lab "$out\quarry.mcworld"
node --test scripts/menu-icons.test.mjs
```

1. `/scriptevent aw:icons list`는 ItemTypes와 BlockTypes에서 이름을 확인한다. 아래 명령도 같은 접두어를 쓴다.
2. `checks`는 문 위쪽 텍스처, 광석 윗면, 돌의 0번 텍스처를 보인다. 오른쪽 렌더러에 사과 초기값을 놓고 이름을 바인딩한다. 그 렌더러의 속성을 읽은 왼쪽 ID와 실제 그림을 비교한다. 세 번째 행을 눌렀다. [대조 화면](../../static/img/server-ui/menu-icons-checks.jpg)
3. `table`은 원래 파일 경로와 고정 이름, 빈 이름에 바인딩한 그림을 비교한다. 매번 열어 0부터 세어 4, 0, 1, 2, 3, 5, 6, 7행을 선택했다. `reverse`는 같은 폼의 입력만 뒤집고 2행을 눌렀다. `plain`은 일반 액션 폼에서 2행과 스크롤 후 5행을 선택했다. [정순](../../static/img/server-ui/menu-icons-table.jpg) · [역순](results/screens/menu-icons-reverse.jpg) · [일반](results/screens/menu-icons-plain.jpg) · [스크롤](results/screens/menu-icons-plain-end.jpg)
4. 종료 후 `AW menu-icons`와 UI 오류를 대조했다. A에서는 표 제목이 `Quarry / Icons`, B에서는 `quarry_icons`였다. 둘 다 라우터의 `('#' + #title_text)`와 대응하는 키를 썼다. UI 오류는 각각 11회에 11건, 3회에 3건이었다. C에서 키와 식의 접두어만 `#menu_`로 바꾸자 같은 3회에 오류가 없었다. D는 대조표를 더한 현재 팩으로 12회 모두 오류가 없었다. 테이블의 스크린샷, UI 트리 좌표와 전체 응답은 D 기준이다. ZIP 포장 수정을 거친 배포본은 실험에 사용한 19개 파일과 해시가 일치했다. 파일 가져오기는 확인하지 않았다.

## graphics-switch

Windows 정식판 1.26.71.1, 로컬 크리에이티브 평지, 실험·멀티플레이 끔, 키보드·마우스, 매니페스트 2, 엔진 하한 1.26.70. [버튼 생성기](graphics-switch.mjs) · [표지판 생성기](graphics-meter.mjs) · [실행 중 옵션과 화면 기록](results/graphics-switch.json) · [정적 판독](../../native-notes/addon-runtime/graphics-switch.md) · [기록 검사](../../scripts/graphics-switch.test.mjs)

그래픽 변경은 모두 기본 비디오 설정 화면에서 했다. 시험 전 원래 모드와 ‘게임 내 그래픽 모드 전환’ 값을 기록하고, 전환할 수 없는 기기에서는 강제로 바꾸지 않는다. 이 실험은 독립된 설정으로 진행해 세 차례 모두 종료 후 비교한 125개 필드가 처음과 일치했다. 게임에 들어가기 전에 메인 메뉴의 설정 → 비디오에서 전환을 허용할 수 있는지 본다. [허용 전 월드](../../static/img/design/addon-runtime/graphics-disabled.jpg)와 [메인 메뉴 스위치를 켠 화면](../../static/img/design/addon-runtime/graphics-allow.jpg)을 비교한다. 허용한 뒤에도 월드 안에서는 이 스위치 자체는 비활성이었다.

### 내 화면에서 확인하기

`node trials/addon-runtime/graphics-meter.mjs "$out/signs"`를 새 경로에 실행하면 **ModeMeter.mcaddon**이 생긴다. 이 팩은 버튼을 추가하지 않는다. 새 월드에서 두 팩과 명령을 켜고 비어 있는 평지에서 `/tp @s ~ ~ ~ 0 0`, `/summon aw:mode_meter ~ ~ ~4 0 0` 순으로 실행한다. 단순·화려하게·선명한 비주얼은 각각 `SIMPLE`, `FANCY`, `VIBRANT`다. 이 셋 외에는 `OTHER`를 그리도록 작성했으나 레이 트레이싱은 시험하지 않았다. 실제로는 같은 파일을 월드에 포함해 실행했다. 가져오기 화면은 미검증이다.

각 단계에서 표지판과 기본 비디오 설정을 따로 확인한다. 예를 들어 메인 메뉴에서 선명한 비주얼을 선택했을 때 [meter](../../static/img/design/addon-runtime/graphics-meter-pack.jpg)에는 `VIBRANT`, [meterbare](../../static/img/design/addon-runtime/graphics-meter-bare.jpg)에는 `FANCY`가 보였다. 두 월드 모두 프로그램에서 읽은 `graphics_mode`와 저장된 값이 2였다. 두 렌더 컨트롤러는 같고 두 번째 RP에는 `pbr` 선언이 없다. 별도 `bare`에서도 [화려하게가 초록색이고 선명한 비주얼은 비활성](../../static/img/design/addon-runtime/graphics-bare.jpg)이었다.

### 입력과 화면 구분하기

`node trials/addon-runtime/graphics-switch.mjs "$out/buttons"`도 새 경로에 실행한다. 위의 `world.mjs` 절차로 조건별 새 월드를 만든다. `plain`은 추가 팩 없이, `pbr`과 `bare`는 각각 `pbr` 선언이 있는 RP와 없는 RP 하나씩, `meter`·`meterbare`·`meterpad`는 BP와 RP 하나씩이다. `pbr`, `bare`, `meterpad`는 HUD 숫자 키를 바꾸므로 시험 월드에서만 쓴다. 다른 팩과 섞지 않는다.

1. `plain`에서 전환 허용을 끈 상태와 켠 상태로 각각 단순에서 세미콜론 키(`vk:0xBA`)를 누른다. 허용한 상태에서 비디오 설정에서 선명한 비주얼을 고르고 닫은 뒤 다시 누른다. 모드는 유지됐다. 같은 키로 [채팅 입력란에 문자를 입력](../../static/img/design/addon-runtime/graphics-key.jpg)하고 전송하지 않고 닫았다.
2. `pbr`에서 1 → 2 → 3 → 5 → 4, 일시정지 화면에서 왼쪽 세 버튼 → Settings 순으로 누른다. 밑줄은 각 ID의 `play_event`가 발생했다는 표시다. [허용 전](../../static/img/design/addon-runtime/graphics-hud-off.jpg), [허용 후](../../static/img/design/addon-runtime/graphics-hud-vv.jpg), [일시정지 버튼](../../static/img/design/addon-runtime/graphics-pause-row.jpg)을 대조한다. 숫자 5로 8번 칸이 선택됐다. Settings는 일시정지 화면에서만 설정을 열었다. 임의로 지은 앞의 세 ID는 그래픽 모드를 바꾸지 않았다.
3. 메인 메뉴에서 선명한 비주얼과 전환 허용을 켜고 `meterpad`를 연다. 처음 일시정지를 열 때 두 항목이 동시에 켜질 수 있어 닫고 다시 연다. 직접 만든 토글과 `settings_common.radio_with_label` 상속 토글에서 [단순 하나씩만 선택](../../static/img/design/addon-runtime/graphics-clean-simple.jpg)한 뒤 돌아오면 [VIBRANT](../../static/img/design/addon-runtime/graphics-meter-simple-probe.jpg)다. [기본 비디오 설정에서 단순을 고르고](../../static/img/design/addon-runtime/graphics-clean-video.jpg) 닫아야 [SIMPLE](../../static/img/design/addon-runtime/graphics-meter-video-probe.jpg)로 바뀌었다. [두 줄에서 역방향으로 선택](../../static/img/design/addon-runtime/graphics-clean-deferred.jpg)한 뒤에도 같은 `SIMPLE` 화면이었다. 기본 설정에서 선택하고 나오자 [VIBRANT](../../static/img/design/addon-runtime/graphics-meter-vv-probe.jpg)로 돌아왔다.

### 관측 순서와 한계

`results/graphics-switch.json`의 `rows`는 순서대로 모은 137개 표본이다. `mode`와 `allow`는 실행 중 옵션, `savedMode`와 `savedAllow`는 같은 단계에서 도구가 읽은 저장 파일 값이다. `screen`은 도구의 화면 분류이고 `feed`는 마우스 전달 가능 여부다. 이 둘로 설정 탭의 입력 포커스를 판정하지 않는다. `green`은 화면에서 선택된 항목, `checked`와 `inherited`는 UI 트리의 상태, `word`는 실제 표시 글자다. `capture`의 두 `meter-video-probe` 화면은 JPEG 바이트가 같아 하나만 보관했다. `active`는 저장하고 나온 월드에서 확인한 BP·RP ID 순이다.

- `pbr-vv-pick`에서는 누른 뒤에도 선택은 단순이었다. 닫고 다시 열어 같은 선택을 시도한 `pbr-vv-again`의 초록색은 선명한 비주얼이었다. `third-off-pick`에서 스위치가 바뀌지 않아 같은 좌표를 누른 `third-off-same`에서 바뀌었다. 고정된 클릭 횟수를 가정하지 말고 선택 표시와 창을 닫은 뒤의 실제 화면까지 확인한다.
- 첫 실행의 일시정지 도구 설명이 패널 일부를 덮어 위치를 바꿨다. 두 번째 실행 `meterpad`의 상속 토글에 `$option_enabled_binding_name`이 없어 경고 두 건이 나왔다. 세 번째 실행은 단순의 해당 값을 빈 문자열로 지정하고 글자 뒤에 배경을 뒀다. 같은 양방향 대조를 다시 했고 종료 후 새 콘텐츠 로그 파일은 확인되지 않았다. 경고가 전혀 없었다는 뜻으로 쓰지 않는다. 옛 JSON UI 설정의 표식은 관찰되지 않았고 일부 방문에서만 Ore UI 트리가 비디오 요소를 보여 줬다. 다른 입력 방식, 기기, 모든 설정 화면 구현은 미검증이다.

## sightline

Windows 정식판 1.26.71.1, 로컬 생존, 실험 끔, BP·RP 한 쌍, 정의 `1.26.70`, 안정 `@minecraft/server` 2.12.0. [생성기](sightline.mjs) · [상태 전달](sightline.js) · [시험장](sightline-lab.js) · [320개 행](results/sightline.json) · [19장 각도표](results/sightline-angles.json) · [네이티브 대조](../../native-notes/addon-runtime/sightline.md)

**작은 예제**는 `node trials/addon-runtime/sightline.mjs Sightline.mcaddon --demo`로 만든다. BP와 RP를 모두 켜고 평평한 오버월드에서 `/summon aw:sight_single ~ ~ ~` 또는 `/summon aw:sight_cart ~ ~ ~` 중 하나만 소환한다. 전자는 한 모델이고 후자는 승객을 자동으로 태운다. 동서남북 중 한 방향을 기준으로 정면 양옆 3칸 정도에 `/summon aw:sight_lamp ~ ~ ~`로 목표를 하나 세운다. `/event entity @e[type=aw:sight_cart] aw:scan`으로 둘러보기를 켜거나 `aw:rest`로 끈다. 승객의 별도 목표나 피해 판정은 만들지 않는다. 배포용 파일을 그대로 별도 월드에 활성화해 두 소환 방식과 목표 이동·제거, 카트의 두 이벤트를 확인했다. OS 가져오기 화면은 시험하지 않았다.

**측정은 새 폐기용 월드에서만 한다.** 카메라, HUD, 시간·날씨·게임 규칙과 모드, 원점 근처 바닥과 플레이어 위치를 변경한다.

1. `node trials/addon-runtime/sightline.mjs <새-출력-폴더>`로 시험 팩을 만든 뒤 `world.mjs`로 월드에 넣는다. `/scriptevent aw:sight start`로 시작한다. 이후 명령은 `/scriptevent aw:sight` 뒤에 붙인다. 보호된 월드나 일반 플레이에 넣지 않는다.
2. `cart 0`, `wide`, `aim 45`, `aim -45`, `lost`를 실행해 자동 탑승, 목표 배치·이동과 제거를 본다. `raw 0`은 승객 머리 본에 `q.ride_head_y_rotation - q.ride_body_y_rotation`을 더한 대조고, `single 0`은 몸 회전을 막은 단일 모델이다. 둘에도 같은 목표 순서를 적용한다. `single`은 `lost` 전에 `aim 120`도 보고, `release` 후에 ±45도 대조를 반복한다. 명령마다 약 2초 기다려 정지 화면을 읽었다. 화면과 로그의 정확한 프레임 일치는 측정하지 않았다.
3. `cart 45`, `force -105`, `turn -65`를 실행한다. `open 45`는 같은 좌석의 잠금 없는 승객으로 `force -105` 직후 `align`으로 한 번 맞추고 `turn -65`를 실행한다. `getRotation().y`의 호출 직후와 다음 틱을 비교한다.
4. `cart 0` 뒤 `scan`으로 둘러보는 두 방향을 확인한다. `glide`는 40틱 동안 +Z로 작은 충격을 가한다. 움직이는 중과 멈춘 뒤를 확인하고 `rest`로 끈다. `angle`은 [비스듬한 관찰 화면](../../static/img/design/addon-runtime/sightline/side-cart.png) 전용이다. `seat 0`, `ride`, `align`으로 별도 좌석에 플레이어를 태우고 자유 카메라를 해제한 뒤 마우스로 시선을 돌린다. `sample`, `turn 90`, `align`, 반대쪽 마우스 입력, `sample`로 액터 시선을 구분했다. `stop`은 실험 개체를 제거하고 카메라와 HUD를 복원한다.
5. 월드 종료 뒤 콘텐츠 로그의 `[sight]` 행에서 접두사를 뺀 배열이 결과다. 순서는 틱, 종류, 명령, 명령 후 틱 수, 차체 X·Z, 차체 상태, 승객 상태다. 각 상태에는 pitch, yaw, 시선 벡터로 계산한 yaw가 있고 자체 모델에는 추적 중·둘러보기 켜짐·이동 중이 뒤따른다. 0, 1, 2, 4, 8, 12, 20, 32, 48, 60틱 중 다음 명령 전까지 기록한다.
6. `python trials/addon-runtime/sightline-read.py static/img/design/addon-runtime/sightline/top`으로 각도표를 다시 만든다. Pillow와 NumPy를 사용한다. `wide` 카메라는 위치 (0.5, 72.2, 0.5), 회전 (90, 0)이다. 1930×1067 화면의 (485, 53)에서 960×960을 480×480으로 줄였다. 흰 중심에서 청록·주황·연두·빨강 순의 색 중심을 향하는 각도이며 투영과 픽셀 경계에 따른 오차가 있다. `node --test scripts/sightline.test.mjs`로 시점별 조건과 예제 구성을 확인한다.

초기 대조에서 `look_at_target`에 `turn_speed_horizontal`과 `turn_speed_vertical`을 각각 360으로 추가하자 `this member was found in the input, but is not present in the Schema`가 두 필드에 뜨고 엔티티 정의가 로드되지 않았다. 둘을 뺀 뒤에는 로드됐다. 별도로 `nearest_attackable_target`의 `scan_interval: 4`에 성능 경고가 나서 최종 시험은 10으로 고정했다. 원격 관찰자, 다른 버전, 여러 목표의 우선순위와 피해 판정은 미측정이다.

## disc-label

[용암 닭 음반](../../docs/content/items.mdx) · [생성기](disc-label/README.md) · [게임 기록](results/disc-label.json) · [등록·그림·버전 검사](../../native-notes/addon-runtime/disc-label.md)

Windows 정식 1.26.71.1, 한국어 UI, 로컬 평지 새 월드 14개, 실험 기능 끔, 명령 사용. `$lab`은 종료한 실험용 평지 월드다. 계측 스크립트는 게임 모드와 인벤토리, 시간, 몹 생성 규칙을 바꾼다. 새 일회용 월드만 쓴다. 압축 배포본은 `release`에만 있으며 음원과 바닐라 그림은 포함하지 않는다.

```powershell
node trials/addon-runtime/disc-label/build.mjs $stage "$out\disc-$stage"
node trials/addon-runtime/world.mjs "$out\disc-$stage" $lab "$out\disc-$stage.mcworld"
node --test scripts/disc-label.test.mjs
```

1. 아래 이름을 하나씩 `$stage`로 지정한다. `release` 이외에는 BP·RP 한 쌍과 `@minecraft/server` 2.12.0이 있다. `/scriptevent aw:disc fill` 후 1~3번 슬롯의 용암 닭·13·Cat과 4~7번의 자체 common·rare·epic·uncommon을 확인한다. 인벤토리에서 첫 두 슬롯에 커서를 올려 툴팁을 기록한다. `pair`는 아래 두 아이템 대조를 추가한다.
2. `base`와 `atlas`는 1~3번 키로 선택한 뒤 상태가 반영되면 `/scriptevent aw:disc read`를 실행한다. `base`에서는 `/give @s minecraft:record_lava_chicken`과 `/give @s minecraft:music_disc_lava_chicken`을 비교하고 13도 반복했다. `ItemTypes.get`에 옛 이름을 주면 변환됐지만 ItemStack 생성자와 give에 옛 문자열을 직접 주면 실패했다.
3. `rare`, `epic`은 1.10 RP 아이템에 희귀도 값을 넣었다. `early`, `edge`, `modern`은 epic을 유지하고 형식을 1.16.0, 1.16.100, 1.21.30으로 각각 바꿨다. `legacy-icon`, `alias-icon`, `modern-icon`은 자체 보라색 아이콘을 현재 이름과 옛 이름, 새 형식으로 비교했다. [rare](../../static/img/content/disc-label/rare.jpg) · [경계](results/screens/disc-label/edge.jpg)
4. `pair`에서는 `/scriptevent aw:pair go`로 4~5번 슬롯에 1.10 형식의 자체 BP·RP 아이템을 놓았다. [용암 닭](results/screens/disc-label/pair.jpg)과 [자체 아이템](../../static/img/content/disc-label/pair-row.jpg)에 똑같은 아이콘과 epic을 지정했다. 두 자체 아이템은 색을 읽기 위해 번역 키가 그대로 보인다.
5. `key`는 ID의 뒷부분을 아틀라스와 설명 키에 사용한 대조다. `atlas`는 record_lava_chicken과 개별 설명, `file`은 실제 PNG 경로와 공통 이름을 바꿨다. `release`는 BP 없이 RP만 넣고 서바이벌에서 `/give @s minecraft:music_disc_lava_chicken`, `/give @s minecraft:music_disc_13`, `/give @s minecraft:music_disc_cat`을 실행했다. [적용 결과](../../static/img/content/disc-label/release.jpg) · [세 음반](../../static/img/content/disc-label/release-row.jpg)

종료 뒤 활성 목록과 파일 해시 200개를 대조했다. `AW disc-label` 139행이 게임 내 메시지와 일치했다. `edge`, `modern`, `modern-icon`에서 각각 Item 오류 한 건이 기록됐다. 준비 단계에서 별도 예비 월드를 사용했고, 키 선택 직후 너무 빨리 읽어 앞 슬롯이 남은 값은 본 실험에 합치지 않았다. 재생, 영문 화면과 압축 파일 가져오기는 시험하지 않았다.

## facets

[엔티티 메시의 면별 법선](../../docs/rendering/models-and-geometry.mdx#keep-hard-edges-on-a-mesh) · [생성기와 변환 도구](facets/README.md) · [측정값과 명령](results/facets.json) · [판독 분기](../../native-notes/addon-runtime/facets.md)

Windows 정식판 1.26.71.1, 로컬 평지 크리에이티브, 실험 기능 끔, 명령 허용, BP·RP 한 쌍. 스크립트는 없다. `$lab`은 종료한 실험용 평지 월드다. 재현 명령은 블록과 규칙을 바꾸므로 새 월드만 사용한다.

```powershell
node trials/addon-runtime/facets/build.mjs "$out\facets"
node trials/addon-runtime/world.mjs "$out\facets" $lab "$out\facets.mcworld"
node trials/addon-runtime/facets/harden.mjs "$out\facets\resource_packs\facets\models\entity\smooth.geo.json" "$out\fixed.geo.json" body
node trials/addon-runtime/facets/measure.mjs
node --test scripts/facets.test.mjs
```

1. [기록](results/facets.json)의 `commands`를 위에서부터 카메라 설정까지 실행한다. `/summon facet:mode 0.5 65 0.5 30 0`으로 쿼리 결과를 확인한다. 보라색이 나왔다. 읽은 옵션은 `graphics_mode` 2, `gfx_smoothlighting` 1이며 그래픽 설정은 바꾸지 않았다.
2. `/tp @e[type=facet:mode] 19.5 65 7.5`로 앞 모델을 치운다. 같은 좌표와 각도로 `plus_cube`, `plus_smooth`, `plus_flat`, `plus_split` 등을 하나씩 소환하고 치운다. `night_` 행은 접두사를 떼고 `/time set midnight`에서 측정했다. 다른 행은 정오다.
3. [세 점 삼각형](results/screens/facets/plus_tri3.png)과 [마지막 꼭짓점을 반복한 네 칸 삼각형](results/screens/facets/plus_triangles.png)을 비교한다. [측정 코드](facets/measure.mjs)는 저장한 1920×1034 화면의 지정 영역 PNG를 재계산한다. 세 면 안쪽 총 21,504픽셀에서 큐브와 면별 법선 메시의 RGB가 정오와 자정 모두 일치했다. 화면 크기와 투영이 다르면 먼저 사각형이 각 면 안에 있는지 확인한다.
4. 촬영 후 `/camera @s clear`, `/hud @s reset`으로 돌아온다. 생성물 중 `facets.mcaddon`은 같은 BP·RP를 압축한 자체 예제다. 실측은 풀린 팩으로 했고 모바일·다른 그래픽 모드·어태처블은 확인하지 않았다.

## trident-jab

[생성기](trident-jab.mjs) · [공격 필터](trident-jab.js) · [시험장](trident-jab-lab.js) · [조건별 기록](results/trident-jab.json) · [화면](../../static/img/design/addon-runtime/trident-jab) · [네이티브 대조](../../native-notes/addon-runtime/trident-jab.md)

**바로 쓰는 예제**는 `node trials/addon-runtime/trident-jab.mjs TridentJab.mcaddon --demo`로 만든다. BP와 RP를 모두 켜고 `/give @s trident`로 받는다. 공격하면 0.46초짜리 찌르기가 재생되고 사용을 길게 누르면 투척 자세가 된다. 플레이어·삼지창 정의를 교체하지 않는다. 보이는 동작을 바꾸며 피해나 사거리, 재공격 간격을 설정하지 않는다. 내부 팩 그대로 별도 월드에서 1인칭과 3인칭 공격·투척, `/enchant @s loyalty 3` 후 복귀와 다음 공격을 확인했다. 별도 삼지창에 `/enchant @s riptide 3`을 걸고 비가 내리는 동안 공격한 뒤 사용을 길게 눌렀다 놓으니 맞은편 벽까지 이동했다. 운영체제의 가져오기 화면은 시험하지 않았다.

**실측**은 Windows 정식판 1.26.71.1 로컬 생존, 실험 기능 없이 한 쌍의 팩과 `@minecraft/server` 2.12.0에서 했다. 새 폐기용 월드에서만 재현한다. 바닥·벽, 주손과 1번 칸, 카메라, HUD, 시간·날씨·규칙, 모드와 위치가 바뀐다.

1. `node trials/addon-runtime/trident-jab.mjs jab-lab`으로 만들고 이 절의 두 팩만 활성화한다. `/scriptevent aw:jab start` 후 `/scriptevent aw:jab jab fp`처럼 모드·시점·조건을 지정하고 매번 1초 이상 기다린다. `fp`는 1인칭, `tp`는 3인칭 정면, `side`는 고정한 측면 자유 카메라다. `base`는 기본 삼지창, `jab`은 자체 클립, `stick`과 `spear`는 필터 대조다.
2. `base side cow`와 `jab side cow`에서 각각 새 성체 소를 한 번 공격한다. `cow`를 `target`으로 바꿔 더 먼 소에 사용을 길게 누른 뒤 던진다. 첫 두 조건에서 각각 피해 9, 뒤의 두 조건에서 각각 8이 찍혔다. 1인칭과 반복 측정을 합쳐 근접 5번·투사체 7번이다. `jab side mine`에서 흑요석을 캐자 `Mine` 5번에 자체 클립 호출은 0이었다. `jab side switch`는 공격 뒤 2틱에 막대기로 바꾼다. `jab fp target`과 `jab side target`에서 공중 공격 뒤 곧바로 사용을 눌렀다 놓은 두 표본은 사용 시작까지 각각 4틱이었다. 던진 삼지창이 모두 소에 맞았다. 공격을 다섯 번 연속 입력한 표본에서도 재생 뒤 기본 자세로 돌아갔다. 캡처는 서로 다른 순간이다.
3. **오류를 내는 대조**는 새 월드에서 분리한다. 창을 들기 전에 `vanilla fp`와 `vanilla side`로 삼지창을 한 번씩 휘두른다. 이 경로만 기본 창 클립을 `playAnimation`으로 직접 호출한다. 미정의 변수는 시점별 5개와 2개로, 프레임마다 반복된 로그 줄 수는 공격 수가 아니다. 다른 새 월드에서 `spear side`로 먼저 한 번 공격한 뒤 같은 두 조건을 시험한다. 새 변수 오류는 없었지만 철 창과 같은 자세는 나타나지 않았다. 두 대조는 각도 조정용 클립이 추가된 초기 팩의 해당 호출만 발췌했다. 최종 `jab` 시험 및 별도 축약 팩을 실행한 세션에는 콘텐츠 오류가 없었다.
4. **RP만 둔 대조**는 `node trials/addon-runtime/trident-jab.mjs jab-marker --rp`로 만든다. 새 생존 월드에 이 RP만 켠다. `/give @s trident`를 받은 뒤 공중 공격, 흑요석 채굴, 사용을 길게 눌러 투척을 비교한다. `minecraft:trident` 어태처블 하나가 기본 형상과 동작을 이름으로 참조한다. 사용 중이 아닐 때 소유자의 `v.attack_time`으로 `pole`을 회전·확대하는 표시가 공격과 채굴 모두에 보였다. 팔은 휘둘렀다. 마지막 RP 단독 실행에서는 새 콘텐츠 로그 파일이 만들어지지 않아 화면만 근거로 남겼다. 이 비교 팩은 축약 예제와 겹쳐 쓰지 않는다.

다른 플레이어의 화면, 터치 입력, 다른 모델·애드온과의 호환성은 측정하지 않았다. `node --test scripts/trident-jab.test.mjs`로 필터, 문서 코드, 압축 파일, 로그와 그림을 검사한다.

## pack-toggle

Windows 정식판 1.26.71.1, 로컬 크리에이티브 평지, 실험·멀티플레이 끔, 매니페스트 3, 엔진 하한 `"1.26.70"`, 스크립트는 안정판 `@minecraft/server` 2.12.0. [생성기](pack-toggle.mjs) · [BP 전달](pack-toggle.js) · [관측기](pack-toggle-probe.js) · [실행 기록](results/pack-toggle.json) · [네이티브](../../native-notes/addon-runtime/pack-toggle.md) · [검사](../../scripts/pack-toggle.test.mjs)

`node trials/addon-runtime/pack-toggle.mjs "$out/lights"`를 새 경로에서 실행한다. 새 월드마다 조건 하나만 쓴다. 실험은 위의 `world.mjs` 절차로 팩을 월드에 넣어 실행했다. 두 배포 파일의 내용은 두 번째 실행의 팩 파일과 같다. 가져오기 화면은 시험하지 않았다.

### 두 가지 사용 예

1. **PocketLight.mcpack**(`lamp`)은 리소스 팩 하나다. 명령을 켠 월드의 빈 평지에서 `/tp @s ~ ~ ~ 0 0` 뒤 `/particle aw:pocket_light ~ ~1.5 ~4`를 실행한다. 일시정지 → 설정 → 리소스 팩 → 활성화 → [Pocket Light RP의 톱니](../../static/img/design/addon-runtime/pack-toggle-gear.jpg) → [Display light](../../static/img/design/addon-runtime/pack-toggle-lamp-toggle.jpg) 순으로 들어간다. 한 번 방출한 180초짜리 입자에서 [켜기](../../static/img/design/addon-runtime/pack-toggle-lamp-on.jpg)와 [끄기](../../static/img/design/addon-runtime/pack-toggle-lamp-off.jpg)를 반복한다. 켜 둔 채 저장하고 다시 들어가서 파티클 명령을 실행하면 [ON](../../static/img/design/addon-runtime/pack-toggle-lamp-rejoin.jpg)이었다.
2. **TwinLights.mcaddon**(`duet`)은 RP와 BP 한 쌍이다. 같은 방향에서 `/summon aw:toggle_board ~ ~ ~4 0 0`을 실행한다. [처음](../../static/img/design/addon-runtime/pack-toggle-duet-start.jpg) → [RP 켜기](../../static/img/design/addon-runtime/pack-toggle-duet-rp-on.jpg) → 행동 팩의 [톱니](../../static/img/design/addon-runtime/pack-toggle-duet-bp-off-gear.jpg)에서 [World light 끄기](../../static/img/design/addon-runtime/pack-toggle-duet-bp-off-toggle.jpg) → [재입장](../../static/img/design/addon-runtime/pack-toggle-duet-rejoin.jpg) → [RP 끄기](../../static/img/design/addon-runtime/pack-toggle-duet-reset.jpg) 순으로 두 줄은 `01 → 11 → 10 → 10 → 00`이었다. 앞자리는 위쪽 RP, 뒷자리는 아래쪽 BP다. `1`은 ON이다.

### 조건과 판독 순서

`duetlab`의 BP 관측기는 시작 시점, 5틱마다 새로 읽어 값이 바뀐 경우, 플레이어 스폰과 `/scriptevent aw:toggle lab-initial` 같은 명령에서 한 줄씩 기록한다. 같은 명령의 마지막 인수를 바꿔 아래 지점을 표시한다. 제어용 `copy`와 `sample`은 별도 동작을 한다. 이 관측기는 배포 파일에 없다.

- `duetlab`에서 초기 `01` → BP 끄기 `00` → RP 켜기 `10` → 재입장 `10` → BP 켜기 `11`. `copy`는 반환 객체의 불리언만 뒤집었다. 27184틱의 두 번째 조회는 원래 값이었다. BP 변경을 처음 관측한 27429틱에 `values`는 이미 꺼졌지만 `relay`는 켜져 있었고 27577틱에는 둘 다 꺼졌다. 반대 방향도 28433틱과 28464틱에서 확인했다. 직후 한 번의 판독으로 10틱 간격의 전달 여부를 판정하지 않는다.
- `twins`는 RP와 BP 설정 이름을 모두 `aw:beacon`으로 둔다. 초기 `01` → RP 켜기 `11` → BP 끄기 [`00`](../../static/img/design/addon-runtime/pack-toggle-twins-bp.jpg). 다시 연 [RP 스위치는 켜져 있었지만](../../static/img/design/addon-runtime/pack-toggle-twins-rp-toggle.jpg) 손대지 않고 닫아도 `00`이었다. [재입장](../../static/img/design/addon-runtime/pack-toggle-twins-rejoin.jpg)하면 `10`. 이후 RP 끄기 `00` → BP 켜기 [`11`](../../static/img/design/addon-runtime/pack-toggle-twins-bp-on.jpg) → [RP 스위치는 꺼진 상태](../../static/img/design/addon-runtime/pack-toggle-twins-rp-off-toggle.jpg) → 그대로 닫아도 `11` → 재입장 `01`. 각 방향에서 토글 직후와 다시 열었을 때 RP 스위치 캡처 바이트가 같아 한 장씩 보관했다.
- **오류 재현용 `missing`은 별도 폐기 월드에서 짧게만 켠다.** RP가 BP에만 있는 이름을 읽어 렌더링하는 동안 로그 오류가 반복된다. BP에서도 `aw:sample` 이벤트의 `set_property`에 같은 식을 둔다. 표지를 소환하고 `/scriptevent aw:toggle sample`을 실행한 뒤 `/kill @e[type=aw:toggle_board]`로 시험 표지를 제거한다. 두 번째 실행의 `duetlab`은 같은 자리에 상수 `true`를 사용해 `direct`가 켜졌고, `missing`은 쿼리 해석 실패로 이벤트가 없어 `InvalidArgumentError`가 났다. 위쪽 표시가 꺼져 보인 경우도 정상 설정 조회와 구분한다.

### 기록과 저장

`primary`와 `repeat`는 첫 번째와 두 번째 실행을 종료하고 확인한 `AW-TOGGLE` 로그 42행과 11행이다. 각 스크립트 세션은 `early`로 시작한다. 세션마다 첫 두 행을 제외한 30행과 7행은 수신한 채팅과 일치했다. `displays`의 32개 관찰은 별도로 기록했다. `img`, `ui`, `gear`는 `static/img/design/addon-runtime/pack-toggle-<이름>.jpg`다. `active`는 BP·RP ID 순이고 `null`은 해당 팩이 없다는 뜻이다.

첫 실행은 팩 아이콘이 없고 `missing`에서만 이벤트를 정의했다. 두 번째 실행은 아이콘과 예외 처리 및 상수 대조 이벤트를 추가했다. 설정 이름·표시식·전달 스크립트는 유지했다. `missing`의 RP 오류는 각각 4107행, 195행이었다. 이 횟수는 노출 시간에 따라 달라진다.

첫 실행 종료 뒤 `global_resource_pack_settings.json`에 두 RP의 `aw:display`가 각각 `true`였다. 같은 사용자가 같은 팩 ID를 넣은 다른 새 월드를 여니 `lamp`와 `duetlab` 모두 [RP가 켜진 상태](../../static/img/design/addon-runtime/pack-toggle-lamp-new.jpg)로 시작했다. 모든 RP를 기본값으로 돌린 두 번째 종료 후 해당 기록은 없었고, `duet` 월드의 `world_behavior_pack_settings.json`에만 `aw:beacon`이 `false`로 남았다. 이는 시험한 한 사용자의 로컬 설정 범위다. 다른 기기, 원격 서버, 여러 사용자 간 적용은 확인하지 않았다.

## stride-hold

[생성기](stride-hold.mjs) · [서버 단계](stride-hold.js) · [시험장](stride-hold-lab.js) · [표식 판독](stride-hold-read.py) · [135행·38장 좌표](results/stride-hold.json) · [네이티브 대조](../../native-notes/addon-runtime/stride-hold.md)

**축약 예제.** `node trials/addon-runtime/stride-hold.mjs StrideHold.mcaddon --demo`로 만든다. BP와 RP를 모두 적용한 빈 월드에서 `/summon aw:stride_clock -1 64 0.5 -90 0`과 `/summon aw:stride_saved 2 64 0.5 -90 0`으로 두 모델을 부른다. 좌표는 평평한 바닥 높이에 맞춘다. `/event entity @e[family=aw_walker] aw:hold`로 정지하고 끝을 `aw:resume`으로 바꿔 이어 걷는다. `@e[type=aw:stride_clock]`으로 한 모델만 골라도 된다. `aw:hide`와 `aw:show`는 걷기 클립이 있는 상태를 나갔다 돌아온다. `clock`은 시각을 그대로 돌려주고 `saved`는 서버가 직접 진행시키는 0~79단계를 읽는다. 후자만 매 틱 속성 갱신이 필요하다. 내부 파일 그대로 별도 월드에서 소환과 위 명령들을 확인했다. 운영체제 가져오기 화면은 미측정이다.

**실측.** Windows 정식판 1.26.71.1 로컬 생존, `@minecraft/server` 2.12.0, 실험 기능 없이 이 두 팩만 사용했다. `node trials/addon-runtime/stride-hold.mjs stride-lab`으로 시험용 폴더를 만든다. 폐기용 월드에서만 쓴다. 원점 근처의 바닥·벽, HUD·카메라·주손·위치·모드·게임 규칙을 변경한다. `/scriptevent aw:stride start`를 보낸 뒤 다음 단계는 같은 앞부분에 인자를 붙인다. 화면 왼쪽이 X가 큰 방향이다.

1. `compare` 이후 걷는 도중 `hold`, 잠시 뒤 `resume`. 왼쪽은 걷기 상태에서 벗어나고 가운데는 `blend_weight`가 0이 된다. 둘은 서 있는 자세로 돌아갔다. 오른쪽만 `anim_time_update`가 `q.anim_time`을 그대로 반환해 걷던 자세를 유지했다. 초록은 정지, 분홍은 보행 시각, 노랑은 별도로 움직이는 표시등이다.
2. `clocks` 후 `hold` → `hide` → `show`. 왼쪽의 서버 단계와 가운데 `pre_animation`에서 별도 누적한 `v.walk`만 같은 위치로 돌아왔다. 다시 `clocks`로 새로 소환해 `hold`, `check`를 하고 저장·종료 후 같은 월드에서 `return`으로 카메라를 맞춘다. 왼쪽의 서버 단계 30만 복원됐다. `resume`하면 세 모델 모두 걷는다. 정지 후 `seek 37`처럼 왼쪽 모델의 0~79단계를 직접 지정할 수도 있다. 프로세스를 종료했다가 다시 열어도 37단계였다. 별도 `hold`·`resume`을 반복해 11·30·48단계일 때 각 두 장을 읽었다. 오른쪽 모델에서 분홍 표식과 두 신발의 X 중심은 매 쌍 0.1픽셀 단위까지 같았고 노란 표시등 Y가 변했다. 서버 단계는 왼쪽 모델 값이며 세 모델이 동일 프레임에 맞춰진다는 뜻은 아니다.
3. `move clock` 후 `go`로 막대기를 들어 걷게 한다. `hold`와 `resume`의 기록 사이 X는 -1.281에서 -0.267로 변했다. `stop`으로 막대기를 치운다. `move speed`와 `move distance`에 각각 `go` → 약 8초 뒤 `stop`을 반복한다. 둘 다 시각은 `q.modified_distance_moved * 0.8`이다. 전자는 속도 0.01 이하에서 빈 상태로 돌아가 다리가 내려갔고 후자는 계속 평가해 멈춘 보폭이 남았다. 각각의 종점은 다르다.
4. `python trials/addon-runtime/stride-hold-read.py static/img/design/addon-runtime/stride-hold`에 NumPy와 Pillow가 필요하다. 출력과 결과 파일의 `pixels`를 비교한다. `node --test scripts/stride-hold.test.mjs`는 두 팩·문서 코드·단계 갱신·캡처와 로그를 검사한다. 네트워크 동기화 비용, 다수 개체, 다른 관전자 화면은 미측정이다.

## hand-lens

[손에 든 아이템 판정](../../docs/content/items.mdx#checking-components-on-held-items) · [예제 두 개](hand-lens/README.md) · [11행 비교](results/hand-lens.json) · [등록과 검사 경로](../../native-notes/addon-runtime/hand-lens.md)

Windows 정식판 1.26.71.1 로컬 평지, 명령 허용, 실험 기능 끔, BP·RP 한 쌍. 최소 엔진 1.26.70. `$stage`는 `gate`, `demo`, `invalid`, `older` 중 하나이며 서로 다른 새 월드에 넣는다. `$lab`은 종료한 일회용 평지 월드다.

```powershell
node trials/addon-runtime/hand-lens/build.mjs $stage "$out\hand-$stage"
node trials/addon-runtime/world.mjs "$out\hand-$stage" $lab "$out\hand-$stage.mcworld"
node --test scripts/hand-lens.test.mjs
python -B trials/addon-runtime/hand-lens/measure.py
```

1. 스크립트가 없는 `gate`에서는 `/summon latch:lamp ~ ~ ~3 0 0`으로 표시등을 부른다. `latch:blade`, `latch:mark`를 주손과 보조 손에 번갈아 들고 사용한다. `subject: other`의 `has_item_with_component`에 `minecraft:damage`를 준 조건이다. [주손의 보라색 아이템](../../static/img/content/hand-lens/mainhand.png)은 초록 체크, [보조 손으로 옮겼을 때](../../static/img/content/hand-lens/offhand.png)는 X였다. `/event entity @e[type=latch:lamp,c=1] latch:reset`으로 매번 초기화한다.
2. `demo`는 서버 모듈 2.12.0이다. 앞쪽 +Z와 위쪽에 10블록을 비워 두고 `/scriptevent lens:board show`로 판을 만든다. 청록은 Molang, 노랑은 BP의 자기 장비 검사, 보라는 새 스택에서 반환된 스크립트 객체다. [원본 PNG](../../static/img/content/hand-lens/board.png)에서 99개 표시를 읽는 마지막 명령은 Pillow가 필요하다. 판을 치울 때 `/scriptevent lens:board clear`를 실행한다.
3. 플레이어가 결과표의 11가지 장비 조합을 직접 들고 `/scriptevent lens:board read`로 양손을 확인한다. 커스텀 엔티티의 스크립트 장비 컴포넌트가 없어 판에는 `replaceitem`과 `hasitem`을 사용했다. 아이템마다 같은 타입의 새 스택으로 읽은 내용과 실제 플레이어가 든 스택을 별도로 대조했다.
4. `invalid`는 RP `scripts.initialize`에서 후보 쿼리 4개를 거부하는 로그를 확인한다. `older`는 BP 엔티티 형식만 1.21.120으로 바꾼다. 마지막 두 단계는 배포본을 만들지 않는다. 각 로그는 종료 후 확인했다.

## chime

[금고와 종의 실험 팩](chime.mjs) · [실험용 계측](chime-lab.js) · [클릭 기록](results/chime.json) · [화면](results/screens/chime) · [네이티브 대조](../../native-notes/addon-runtime/chime.md)

```sh
node trials/addon-runtime/chime.mjs CounterBell.mcaddon
node trials/addon-runtime/chime.mjs bell-world
node trials/addon-runtime/chime.mjs bell-lab-a a
node trials/addon-runtime/chime.mjs bell-lab-b b
node --test scripts/chime.test.mjs
```

2026-12-29 Windows 정식판 1.26.71.1, 로컬 평지 월드 3개, 명령 허용, 실험 기능 끔, 각 월드에 한 쌍만 적용했다. 생성기는 새 폴더에 월드용 BP·RP와 두 활성 목록만 쓴다. A와 B의 팩 UUID가 겹치므로 별도 시험 월드를 사용한다. 배포용 파일은 별도 UUID를 쓴다. [직접 합성한 종소리](chime.ogg)는 44.1 kHz, 0.53초, 659.25·986·1586 Hz의 감쇠 사인파를 합친 모노 Vorbis다.

1. **시연**에는 스크립트가 없다. 자막을 켜고 빈손으로 탁 트인 평지에서 `/tp @s ~ ~ ~ 0 0`, `/summon aw:counter_bell ~ ~ ~3 0 0`을 실행한다. 정면에서 앞 자막이 사라진 뒤 다음 클릭을 한다. 네 번 모두 종 자막이 뜨고 청록색 불은 [켜짐](../../static/img/design/addon-runtime/chime-demo-1.jpg)과 [꺼짐](../../static/img/design/addon-runtime/chime-demo-2.jpg)을 반복한다. 실측은 생성한 월드 폴더에서 진행했고 OS의 파일 가져오기 화면은 시험하지 않았다.
2. **A와 B**는 `@minecraft/server` 2.12.0을 사용한다. 한국어 자막을 켜고 `/tp @s 0.5 -60 0.5 0 0`, `/scriptevent aw:bell set bare 3`을 차례로 실행한다. 로그의 `ready`가 나온 다음 빈손으로 한 번 사용한다. 420ms 뒤 화면을 남기고 `/scriptevent aw:bell check`로 상태를 읽는다. 매번 새 엔티티를 부른다. 각 행의 `mode`, `actor`, `z`가 게임 모드와 `set`의 두 인수다. `/scriptevent aw:bell off`로 마지막 엔티티를 치운다.
3. A의 `custom`은 의도한 잘못된 `play_sound.sound` 대조다. A의 표시등은 반대쪽을 향하므로 이벤트와 속성으로 판정한다. B에서 `bare`, `own`, `array`를 비교하고 별도로 `/scriptevent aw:bell ref vault.open`, `/scriptevent aw:bell ref aw.chime`, `/scriptevent aw:bell ref vault.open_shutter`를 실행한다. `pair`에서는 `milk`와 스크립트 재생이 한 번씩 들어온다.
4. 클릭 전후 이벤트와 `aw:press`는 게임 틱으로, 소환과 상호작용 트랜잭션·사운드는 수신 순번으로 기록했다. 두 시계는 직접 빼지 않는다. 다음 소환 전까지 같은 종류와 좌표를 맞춘다. 직접 재생과 강제 이벤트는 124회에서 제외했다. `results/chime.json`의 `imaging`에 자막과 표시등의 측정 범위가 있다. 거리는 정면 간격으로 해석하고, 음량과 다중 플레이로 확장하지 않는다.

## night-ferry

Windows 정식판 1.26.71.1, 명령 허용 로컬 평지, 실험·멀티플레이 끔, 매니페스트 2, 엔진 하한 `[1,26,70]`, 안정판 `@minecraft/server` 2.12.0과 `@minecraft/server-ui` 2.4.0. [생성기](night-ferry.mjs) · [대화](night-ferry.js) · [관측기](night-ferry-probe.js) · [기록](results/night-ferry.json) · [네이티브](../../native-notes/addon-runtime/night-ferry.md) · [검사](../../scripts/night-ferry.test.mjs)

### 바로 실행하기

`node trials/addon-runtime/night-ferry.mjs "$out/ferry"`를 새 경로에서 실행한다. `NightFerry.mcaddon`은 플레이어용 행동 팩과 리소스 팩 한 쌍이다. `ferry`가 배포용, `decklab`이 관찰용이다. 위의 `world.mjs`로 새 월드마다 한 쌍만 넣었다. 생성된 배포 파일 내부와 세 번째 실행의 월드 속 팩 파일을 비교했다. 가져오기 화면은 시험하지 않았다. 물과 부두는 배경으로 따로 만들었으며 작동에는 필요 없다.

1. 플레이어가 [채팅에서](../../static/img/design/addon-runtime/night-ferry-command.jpg) `/scriptevent aw:ferry open`을 실행한다. [오른쪽](../../static/img/design/addon-runtime/night-ferry-start.jpg)에서 [가운데](../../static/img/design/addon-runtime/night-ferry-rest.jpg)로 들어오는 동안 웅크리면 [취소](../../static/img/design/addon-runtime/night-ferry-cancel.jpg)된다. 중단 명령은 `/scriptevent aw:ferry cancel`이다.
2. 다시 열고 80틱 뒤 [폼](../../static/img/design/addon-runtime/night-ferry-form.jpg)에서 첫째와 둘째를 각각 선택해 [항구](../../static/img/design/addon-runtime/night-ferry-lantern.jpg)와 [등대](../../static/img/design/addon-runtime/night-ferry-route.jpg)를 확인한다. 셋째나 Esc도 시험한다. 입력 권한만 잠그며 실제 항로 이동은 없다.
3. 도입부에 [인벤토리](../../static/img/design/addon-runtime/night-ferry-busy.jpg)를 열어 80틱 이후 닫는다. [초기판에 겹친 그림](../../static/img/design/addon-runtime/night-ferry-stale.jpg)을 [최종판에서는 지웠다](../../static/img/design/addon-runtime/night-ferry-cleared.jpg). 곧바로 `/title @s title Welcome back`을 실행해 [일반 제목](../../static/img/design/addon-runtime/night-ferry-welcome.jpg)도 확인한다.

### 관찰용 월드

**권한을 바꾸는 실험 명령은 다른 기능이 없는 폐기용 `decklab` 월드에서만 쓴다.** 플레이어가 `/scriptevent aw:deck prior`처럼 마지막 인수를 바꿔 호출한다. `normal`은 검사 권한 모두를 켜는 대조군 준비용이다. 이 명령과 로그 출력은 배포용에 없다.

- `prior`는 Camera·MoveLeft·Jump만 끈다. `open`은 앞의 `aw:ferry`로 호출한다. 폼을 닫은 뒤 또는 `UserBusy` 뒤 값을 확인해 `01101011111`인지 본다. `normal`로 초기화하고 `group`(Movement만 끄기), `lateral`(LateralMovement만 끄기)을 한 번에 하나씩 시험한다. 각 조건에서 이동과 시점을 다시 확인한다.
- 위 세 조건 및 기본값에서 `/tp @s 0.5 -60 0.5 0 0`으로 자리를 맞췄다. 이 좌표는 시험용 평지의 지면 높이에 맞춘 것이다. 서바이벌에서 W 또는 왼쪽을 약 640ms 누르고 시점을 함께 돌렸다. 각 구간 앞뒤에 `free-pre`, `free-post` 등으로 표시했다. 점프는 약 200ms 눌렀고 키를 놓은 직후 `mid` 위치도 읽었다. `reset` 실행의 첫 자유 이동은 좌표와 시점이 그대로여서 원인을 판정하지 않았다. `free-repeat-post`와 `released-repeat-post`는 둘 다 `[-0.578,-60,3.071]`, `held-repeat-post`는 `[0.5,-60,0.5]`였다.
- `short`는 15틱에 폼을 열고 120틱에 권한을 복원한다. [만료 뒤 남은 폼](../../static/img/design/addon-runtime/night-ferry-timeout.jpg)을 클릭해 `late`만 생기는지 본다. 기본은 각각 80틱과 1,200틱이다. 도입부 중 저장하고 나가는 첫 시험에만 `long`(600틱 도입부)을 썼다. 이후 두 번은 기본 도입부에서 나갔다. 폼을 띄운 채 메뉴로 돌아가는 경우에는 `UserClosed`가 먼저 왔다.
- `prior` 후 도입부에서 저장하고 재입장하면 세 번 모두 `before-spawn`에 표식 22가 남았고 권한은 이미 전부 켜져 있었다. 이어 `recovered`에서 표식을 지웠다. 로컬 월드 종료 때 `leave` 행이 없었다. 원격 이탈 이벤트와 강제 종료는 미검증이다. 스폰 전후의 기록으로 장기 잠금 복원을 보장하지 않는다.

### 기록 읽기

`initial`은 217행, `blank`는 140행, `reset`은 202행이다. 세 번 모두 종료 후 `AW-FERRY` 로그를 확인했다. `initial`에서 첫 등대 선택만 크리에이티브, 이후 동작과 다른 두 실행의 관측은 서바이벌이다. `/scriptevent aw:deck dump`로 보낸 기록 중 `change`를 제외한 수신 71·59·87행도 로그에 같은 순서로 있었다. 입력 권한 이벤트 `change`의 `detail`은 범주 번호와 활성 여부다. `bits`는 `controls`의 순서대로 켜짐 1, 꺼짐 0이다. `mask`는 시작 때 켜져 있던 첫 여섯 항목의 복원 표시다. 비어 있으면 `null`이다.

`initial`은 도입 중단 때만 공백 제목을 보냈다. `blank`는 폼 충돌과 오류에도 한 틱 공백을 보냈다. 이때 이후 일반 제목도 너무 빨리 사라졌다. 최종 `reset`은 종료 때 `title @s reset`을 추가해 기본 시간으로 돌아간다. 다른 제목의 맞춤 시간까지 보존할 수는 없다.

`packets`의 `blankLab`, `blankStarter`, `resetStarter`는 해당 조건에서 수신한 `UpdateClientInputLocks.Locks`다. 세 번째 배포용 조건은 등대 → 웅크리기 → 인벤토리 → 항구 순이었다. `resetTitles`는 이 네 대화와 중간의 일반 제목에 해당하는 `SetTitle`의 동작 번호, 텍스트, 세 시간 값이다. `images`는 `static/img/design/addon-runtime/night-ferry-<img>.jpg`와 연결한다. `cabin`은 1920×1034 클라이언트에서 캡처 직후 별도로 읽은 패널의 X·Y·너비·높이다. 화면과 좌표 조회는 같은 프레임이 아니다.

## seat-choice

[생성기](seat-choice.mjs) · [부착·정리](seat-choice.js) · [시험장](seat-choice-lab.js) · [77행과 재시작 9행](results/seat-choice.json) · [네이티브 대조](../../native-notes/addon-runtime/seat-choice.md)

**축약 예제.** `node trials/addon-runtime/seat-choice.mjs SeatChoice.mcaddon --demo`로 만든다. 빈 월드에 BP와 RP를 적용하고 평평한 바닥 위에서 `/summon aw:shuttle ~ ~ ~3 0 0`을 실행한다. 맨손으로 의자 하나를 조준해 우클릭한다. 웅크려 내린 뒤 다른 곳을 누른다. 별도 월드에 두 팩의 내부 파일을 그대로 넣고 [분홍](../../static/img/design/addon-runtime/seat-choice/demo-rose.png) → [청록](../../static/img/design/addon-runtime/seat-choice/demo-aqua.png) → [주황](../../static/img/design/addon-runtime/seat-choice/demo-gold.png) 순으로 탔다. 이 팩에는 운전 기능과 시험용 조작이 없다. 운영체제 가져오기는 미측정이다.

**실측.** Windows 정식판 1.26.71.1 로컬 생존, `@minecraft/server` 2.12.0, BP·RP 한 쌍, 실험 기능 꺼짐. `node trials/addon-runtime/seat-choice.mjs seat-lab`으로 만든 시험장 팩은 원점 근처의 바닥과 벽, 모드·카메라·HUD·플레이어 위치·게임 규칙과 시험 엔티티를 변경한다. 폐기용 월드에서만 `/scriptevent aw:seat start`로 시작한다. 이어서 같은 명령의 `start` 부분을 아래 인자로 바꾼다. `aim`은 조준만 한다. 맨손으로 우클릭하고 하차할 때는 웅크리기를 직접 누른다. 차량은 왼쪽 0, 오른쪽 1이고 의자는 청록 0, 주황 1, 분홍 2다.

| 비교 | 재현 | 관측 |
| --- | --- | --- |
| 단일 차체 | `bench` → `aim 0 2` → 우클릭 → `view 0`. 하차 후 `guest 0 0`으로 몹을 태우고 반복 | 분홍을 눌러도 청록에 앉았다. 먼저 청록에 탄 몹은 가운데로 옮겨졌다. |
| 나눈 의자 | `pair` → `guest 0 0` → `aim 0 0` → 우클릭 → `view 0`. 이어 `aim 0 1` → 우클릭 → `view 0` → `drop 0` | 찬 의자는 거절됐다. 주황을 눌러 앉은 플레이어는 몹이 사라져도 자리를 유지했다. |
| 나란한 두 대 | `pair` → `aim 1 0` → 우클릭 → `guest 0 1` → `all` → `turn 1 -60` → `shift 1 2` → `remove 0` → `count` | 오른쪽의 청록 의자와 승객은 차체를 따라갔다. 왼쪽의 의자 세 개만 사라지고 몹은 내렸다. |
| 저장과 제거 | `pair` → `aim 0 2` → 우클릭 → `guest 1 1` → `all` → `count` → 저장·게임 재시작 → `return` → `all` → `count` → `remove 0` → `count` | 재실행 직후 의자 여섯 개와 연결이 남았다. 플레이어가 탄 차량을 없애자 플레이어가 내리고 의자 세 개가 남았다. |

각 명령은 10틱 뒤 상태를 기록하므로 간격을 둔다. `count`의 목록에는 `seat_guest`도 있다. [그림](../../static/img/design/addon-runtime/seat-choice/)과 `[seat]` 기록에서 우클릭 대상, 직속 탈것과 그 위 차체를 구별한다. 두 사람이 동시에 누르거나 플레이어가 운전하는 경우, 부분 언로드와 의자만 파괴한 경우는 측정하지 않았다. 최종 시험과 축약본 모두 콘텐츠 오류는 없었다.

## roe

Use [the egg placement trial](roe/README.md) with `node trials/addon-runtime/roe/build.mjs swim tide-out`. A fresh flat Creative test world with commands enabled and empty space overhead is required. `/scriptevent roe:test start` builds nine permanent pools, records `AW roe` for 240 ticks and moves the camera. Restore it with `/camera @s clear`.

On Windows retail 1.26.71.1, water above sand admitted waterlogged turtle eggs at both tested depths. Dry sand still qualified when only clay and water were listed. The five native stages and the separate scripted placement stage have [54 results](results/roe.json). [Default lists and comparisons](../../native-notes/addon-runtime/roe.md) · `node --test scripts/roe.test.mjs`.

## switchyard

[경비병과 공격자 생성기](switchyard.mjs) · [실험용 스크립트](switchyard-lab.js) · [회차 기록](results/switchyard.json) · [네이티브 판독](../../native-notes/addon-runtime/switchyard.md)

```sh
node trials/addon-runtime/switchyard.mjs SentryDrill.mcaddon
node trials/addon-runtime/switchyard.mjs sentry-demo
node trials/addon-runtime/switchyard.mjs sentry-lab lab
node --test scripts/switchyard.test.mjs
```

2026-12-29 Windows 정식판 1.26.71.1, 명령을 허용한 로컬 평지, 실험 기능 끔, 월드마다 BP·RP 한 쌍. 배포용 팩과 계측용 팩은 별도 월드에 적용한다. 만들어지는 폴더에는 월드용 팩과 활성 목록이 있다.

### 스크립트 없는 시연

비어 있는 평지에서 크리에이티브로 진행한다. 소환은 체험자 발 위치를 기준으로 한다. 두 표적과 경비병을 동시에 보려면 +Z 앞과 좌우를 각각 12블록 이상 비우고 `/tp @s ~ ~ ~ 0 0`으로 시선을 맞춘다. 배치를 시작하거나 치울 때는 반경 24 안에 있는 예제 전용 `aw_drill` 패밀리를 정리한다. 같은 공간에 시험을 겹치지 않는다.

1. `/function switchyard/first`로 기본 경비병을 놓고 `/function switchyard/orange`를 실행한다. 경비병이 주황색을 때릴 때까지 기다린다.
2. `/function switchyard/cyan`으로 청록색이 경비병에게 피해를 주게 한다. 첫 경비병의 반격 상대를 확인한다.
3. `/function switchyard/last`로 다시 놓고 같은 순서로 시험한다. 반격 그룹을 피격 시 다시 적용한다. 두 표적의 입력 순서도 바꿔 본다. `/function switchyard/clear`로 정리한다.

### 플레이어가 먼저 때리는 대조

깨끗한 시험용 평지에서만 진행한다. 표면 Y=-60에서 `/fill -1 -60 -3 1 -58 -2 glass`와 `/fill 0 -60 -2 0 -59 -2 air`로 뒤가 막힌 받침벽을 둔다. 플레이어를 향한 반격이 계속될 때 밀려나지 않게 한다.

1. `/difficulty normal`, `/effect @s resistance 1600 4 true`, `/gamemode survival @s`를 적용한다.
2. `/tp @s 0.5 -60 -5.5 0 0`에서 `/function switchyard/first`를 실행한다. `/tp @s 0.5 -60 -1.5 0 12` 후 빈손으로 경비병을 한 번 때린다. 플레이어에 대한 반격 여부를 먼저 확인한다.
3. `/function switchyard/cyan`을 한 번 실행하고 어디로 향하는지 본다. `/function switchyard/clear`로 정리하고 2단계의 `first`를 `last`로 바꿔 반복한다. `/difficulty peaceful`에서도 각각 새로 배치해 시험한다. 끝나면 난이도와 모드를 복구하고 `/effect @s clear resistance`로 저항을 해제한다.

`demo.runs`의 `AB`, `BA`는 두 색 표적, `PB`는 플레이어와 청록색이다. `sentryHurt`의 두 번째 순번 전후로 `contact`를 나눈다. 경비병의 공격 동작과 상대의 피격 신호가 이어진 쌍을 남겼다. 저항을 준 플레이어의 체력 감소량으로 해석하지 않는다. 수동 조작의 간격이 다르므로 적중 횟수로 공격 속도를 비교하지 않는다.

### 자동 측정

`@minecraft/server` 2.12.0을 사용하는 `lab` 팩을 적용한다. 플레이어는 `/tp @s 0.5 -60 -5.5 0 0`, 위에서 내려다보려면 `/camera @s set minecraft:free pos 0.5 -48.5 1.9 rot 90 180`을 실행한다. 끝나면 `/camera @s clear`로 되돌린다. 위치와 절대 좌표는 평지의 표면 Y=-60을 전제로 한다.

- `/scriptevent aw:switchyard ` 뒤에 기록 파일의 `commands`를 한 묶음씩 붙여 보낸다. 각 묶음의 `off` 기록 후 다음 것을 시작한다. 한 시험은 `행동:공격순서:간격:근접시점`이다. 예를 들어 `/scriptevent aw:switchyard series plain:ab:38:early,inline:ab:38:early`로 기본형과 즉시 재적용을 비교한다.
- A와 B는 인공지능이 없는 표적이다. `applyDamage`에 근접 공격 원인 `entityAttack`과 실제 공격자 객체를 준다. `hit`은 호출 반환값, `hurt`는 경비병이 입은 피해, `contact`는 경비병이 반격해 입힌 피해다. 두 번째 `hit`이 있어도 `hurt`가 한 건이면 목표 전환에 실패한 시험으로 세지 않는다.
- `early`는 첫 피해 15틱 전에 근접 행동을 추가한다. 다른 숫자는 마지막 요청 이후에 근접 행동을 추가하기까지의 틱 수다. `signals`의 `found`와 `lost`는 획득과 이탈만 나타낸다. 실험 스크립트에서 `aw:sense`로 요청한 목표의 태그와 시선, 몸 각도는 피격자를 식별하는 근거로 쓰지 않았다.
- 수동 시험은 `/scriptevent aw:switchyard set inline` 뒤에 같은 접두어로 `go`, `b`, `a`, `off`를 차례로 보낸다. `plain`도 비교한다. 수동 입력 61~64회차는 60회 자동 통계와 분리했다. 63회차에는 첫 상대를 잃고 나서 다음 입력이 들어왔으므로 두 상대가 살아 있는 대조로 쓸 수 없다.

## vane

[Build the signal and moving board](vane/README.md) with `node trials/addon-runtime/vane/build.mjs bench vane-out`. In a fresh Creative world summon `vane:signal`, then run `/event entity @e[type=vane:signal,c=1] vane:on`. No script or experiments. The `turn` variant offsets the emitter. Keep `legacy` and `flags` in separate disposable worlds because they deliberately provoke controller errors.

On Windows retail 1.26.71.1, omitting `bind_to_actor` attached the emitter. Explicit true was rejected. A moving actor or bone left visible old spots without local space. With local position the same dots appeared only at the new location. Existing long-lived particles could remain after state exit. [Screen positions](results/vane.json) · [Local space and rate](../../native-notes/addon-runtime/vane.md) · `node --test scripts/vane.test.mjs`.

## loft-box

[생성기](loft-box.mjs) · [보관함 부착](loft-box.js) · [시험장](loft-box-lab.js) · [좌표·수량과 55회 화면 관찰](results/loft-box.json) · [네이티브 대조](../../native-notes/addon-runtime/loft-box.md)

**축약 예제.** `node trials/addon-runtime/loft-box.mjs LoftBox.mcaddon --demo`로 만든다. BP와 RP를 둘 다 적용한 빈 평지 월드에서 아래 세 줄을 실행한다. Y 64에 설 수 있는 바닥을 기준으로 모두 같은 높이에 의자가 보인다. [배치](../../static/img/design/addon-runtime/loft-box/demo-all.png) 왼쪽부터 원래 좌석, 기준점을 높인 모델, 보관함을 태운 모델이다. 하차할 때 떨어질 수 있어 시험은 피해를 막을 수 있는 곳에서 한다.

```mcfunction
summon aw:loft_fixed -4.5 64 0.5 0 0
summon aw:loft_raised 0.5 67 0.5 0 0
summon aw:loft_lift 5.5 64 0.5 0 0
```

예를 들어 가운데에 사과 일곱 개를 넣고 올라탄다. 인벤토리 키로 창을 열고, 닫은 다음 웅크려 내린다. 아래 두 줄에서 `loft_raised`를 `loft_fixed` 또는 `loft_pod`로 바꾸면 다른 두 방식과 비교할 수 있다. `loft_lift`에 붙은 주황 보관함이 `loft_pod`다. 새 월드에 각 한 대만 놓는 조건이다. 첫 번째 칸에 기존 물건이 있으면 덮어쓰는 명령이다.

```mcfunction
replaceitem entity @e[type=aw:loft_raised,c=1] slot.inventory 0 apple 7
ride @s start_riding @e[type=aw:loft_raised,c=1] teleport_rider
```

**실측.** Windows 정식판 1.26.71.1, 로컬 생존, 키보드·마우스, `@minecraft/server` 2.12.0, BP·RP 한 쌍, 실험 기능 꺼짐. `node trials/addon-runtime/loft-box.mjs loft-lab`으로 생성한 시험장은 바닥·벽을 원점 주변에 설치하고 플레이어 위치·HUD·카메라·게임 모드·피해 저항·게임 규칙을 바꾼다. 시험 엔티티와 넣어 둔 아이템도 제거하므로 폐기 월드 전용이다. `/scriptevent aw:loft start`를 보낸 뒤 같은 앞부분에 아래 인자를 붙인다. 생성 후 12틱 이상 기다리고 직접 인벤토리 키를 누른다. 1초 이상 뒤 열린 화면이 `small_chest_screen`인지 `hud_screen`인지 확인한다. 유지된 창은 직접 닫는다.

| 인자 | 조건과 관찰 |
| --- | --- |
| `slot zero`, `tower fixed`, `tower big` | 원점은 유지. 높은 좌석은 닫힌다. 폭 6, 높이 8로 늘려도 닫힌다. `tower boat`, `tower mine`, `tower horse`도 키 입력 후 HUD였다. 해당 세 형식의 초기 창과 수납 기능은 구분하지 않았다. |
| `tower raised`, `tower lift` | 전자는 모델·좌석을 내려 놓고 원점만 3블록 높였다. 후자는 원래 좌석에 별도 보관함을 태웠다. 첫 칸 사과를 빠른 이동하고 닫은 뒤 `check moved7`, `check moved14`로 수량을 확인했다. 보관함은 각각 0, 플레이어는 7 → 14였다. `view`와 `reset`으로 외부와 탑승 시점을 바꾼다. |
| `slot x558`, `slot x559` | X 5.58 유지, 5.59 닫힘. Z도 같다. `y457`과 `y458`은 발 높이 기준이다. 좌석 Y는 각각 4.97, 4.98이다. `d449`와 `d450`은 Z를 2.3으로 고정해 좌석 Y만 바꾼다. `r476`과 `r477`은 발 기준 거리의 60%를 X, 80%를 Y에 쓴다. 각 쌍에서 앞의 창만 유지됐다. |
| `slot x558` 뒤 `/tp @e[type=aw:loft_seat,c=1] 0.9 64 0.5` | 같은 자리 수치에서 닫힘으로 뒤집혔다. `x559` 뒤 X 0.1이면 유지, `y457` 뒤 원점 `0.5 64.8 0.5`면 닫힘으로 뒤집혔다. 각각 `check`를 보내 좌표를 읽는다. |

자세한 화면 확인 시간은 입력·호출 지연을 포함한다. HUD만 남았다는 사실로 모든 사례에서 같은 패킷이 오갔다고 결론내리지는 않았다. `tower fixed` 한 번은 같은 창의 첫 열기와 닫기 사이가 약 0.56초였고 닫는 키를 누르지 않았다. 터치·실물 패드, 움직이는 차체의 경계, 서버 멀티플레이와 물품 보존 처리는 미측정이다.

**입력 전환.** 추가 시험에서 `slot x549`에 탄 채 마우스를 움직여 키보드로 열고 닫았다. 가상 패드의 RB·LB를 눌러 단축바 위치를 바꿨다가 되돌리고 Y로 열었다. HUD로 돌아오면 마우스를 다시 움직여 키보드 인벤토리 키를 눌렀다. 키보드만 유지됐고, `slot x548`에서는 둘 다 유지됐다. 마우스를 같은 좌표로 옮겨 입력을 되돌리려던 이전 시험의 `x558` 한 건은 키보드로 눌러도 닫혔다. 실제 모드 전환 시점은 확정하지 못했다.

두 팩의 내부 파일을 그대로 활성화한 별도 월드에서도 명령으로 소환·탑승하고 [7개](../../static/img/design/addon-runtime/loft-box/demo-seven.png)와 [14개](../../static/img/design/addon-runtime/loft-box/demo-fourteen.png)를 확인했다. 원래 배치는 HUD로 돌아왔다. 초기 축약본의 제목이 ‘알 수 없음’이어서 빈 이름에 `Loft`를 넣고 두 대안에서 모두 다시 확인했다. 최종 월드의 콘텐츠 로그에는 오류가 없었다. 운영체제의 파일 가져오기 화면은 거치지 않았다.

## trail-note

Windows 정식판 1.26.71.1, 로컬 서바이벌 평지, 실험·멀티플레이 끔, 명령 허용. 키보드·마우스 경로를 시험 도구로 조작했다. 매니페스트 2, 엔진 하한 `[1,26,70]`, 안정 `@minecraft/server` 2.12.0과 `@minecraft/server-ui` 2.4.0. [생성기](trail-note.mjs) · [도구](trail-note.js) · [단일 카드](trail-marker.js) · [관측기](trail-note-probe.js) · [결과](results/trail-note.json) · [화면 플래그와 패킷](../../native-notes/addon-runtime/trail-note.md) · [검사](../../scripts/trail-note.test.mjs)

### 세 가지 실행 예제

`node trials/addon-runtime/trail-note.mjs "$out/trail"`을 새 경로에서 실행한다. 위 `world.mjs`에 `"$out/trail/guide"`처럼 하나씩 주고 각 월드에 그 팩만 넣었다. 세 압축 파일의 내부 팩 파일과 월드에 넣은 파일을 비교했다. 가져오기 화면은 시험하지 않았다.

| 파일 · 폴더 | 순서와 확인점 |
| --- | --- |
| `TrailNote.mcpack` · `guide` | 행동 팩만 켠다. 시계를 들고 웅크리기를 한 번 눌렀다 놓으면 [좌표](../../static/img/design/addon-runtime/trail-note-clock.jpg)가 나온다. 나침반을 들고 반복하면 [일반 폼](../../static/img/design/addon-runtime/trail-note-compass.jpg)이 열린다. 둘째 항목에서 각도를 확인하고 다시 열어 Esc로 닫는다. |
| `TrailMarker.mcaddon` · `pin` | 플레이어가 `/scriptevent aw:pin open`을 실행하고 [버튼](../../static/img/design/addon-runtime/trail-note-pin.jpg)이 뜬 뒤 W를 누른다. Tab을 누르면 [현재 좌표](../../static/img/design/addon-runtime/trail-note-pin-response.jpg)를 표시한다. 다시 열고 같은 명령을 반복해도 새 요청이 더 생기지 않았다. `/scriptevent aw:pin cancel`로 중단했다. |
| `TrailOverlay.mcaddon` · `overlay` | 같은 열기 명령을 실행한 뒤 E로 [기본 인벤토리](../../static/img/design/addon-runtime/trail-note-overlay.jpg)를 연다. Tab을 누르고 바로 E로 닫으면 [좌표](../../static/img/design/addon-runtime/trail-note-overlay-tab.jpg)가 보인다. 다른 요청에서는 클릭 후 약 390ms 만에 E를 보냈을 때 응답이 없었다. 인벤토리를 다시 열고 포인터를 버튼 위로 옮긴 뒤 클릭을 따로 보내면 응답과 액션바 패킷이 왔다. |

두 `.mcaddon`은 각자 **다른 폼이 없는 새 연습 월드**에만 쓴다. 행동 팩과 리소스 팩을 함께 켠다. 서버 폼 화면을 일괄 변경하고, 대기 중 취소 명령은 해당 플레이어의 다른 폼도 닫을 수 있다. Esc는 일시정지를 열 수 있다. 두 팩 모두 위치를 저장하지 않는다.

### 관찰용 월드

나머지 폴더는 실험용이다. `plain`은 행동 팩만 쓰고 나머지는 행동 팩과 리소스 팩 한 쌍씩이다. 바닐라 외 다른 팩은 없다. 명령은 플레이어가 보낸다. 관측에는 채팅창을 따로 열지 않고 플레이어 명령을 전달하는 시험 도구를 썼다. `/scriptevent aw:trail open`은 버튼 하나, `close`는 열린 폼 닫기다. `start-name`과 `stop` 사이의 이동 벡터·좌표·슬롯·응답을 `AW-TRAIL` 로그에서 비교한다. `peek`은 마지막 8행을 재표시한다. 직접 채팅창을 여는 방식으로는 인벤토리 위의 요청이나 키를 계속 누르는 순서를 그대로 재현할 수 없다.

1. `/tp @s 0.5 -60 0.5 0 0`과 1번 칸에서 출발한다. W 약 0.7초, 시점 이동, 숫자 4를 폼 전후로 반복한다. `plain`과 `menu`에서는 Z 0.5, 회전 0도에 머물렀다. `walk`와 `grab`은 3.298 또는 3.314까지 이동하고 22.17도 회전했다. 네 경우 모두 폼에서 1번 칸을 유지했다. `menu`에서 Tab과 클릭·Enter는 모두 첫 행을 제출했다. `walk`와 `grab`에서 클릭은 제출되지 않았고 Tab은 제출됐다. `walk`의 `w-key`, `w-submit`, `w-open`은 W를 누른 채 일반 Tab, Tab으로 제출, 폼 열기를 각각 수행한 구간이다. 제출과 열기 뒤에는 W를 다시 눌러야 걸었다.
2. `plain`과 `menu`에서 E로 인벤토리를 열고 폼을 요청하면 한 틱 뒤 `UserBusy`가 왔다. `walk`에서 폼을 먼저 열고 E → Tab → E → Tab 순으로 보내면 마지막 Tab이 제출됐다. 한 시도에서는 일시정지가 끼어들어 재개 후 다시 보냈다. `bag`은 인벤토리의 `is_showing_menu` 자체를 껐다. 폼이 올라오지만 E와 닫기 버튼으로 인벤토리를 닫지 못했다. 배포용으로 쓰지 않는다.
3. `below`와 `both`는 기본 인벤토리에서 폼을 계속 그린다. 화면 설정의 차이는 `always_accepts_input` 하나다. `below`에서는 인벤토리에서 Tab을 눌러도 응답이 없었다. `both`에서는 [선택 0](../../static/img/design/addon-runtime/trail-note-both-after.jpg)이 왔다. 다음 요청에서 클릭 → [시계 이동](../../static/img/design/addon-runtime/trail-note-both-move.jpg) → Tab 순으로 보내니 폼 2에 대한 응답 패킷은 둘, 스크립트 선택은 하나였다. E로 돌아왔다. 세 번째 요청에서는 먼저 시계를 되돌리고 E를 누른 후 Tab을 보냈다. 두 번의 시계 이동에 쓰인 네 `ItemStackResponse`의 상태는 모두 0이었다.
4. `badge`와 `dummy`에서는 실제 요청이 없는 버튼을 누른다. 메뉴 버튼 이름과 바인딩을 붙여도 폼 응답은 없었다. `badge`의 8번 칸과 `menu`의 인벤토리 닫기 같은 로컬 동작은 성공했다. `dummy`에서 실제 폼을 열고 Tab을 누르면 선택 0이 왔다. `bars`와 `quiet`은 폼의 로딩 막대를 끈 채 HUD의 `$use_loading_bars`만 바꾼다. 같은 폼을 열고 4초 이상 기다려 [막대 있음](../../static/img/design/addon-runtime/trail-note-bars.jpg)과 [없음](../../static/img/design/addon-runtime/trail-note-quiet.jpg)을 비교한다.
5. `plain`에서 시계와 나침반을 준비한다. W를 누른 채 시계로 위치를 보고, 웅크리기 도중 칸을 바꾼 뒤 놓고, 나침반 메뉴에서 둘째 행을 고른다. 시계 사용 구간은 이동 벡터가 23틱 동안 0이 아니었다. 칸을 바꾼 경우 메뉴가 뜨지 않았다.

### 수치 읽기

결과의 `rows`는 스크립트 282행이다. `pairs`는 이 중 28개 요청과 선택·취소 기록, `starter`는 예제 팩의 6개 요청이다. 수신 요청 34개, 발신 응답 패킷 35개다. `packetGroups` 한 묶음 안에서만 패킷 순번을 비교한다. `bytes`는 캡처 도구가 보고한 길이다. 첫째는 요청, 나머지는 순서대로 응답이다. 길이로 선택 번호를 판정하지 않았다. 로그의 슬롯은 1부터, 아이템 패킷의 슬롯은 0부터 센다. `actionBars`와 `stack`은 두 번째와 세 번째 실행에서 필요한 필드만 골랐다. `observations`는 눈으로 확인한 화면과 입력 순서다. 한 월드 안에서도 명령이 전달되는 시점에 따라 응답이 구간 표시보다 먼저 들어올 수 있다. 단축키와 마우스가 다른 창에도 전달되는 범위, 운영체제 커서 포획, 물리 마우스 직접 입력, 터치, 게임패드, 원격 서버는 미검증이다.

## pact

[진영 간 근접 피해](../../docs/content/entities.mdx#gate-melee-damage-by-both-target-families) · [측정값](results/pact.json) · [네이티브 판정](../../native-notes/addon-runtime/pact.md)

Windows 정식판 1.26.71.1 로컬 평지 크리에이티브, 명령 허용, 실험 기능 끔. BP·RP 한 쌍을 적용한 별도의 새 월드에서 각각 시험한다. 최소 엔진과 엔티티 형식은 1.26.70이다. 네 변형은 엔티티 ID를 공유한다. 함께 켜지 않는다.

```sh
node trials/addon-runtime/pact.mjs PactPair.mcaddon
node trials/addon-runtime/pact.mjs PactLab lab
node trials/addon-runtime/pact.mjs PactTiming timing
node trials/addon-runtime/pact.mjs PactHold hold
node --test scripts/pact.test.mjs
```

### 스크립트 없는 예제

1. 예제의 BP·RP를 켜고 트인 평지에서 +Z를 본다. `/function pact/start`는 24칸 안의 `aw_pact`를 정리한 뒤 주황색, 청록색, 중립 개체를 소환한다. 이때 주황색만 상대 진영을 노린다. 시험에서는 `/tp @s 0.5 -60 -5.5 0 0`에서 시작했다.
2. `/function pact/test`는 양방향으로 각각 피해 2를 시도한다. 안테나는 상대 진영을 노리는 상태다. ×는 마지막 차단, +는 마지막 허용이다. `both`로 변경한 뒤 두 안테나를 확인하고 `test`를 반복한다. 명령 앞에는 각각 `/function pact/`를 붙인다.
3. `hold`, `test`, `resume`, `test` 순서로 결과를 확인한다. `none`은 양쪽 목표 후보를 모두 빼고 `one`은 초기 목표 후보를 복원한다. `melee`는 주황색에게 실제 근접 행동을 붙인다. 이동한 뒤 `both`와 `hold`를 비교하고 `clear`로 끝낸다. 측정값의 `demo.screens` 행은 사진 이름 뒤에 실행한 함수가 순서대로 나온다. 한 장면은 마지막 명령 뒤의 모습만 보여 준다.
4. 이 월드의 `AddActor`로 세 개체를 확인했다. 정리 전까지 이들의 `ActorEvent` 중 유형 2는 주황색 2건과 청록색 8건이었다. 공격 동작과 피격을 구분한다. 체력은 아래 별도 계측 월드에서만 읽었다.

### 계측 월드

폴더 출력의 두 팩과 월드 팩 목록을 해당 새 월드에 적용한다. `@minecraft/server` 2.12.0을 사용한다. 평지 바닥의 윗면이 Y=-60인 곳에서 위 좌표에 서고 `[pact]` 출력의 `done`을 확인한 뒤 다음 명령을 실행한다.

- `lab`에서 아래 두 명령을 차례로 실행한다. a는 주황색, b는 청록색, c는 같은 청록 진영의 다른 개체, x는 중립이다. `bx`는 주황색이 b를, 청록색이 x를 노리게 한다. 공격 순서의 `ab`는 a가 b를 공격한다는 뜻이다. 66회에 걸쳐 각각 네 번의 피해 요청을 대조한다. `manual.commands`는 같은 월드에서 `/scriptevent aw:pact ` 뒤에 붙이는 별도 수동 시험이다. `drive`부터는 AI 공격이다. 직접 요청과 합산하지 않는다.
- `timing`에서 `/scriptevent aw:timing measure 2`를 실행한다. 후보 변경과 피해 시도의 간격을 0·1·2·3·5·7·10·11·15·20틱으로 바꿔 두 차례씩 측정한다. 0은 같은 콜백에서 처리한다.
- `hold`에서 `/scriptevent aw:hold measure`를 실행한다. 태그 없음, 주황색, 청록색, 양쪽에 휴전 태그를 붙인 네 조건과 목표 후보 세 조건을 대조한다. 0·1·15틱에 각각 시험하고 첫 피해 시도 18틱 뒤 휴전 해제와 피해를 같은 틱에 실행한다. `eachHealth`는 양쪽에서 똑같이 확인한 개별 체력이다. 각 행의 신호 시점은 후보를 바꾼 틱 기준이다.

```text
/scriptevent aw:pact series open,closed,other,has ba,xx,nn ab,ba,xa,ca
/scriptevent aw:pact series family,exact,actor,focus,mirror,twin,acquired,direct,flag ba,xx,bx,xa,ca,nn ab,ba,xa,ca
```

이 구성은 한 진영에 여럿이 속하는 교전용이다. 일대일 상대의 식별이나 발사체의 소유자 비교는 다루지 않는다.

## rover-steer

[생성기](rover-steer.mjs) · [운전 스크립트](rover-steer.js) · [시험장](rover-steer-lab.js) · [입력과 좌표](results/rover-steer.json) · [이름 변경과 스크립트 바인딩](../../native-notes/addon-runtime/rover-steer.md)

**축약 예제**는 `node trials/addon-runtime/rover-steer.mjs RoverSteer.mcaddon --demo`로 만든다. 평지 시험 월드에서 두 팩을 함께 활성화하고 `/summon aw:rover_manual ~ ~ ~3 0 0`을 실행한다. [뒤쪽 주황색 표식](../../static/img/design/addon-runtime/rover-steer/board.png)을 향해 맨손 우클릭으로 탄다. W 또는 S로 전진·후진하고 A 또는 D로 좌우 회전한다. 옆을 봐도 주행 방향은 유지된다. 웅크리면 내린다. 이 축약 팩의 파일을 시험 스크립트 없이 별도 월드에 적용해 소환부터 하차까지 확인했다. 운영체제의 가져오기 절차는 시험하지 않았다.

**비교 시험장**은 `node trials/addon-runtime/rover-steer.mjs rover-lab`으로 만든다. 위의 `world.mjs` 절차로 폐기 월드에만 적용한다. 원점 부근 X/Z ±21의 바닥과 벽을 만들고 플레이어 위치, 게임 모드, HUD, 카메라와 게임 규칙을 바꾼다. 새 차량을 소환할 때 이전 시험 차량과 탑승 관계를 지운다. Windows 정식판 1.26.71.1, 로컬 생존, 키보드·마우스, BP·RP 한 쌍과 안정 `@minecraft/server` 2.12.0, 실험 기능 끔. 콘텐츠 로그에서 `[steer]`를 찾는다. `/scriptevent aw:steer start` 실행 후 같은 앞부분에 아래 인자를 붙인다. `spawn` 뒤 자동 탑승과 시작 기록까지 16틱 이상 기다린다.

| 인자와 조작 | 확인할 값 |
| --- | --- |
| `spawn ground` → `phase cross` → W 950ms → W를 누른 채 마우스 오른쪽 480카운트 → 1350ms 더 전진 → 손을 떼고 1260ms 이상 기다려 `wide end_cross` | [차체가 시선을 따라 회전](../../static/img/design/addon-runtime/rover-steer/ground.png). 촬영 명령은 결과 기록 후 카메라를 바꾼다. 감도에 따라 시선 각도는 다를 수 있다. |
| `spawn manual`, `spawn free`, `spawn idle`, `spawn old`로 각각 위 절차를 반복 | `manual`은 [차선을 따라 직진](../../static/img/design/addon-runtime/rover-steer/manual.png)했고 `idle`은 정지했다. 두 차량의 차체 yaw는 0도였다. `ground`, `free`, `old`의 차체는 플레이어와 같은 83.1469도였다. |
| `spawn manual` → `phase right` → D 725ms 후 W 1120ms → `view end_right` → `reset` → `phase left` → A 505ms 후 S 800ms → `view end_left` → `reset` | 차체 0 → 60 → 12도. 각 키를 놓고 다음 키까지 약 180ms 쉬었다. 웅크려 내리고 `check steppedout`, 다시 `again`과 `check reboarded`로 재탑승 후 각도를 읽는다. |
| `spawn manual 0 17.5` → `phase wall` → W 1810ms → `check wallstop` | Z 20 벽 앞에서 차체 중심 Z 19.285에 정지. 모델 앞부분은 충돌 상자보다 길다. |
| `spawn manual 170 -4` → `phase corner` → W+D 630ms → W만 520ms → 마우스 왼쪽 480카운트 → W만 840ms → 손을 떼고 `view end_corner` | W+D 입력 (−0.7071, 0.7071). 180도를 넘어 차체 −153.2304도, 플레이어 86.8445도로 끝났다. |

최종 실행 665행은 입력·탑승·각도·위치가 그대로인 틱을 생략한다. 주행 거리와 각도는 실제 입력이 걸린 틱 수에 따라 달라진다. `old`만 차량 정의가 `1.21.100`이고 나머지는 `1.26.70`이다. 초기에 이전 이름 `minecraft:input_air_controlled`를 `1.26.70`에 적용한 차량은 스키마 오류로 로드되지 않았다. 이 실패를 재현하려면 별도 출력 폴더에 `--invalid-air`를 붙인 뒤 `spawn air`를 쓴다. 초기 실행에서 다른 차량 네 대의 결과만 `earlyCross`에 남겼다. 최종 시험장과 축약 팩에서는 콘텐츠 오류가 없었다. 단일 운전자, 평지, 정면 벽 한 곳에서 본 동작이며 원격 월드·경사·수면·게임패드·터치는 미측정이다.

## band-finch

Windows 정식판 1.26.71.1 x64, 명령을 허용한 로컬 평지, 멀티플레이와 실험 기능 끔. 키보드·마우스 입력을 시험 도구로 보냈다. 각 월드에 행동 팩과 리소스 팩 한 쌍만 적용했다. 매니페스트 2, 엔진 하한 `[1,26,70]`, 엔티티 형식 `1.26.0`, 클라이언트 엔티티 `1.10.0`, 렌더 컨트롤러 `1.8.0`. [생성기](band-finch.mjs) · [모델과 팔레트](band-finch-art.mjs) · [관찰 스크립트](band-finch-probe.js) · [측정값](results/band-finch.json) · [네이티브 분석](../../native-notes/addon-runtime/band-finch.md) · [검사](../../scripts/band-finch.test.mjs)

### 세 월드 준비

`node trials/addon-runtime/band-finch.mjs "$out/birds"`로 새 폴더를 만든다. `world.mjs`의 첫 인수로 `"$out/birds/finch"`, `"$out/birds/blank"`, `"$out/birds/dyes"`를 하나씩 주고 서로 다른 월드를 만든다. 실측 때는 저장된 팩 목록과 각 팩 파일을 생성본과 대조했다. 세 폴더가 같은 엔티티 ID를 쓰므로 한 월드에 합치지 않는다. 입장 후 `/gamemode survival @s`로 바꾼다.

| 폴더 | 순서와 관찰점 |
| --- | --- |
| `finch` | 배포용 `BandFinch.mcaddon`에 들어가는 두 팩이다. 스크립트가 없다. `/summon aw:band_finch`와 `/summon aw:crest_finch`로 두 새를 서로 떨어뜨려 소환한다. 청록 염료, 분홍 염료, 밀 씨앗을 각각 3개씩 준비한다. 목띠새에 청록 2회, 야생 볏깃새에 분홍 1회, 씨앗 1회, 분홍 1회 순으로 우클릭한다. [입력 전](../../static/img/design/addon-runtime/band-finch-plain-red.jpg)과 [저장 후 재입장](../../static/img/design/addon-runtime/band-finch-plain-rejoin.jpg)을 비교하면 두 색이 바뀌고 세 품목은 2개씩 남았다. |
| `blank` | 기본 염색 목띠 TGA 알파 0. `aw:dye_chart` 한 마리에 염료 16개를 한 색씩 쓴다. 색이 바뀔 때 수량은 3→2, 검정 반복은 2→2였다. 첫 `filter`는 염색 전 빨강 14다. 이후 16개의 `filter`는 엔티티의 `color`와 `is_color`로 바꾼 `observed`가 모두 0–15 순으로 일치했다. `aw:band_finch`는 기본색이 14→11이 돼도 [목띠](../../static/img/design/addon-runtime/band-finch-mask-zero-blue.jpg)가 거의 그대로였다. |
| `dyes` | 기본 염색 목띠 TGA 알파 255. `aw:band_finch`에 파랑을 써서 [목띠](../../static/img/design/addon-runtime/band-finch-native-blue.jpg)가 바뀌고 [재입장](../../static/img/design/addon-runtime/band-finch-saved-blue.jpg)해도 남는지 본다. `aw:crest_finch`는 길들인 뒤 각 색을 따로 바꾸고 수량을 읽는다. `c-0`부터 `c-15`까지 각각 3→2였다. 크리에이티브에서는 옅은 회색(볏깃새)과 청록(목띠새) 모두 2→2였다. |

### 관찰 명령과 대조군

`blank`와 `dyes`만 안정 `@minecraft/server` 2.12.0을 쓴다. 새 연습 월드에서 플레이어가 다음 명령을 내린다. `AW-BAND` 콘텐츠 로그에서 `phase`별로 읽거나 `/scriptevent aw:finch peek`로 최근 여섯 행을 본다.

1. `/tp @s 0.5 -60 0.5 0 13`에서 시작한다. `/scriptevent aw:finch band_finch`로 3블록 앞에 한 마리를 만든다. 끝 인수로 `dye_chart`, `crest_finch`, `mix_finch`도 된다. 같은 위치에 새를 더 만들려면 먼저 기존 새를 옆으로 옮긴다.
2. 빠른 실행 칸을 비운 뒤 `/scriptevent aw:finch rack-a`로 0–7의 염료와 씨앗을 받는다. 8–15는 칸을 다시 비우고 `rack-b`를 쓴다. 각 칸에는 3개씩 들어간다. 테스트 월드 외에는 쓸 필요가 없다.
3. 한 마리를 조준하고 염료를 선택한다. `/scriptevent aw:finch step-c-0` → 한 번 우클릭 → `/scriptevent aw:finch read` 순서다. 끝의 `c-0`을 바꿔 가며 색을 하나씩 비교한다. 관찰 스크립트는 염색을 대신하지 않는다. `interact`의 `before`와 `after`는 그 상호작용에서 사용한 아이템의 전후 수량이다. `before` 행은 단계 명령을 보냈을 때 들고 있던 물건이라 나중에 칸을 바꾸면 서로 다를 수 있다. `settled`는 3틱 뒤다. `c-15`의 `aw:band`는 이벤트 당시 14, 이때 15였다. `blank`의 빠른 연속 입력 `guard-a`와 `guard-b`에는 회색과 청록 성공 기록이 없었다. `dyes`에서 개별 입력으로 둘 다 재현했다.
4. `aw:crest_finch`에 태그 없이 파랑을 쓰고 `/tag @s add aw.tailor`로 허용한 뒤 같은 색을 두 번 쓴다. `/tag @s remove aw.tailor`로 회수하고 초록을 시도한다. 밀 씨앗으로 길들인 뒤 초록을 두 번, 태그까지 다시 붙이고 보라를 한 번 쓴다. 권한이 없거나 같은 색이면 줄지 않았고 양쪽 권한을 가진 경우도 한 번만 줄었다. 태그를 빼고 검정으로 바꾼 뒤 저장하고 다시 들어왔다. 길들인 상태와 번호 15가 유지됐고 청록 9로 바꿀 수 있었다.
5. 실패 대조군 `aw:mix_finch`에는 기본 염색과 별도 상호작용을 함께 넣었다. 태그 없는 야생에서 파랑을 쓰자 밀 씨앗 없이도 기본색이 바뀌었다. 태그를 주고 초록을 세 번 쓴 `first-green`, `second-green`, `third-green`의 기본색/자체 속성/수량은 각각 13/14/2, 13/13/1, 13/13/1이었다. 이 엔티티와 견본은 배포 팩에 없다.

[16색 사진](../../static/img/design/addon-runtime/band-finch-palette.jpg)은 `/summon aw:crest_finch 0.5 -60 3.5 180 0 aw:paint_blue`처럼 소환 이벤트로 색을 지정한 별도의 배치다. 실제 우클릭과 구분한다. `pixels`와 `chart`는 각 JPEG의 왼쪽 위를 원점으로 표시 좌표 주변 7×7 픽셀의 평균 RGB를 반올림했다. [빨강](../../static/img/design/addon-runtime/band-finch-chart-red.jpg)과 [하늘색](../../static/img/design/addon-runtime/band-finch-chart-sky.jpg) 견본의 각 머티리얼과 알파값은 `chartLayout`에 있다. 다른 계정, 동시 입력, 전용 서버, 터치, 다른 그래픽 모드와 가져오기 화면은 미확인이다. `node --test scripts/band-finch.test.mjs`로 두 예제의 실제 파일과 관찰값, 사진을 확인한다.

## fender

[생성기](fender.mjs) · [시험장](fender-lab.js) · [기록 1,464행](results/fender.json) · [네이티브 대조](../../native-notes/addon-runtime/fender.md)

**시연 팩**은 `node trials/addon-runtime/fender.mjs Fender.mcaddon --demo`로 만든다. 두 팩을 함께 켜고 평지에 `/summon aw:fender_brace ~ ~ ~3 0 0`을 실행한다. 스크립트 없이 `minecraft:entity_spawned`의 `queue_command`가 `ride @s summon_rider aw:fender_post`를 두 번 불러 주황색 기둥 두 개가 청록색 받침에 오른다. [정면](../../static/img/design/addon-runtime/fender/demo.png)에서 기둥 쪽으로 걸어간다. 대각선 배치는 [처음부터 각도를 지정](../../static/img/design/addon-runtime/fender/demo-diagonal.png)한다. 이미 설치한 본체를 `/tp`로 돌리면 [모델과 충돌 위치가 어긋났다](../../static/img/design/addon-runtime/fender/demo-turned.png). 본체 제거 후의 승객 수거를 자동화하지 않았다.

**대조 시험**은 `node trials/addon-runtime/fender.mjs fender-lab`으로 생성한 폴더를 위의 `world.mjs` 절차로 폐기 월드에 넣는다. 원점 주변 X ±40, Z ±16의 바닥을 교체하고 게임 규칙, HUD, 카메라, 플레이어 위치와 게임 모드를 바꾼다. 이전 시험용 본체와 승객은 다음 배치 때 제거한다. Windows 정식판 1.26.71.1, 로컬 생존, 실험 꺼짐, BP·RP 한 쌍, `@minecraft/server` 2.12.0, 엔티티 정의 `1.26.70`, 키보드와 마우스에서 측정했다.

`/scriptevent aw:dock start` 후 같은 앞부분에 아래 인자를 붙인다. `suite`와 `sweep`은 별도 월드에서 각각 실행했고 콘텐츠 로그의 `[dock]` 아래 `done`이 나올 때까지 기다렸다. 첫 실행은 마지막 yaw 열을 넣기 전 기록이다. `placed` 직후 1·2·4·8·12·20·40·60틱의 좌표를 읽었다. 두 실행 로그에 오류가 없었다.

| 명령 인자와 조작 | 확인할 내용 |
| --- | --- |
| `suite` | 자동 30건. 폭 1.2 두 상자의 좌석 간격이 1.19이면 밀렸고 1.20, 1.21에서는 정지했다. 본체 충돌만 끄고 중력을 유지하는 `lazy`는 바닥을 통과했다. |
| `sweep` | 자동 45건. 기둥 수·물리·좌석 좌우 반전·본체 물리·겹침·소환 각도를 바꾼다. 0.01 겹치면 60틱에 X −0.09, 0.10이면 4틱에 X 0.30에서 이미 정지했다. |
| `put inset off` → 240틱 대기 → `check late` | 승객 충돌과 중력을 모두 꺼도 본체 X 0.5에서 −1.89까지 이동했다. `off`를 `soft`로 바꿔 고체 기둥을 일반 기둥으로 바꾼다. |
| `put clear post` → `lane 3.1` → W 1.5초 이상 → 놓고 `stop` | 외곽 기둥 Z 0.5 앞의 −0.4에서 멈춘다. `clear off`도 같은 결과다. `clear soft`는 통과한다. `put narrow post`, `put up post`, `put blank post`는 각각 `lane 1.69`로 시험한다. |
| `put solo plain` → `lane 0.5` → 동일한 W 입력 → `stop` | 폭 1, 높이 2인 독립체를 통과한다. `plain`을 `gate`로 바꾸면 Z −0.3에서 막힌다. 각각 `push_through` 1만 더한 `open`, `one`도 같은 통과·정지 구분이다. `solo post`, `solo off`, `solo soft`는 탑승 기둥과 같은 폭 1.2의 독립체다. |
| `put clear post` → `turn 45` → `check clear_turn` | 46틱에 본체 X −0.1888이었다. `put brace post`로 반복하면 37틱에 X 0.5 그대로다. 이어 `push 0 0.15`로 충격을 주면 Z 0.8304에 멈췄다. |
| `put brace post 2 45` → `lane 1.7445` → W → `stop` | 대각선 기둥 Z 1.74451 앞의 Z 0.84451에서 멈췄다. 0도 배치에서는 `lane 0.5`와 `lane 2.26`으로 본체와 기둥을 따로 확인한다. |

`watch`, `wide`로 촬영하고 `reset`으로 돌아온다. `lane`은 플레이어만 배치한다. 최종 시연은 축약 파일을 그대로 풀어 별도 월드에서 소환과 전진을 확인했다. 이 실행은 새 로그가 생성되지 않아 화면만 확인했다. 운영체제의 가져오기 절차, 움직이는 발판과 원격 월드는 미측정이다.

## post

[Build the walking trial](post/README.md) with `node trials/addon-runtime/post/build.mjs demo checkpoint-lab` in a fresh flat Creative test world. Run `/scriptevent post:build lane`, then `/scriptevent post:walk zero` and hold forward for three seconds. Repeat with `block` and compare the stopping positions. The lane and camera are for disposable worlds. Use the `block` build separately for the script-free block and texture.

On Windows retail 1.26.71.1, walks in Creative and Survival passed all twelve actor variants but stopped 0.8 blocks before the stacked block centers. Fixed pairs showed half the first displacement at `push_through` 0.5, none at 1 and a reversed shift at 2. [Forty paths and twelve pairs](results/post.json) · [Native push calculation](../../native-notes/addon-runtime/post.md) · `node --test scripts/post.test.mjs`.

## sight

[Lookout](sight/README.md) separates player detection, sustained targeting and actual pursuit. Run `node trials/addon-runtime/sight/build.mjs sentry lookout-demo` for a script-free robot with a two-color indicator, or `node trials/addon-runtime/sight/build.mjs field lookout-lab` for the instrumented world packs. Use only one variant at a time in a fresh single-player flat test world. Start in Creative with commands on. The sentry attacks in Survival. The field script builds an elevated test lane and requests seven ticking chunks. Run `/scriptevent sight:test build`, follow the [stage sequence](sight/README.md#record-individual-stages) and finish with `/scriptevent sight:test finish`.

On Windows retail 1.26.71.1 with experiments off, a standing Survival player 90 blocks away drew two full chases with `max_dist` and `follow_range` both set to 96. The first hits came 463 and 470 ticks after spawn. A shorter follow range or only `within_radius: 96` produced brief target signals without movement. Removing the melee goal kept the target but also left the sentry in place. The [results](results/sight.json) separate 42 final rows from an earlier interval-2 run, three-actor views, an unloaded-chunk control and the script-free check. [Native checks](../../native-notes/addon-runtime/sight.md) · `node --test scripts/sight.test.mjs`

## sun-kiln

Windows 정식판 1.26.71.1 x64의 로컬 평지 생존, 클래식 UI와 키보드·마우스, 명령 허용, 실험 기능과 멀티플레이 끔. 각 월드에 행동 팩과 리소스 팩 한 쌍. 매니페스트 2, 엔진 하한 `[1,26,70]`, 블록·엔티티·아이템 형식 `1.26.0`, 클라이언트 엔티티 `1.10.0`, 안정 `@minecraft/server` 2.12.0. [생성기](sun-kiln.mjs) · [모델과 그림](sun-kiln-art.mjs) · [실행 코드](sun-kiln.js) · [관측판](sun-kiln-probe.js) · [결과](results/sun-kiln.json) · [네이티브 분석](../../native-notes/addon-runtime/sun-kiln.md) · [검사](../../scripts/sun-kiln.test.mjs)

### 시작과 반복

1. 의존성을 설치한 저장소 루트에서 `node trials/addon-runtime/sun-kiln.mjs kiln-demo`를 실행한다. 경로는 새 폴더여야 한다. `SunKiln.mcaddon`은 `kiln` 한 쌍만 담았다. `burn`은 관측용이다. 새 연습 월드 두 개에 한 종류씩 적용한다. 실측에서는 월드별 팩을 직접 넣었다. 파일 가져오기 화면은 시험하지 않았다.
2. 평지에서 앞 세 칸과 위를 비운다. `/scriptevent aw:kiln place`로 [가마와 뚜껑](../../static/img/design/addon-runtime/sun-kiln-station.jpg)을 함께 놓는다. 생존 채굴과 폭발에 견디고 자동 철거는 없으므로 새 월드만 쓴다. 공개된 수납 공간에 귀중품을 넣지 않는다. 판매, 지급, 조리 기능은 없다.
3. 연습판 `guide`에서 `/scriptevent aw:kiln demo` 후 뚜껑을 우클릭한다. 0%를 100틱 유지하고 50틱 간격으로 [25](../../static/img/design/addon-runtime/sun-kiln-start.jpg) → 50 → 75 → [100](../../static/img/design/addon-runtime/sun-kiln-peak.jpg) → 64 → [37](../../static/img/design/addon-runtime/sun-kiln-fall.jpg) → 0%가 된다. 설치자가 다섯 칸 안에서 `/scriptevent aw:kiln 55`를 보내면 [55%](../../static/img/design/addon-runtime/sun-kiln-workshop.jpg)로 바뀐다. `read`는 저장값을 답한다. 일반 채팅으로 명령을 보낼 때는 창을 닫는다. 실측에서 열린 창에 넣은 임의 입력은 도구로 플레이어 명령을 보냈다.
4. 관측판 `probe`에서는 설치 후 `/scriptevent aw:probe stock`으로 슬롯 1에 시험 조각 7개를 만든다. 열린 채로 `aw:kiln`에 37, 50, 100, 68, 1, 0, 82, 82, 101을 준다. 기록의 `tick`은 서버 틱이고 패킷 번호는 각 로컬 캡처 안에서만 비교한다. `AW-KILN` 행은 서버가 읽은 상태다. 같은 표시를 보낸 연속 두 패킷은 논리적인 값 한 번으로 셌다.

### 열린 상자에서 잰 길이

| 입력 | 처음 | 37 | 50 | 100 | 68 | 1 | 0 | 82 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 손상 | 3106 | 3069 | 3056 | 3006 | 3038 | 3105 | 3106 | 3024 |
| 400px 중 표시 | [0](../../static/img/design/addon-runtime/sun-kiln-initial.jpg) | [148](../../static/img/design/addon-runtime/sun-kiln-sample.jpg) | [200](../../static/img/design/addon-runtime/sun-kiln-half.jpg) | [400](../../static/img/design/addon-runtime/sun-kiln-full.jpg) | [272](../../static/img/design/addon-runtime/sun-kiln-reverse.jpg) | [4](../../static/img/design/addon-runtime/sun-kiln-last.jpg) | [0](../../static/img/design/addon-runtime/sun-kiln-empty.jpg) | [328](../../static/img/design/addon-runtime/sun-kiln-rise.jpg) |

- `pixels`의 0부터 시작하는 (x,y)에서 오른쪽 400픽셀을 읽고 R이 140보다 크고 R−B가 65보다 큰 픽셀이 처음부터 연속하는지 확인했다. 폭은 배율별로 다를 수 있다. 82를 다시 주거나 범위를 벗어난 101을 보내도 값이 82였다. 첫 창 패킷 2138–7385에서 18번 표시 갱신의 마지막 쌍은 3366과 3370이다. 연습판 패킷 14690–15869에서 관측 스크립트 없이도 시연과 55% 입력이 확인됐다.
- 막대 아래 숨은 버튼을 남기지 않도록 0–17번만 9×2로 그린다. 기존 18번 위치와 가운데, 숫자 부근에서 좌우 클릭, 1, Q를 시도하고 시간 간격을 두고 반복했다. 첫 창의 `ItemStackRequest` 8건은 모두 1번 조각 7개와 커서, 플레이어 9번 사이의 이동이었다. 빠른 첫 시도에서는 `cargo-out`과 `cargo-back`의 양쪽 수량이 모두 0이었다. 커서까지 센 값이 아니므로 유실로 판정하지 않는다. 복귀를 확인하고 입력을 떼어 반복하자 [꺼낸 뒤](../../static/img/design/addon-runtime/sun-kiln-unloaded.jpg) 7/0, [반환 뒤](../../static/img/design/addon-runtime/sun-kiln-loaded.jpg) 0/7이었다. 응답 상태 4개는 모두 0이었다.
- 저장 후 재입장 [82%](../../static/img/design/addon-runtime/sun-kiln-rejoin.jpg)와 조각 7개, 이어 [61%](../../static/img/design/addon-runtime/sun-kiln-continued.jpg)를 확인했다. 관측 명령 `aw:probe wrong`은 표시만 [99%](../../static/img/design/addon-runtime/sun-kiln-stale.jpg)로 바꿨다. 틱 30213 저장값은 61이고 `aw:kiln 61`을 다시 보내면 [표시도 61%](../../static/img/design/addon-runtime/sun-kiln-current.jpg)가 됐다.
- `aw:probe`에서 `off` → [빈 칸](../../static/img/design/addon-runtime/sun-kiln-gap.jpg), `paper` → [종이](../../static/img/design/addon-runtime/sun-kiln-paper.jpg), `pop-paper`와 `fake` → [새 눈금](../../static/img/design/addon-runtime/sun-kiln-pristine.jpg)으로 바꿨다. 각각 `aw:kiln`에 84, 24, 94를 줘도 저장값 61과 기존 칸이 유지됐다. `pop-fake`, `none`으로 별도 복원한 뒤 40을 주면 [막대](../../static/img/design/addon-runtime/sun-kiln-fresh.jpg)가 돌아왔다. `plain`으로 바꾼 [다른 제목](../../static/img/design/addon-runtime/sun-kiln-other.jpg)과 [일반 상자](../../static/img/design/addon-runtime/sun-kiln-vanilla.jpg)도 기본 격자였다.

### 대조군과 제한

`raw`에서는 제목이 다르면 `ignored`로 프레임을 빼서 기본 격자에서 참조를 찾지 못했다. 최대 내구도만 검사해 [새 눈금도 가득](../../static/img/design/addon-runtime/sun-kiln-wrong-range.jpg) 찼다. 전체 툴팁은 [말줄임표](../../static/img/design/addon-runtime/sun-kiln-ellipsis.jpg)가 붙었고 `cut`의 글자 추출식에서는 [기호만](../../static/img/design/addon-runtime/sun-kiln-percent-only.jpg) 보였다. 최종판은 프레임을 유지한 채 제목과 남은 값 범위로 표시를 전환하고 첫 줄을 잘라 보여 준다. 초기 두 버전은 비교 기록만 남겼다.

초기 관측판에서 `plain`과 `slot`을 적용하고 기본 격자로 다시 열었다. [잠금 표식](../../static/img/design/addon-runtime/sun-kiln-lock.jpg)이 [커서](../../static/img/design/addon-runtime/sun-kiln-cursor.jpg)로 온 뒤 [플레이어 10번](../../static/img/design/addon-runtime/sun-kiln-locked-cell.jpg)으로 옮겨졌다. [다시 눌러도](../../static/img/design/addon-runtime/sun-kiln-locked-again.jpg) 거기 남았다. 이 실험은 버려도 되는 빈 월드에서만 한다. 배포 예제에서는 눈금을 잠그지 않고 플레이어 소지품을 쓰지 않는다. 표식에 교환 가치도 없다. 화면만으로는 지급 권한과 완료 여부를 알 수 없다. 서버가 실제 진행, 작업 소유자, 수령 여부를 확인해야 한다. 터치·포켓 UI, 컨트롤러, 조합 팩, 원격 서버나 여러 사용자는 시험하지 않았다.

`node --test scripts/sun-kiln.test.mjs`로 연습판의 파일 구성, 표시 코드, 모의 인벤토리 분기, 패킷·화면 기록을 확인한다.

## retaliation

Windows 정식판 1.26.71.1 로컬, 실험 기능 끔, 한 BP·RP 쌍, 엔티티 1.26.70. 관찰자 한 명이 크리에이티브에서 키보드와 마우스를 썼다. 사수와 경비병은 팩의 독립 몹이다.

```sh
node trials/addon-runtime/retaliation.mjs retaliation-lab
node trials/addon-runtime/retaliation.mjs Retaliation.mcaddon --demo
node --test scripts/retaliation.test.mjs
```

실험판은 안정 `@minecraft/server` 2.12.0을 쓴다. **버릴 수 있는 새 로컬 월드**에 실험판 한 쌍만 적용한다. 원점에 가까운 곳에서 실행한다. X·Z −16~16 안에 바닥과 벽을 만들고, 관찰자 게임 모드·카메라·HUD, 시간과 날씨, 스폰·불·몹 파괴 등의 규칙을 바꾼다. 끝나면 `/camera @s clear`와 `/hud @s reset`으로 관찰을 해제하고 월드를 폐기한다.

1. `/scriptevent aw:ret start` 후 `/scriptevent aw:ret suite`를 실행한다. 34회가 끝나면 `[ret]`의 `done`을 확인한다. `results/retaliation.json`의 `events`는 이 묶음과 촬영용 재실행을 담았다.
2. 새로 시작한 실험판에서 `start` 후 `/scriptevent aw:ret routes`로 24회와 `done`을 확인한다. 두 묶음은 별개 월드라 틱과 시행 번호가 겹친다. `routes`의 8~10은 자동 사격 직후 `owner`를 연두색으로 바꾼 세 발이다. 명중 출처는 같지만 눈덩이 런타임이면 청록색 사수, 일반 탄이면 탄 자체, 화살 런타임이면 연두색이 반격 피해를 받았다.
3. 한 장면은 `/scriptevent aw:ret put snow blue park`와 `/scriptevent aw:ret put snow ai park`로 비교한다. `put snow swap`, `put plain swap park`, `put arrow swap`은 소유자 교체를 재현한다. `park`는 경비병에 명중한 후 살아 있는 탄만 주황색 쪽에 멈춘다. 실제 바닐라 화염구는 `put fire ai step`으로 발사하고 120틱 넘게 관찰한다. `/scriptevent aw:ret check`는 현재 상태를 기록하고 `/scriptevent aw:ret stop`은 시험 개체를 지운다.
4. `contact`는 명중 출처, `hurt`는 피해 원인과 두 귀속 필드, `acquired`는 대상 획득 때 저장한 값, `melee`는 빨간 경비병의 실제 근접 공격이다. 이후의 `entityAttack` 피해도 함께 읽는다. 일반 탄만 제거해도 사수에게 반격하지 않았다. `aw:focus`는 계속 유효한 대상인지 알려 주지 않는다.

시연판은 스크립트가 없다. `Retaliation.mcaddon` 안의 BP와 RP를 그대로 새 월드에 적용하고 평지에서 `/summon aw:ret_sentry 3.5 64 0.5 90 0` 뒤 `/summon aw:ret_gun_flake -3.5 64 0.5 -90 0`으로 시험했다. 바닥에 맞춰 두 Y를 조정한다. `gun_flake`를 `gun_dart` 또는 `gun_tip`으로 바꿔 한 쌍씩 관찰한다. 셋 다 빨간 경비병이 피해를 받았고 `gun_flake`·`gun_tip`에서만 사수에게 접근해 반격했다. OS의 파일 가져오기 경로는 확인하지 않았다. [정적 판독](../../native-notes/addon-runtime/retaliation.md) · [기록](results/retaliation.json) · [촬영](../../static/img/design/addon-runtime/retaliation)

## lumen

[Build and run Lumen](lumen/README.md) to compare the same 48 particles under Vibrant Visuals and Fancy. `node trials/addon-runtime/lumen/build.mjs sparks lumen-demo` creates a standalone RP with six effects. The separate `room`, `paths` and `noflag` labs use a BP and RP in fresh, disposable Creative worlds. The labs share UUIDs. Each starts with `/scriptevent lumen:room build` and leaves the room in place.

On Windows retail 1.26.71.1 a matching texture set with MER emission 255 made all four tested materials bright in a closed VV room. A misnamed set or a loose MER image without the set left them dim. Without the RP's `pbr` declaration, the sign showed Fancy despite the game option still reading 2. All 48 center colors matched the Fancy run. A single sprite produced bloom while sampled block light stayed zero. Adding a light block changed the first three levels to 15, 14 and 13.

[Measurements](results/lumen.json) · [Native notes](../../native-notes/addon-runtime/lumen.md) · [26 captures](../../static/img/rendering/lumen/) · `node --test scripts/lumen.test.mjs`

## lasso

Windows retail 1.26.71.1 x64, keyboard and mouse, experiments off, one behavior and resource pack pair per local flat world. Commands enabled, stable `@minecraft/server` 2.12.0. Item and behavior entity format 1.26.70, client entity format 1.10.0. [Tick logs](results/lasso.json) · [Native observations](../../native-notes/addon-runtime/lasso.md) · [Input handler](lasso-pull.js)

```sh
node trials/addon-runtime/lasso.mjs rope.mcaddon
node trials/addon-runtime/lasso.mjs rope-guard guard
node trials/addon-runtime/lasso.mjs rope-item item
node trials/addon-runtime/lasso.mjs rope-lab lab
node --test scripts/lasso.test.mjs
```

Use a new output path each time. The variants share pack IDs. Test one per world. Directory outputs contain both pack folders and the world pack lists. The standalone archive contains only the two packs. The game tests used world folders. The operating system import dialog was not tested.

**Play the standalone example.** In Survival on level ground, face a clear stretch with `/tp @s ~ ~ ~ 0 5`, use `/give @s aw:lasso` and `/summon aw:bobbin ~ ~ ~5 0 0`. Select the lasso. Right-click once, wait over a second, and repeat without walking. The first cast brings the teal target into interaction range. Repeat from the same range with `aw:spool` (orange, resistance 0.5) and `aw:bollard` (dark, 1) in separate lanes. Compare each target's feet to the starting line. The action bar reports the call, including casts on resistant mobs. The item intercepts ordinary mob interaction while held. It can pull living mobs, so test away from pets.

**Instrumented worlds.** Use empty, disposable flat worlds with floor blocks at Y −61, air above, and no other players. The lab teleports the player, overwrites hotbar slot zero on `set`, creates and removes test actors, and uses the empty column X 0, Z 3 at Y −60 through −58 for glass. Do not build there during a run. Log lines begin with `[lasso]`. Wait for `done` before starting another series and `ready` before a manual press. Input indices start at zero.

1. A (`guard`). Run `/scriptevent aw:lasso run ray 2`, then `/scriptevent aw:lasso run force 2`, then `/scriptevent aw:lasso run stock 3`. This bypasses clicks and makes 38 ray, 40 force and nine livestock trials. Save positions at gaps 1, 2, 4, 8, 12 and 20. In five later manual scenes an early return on a positive timer preceded the component observer. Three after events and no observed pulls are insufficient to infer when the callback began. B removes this early return and adds before-event readings.
2. B (`item`). In Survival, `/scriptevent aw:lasso set ray 4` places the five-block target. Click it again after the cooldown without resetting it. For rapid pairs place a fresh target and press twice four to six ticks apart. Compare `set ray 1` (close stop), `set ray 10` (glass), `set ray 11` (two actors), `set ray 13` (resistance 1) and the five-block scene in Creative. A mob can leave the ray between `ready` and a press.
3. C (`lab`). Repeat with immediate interaction cancellation and deferred slot, target and cooldown checks. The double presses in C5, C7 and C11 use `set ray 2` in Survival, `set ray 4` in Creative, and `set ray 4` in Survival. Use `/scriptevent aw:lasso clean` to remove remaining test actors and the test column. Compare C3's two successful uses with B1. The separate D run used the default pack with no logging or test commands.

The JSON keeps the original round numbers within each run. The first position sample after the second call of C3 has a new time origin. The [screenshots](../../static/img/design/addon-runtime/lasso/) come from D. Touch, controllers, BDS, concurrent interaction handlers and remote multiplayer remain open.

## waypoint

Windows 정식판 1.26.71.1 x64, 키보드·마우스, 클래식 UI, 로컬 명령 허용, 멀티플레이와 실험 기능 끔. 매니페스트 2, 엔진 하한 `[1,26,70]`. `relay`는 평지 생존에 행동·리소스 팩 한 쌍과 안정 `@minecraft/server` 2.12.0을, `way`는 일반 지형 크리에이티브에 리소스 팩 하나를 썼다. [생성기](waypoint.mjs) · [관측 코드](waypoint-probe.js) · [측정값](results/waypoint.json) · [네이티브 분석](../../native-notes/addon-runtime/waypoint.md) · [검사](../../scripts/waypoint.test.mjs)

### 연습판과 비교판

`node trials/addon-runtime/waypoint.mjs waypoint-demo`를 저장소 루트에서 실행한다. 새 출력 폴더의 `Waypoint.mcpack`은 `way`의 리소스 팩만 담았다. 비교판은 별도 연습 월드에 `relay`를 적용한다. 실측에서는 두 월드에 각각 파일을 직접 넣었다. 가져오기 화면은 시험하지 않았다. F1은 시험 도구로 실제 키 동작을 보냈고 숨긴 동안 플레이어 명령을 직접 제출했다. 채팅을 열어 다른 화면으로 덮는 경로는 대조하지 않았다.

- 연습판은 `/title @s title WP:Acacia Hill`로 [목적지 카드](../../static/img/design/addon-runtime/waypoint-ridge.jpg)를 만들고 [F1](../../static/img/design/addon-runtime/waypoint-sunset.jpg) → `/title @s title WP:Blue Creek` → [목적지 변경](../../static/img/design/addon-runtime/waypoint-creek.jpg) → `/title @s title Dusk` → [F1 해제](../../static/img/design/addon-runtime/waypoint-normal.jpg) 순이다. 가운데 제목을 `clear`해도 [카드는 남았다](../../static/img/design/addon-runtime/waypoint-cleared.jpg). F1을 누르고 `WP:OFF`를 보낸 뒤 풀자 [카드는 꺼졌다](../../static/img/design/addon-runtime/waypoint-disabled.jpg). 다시 Acacia Hill을 보내고 나갔다 [재입장](../../static/img/design/addon-runtime/waypoint-rejoin.jpg)하면 카드가 없었다. [다시 보내자](../../static/img/design/addon-runtime/waypoint-replay.jpg) 보였다.
- 비교판은 `root_panel` 안과 `hud_content`의 형제 패널에 각각 `LIVE`(always), `EDGE`(라벨 자체의 visibility_changed), `PIN`(새 WP: 제목일 때만 저장 패널이 보이도록 전환)을 그린다. 아래 `Root`는 바깥에서 안쪽 저장값을 보여 준다. 아래 `Copy`는 바깥의 저장값을 보되 자체 표시만 `#hud_visible`로 바꾼다. `pilot`은 같은 저장 기능에 초기 레이아웃을 쓴 별도 대조다. 가운데 제목의 상단을 가려서 최종판에서는 높이를 줄이고 `Copy`를 추가했다.
- 대조할 때 `/title @s times 0 6000 0` 뒤 `WP:DOCK`을 보낸다. F1을 누른 뒤 차례로 `/title @s title WP:HILL`, `/scriptevent aw:way send-WP:BAY`, `/title @s title Rain`을 보낸다. 화면이 바뀔 시간을 주고 하나씩 보낸다. `send-`는 스크립트가 `setTitle`로 1200틱, `flash-`는 20틱 유지하도록 요청한다. [입력 전](../../static/img/design/addon-runtime/waypoint-dock.jpg) → [HILL](../../static/img/design/addon-runtime/waypoint-hill.jpg) → [BAY](../../static/img/design/addon-runtime/waypoint-bay.jpg) → [Rain](../../static/img/design/addon-runtime/waypoint-rain.jpg) → [복귀](../../static/img/design/addon-runtime/waypoint-return.jpg)를 대조한다.

| 최종 비교판 입력 | 수신 패킷 번호 | 화면 |
| --- | --- | --- |
| 숨긴 동안 HILL, BAY, Rain | 2729, 2926, 3009 | 안쪽 PIN은 DOCK, 바깥 PIN은 BAY. 복귀 시 Copy도 BAY였다. LIVE와 안쪽 EDGE는 Rain, 바깥 EDGE는 빈칸이었다. |
| 다시 숨기고 `send-WP:WEST` 후 복귀 | 3602 | [양쪽 PIN 모두 WEST](../../static/img/design/addon-runtime/waypoint-west-back.jpg) |
| `send-WP:LAKE` 후 숨긴 상태에서 `/title @s clear` | 4382, 4447 | 복귀 시 [가운데 LAKE](../../static/img/design/addon-runtime/waypoint-clear-back.jpg). 복귀 후 다시 지우면 [LIVE만 남고 가운데 글자는 사라짐](../../static/img/design/addon-runtime/waypoint-clear-visible.jpg) |
| F1 중 `send-WP:WOOD`와 `erase-when-hidden` | 8952, 8992 | `setTitle("")` 후에도 [복귀 시 가운데 WOOD](../../static/img/design/addon-runtime/waypoint-post-api.jpg). HOME 대조의 `erase-back`은 복귀 뒤 다시 지웠다. |
| 20틱 유지 뒤 복귀 | 4013, 6144 | [PEAK](../../static/img/design/addon-runtime/waypoint-peak-back.jpg)는 가운데에도, [RIDGE](../../static/img/design/addon-runtime/waypoint-short-release.jpg)는 라벨에만 있었다. 촬영 시점과 보임 전환 차이를 고정된 지연으로 해석하지 않는다. |

### F1과 요소별 숨김

- 비교판에서 `/hud @s hide hotbar` → F1 → `/hud @s reset hotbar`를 시험했다. 스크립트의 `getHiddenHudElements`는 [5]를 반환했고 F1로 숨긴 상태에서도 같았다. 복원 명령 후에는 F1이 여전히 켜져도 빈 배열이었다. `SetHud` 번호 2373과 2609다.
- `/scriptevent aw:way hide-pair`와 `show-pair`는 각각 조준점과 단축바를 함께 숨기거나 기본값으로 돌린다. `SetHud` 3456과 3834 사이에는 F1 전후 [4, 5]였다. [/hud @s hide](../../static/img/design/addon-runtime/waypoint-all.jpg)와 `/hud @s reset`(7299와 7676) 사이에는 0–12였다. 요소별 `isForcedHidden` 결과와 숨김 목록은 초기 22행과 최종 78행 모두 일치했다. 연습 월드 밖에서는 기존 숨김을 일괄 초기화하지 않는다.
- 결과 파일의 `screens.hidden`은 로컬 옵션 `gfx_hidehud`다. `root`, `content`, `follow`, `mirror`, `card`는 숨긴 요소를 제외한 UI 트리에서 확인했다. 글자는 JPEG에서 읽었고 `center: null`은 화면 중앙을 채점하지 않은 컷이다. `rows.hidden`과 `rows.forced`는 서버가 읽은 값이다. `AW-WAY` 기록의 `-later`는 4틱 뒤 재조회다. 패킷 번호는 각 캡처 안에서만 비교한다. 원격 서버, 다른 UI 팩, 터치와 컨트롤러에는 별도 실측이 필요하다.

`node --test scripts/waypoint.test.mjs`로 생성 파일, 코드 발췌, 바인딩 위치, 패킷과 화면, 서버 조회를 확인한다.

## reel

[Reel](reel/README.md) compares animated texture variations on a vanilla RP override and a custom block. From the root, `node trials/addon-runtime/reel/build.mjs gem reel-gem` generates a resource-only diamond block example. Use `signal` in a separate output folder for a custom block whose color is selected on player placement. The `stock` and `custom` diagnostic walls intentionally contain invalid outer indices, so use separate disposable worlds.

On Windows retail 1.26.71.1 a single weighted list with three `atlas_tile_variant` entries under the same `atlas_tile` animated all three colors. A single strip with the variant omitted animated every position with the same image. Advancing `atlas_index` gave errors at 1 and 2. The two walls kept the same colors through same-place rebuilding and rejoining. Player-chosen states survived a rejoin too but rerolled on replacement.

[Results](results/reel.json) · [27 captures](../../static/img/rendering/reel/) · [Native notes](../../native-notes/addon-runtime/reel.md) · `node --test scripts/reel.test.mjs`

## quiver

Windows 정식판 1.26.71.1 로컬, 실험 기능 끔, BP·RP 한 쌍씩, 엔티티 형식 1.26.70. 마우스와 키보드로 조작했다. 실험판 관찰자는 크리에이티브, 두 시연판에서는 생존 플레이어다.

```sh
node trials/addon-runtime/quiver.mjs quiver-lab
node trials/addon-runtime/quiver.mjs Quiver.mcaddon --demo
node trials/addon-runtime/quiver.mjs QuiverFilter.mcaddon --filter
node --test scripts/quiver.test.mjs
```

### 생존에서 보관함 열기

두 시연 팩에는 같은 과녁 ID가 있다. **각각 다른 월드에 한 팩만** 적용한다. 평지에 맞게 아래 두 Y 좌표를 바꾼다. 이 시험은 두 압축 파일 안의 BP와 RP를 그대로 각각의 새 월드에서 활성화했다. OS 가져오기 과정은 시험하지 않았다.

1. `Quiver.mcaddon`에서 `/summon aw:q_meter "Quiver" -3.5 64 0.5`로 포탑을 놓는다. `/give @s stick 7`과 `/give @s arrow 3`을 입력한다. 포탑을 우클릭해 막대기는 첫 칸에, 화살은 마지막 칸에 넣는다.
2. `/summon aw:q_mark 3.5 64 0.5 90 0`으로 과녁을 만든다. 포탑은 과녁 가족만 공격한다. 사격이 멈추면 막대기만 남았다. `/give @s arrow 7` 후 화살을 6번째 칸에 넣고 창을 그대로 둔다. 일곱 발 중 다섯 발, 네 발, 빈칸으로 바뀐 장면을 기록했다. [스크립트](quiver.js)는 안정 `@minecraft/server` 2.12.0으로 새 화살의 `owner`가 이 포탑인 경우에만 한 발을 뺀다.
3. 별도 월드의 `QuiverFilter.mcaddon`은 스크립트가 없다. `/summon aw:q_list "Filter" -3.5 64 0.5`로 바꾸고 마지막 칸에는 일반 화살 한 발만 넣는다. 같은 과녁을 두고 연속 사격 뒤에도 그 화살을 다시 꺼낼 수 있었다. 조건은 유무만 본다.

### 발사 시점과 수량을 함께 기록하기

실험판은 안정 `@minecraft/server` 2.12.0을 쓴다. 버릴 수 있는 새 월드에서만 원점 근처에서 실행한다. X·Z −16~16 안에 바닥과 벽을 만들고 게임 모드, 시간, 날씨, 스폰, 명령 피드백과 카메라·HUD를 바꾼다. 두 시연 팩에는 이 로직이 없다.

1. `/scriptevent aw:mag start` 뒤 `/scriptevent aw:mag suite`. `[mag]`의 `done`까지 기다린다. 7종을 360틱씩 관찰한다. 12번 칸에는 막대기 일곱 개를 두고 56틱에 26번 칸에 화살 한 발, 138틱에 26번 칸 비우기, 198틱에 0번 칸에 두 발, 285틱에 5번 칸에 한 발 순으로 조작한다. `edit`의 수량 변동과 `spawn` 때의 실제 차감을 구분한다.
2. `/scriptevent aw:mag edges`는 14회, 각 150틱이다. 빈 칸, 마지막 칸만, 중간과 마지막 칸 혼합, 과녁 없음, 가림벽 제거, 도중 회수, 포탑 두 개를 대조한다. 위치·수량은 `at`, 발사와 명중 수는 `doneCase`를 본다. 단일 포탑에 세 발을 넣으면 5번 칸 두 발부터 쓰고 26번 칸 한 발을 썼다. `owner`를 기준으로 한 포탑은 세 발, 다른 포탑은 한 발을 각각 썼다.
3. 직접 조작은 `/scriptevent aw:mag put meter manual` 뒤 `/scriptevent aw:mag load 26 1`로 한 발 장전한다. `put fire last`나 `put meter last` 직후 `load 26 0`을 넣어 마지막 화살을 회수한다. 입력과 사격 틱은 달라질 수 있다. `put meter block`이면 60틱에 벽을 치운다. `/scriptevent aw:mag check`와 `/scriptevent aw:mag stop`으로 기록·종료한다. `/camera @s clear`와 `/hud @s reset` 뒤 월드를 폐기한다.

[생성기](quiver.mjs) · [관찰 코드](quiver-lab.js) · [781행 기록](results/quiver.json) · [네이티브 판독](../../native-notes/addon-runtime/quiver.md) · [촬영](../../static/img/design/addon-runtime/quiver)

## parcel

[한글 설명](../../docs/server-ui/inventory-menus.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/server-ui/inventory-menus.mdx) · [팩 생성기](parcel.mjs) · [관찰 코드](parcel-probe.js) · [측정값](results/parcel.json) · [네이티브 대조](../../native-notes/addon-runtime/parcel.md) · [재검사](../../scripts/parcel.test.mjs)

1. 저장소 루트에서 `node trials/addon-runtime/parcel.mjs parcel-demo`를 실행한다. 새 폴더에 리소스 팩 단독 `Parcel.mcpack`과 `parcel`, `observe`, `plain` 세 구성이 생긴다. 독립 팩은 서바이벌 연습 월드에서 사용한다. 관찰용 `plain`은 행동 팩만, `observe`는 같은 읽기 전용 행동 팩과 최종 UI를 함께 쓴다. 각각 새 로컬 월드로 분리하고 실험 기능과 멀티플레이를 끈다. Windows 정식 1.26.71.1, 클래식, 1920×1034, GUI 480×259, 키보드와 마우스, 관찰 팩은 `@minecraft/server` 2.12.0이다.
2. 명령을 허용한 빈 연습 월드에서 `@s`에게 다음 물건을 `keep`으로 넣는다. 예를 들어 `/replaceitem entity @s slot.inventory 0 keep minecraft:amethyst_shard 7`이다. `slot.inventory`의 0, 8, 9, 26에 순서대로 자수정 조각 7, 벽돌 3, 막대기 12, 석영 9를 둔다. `slot.hotbar`의 1, 2에 구리 주괴 5, 막대기 61을 둔다. 실제 플레이어 인벤토리에서 위쪽 첫 칸은 9, 단축바 첫 칸은 0이다.
3. `plain`에서 왼쪽 클릭, 제자리 놓기, Shift를 누른 채 클릭, 게임패드로 해당 칸에 포커스를 주고 Y를 비교한다. `observe`에서는 ON과 민트색 밑줄을 확인한 다음 위와 아래의 같은 묶음을 차례로 누른다. 마우스 클릭은 별도 입력과 한 번씩 나누었다. 창을 유지한 채 명령을 보낼 수 있는 시험 도구에서 `/scriptevent aw:parcel forward`처럼 서로 다른 영문 소문자·숫자·하이픈 단계명을 보내면 3틱 뒤 칸과 커서를 읽는다. 일반 플레이에서는 커서에 든 상태를 눈으로 확인한다. 화면을 닫고 나서 읽은 값은 그 순간의 대조군으로 쓸 수 없다.
4. 막대기 12개를 왼쪽 버튼으로 눌러 합치기, 벽돌 3개를 오른쪽 버튼으로 눌러 2개 집기, 커서에 든 채 OFF/ON, 원래 칸에 놓기, 석영을 이동하고 되돌리기를 확인한다. 비어 있는 단축바 3–8에만 같은 명령의 `keep minecraft:dirt 64`를 사용한다. 조각을 누른 뒤 단축바 8을 비우고 다시 누른다. 창을 닫고 다시 열기, 저장 후 재입장, `parcel` 단독 월드 양방향 클릭도 확인한다.
5. [요청과 관찰 기록](results/parcel.json)에서 `requests`의 `id`는 같은 클라이언트 세션 안에서 응답과 짝지었다. `rows`의 `slots`는 실제 칸, 아이템 경로, 수량이다. `cursor`는 물건 경로와 수량 또는 `null`이다. `node --test scripts/parcel.test.mjs`로 패킷의 이동을 재생해 단계별 칸과 대조하고 자료·코드 일치를 검사한다.

| 조건 | 실측 |
| --- | --- |
| 일반 클릭, Shift 입력, 게임패드 Y | 기본 클릭은 커서로 갔다. 설정의 Shift 코드 16과 그 키에 배정된 동작은 바로 이동했다. 시험 도구에서 별도 좌우 키 코드와 `shift`라는 별칭은 커서로 갔다. 포커스를 준 뒤 Y로 역방향 이동했다. |
| 첫 조건식과 수정본 | `prelim`은 0으로 검사해 ON이어도 집기만 됐다. 임시 숫자 라벨에서 빈 커서 −1을 확인했다. 최종식의 [직접 이동](../../static/img/design/addon-runtime/parcel-forward.jpg)은 인벤토리 27칸과 단축바 9칸의 버튼으로 처리했다. [독립 팩](../../static/img/design/addon-runtime/parcel-rp-quick.jpg)에서도 왕복했다. |
| 합치기와 보류 | [12개 중 3+9](../../static/img/design/addon-runtime/parcel-merge.jpg)는 1패킷 2요청이다. [벽돌을 집은 동안](../../static/img/design/addon-runtime/parcel-split.jpg) 버튼 36개가 숨고 원래 칸에 돌아갔다. [합칠 자리도 없으면](../../static/img/design/addon-runtime/parcel-blocked.jpg) 이동 요청이 없었다. |
| 창 수명과 한계 | [재입장](../../static/img/design/addon-runtime/parcel-rejoin.jpg)하면 조각 7개는 단축바 8에 남고 스위치는 OFF였다. 시험 중 첫 보조 클릭 한 번은 무응답이었고 스위치를 눌러도 OFF인 경우도 있었다. ON과 밑줄 확인 후 다시 측정했다. 터치·포켓 UI, 다른 GUI 배율, ON에서 게임패드, 원격 서버는 미측정이다. |

## pace

Reproduce local input and the resulting player displacement on Windows 1.26.71.1. The measurements used Survival on an empty flat world, commands enabled, all experiments off, one BP plus one RP, item format 1.26.70 and stable `@minecraft/server` 2.12.0. [Raw ticks and input plan](results/pace.json) · [Input representation and horizontal force](../../native-notes/addon-runtime/pace.md) · [Conversion](pace-step.js)

```sh
node trials/addon-runtime/pace.mjs compass-step.mcaddon
node trials/addon-runtime/pace.mjs pace-lab lab
node --test scripts/pace.test.mjs
```

Use a new output path. The demo and lab use the same pack IDs. Activate only one pair per world. The tests loaded the matching world folders. Import through the operating system was not exercised.

**Standalone demo.** Give yourself `/give @s aw:pace` and select Compass Step. Stand somewhere level with at least ten blocks of clearance in all directions. Face an open stretch with `/tp @s ~ ~ ~ 0 14` and hold W, then use the item once. Wait for its one-second cooldown. Turn with `/tp @s ~ ~ ~ 90 14` and repeat. Compare +Z 0.50 and −X 0.50 on the action bar. The display shows the force passed to the API. An idle use spends the cooldown and prints Move first. The marked floor in the [screen captures](../../static/img/design/addon-runtime/pace/) is scenery in the second world and is not placed by the pack.

**Measurement variant.** Use a fresh disposable world, with solid ground at Y −61 and empty space above. The trial teleports you and overwrites slot zero on each setup. The benchmark floor was flat and unobstructed. Enter `/scriptevent aw:pace set step 90 0 facing-west`. The parameters are mode, yaw, pitch and one label. Wait for `[pace]` and `ready` in the content log. Each line records the mode under its setup number. Hold movement, use once, release movement and wait at least 20 ticks before resetting.

| Mode | Purpose |
| --- | --- |
| `none` | Walk without applying force |
| `bad` | Catch the error when reading a nonexistent Z and scaling it |
| `simple` | Send half the input X and Y directly to X and Z |
| `step` | Use the rotated vector and apply knockback |
| `kick` | Apply an impulse with the same horizontal vector and 0.15 vertical strength |

The `force` log field is the candidate from the converter in every mode. Only step and kick use it. Match the controls in rows 37–39 and 85–87 before drawing conclusions from a single run. Rows 9–32 cover three inputs at eight headings. Rows 59–81 are controller input delivered to the game through the test relay. These stick values skip the physical controller dead zone. Setup 47 has no use callback and 57 repeats its trial. Inspect `before`, `after` and all ten time points because a first sample can be unchanged. The demo never subscribes to the setup event.

The API values describe intended movement, not the identity of a physical key. Use held inputs away from mobs and interactive blocks when reproducing this item. Pocket controls, multiplayer timing and independent hardware were not measured.

## sidecars

Windows 정식판 1.26.71.1 로컬 평지 크리에이티브, 실험 기능 끔, 키보드와 마우스. 월드당 BP와 RP 한 쌍, 엔티티 형식 1.26.70, 안정 `@minecraft/server` 2.12.0. 실험판은 월드 규칙, 게임 모드와 시점, X −4…23, Y 63, Z −4…21 바닥을 바꾸므로 다른 팩이 없는 폐기용 새 월드에서만 사용한다.

```sh
node trials/addon-runtime/sidecars.mjs sidecars-lab
node trials/addon-runtime/sidecars.mjs Sidecars.mcaddon --demo
node --test scripts/sidecars.test.mjs
```

1. `sidecars-lab`을 시나리오로 `world.mjs`에 넘겨 새 월드를 만든다. 콘텐츠 로그 파일을 켜고 `/scriptevent aw:sc start` 뒤 30틱 이상 기다린다. `/tp @s 9.5 64 19.5 180 0`, `/scriptevent aw:sc view all`과 `/scriptevent aw:sc view patch`로 12대와 조명 한 쌍을 본다.
2. `/scriptevent aw:sc eject`로 `off`와 `patch`의 둘째 조명을 내린다. 12틱 뒤 `/scriptevent aw:sc check`, `/scriptevent aw:sc clean`을 실행한다. 메인 메뉴로 저장 종료한 뒤 같은 월드를 다시 연다. `/reload`로 대체하지 않는다. 본체 로드 뒤 70틱 이상 기다려 `check`와 `view all`을 반복한다.
3. 별도 새 월드에서 1~2를 반복하되 저장 종료 전에 `/scriptevent aw:sc race`를 추가한다. 실험용 비교로만 `base`는 로드 즉시, `edge`와 `group`은 1틱과 5틱 뒤 빈자리를 채워 본다. 재입장 후 `check`와 `view base`로 확인하고 `/tp @e[type=aw:sc_base] 3.5 64 -0.5 0 0`으로 본체만 옮긴다. `check` 뒤 `/camera @s set minecraft:free pos 7.5 68 3.5 facing 3.5 64.5 1`로 원래 승객이 바닥에 남았는지 본다. `/scriptevent aw:sc clean`으로 카메라와 HUD를 초기화한다.
4. `[car]` 행의 ID는 월드마다 처음 나타난 순서로 치환한다. [435행](results/sidecars.json)의 `restore`와 `early` 배열에서 각각 `built`, `load`, `watch`, `check`를 비교한다. 두 월드에서 복귀한 11대씩 로드 순간에는 모두 비어 보였다. 첫 월드에서 경계 두 대의 원래 두 번째 승객은 2틱 뒤 로드되고 5틱 표본에 양쪽 모두 연결됐다. 다른 월드에서는 같은 배치가 1틱 뒤 이미 연결됐다. 즉시 보충한 본체는 새 둘만 데려가고 원래 둘은 바닥에 남았다.
5. 시연판 `Sidecars.mcaddon`은 위 실험 명령과 바닥 변경을 포함하지 않는다. 다른 새 월드에 두 내부 팩을 그대로 활성화해 `/summon aw:sc_patch -2.5 64 0.5 0 0`과 `/summon aw:sc_renew 3.5 64 0.5 0 0`으로 한 대씩 소환했다. `/ride @e[type=aw:sc_cap] stop_riding`과 `/kill @e[type=aw:sc_flare]` 실행 후 저장 종료하고 재입장하니 둘 다 두 개가 보였다. 콘텐츠 로그 오류 0건. 운영체제의 파일 연결을 통한 설치, 원격 플레이어와 같은 종류의 승객 여러 명은 확인하지 않았다.

[실험 제어](sidecars-lab.js) · [복구 코드](sidecars.js) · [팩 생성기](sidecars.mjs) · [화면 14장](../../static/img/design/addon-runtime/sidecars) · [저장 링크 판독](../../native-notes/addon-runtime/sidecars.md)

## harbor-light

[한글 설명](../../docs/server-ui/hud-and-titles.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/server-ui/hud-and-titles.mdx) · [생성기와 UI](harbor-light.mjs) · [수치 관리](harbor-light.js) · [비교용 부표](harbor-buoy.js) · [실측값](results/harbor-light.json) · [네이티브](../../native-notes/addon-runtime/harbor-light.md) · [재검사](../../scripts/harbor-light.test.mjs)

Windows 정식 1.26.71.1, 클래식 UI, 1920×1034, GUI 480×259, 명령 허용, 실험과 멀티플레이를 끈 평지 크리에이티브 로컬 월드에서 확인했다. 게임 버전과 별도로 `@minecraft/server` 2.12.0을 사용한다. `node trials/addon-runtime/harbor-light.mjs lamp-demo`로 새 폴더를 만든다. `HarborLight.mcaddon`은 `light`의 행동 팩과 리소스 팩 한 쌍이다. `watch`는 표시 진단과 부표를 더한 시험용, `raw`는 행동 팩만 사용하는 대조군이다. 각 구성을 새 연습 월드에 따로 적용한다. 운영자가 직접 입력한다.

1. `light`에서 `/scriptevent aw:lamp demo`를 보낸다. 50틱 간격으로 0, 25, 50, 75, 100, 37, 0을 보낸다. 중간에 `/scriptevent aw:lamp 50`처럼 정수를 지정하면 예약된 시연이 취소된다. `/title @s times 0 1200 0`, `/title @s title Blue Hour`, `/scriptevent aw:lamp 82`, `/title @s actionbar Cargo ready`를 차례로 대조했다. [배포본 화면](../../static/img/design/addon-runtime/harbor-light-light-active.jpg)에서 세 값이 함께 보였다. 타이틀 전송은 외부 대조 명령이다. 배포본 UI는 `scoreboards.json`만 수정한다.
2. 관찰용 `watch`의 `/scriptevent aw:lamp` 뒤에 `store 37`, `show`, `0`, `50`, `store 87`, `read`, `sync`, `100`, `37`, `37`을 차례로 입력한다. [저장 87·점수 50](../../static/img/design/addon-runtime/harbor-light-test-store.jpg)에서 직접 선언해 본 `#aw_lamp_value`는 `none`에 머물렀다. `sync`로 87이 표시된 뒤 같은 값 37의 연속 입력은 한 번만 점수를 썼다. `41`, `store 93` 후 저장·재입장·`read` 때도 저장된 93과 [표시 41](../../static/img/design/addon-runtime/harbor-light-next-rejoin.jpg)은 별개였다.
3. 시험 월드에만 `/scoreboard objectives add aw_test dummy "Cargo Plan"`, `/scoreboard players set Crates aw_test 17`로 대조 목표를 만든다. `demo`의 두 번째 값 25가 보일 때 `/scoreboard objectives setdisplay sidebar aw_test`로 바꾼다. [상대 17점](../../static/img/design/addon-runtime/harbor-light-next-interrupt.jpg)이 유지되고 다음 예약이 멈췄다. `show`와 `off`가 상대 목표를 바꾸지 않았다. 이 시험에서 만든 표시만 비운 뒤 `show`로 복귀했다. `aw_lamp`에 `Cargo` 2점을 추가하면 [두 행](../../static/img/design/addon-runtime/harbor-light-next-row.jpg)이 남고 막대가 사라졌다. 시험 행만 지운 뒤 `sync`로 복구했다.
4. `raw`와 `light` 모두에서 제목 X, 참가자 Y 한 줄, 점수 1인 별도 목표를 표시한다. [기본 폭](../../static/img/design/addon-runtime/harbor-light-raw-small.jpg)은 104픽셀이다. [숨은 68×8 패널](../../static/img/design/addon-runtime/harbor-light-watch-small.jpg)의 첫 시도에서는 288픽셀로 커졌다. 0×0 패널에 자식만 오른쪽으로 붙여 [104픽셀을 복구](../../static/img/design/addon-runtime/harbor-light-light-small.jpg)했다. 다른 ID여도 제목 `Harbor Light`와 행 `Charge`를 똑같이 쓰면 [장식이 나타난다](../../static/img/design/addon-runtime/harbor-light-mirror-check.jpg). `raw` 새 월드에 같은 ID·제목·행을 미리 만들면 생성 표식이 없어 `reserved`가 나오고 [원래 66점](../../static/img/design/addon-runtime/harbor-light-foreign-read.jpg)이 남았다.
5. 최종 관찰 팩의 `watch`에서 `/scriptevent aw:buoy 75`와 `/scriptevent aw:buoy 25`를 차례로 보낸다. 부표는 처음에 플레이어의 +Z 방향으로 네 칸 떨어져 생긴다. 부표는 `hud_range: 12`이고 [75](../../static/img/design/addon-runtime/harbor-light-buoy-high.jpg)와 [25](../../static/img/design/addon-runtime/harbor-light-buoy-low.jpg)에 맞춰 기본 막대와 추가 막대가 함께 바뀐다. −Z 방향으로 18칸 물러나 [22칸 거리](../../static/img/design/addon-runtime/harbor-light-buoy-away.jpg)에서는 둘 다 사라지고 돌아오면 다시 보였다. [네 표시를 함께 비교](../../static/img/design/addon-runtime/harbor-light-combined.jpg)한 뒤 가까이에서 `/scriptevent aw:buoy clear`로 시험 부표를 지웠다. 부표는 배포본에 없다.

수치 막대는 화면 왼쪽 위 기준 1652,551에서 256×16픽셀이다. [0](../../static/img/design/addon-runtime/harbor-light-test-zero.jpg), [50](../../static/img/design/addon-runtime/harbor-light-test-half.jpg), [87](../../static/img/design/addon-runtime/harbor-light-test-sync.jpg), [100](../../static/img/design/addon-runtime/harbor-light-test-full.jpg), [37](../../static/img/design/addon-runtime/harbor-light-test-reverse.jpg)에서 초록 성분이 90 초과, 파랑이 80 초과, 초록과 빨강의 차이가 40 초과인 픽셀이 가장 많은 가로줄의 첫 점부터 끝점까지 길이는 0, 129, 225, 256, 97픽셀이다. GUI 반올림과 JPEG 경계 오차가 있다. 기록에 클라이언트 세션별 패킷 순번, 단계별 스크립트 관찰값, 장면별 해시를 넣었다. `node --test scripts/harbor-light.test.mjs`로 코드·팩·동작 모형·기록을 확인한다.

첫 구현은 다른 목표를 거쳐 복귀할 때 예전 63과 새 84를 연이어 보냈다. 숨은 상태에서 값을 먼저 갱신하니 표시 직후 84만 전송됐다. 시연 중 다른 목표가 표시되면 처음에는 저장값이 한 단계 더 전진했다. 수정본은 예약된 단계마다 소유 조건을 먼저 검사해 저장값과 점수 모두 25에 머물렀다. 관찰용 부표의 첫 `deals_damage: false`는 이 빌드에서 자료형 오류가 났다. 최종 관찰용 팩에서는 `"no"`를 사용한다. 플레이어별 비공개 값, 다른 팩이 삭제 후 같은 이름으로 재생성한 목표의 소유 판정, 터치, 다른 UI 배율, 실제 다중 계정은 보장할 수 없다.

## hop

Test double jump and air dash on Windows release 1.26.71.1. Local flat Survival, commands on, experiments and multiplayer off. One BP, stable `@minecraft/server` 2.12.0. [Input traces](results/hop.json) · [Native field and impulse](../../native-notes/addon-runtime/hop.md) · [Shared input gate](hop-core.js)

```sh
node trials/addon-runtime/hop.mjs Skylark.mcpack
node trials/addon-runtime/hop.mjs skylark-lab lab
node --test scripts/hop.test.mjs
```

Use a new path. Load each version alone. The lab and demo share the same pack IDs. The two tests used the generated world folders. The archive contents match the demo files. Opening the archive via a system file association was not tested.

**Try the demo** in a flat, open area. Run `/function hop/jump` as the player. Jump once, release and tap jump again before landing. A third press in that flight does nothing. Holding jump through landing can start an ordinary jump without any new button event. Switch to `/function hop/dash` to add forward motion on the second press. Stand still for the eight-heading comparison. `/function hop/off` removes both tags. Only the player who ran the function is tagged. Set the tag on the ground. The demo uses the action bar for feedback. It does not build the measuring wall, change your camera or cancel fall damage.

**Measure a throwaway world** on the flat template with floor Y −60. Use `/scriptevent aw:hop set watch first 0 0`. Arguments after set give mode, label, yaw and height above the floor. Set teleports the operator to (0.5, −60 + height, 0.5), sets pitch to 12°, clears velocity and resets the input state. Wait for ground contact. Each subsequent set starts a new run. Enable content logging and keep the `[hop]` JSON records from [the lab entry](hop-lab.js).

- Compare a short tap, a held key and two taps with `watch`, then `legacy`. Both count every edge for the diagnostic counter. Only legacy applies 0.42 upward when it reaches one off the ground. The legacy mode isolates the edge-counting mistake. It does not reproduce any other pack's knockback or timer handling.
- Compare `jump` and `fixed` while rising and falling. Use the recorded gap in ticks and initial Y speed to pair runs. For 54–55, hold for 90 ms, release for 90 ms and hold for 122 ms. For 56–57, use 120, 260 and 122 ms. Release after the last hold. Subtract the Y at the second press from the highest later sampled Y. Immediate readback did not show a speed change.
- For `dash`, repeat from rest every 45°. Compare final distance with a run where W was already down 255 ms before the first press. Continue holding W for 200 ms after the last release. The vector encodes a push. Actual travel distance depends on existing motion.
- For 51–53 turn fall damage off in the disposable world and build a ledge with `/fill -1 -57 -2 1 -57 0 gold_block`. Use height 4, yaw 0 and mode jump. Walk forward for 385, 495 or 416 ms before the first press. Remove the ledge before resuming ground tests. All three first presses happened during descent.
- The input plan distinguishes the requested key or gamepad path from the last input mode reported by the game. A mouse movement before 54 returned that label to KeyboardAndMouse. The earlier pilot started sampling at setup and lost late inputs. The retained pass uses a rolling six-frame lead and samples until the next setup or tick +72.

The side view in the screenshots uses `/camera @s set minecraft:free pos 7.6 -58 2.5 facing 0.5 -58 2.5` and a marked floor built in a separate demo world. Use `/camera @s clear` to return. These are illustrative frames. The table is computed from the lab's recorded samples. Remote simulation, physical controllers, touch, gliding, mounts, jump effects, ceilings and fluid transitions were not tested.

## waycar

Windows 정식판 1.26.71.1 로컬, 실험 기능 끔, 마우스와 키보드. 월드당 BP와 RP 한 쌍, 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0과 `@minecraft/server-ui` 2.4.0. 엔티티 파일 형식은 1.26.70으로 두고 형식 전용 대조에서만 바꾼다. 실험판 두 종류는 블록과 규칙을 바꾼다. **다른 팩이 없는 서로 다른 폐기용 새 평지 월드에서만** 실행한다. 실험용 이동의 낮은 천장과 형식 전용 팩의 오류는 의도한 대조다.

```sh
node trials/addon-runtime/waycar.mjs waycar-lab
node trials/addon-runtime/waycar-formats.mjs waycar-formats
node trials/addon-runtime/waycar.mjs Waycar.mcaddon --demo
node --test scripts/waycar.test.mjs
```

1. `world.mjs`로 `waycar-lab` 시나리오를 설치한다. 콘텐츠 로그 파일을 켜고 `/scriptevent aw:way start` 뒤 20틱 이상 기다린다. X −10…22, Z −8…13, Y 63…69에 바닥과 장애물을 놓는다. 크리에이티브 플레이어가 소포 옆에 타고 리모컨을 든다. `/scriptevent aw:way check`는 도착지 열 곳과 먼 청크 상태를 확인한다. `view all` 또는 `view home`으로 보고 `clean`으로 돌아온다. 이하 짧은 명령의 앞에는 모두 `/scriptevent aw:way `를 붙인다.
2. 리모컨을 공중에 우클릭해 `10 64 0`을 제출한다. `view all`로 주황색 발판을 보고 `clean`, `reset`으로 돌아온다. `suite`는 운전자, 소포, 차량의 `teleport`, 차량의 `tp @s`, 차량의 `tryTeleport`, 출발 높이의 장애물, 낮은 천장을 순서대로 시험한다. 각 시험은 40틱이며 300틱 이상 기다린다.
3. 같은 입력창에서 `10 64 7`은 천장, `0 64 7`은 다른 소포, `10 64`는 문법을 이유로 거절된다. `expire` 후 폼을 다시 열면 5틱 뒤 운전자만 내린다. 원래의 `10 64 0`을 제출해도 본체는 남는다. `reset` 후 `raw pilot`, `raw low`, `raw try`, `raw passenger`를 개별 재현할 수 있다. 매번 `reset` 뒤 10틱 이상 기다린다. 우측 상단 닫기를 누른 뒤 `-7 64 0`을 제출한다. `/fill -1 65 -5 1 65 -3 quartz_block`으로 별도 발판을 놓고 `0 66 -4`를 입력한다.
4. [151행](results/waycar.json)의 `eventsLog`는 `[way]`를 떼고 보관한 측정이다. `plain`, `command`, `try`는 차량을 옮기는 세 방법이다. 모두 호출 직후 승객 연결을 유지했고 다음 틱에 승객 좌표도 바뀌었다. 운전자에게 직접 호출하면 운전자만 내렸다. `checkForBlocks`만 쓴 `low`는 차량 이동에 성공하고 머리가 천장에 겹쳤다. `view pilot`, `view low`로 각각 보고 `clean`으로 카메라와 HUD를 되돌린다.
5. 별도 월드의 `waycar-formats` 시나리오는 `/scriptevent aw:seats run`으로 X −11…11, Z −9…10, Y 63에 바닥을 만든다. 10틱 뒤 `[seats]` 20행을 확인한다. [전체 화면](../../static/img/design/addon-runtime/waycar/formats.png) 위 두 줄은 `addrider.entity_type`, 아래 두 줄은 `addrider.riders`다. 각 두 줄은 왼쪽부터 1.21.120, 1.21.130, 1.26.0…70(10씩)이다. 1.21.120은 단일 표기만 소포가 탔다. 배열은 차량이 비고 오류 한 건이었다. 다른 9개 형식은 배열만 성공했고 단일 표기는 형식마다 폐기와 정의 거부 두 건씩 기록됐다. 이 월드의 의도한 콘텐츠 오류는 19건이다.
6. 시연용 `Waycar.mcaddon`의 내부 팩을 변경 없이 별도 생존 월드에 활성화했다. 높이 64인 평지에서 `/summon aw:waycar 0.5 64 0.5 0 0`, `/give @s aw:waypad` 후 빈손 우클릭으로 탄다. 리모컨을 들고 공중 우클릭해 `10 64 0`, 이어서 `0 64 0`으로 왕복했다. 정상 실험판과 시연판 콘텐츠 오류는 각각 0건이다. 시연판에는 언어별 하차 안내와 입력 예시 표시를 더했다. OS 파일 연결 설치, 다른 차원과 여러 실제 플레이어는 미확인이다.

[팩 생성기](waycar.mjs) · [리모컨 코드](waycar.js) · [측정 제어](waycar-lab.js) · [형식 대조](waycar-formats.mjs) · [화면 23장](../../static/img/design/addon-runtime/waycar) · [차량과 좌석 판독](../../native-notes/addon-runtime/waycar.md)

## riser

[Build the packs and reproduce the channels](riser/README.md) · [Observations](results/riser.json) · [Visual controls](../../static/img/rendering/riser/) · [Native trace](../../native-notes/addon-runtime/riser.md)

Windows retail 1.26.71.1, separate flat local Creative worlds, no experiments. The `step` pair provides one script-free rotating stair. We placed it in four directions and filled each one by bucket. In every case the high side stayed dry. The `bench` pair uses `@minecraft/server` 2.12.0 and tests 20 isolated crosses, including three oak stair states and an empty control. Use the full water rule in each permutation. Turning the model alone kept the original stop list. A no-reaction stair accepted a moving source through an open face, while a blocking stair could still release water placed inside it. A separate post control showed clipping working even though the lower side of the two-box stair still appeared blue. Run `node --test scripts/riser.test.mjs` to check the pairs, fixture and captures. The `duplicate` stage is intentionally malformed and is not the example to distribute.

## twin-signals

[한국어](../../docs/guides/reskin-server-form.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/guides/reskin-server-form.mdx) · [폼 값 읽기](../../docs/server-ui/modal-forms.mdx) · [생성기](twin-signals.mjs) · [스크립트](twin-signals.js) · [실측](results/twin-signals.json) · [네이티브](../../native-notes/addon-runtime/twin-signals.md) · [검사](../../scripts/twin-signals.test.mjs)

Windows 정식 1.26.71.1 클래식 UI, 키보드와 마우스, 명령이 켜진 로컬 크리에이티브 평지에서 확인했다. 실험과 멀티플레이는 껐다. `@minecraft/server` 2.12.0과 `@minecraft/server-ui` 2.4.0을 사용했다.

1. 저장소 루트에서 의존성을 설치하고 `node trials/addon-runtime/twin-signals.mjs signal-demo`를 실행한다. 출력 경로는 새 폴더여야 한다. `signal-demo/TwinSignals.mcaddon`을 가져와 연습용 월드에서 행동 팩과 리소스 팩을 켠다.
2. `/scriptevent aw:twin open`으로 [편집기](../../static/img/design/addon-runtime/twin-signals-final-start.jpg)를 연다. 왼쪽을 `Rose`와 3으로 바꾸고 `Save both`를 누른다. 다시 열어 오른쪽만 `Echo`와 9로 바꿔 저장한다. `/scriptevent aw:twin read`로 [결과](../../static/img/design/addon-runtime/twin-signals-final-right-result.jpg)를 확인한다.
3. 양쪽을 바꾼 뒤 Esc로 닫거나 `X1`처럼 허용하지 않은 이름을 넣고 제출한다. 두 쌍 모두 이전 값이 남는다. 이름은 영문자 1–8개, 수치는 0–10의 정수다. 월드를 나갔다 돌아오면 기본값 `Pine`과 2, `Lake`와 8로 초기화된다.
4. 같은 명령 끝의 `open`을 `same`이나 `solo`로 바꾸면 입력칸 하나를 연다. `plain`은 한 열로 된 일곱 행이다. 기본 제출 버튼을 유지한 상태로 제목과 제출 문구가 모두 지정한 값일 때만 팩토리로 두 열을 생성했다. 두 문구를 똑같이 쓰는 다른 팩은 구별하지 못한다.

왼쪽 입력과 슬라이더는 행 5·6, 오른쪽은 1·2를 쓴다. 화면 배치와 관계없이 응답은 원래 행 순서를 따랐다. 구조 행 0·3·4에는 패킷에서 `null`, 스크립트에서 `undefined`가 들어왔다. 다른 폼에 고정 행을 만든 뒤 숨기기만 한 초기 시험에서는 [입력 하나](../../static/img/design/addon-runtime/twin-signals-solo-direct-edit.jpg)에 6칸 또는 7칸이 돌아왔다. 대상 폼에만 행을 만들자 [한 칸](../../static/img/design/addon-runtime/twin-signals-stable-same-edit.jpg)으로 돌아왔다.

생성기의 `twin`은 배포본과 같은 팩, `scope`는 진단용, `stock`은 리소스 팩 없는 대조군이다. `scope`와 `stock`은 서로 다른 새 월드에서 사용한다. 시험 단어만 입력한다. 세 디렉터리는 각 월드에 붙일 팩과 활성화 목록을 담는다. `node --test scripts/twin-signals.test.mjs`로 생성물과 실측 자료를 대조한다. 터치·패드·다른 언어와 화면 배율·원격 서버는 미측정이다.

## clamp

Windows 정식판 1.26.71.1 로컬, 마우스·키보드, 실험 기능 끔. 월드마다 BP와 RP 한 쌍, 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. **다른 팩이 없는 폐기용 평지에 한 시나리오만** 설치한다. 측정판은 규칙과 플레이어 모드를 바꾸고 X·Z −24…24 Y 63…70 안의 지형을 덮어쓴다. 시연판은 장치를 직접 놓는다.

```sh
node trials/addon-runtime/clamp.mjs clamp-lab
node trials/addon-runtime/clamp.mjs clamp-timing --timing
node trials/addon-runtime/clamp.mjs clamp-cycle --cycle
node trials/addon-runtime/clamp.mjs Clamp.mcaddon --demo
node --test scripts/clamp.test.mjs
```

1. `world.mjs`로 첫 세 시나리오를 각각 새 월드에 설치하고 콘텐츠 로그 파일을 켠다. 첫 번째에서 `/scriptevent aw:clamp all`을 실행해 `[clamp]`의 `done`까지 기다린다. 17가지 동작마다 표식 15개를 새로 설치한다. 수축은 이미 뻗은 피스톤의 돌 위에서 시작한다. `frame-push`와 `frame-pull`의 `snapshot`에서 `build` 순서로 시작과 20틱 뒤의 X를 뺀다. 폭과 높이 0, 중력·충돌을 끈 `first`(1.26.10)와 `pin`(1.26.70)은 밀림 키도 없어 정지했다. 블록 밀림이 있는 `free`는 +1, −1.5만큼 이동했다.
2. 같은 월드에서 `/scriptevent aw:clamp view frame`을 입력한다. `/scriptevent aw:clamp on`과 `/scriptevent aw:clamp off` 사이에 20틱 이상 기다린다. `view mid`는 바닥에서 0.5 띄우고 `view edge`는 가장자리에 붙인다. `/scriptevent aw:clamp clean`은 HUD와 카메라를 되돌린다. 이 대조판의 복귀 코드는 피스톤에 연결된 출발 칸만 확인한다. [출발 칸만 본 실패 사례](../../static/img/design/addon-runtime/clamp/source-only.png)에서 되당긴 초록 표식이 중앙을 벗어났다.
3. 두 번째 월드에서 `/scriptevent aw:timing run`을 실행해 `[clock]`을 읽는다. 수평 네 방향 확장·수축 중 콜백 안의 즉시 복귀는 네 번 0.5가 남았다. 1·2·6틱 뒤 한 번씩 돌린 세 대조는 각각 여덟 번 모두 중앙으로 돌아왔다. 틀이 사라지거나 네 칸 멀어진 표식과 삭제된 표식은 복구하지 않았다.
4. 세 번째 월드의 `/scriptevent aw:cycle run`은 `[cycle]`에 네 방향 두 왕복을 기록한다. 도착 칸과 피스톤 머리도 포함한 시연용 코드다. 복귀 52번은 모두 1틱 뒤에 일어났다. 돌 위 높이 대조는 +X 확장에서 0.049일 때 한 칸, 0.050일 때 정지했다. [측정 기록](results/clamp.json)의 `trial`, `timingLog`, `cycleLog`는 각각 1,011행, 381행, 683행으로 현장 확인을 포함한다.
5. 시연판 내부 두 팩을 변경 없이 별도 새 월드에 활성화했다. Y 64 바닥에서 아래를 실행하고 전원을 20틱 이상 유지한다. 주황색은 밀려 나가고 초록색은 한 틱 뒤 복귀한다. 마지막 줄로 전원을 끄고 저장해 다시 연 뒤 마지막 두 줄을 반복한다. 세 측정판과 시연판의 콘텐츠 오류는 0건이다. OS 파일 가져오기, 수직 피스톤과 원격 서버는 미측정이다.

```text
/setblock 0 64 0 sticky_piston ["facing_direction"=4]
/setblock 1 64 0 stone
/setblock 1 65 0 aw:frame
/summon aw:cl_free 1.5 65 0.5 0 0
/setblock 0 64 2 sticky_piston ["facing_direction"=4]
/setblock 1 64 2 stone
/setblock 1 65 2 aw:frame
/summon aw:cl_keep 1.5 65 2.5 0 0
/fill -1 64 0 -1 64 2 redstone_block
/fill -1 64 0 -1 64 2 air
```

[생성기](clamp.mjs) · [복귀 코드](clamp.js) · [표식 대조](clamp-lab.js) · [복귀 시점](clamp-timing.js) · [반복과 높이](clamp-cycle.js) · [화면 14장](../../static/img/design/addon-runtime/clamp) · [피스톤 판독](../../native-notes/addon-runtime/clamp.md)

## cirrus

[절차와 생성기](cirrus/README.md) · [59개 화면 판독](results/cirrus.json) · [정적 판독](../../native-notes/addon-runtime/cirrus.md)

Windows 1.26.71.1 정식, 로컬 평지, 실험 기능·멀티플레이 끔. BP와 RP 한 쌍, 스크립트 없음. 이전 daylight의 방출기 생성 시각 비교에 이어 부모 **입자**의 생성·타임라인·소멸 이벤트를 시험했다.

- `node trials/addon-runtime/cirrus/build.mjs sky cirrus-out`으로 만든 예제 팩에서 `/summon cirrus:lantern ~ ~ ~4 0 0`을 실행한다. `/event entity @e[type=cirrus:lantern,c=1] cirrus:start` 후 60초 안에 시각과 뼈 위치를 바꾼다. 해와 구름은 같은 로컬 오프셋을 쓰고 구름만 시간 커브로 물들인다.
- 비교용 `anchor`에서 부모는 로컬 위치를 끄고 두 칸 옮겼다. 일반·수동 자식은 부모 위치, `emitter_bound`는 로케이터에 생겼다. 바인딩 자식에도 같은 오프셋을 주면 둘이 겹쳤다. 움직임은 위치 플래그를 양쪽에서 켜 비교했다.
- `transfer`에서 로컬 부모의 즉시 일반·수동 자식이 원점에 겹쳤다. 타임라인 2.0초는 로케이터에 생겼다. 임시 변수를 읽기만 하는 행도 같은 이름을 앞서 쓴 다른 효과의 값을 받았다. `node --test scripts/cirrus.test.mjs`는 팩과 캡처를 함께 확인한다.

## first-ink

[한국어](../../docs/server-ui/reskinning-server-forms.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/server-ui/reskinning-server-forms.mdx) · [스크립트 옵션](../../docs/server-ui/modal-forms.mdx) · [생성기](first-ink.mjs) · [스크립트](first-ink.js) · [응답 46쌍](results/first-ink.json) · [네이티브](../../native-notes/addon-runtime/first-ink.md) · [검사](../../scripts/first-ink.test.mjs)

Windows 정식 1.26.71.1, 클래식 UI, 키보드와 마우스, 로컬 크리에이티브 평지에서 확인했다. 명령 허용, 실험과 멀티플레이 꺼짐, `@minecraft/server` 2.12.0, `@minecraft/server-ui` 2.4.0이다. 키보드 문자 입력과 포인터 이동, 실제 폼 응답을 비교했다. 입력 도중에는 채팅 메시지를 전송하지 않았다.

1. 저장소 루트에서 의존성을 설치한 뒤 `node trials/addon-runtime/first-ink.mjs ink-demo`를 실행한다. 새 경로에 생긴 `FirstInk.mcaddon`을 가져와 명령을 켠 연습 월드에서 행동 팩과 리소스 팩을 적용한다.
2. `/scriptevent aw:ink open`으로 연다. 포인터를 창 밖으로 옮기고 클릭 없이 `Blue`를 쓴다. [화면에 글자가 나타난 뒤](../../static/img/design/addon-runtime/first-ink-release-away-typed.jpg) `Check ink`를 눌러 응답을 확인한다. 기본 폼은 같은 동작에 빈칸이 돌아왔지만 마우스를 가만히 두면 바로 입력됐다.
3. `/scriptevent aw:ink pair`에서 [첫 칸에 Blue](../../static/img/design/addon-runtime/first-ink-stable-pair-first.jpg)를 쓰고 두 번째 칸을 클릭해 Red를 넣는다. [응답은 두 문자열](../../static/img/design/addon-runtime/first-ink-stable-pair-receipt.jpg)이다. 한 줄에 영문자 12개까지 받는다. 값은 저장하지 않는다. `open`에서 글자를 쓴 뒤 Esc를 한 번 누르자 폼이 남았고 두 번째에 취소됐다.
4. 마지막 인수를 `same`이나 `stock`으로 바꿔 한 문구만 같은 일반 입력칸도 시험한다. `toggle`은 스위치 하나만 열고 [기본 상태](../../static/img/design/addon-runtime/first-ink-stable-toggle-typed.jpg)로 제출하면 `[false]`다. 두 문구가 모두 같은 폼은 같은 모양을 쓴다.

첫 `edit_box`를 `generated_form` 바로 뒤에 두고 `always_listening`을 켰다. 부모만 감추면 다른 폼의 응답도 달라졌다. 입력칸에 직접 `#visible`과 `#enabled`를 연결했고 두 번째 칸은 필요한 폼에서만 생성한다. 주요 대조군은 기록의 `variants`를 본다.

출력 폴더의 `ink`는 배포본, `trace`는 진단용, `stock`은 행동 팩 대조군이다. 월드용 폴더를 따로 쓸 때는 각각 다른 새 월드에 적용한다. 진단용에는 예제 단어만 쓴다. `node --test scripts/first-ink.test.mjs`로 구조, 기록과 파일을 검사한다. 터치 키보드, 패드, 한글 조합 입력, 원격 서버는 미측정이다.

## twins

Windows 정식판 1.26.71.1 로컬, 마우스·키보드, 실험 기능 끔, 월드마다 BP와 RP 한 쌍. 최소 엔진 1.26.70, 안정 `@minecraft/server` 2.12.0. 측정판과 시연판을 서로 다른 새 평지에 설치한다. **측정판은 폐기용 크리에이티브 월드에서만 실행한다.** X −5…24, Z −7…20, Y 63…65에 바닥과 상자를 놓고 규칙과 모드를 바꾸며 플레이어를 이동시킨다. 재현 중 실제 아이템을 보관하지 않는다.

```sh
node trials/addon-runtime/twins.mjs twins-lab
node trials/addon-runtime/twins.mjs Twins.mcaddon --demo
node --test scripts/twins.test.mjs
```

1. `world.mjs`로 `twins-lab`을 설치하고 콘텐츠 로그 파일을 켠다. `/scriptevent aw:twins run`을 한 번만 실행해 `[twins]`의 `suite`, `done`을 기다린다. 이 절의 짧은 인수는 모두 `/scriptevent aw:twins ` 뒤에 붙인다. `layout`은 블록 위치와 배치 순서를 0부터 세며 `steady`는 20틱 이상 지난 초기 판정, 빈 칸 수, 표식을 함께 읽은 상대 번호와 복구 확인이다. `empty/api`는 전체 블록 상태, 구성 요소 ID, 같은 칸과 옆 칸에서 새로 얻은 `container`의 `===` 결과를 기록한다. 둘 다 거짓이었다.
2. [측정판](twins-lab.js)은 먼저 좌표를 추정하고 직접 놓은 상자의 슬롯 0과 맨 끝에 이름 붙인 에메랄드를 넣어 양쪽이 두 표식을 공유하는지 확인한 뒤 같은 틱에 되돌린다. 비어 있거나 돌 하나씩만 넣은 초기 조건을 다시 검사했다. `steady`의 19개 배치 124칸에서 84칸은 짝 좌표가 맞고, 6칸은 단일 상자였다. 후보가 남은 16칸과 16개 상한을 넘긴 18칸은 좌표를 내지 않았다. `inward`는 가운데 둘부터, `reverse`는 반대쪽부터 놓았다. `broken`은 인덱스 2와 5를 순서대로 없앴다. 그 사이에 남은 3과 4는 붙어 있어도 둘 다 27칸이었다.
3. `aim 2`, `aim 3`으로 X 2와 3을 향한 뒤 받은 열쇠로 우클릭한다. 중간의 두 칸은 각각 1과 4를 가리켰다. `aim 3`에서 좌클릭해 빈 상자를 부수고 `aim 4`에서 열쇠를 쓴다. 4가 [27칸](../../static/img/design/addon-runtime/twins/single.png)으로 보인다. `/replaceitem entity @s slot.hotbar 0 chest`, `/tp @s 3.5 64 -0.5 0 28` 뒤 바닥을 우클릭해 상자를 놓는다. `/replaceitem entity @s slot.hotbar 0 aw:twin_key` 후 `aim 4`에서 [다시 3과 연결](../../static/img/design/addon-runtime/twins/restored.png)됐다. 파괴·설치 각각 같은 틱에 용량이 바뀌었다.
4. `west`가 끝나면 `east`를 실행한다. 관찰자가 이동할 때마다 35틱 기다린다. 각 방향의 `done`을 확인한다. Z 8, X 13…18의 세 쌍 중 X 15와 16 사이가 청크 경계다. 관찰자가 X −56과 88에 있을 때 한쪽 청크만 읽혔고 50틱 더 기다려도 보이는 쪽은 54였다. `home0`까지 한쪽만 읽혔으며 두 번 모두 `home1`에서 양쪽을 읽었다. 이동 거리는 로드 범위에 따라 다를 수 있다.
5. `/tp @s 21.5 64 6.5 0 31`과 `/tp @s 21.5 64 10.5 0 31`에서 2×2 묶음에 열쇠를 쓴다. 둘 다 보류한다. `/tp @s 2.5 64 3.5 0 51`에서는 열쇠로 확인한 뒤 빈손 우클릭으로 돌이 가득 든 [큰 상자](../../static/img/design/addon-runtime/twins/full-screen.png)를 연다. `read`로 전 배치를 기록한다. `view`와 `clear`는 첫 줄 카메라를 설정하고 지운다.
6. `grids`를 한 번 실행한 뒤 저장하고 다시 연다. `grids`와 `read`를 재실행한다. `grids`는 네 칸이 모두 54칸짜리 빈 상자인 시험용 묶음에만 표식을 넣는다. [저장 전](../../static/img/design/addon-runtime/twins/rotated.png) `gridX`와 `gridZ`는 같은 북쪽 상태지만 각각 X와 Z축으로 짝이 달랐다. `gridZ`는 처음에 서쪽을 보게 놓은 뒤 `setPermutation`으로 네 칸을 북쪽으로 돌렸다. [재입장 뒤](../../static/img/design/addon-runtime/twins/reopened.png) 원래 북향인 묶음만 짝을 유지했다. 방향을 바꾼 네 칸은 개별 27칸이라 `loaded-skip`이 찍혔다. `turn`에서는 방향을 바꾼 한 쌍만 분리됐다.

시연용 `Twins.mcaddon`의 [열쇠](twins.js)는 아이템을 읽거나 쓰지 않는다. 내부 두 팩을 변경 없이 새 월드에서 활성화하고 평평한 Y 64에서 아래 명령을 썼다. 마지막 이동 전과 후에 한 번씩 열쇠로 우클릭한다. [첫 화면](../../static/img/design/addon-runtime/twins/survey.jpg)은 3과 4의 좌표를, [두 번째](../../static/img/design/addon-runtime/twins/defer.jpg)는 보류 안내를 보였다. 이 도구는 좌표 안내에만 사용한다. 두 월드의 콘텐츠 오류는 0건이다. OS 파일 가져오기와 원격 동시 사용은 미확인이다.

```text
/tp @s 3.5 64 -0.5 0 21
/fill 1 64 2 6 64 2 chest ["minecraft:cardinal_direction"="north"]
/fill 8 64 2 9 64 3 chest ["minecraft:cardinal_direction"="north"]
/give @s aw:twin_key
/gamemode survival @s
/tp @s 8.5 64 -0.5 0 21
```

[생성기](twins.mjs) · [측정 기록 170행](results/twins.json) · [화면 17장](../../static/img/design/addon-runtime/twins) · [짝 포인터와 저장 좌표 판독](../../native-notes/addon-runtime/twins.md)

## tread

차량의 전후진과 옆미끄럼을 구별한다. 두 변형은 UUID와 엔티티 ID를 공유하므로 월드를 나누고 한 번에 한 쌍만 쓴다.

```sh
node trials/addon-runtime/tread.mjs YardTractor.mcaddon
node trials/addon-runtime/tread.mjs test-tread lab
node --test scripts/tread.test.mjs
```

Windows 정식 1.26.71.1 로컬 크리에이티브 평지에서 명령 허용, 실험과 멀티플레이 끔, 다른 팩 없음. `min_engine_version`은 1.26.70이다. 실측판만 안정 `@minecraft/server` 2.12.0을 쓴다. 시연판은 스크립트가 없다. 압축 안의 두 팩을 직접 월드에 적용하는 구성으로 시험했다. OS에서 파일을 열어 가져오는 경로는 시험하지 않았다.

**시연판**은 평평하고 빈 곳에 `/summon aw:tread ~ ~ ~3 0 0`으로 부른다. 상호작용하거나 `/ride @s start_riding @e[type=aw:tread,c=1] teleport_rider`로 타고 W·S·A·D를 따로 누른다. 위쪽 한 칸은 앞·뒤·중립을 초록·빨강·노랑으로 보여 준다. 측면에서 볼 때는 카메라로 위치를 잡고 마지막에 `/camera @s clear`로 해제한다.

**실측판**은 바닥 윗면이 Y = −60인 빈 평지 전용이다. 아래 영역의 바닥을 바꾼다. 플레이어는 남쪽(+Z)을 본다.

```text
/tp @s 0.5 -60 -7 0 0
/fill -18 -61 -9 18 -61 9 gray_concrete
/camera @s set minecraft:free pos 0.5 -42 0.5 rot 90 0
/scriptevent aw:tread set push 0 0.06 p0
```

- `set <push|step> <yaw> <크기> <이름>`은 다섯 대를 만들고 25틱에 기록을 켠 다음 36틱부터 이동시킨다. 크기가 0.08보다 크면 12틱, 그 외에는 25틱이다. 6초 이상 기다린 뒤 위에서 찍는다. 다음 세트를 시작하면 직전 차량은 지운다. `push`는 매 틱 수평 속도와 목표의 차만큼 힘을 주고 `step`은 매 틱 목적지로 옮긴다. 입력 크기와 실제 이동 거리가 다를 수 있다.
- 위 화면의 차량은 왼쪽부터 전진, 후진, 오른쪽, 정지, 왼쪽이다. 각 차의 뒤에서 앞을 볼 때 왼쪽부터 속력, 위치 차이, 이동 방향, 위치 변화량 순이다. 차와 함께 표시등도 회전한다. 문턱은 각각 0.08, 0.005, 0.1, 0.005다. 실측판에서만 절댓값이 가장 컸던 부호를 남겨 정지 후에도 색을 확인할 수 있다.
- `set step 0 0.02 pins`로 반 칸 이동을 시험한다. +X에서 −X를 향해 축 높이 Y = −59.625로 맞춘다. 정지·전진·후진의 (X, Z)는 각각 (−1.8, 0.5), (16.2, 1.0), (10.2, 0.0)이다. 차 앞쪽은 화면 왼쪽이다. 바퀴의 주황 중심에서 노란 점까지를 위쪽 기준으로 잰다.
- `/scriptevent aw:tread seat` 다음 `/scriptevent aw:tread record w1`을 보내고 W를 한 번 유지한 뒤 뗀다. 기록 시작 4틱 뒤부터 색이 남고 115틱 동안 입력과 상태를 기록한다. 장면별로 이름을 바꾸고 각 키를 따로 비교한다. `/scriptevent aw:tread clear`와 `/camera @s clear`로 끝낸다.
- [로그](results/tread.json)는 `[tread]` 뒤 JSON 중 빈 패딩을 뺀 자료와 화면 판독을 분리했다. 시간은 월드 안의 틱이다. [생성기](tread.mjs) · [실측 제어](tread-lab.js) · [쿼리 판독](../../native-notes/addon-runtime/tread.md) · [화면](../../static/img/design/addon-runtime/tread)

원본 PNG를 다시 읽으려면 Python, NumPy와 OpenCV가 있는 환경에서 `python trials/addon-runtime/tread-measure.py`를 실행한다. 14장에 있는 표시등 280개와 측면 화면 세 장의 바퀴 여섯 개를 비교한다. 이 단계는 저장한 화면의 판독이며 새 게임 실행과 구분한다.

## pennant

[절차와 생성기](pennant/README.md) · [43개 화면 판독](results/pennant.json) · [정적 판독](../../native-notes/addon-runtime/pennant.md)

Windows 1.26.71.1 정식, 로컬 평지 크리에이티브, 실험·멀티플레이 끔. 변형별 새 월드에 한 묶음만 적용한다. 스크립트가 없다. 입자 형식은 1.10.0, 최소 엔진은 1.26.70이다.

- `node trials/addon-runtime/pennant/build.mjs post pennant-demo`로 만든 RP 하나를 켠다. 북쪽을 보고 `/particle pennant:south ~-2 ~1 ~-4`, `/particle pennant:mirror ~ ~1 ~-4`, `/particle pennant:pair ~2 ~1 ~-4`를 한 번씩 실행한다. 뒤로 돌아가면 각각 숨김·거울상·정면이 보인다. `pair`는 0.1초 후 두 번째 면을 만든다. 즉시 만드는 `signs`에서는 뒷면이 원점에 나타났다.
- `/particle pennant:random ~ ~1 ~3`은 같은 난수를 사인과 코사인에 넣는다. 세 실험에서 18개의 남북 화면을 대조했다. 표식마다 방위각 하나로 양쪽의 폭을 계산한 최대 오차는 0.732픽셀이었다. 옆면만 남으면 폭이 한 픽셀까지 줄어든다.
- `bench`와 `tilt`는 BP와 RP를 함께 켠다. 함수가 방을 채우고 카메라를 바꾸므로 **전용 빈 월드에서만** 실행한다. `bench`에서 `/function pennant/xy` 후 `/function pennant/xy_minus`로 뒷면을 확인한다. `tilt`의 `/function pennant/xz`는 2.562°와 2.563° 사이에서 단면이 보이는 쪽이 바뀐다. `bench`의 `/function pennant/rack`은 뼈를 돌렸을 때 판과 그림이 각각 얼마나 도는지 보여 준다.
- `node --test scripts/pennant.test.mjs`로 네 변형과 저장한 화면을 다시 확인한다. [각도 계산](pennant/headings.mjs)은 화면에 맞춘 추정이다. 등호 경계와 영벡터, 실제 플레이어 팔과 임의의 복합 회전, 다른 그래픽 경로, 모바일·원격 클라이언트는 미측정이다.

## fuse

[위키](../../docs/scripting/entities-and-components.mdx#retire-distant-projectiles) · [발사](fuse-demo.js) · [추적](fuse-core.js) · [실측 제어](fuse-lab.js) · [기록](results/fuse.json) · [화면](../../static/img/design/addon-runtime/fuse) · [저장 분기](../../native-notes/addon-runtime/fuse.md)

```sh
node trials/addon-runtime/fuse.mjs SignalComet.mcaddon
node trials/addon-runtime/fuse.mjs comet-clock pilot
node trials/addon-runtime/fuse.mjs comet-tick lab
node --test scripts/fuse.test.mjs
```

Windows 정식 1.26.71.1, 로컬 크리에이티브 평지, 명령 켬, 멀티플레이와 실험 기능 끔. BP와 RP 한 쌍만 적용한다. 최소 엔진과 엔티티 형식 1.26.70, 안정 `@minecraft/server` 2.12.0. 같은 UUID와 식별자를 공유하므로 변형별로 월드를 나눈다. 풀어 놓은 팩의 파일을 실측했으며 파일 연결을 통한 설치는 시험하지 않았다.

**시연판**은 `/scriptevent aw:comet fast`를 트인 하늘로, `/scriptevent aw:comet slow`를 수평으로 발사한다. 한 발씩 쏘고 액션바의 상태, 생성점부터의 거리와 경과 틱을 읽는다. 바닥을 내려다보고 짧은 거리에서 충돌도 확인한다. 전용 탄이 남았는지는 `/testfor @e[type=aw:fuse_guided]`로 확인한다. 장식용이며 피해를 주도록 구성하지 않았다. 시연판을 빈 시험 월드에만 적용한다.

**실측판**은 바닥 윗면이 Y=−60인 새 평지에서 플레이어와 여덟 발을 지정 좌표로 옮긴다. `pilot`의 추적 시계는 `world.getAbsoluteTime()`, `lab`은 `system.currentTick`이다. 이 외에는 같은 파일을 쓴다. 아래에서 `low` 대신 한 종류씩 실행하고, 400틱 후 `show`로 목록을 읽은 다음 `clear`로 시험용 계열을 정리한다. `clear`는 실측판의 `aw_fuse` 계열이면서 `aw:fuse_`로 시작하는 식별자만 지우므로 같은 이름의 다른 팩을 섞지 않는다.

```text
/gamerule dodaylightcycle false
/time set noon
/tp @s 0.5 -60 0.5 0 -10
/scriptevent aw:fuse low
/scriptevent aw:fuse show
/scriptevent aw:fuse clear
```

- `low`는 +Z 0.05다. `pilot`에서 낮밤을 멈추고 한 번, `/gamerule dodaylightcycle true`로 다시 한 번 쏜다. `lab`에서는 낮밤을 멈추고 시험한다. 스크립트 시계와 BP 타이머는 별개다.
- `away`는 같은 속도로 쏜 뒤 12틱에 608블록 떨어진 곳으로 플레이어를 옮기고 240틱에 복귀한다. 스크립트는 직접 추적한 발사체만 검사한다.
- `sky`는 위로 3이다. 150틱 전후에 `/testfor @e[type=aw:fuse_bare]`와 `/testfor @e[type=aw:fuse_bare,x=-7,y=320,z=5,dx=1,dy=700,dz=1]`을 실행하고 `show`로 Y를 읽는다. 뒤의 범위는 검사를 기다리는 사이 벗어날 수 있다.
- `lane`은 +Z 1.5다. `/testfor @e[type=aw:fuse_bare,x=-7,y=-56,z=80,dx=1,dy=1,dz=1]`은 이번 배치에서 나온 좌표다. `/scriptevent aw:fuse scan`을 실행하고 `/tp @s 0 -60 80`으로 다가가 몇 초 뒤 같은 검사를 한다. 다음 발사 전에는 정리 후 시작점으로 돌아온다.
- `hold`를 쏘고 80틱 전 저장 종료한 뒤 다시 연다. 종료 대기 중에도 틱이 흐를 수 있다. `show`와 `[fuse]` 로그의 `loaded`, `policy`를 검사한다. `pilot`의 마지막 기록은 도중에 중단됐고 다음 실행에 저장된 월드를 열었다. 저장 직전 65틱 표본과 메뉴 재입장 비교는 `lab`이다.
- 네 월드 중 `selectors`는 `lab`과 같은 파일로 명령 선택자를 다시 시험했다. `demo` 수치는 액션바에서 읽었다. 실측판 로그의 `t`는 현재 틱, `at`은 월드 시간, `dt`는 발사 후 틱이다. 수동 `scan`의 `dt`는 항상 0이므로 `t` 차이를 쓴다. 시간과 위치의 단위, 대조군 순서는 결과 파일 앞부분에 적었다.

## brass-gauge

작은 상자의 한 칸을 골라 **남은 내구도 / 최대 내구도**를 별도 라벨에 표시한다. [한글](../../docs/json-ui/collections-and-factory.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/json-ui/collections-and-factory.mdx) · [생성기](brass-gauge.mjs) · [실측용 스크립트](brass-gauge-probe.js) · [기록](results/brass-gauge.json) · [네이티브](../../native-notes/addon-runtime/brass-gauge.md)

```sh
node trials/addon-runtime/brass-gauge.mjs gauge
node trials/addon-runtime/brass-gauge.mjs last 26
node --test scripts/brass-gauge.test.mjs
```

1. 한 번에 하나의 `BrassGauge.mcpack`만 적용한다. 첫 명령은 첫 칸, 두 번째는 마지막 칸을 지정한다. 둘은 팩 ID를 공유한다. 공개판은 **리소스 팩만** 필요하다.
2. 작은 상자의 첫 칸에 피해가 100인 철 검, 마지막 칸에 피해가 7인 활을 넣어 본다. 명령을 허용한 새 연습 월드에서 비어 있는 시험용 상자에만 아래 명령을 쓴다. 기존 물건이 있는 칸에 쓰면 그 물건이 교체된다.
3. [클래식의 첫 칸](../../static/img/design/addon-runtime/brass-gauge-dual40-classic.jpg)은 150 / 250, [포켓의 마지막 칸](../../static/img/design/addon-runtime/brass-gauge-dual41-pocket.jpg)은 377 / 384였다. 첫 칸을 읽는 버전에서 검을 집으면 빈칸 표시가 나온다. 다음에 활을 옮기면 숫자가 바뀐다. 큰 상자와 통, 셜커 상자, 엔더 상자, 깔때기는 양쪽 프로필 모두 표시판이 없다.

```text
/setblock 0 -60 3 chest keep
/replaceitem block 0 -60 3 slot.container 0 iron_sword 1 100
/replaceitem block 0 -60 3 slot.container 26 bow 1 7
```

**실측판**은 `raw`, `bench` 폴더에 따로 있다. 두 폴더 모두 첫 칸을 감시하며 클래식 전용이다. 각각 새 평지에 한 쌍의 BP와 RP를 적용한다. 바닥 윗면이 Y = −60이고 상자와 위쪽 및 동서남북 자리가 비어 있어야 한다. `/tp @s 0.5 -60 0.5 0 21` 다음 `/scriptevent aw:brass place`로 실험용 상자를 설치한다. 이어서 아래 입력을 하나씩 보낸다. 한 월드에 다시 들어오면 설치 상태가 초기화된다.

```text
/scriptevent aw:brass iron 100
/scriptevent aw:brass bow 7 next
/scriptevent aw:brass fixed 100
/scriptevent aw:brass gauge 16384
/scriptevent aw:brass gauge 16383
/scriptevent aw:brass bucket
/scriptevent aw:brass clear
```

`next`는 옆 칸만 바꾼다. 첫 두 명령 뒤 상자를 열고, 이후에도 서버에서 시험 칸을 바꿔 화면을 관찰한다. `raw`는 문자열과 비교식을 함께 보이며 `bench`는 숫자와 막대만 그린다. `gauge`는 최대 32767인 시험용 도구에 피해를 준다. 기록의 `edge`에서 각 `damage`를 차례로 넣으면 같은 50개 경계를 재현한다. 보관한 화면은 Python 3.10 이상과 Pillow가 있는 환경에서 `python trials/addon-runtime/brass-gauge-read.py`로 다시 읽는다. 수동 판독한 네 장을 문자 기준으로 삼았다. 포켓의 상속된 배열을 바꿔 격자가 사라진 실패 화면과 초기 식의 오답도 구분해 남겼다.

Windows 정식 1.26.71.1, 한국어, 클래식과 포켓 UI, 1920×1034, 키보드·마우스, 로컬 크리에이티브 평지, 명령 켬, 실험·멀티플레이 끔, 다른 팩 없음. 팩 최소 엔진은 1.26.70, 실측판만 안정 `@minecraft/server` 2.12.0을 쓴다. 월드에 직접 넣은 리소스와 압축 안의 7개 파일을 대조했다. 파일을 열어 가져오는 절차, 모바일 터치, 좁은 화면과 긴 제목, 외부 서버와 다른 UI 팩은 미측정이다.

## shutter

Windows 정식판 1.26.71.1 x64의 로컬 평지, 크리에이티브, 멀티플레이·실험 기능 끔, 명령 허용, 월드별 BP·RP 한 쌍. 최소 엔진 1.26.70. 측정판은 안정 `@minecraft/server` 2.12.0을 쓰고, 시연판은 스크립트를 쓰지 않는다. **측정판은 반드시 버릴 새 월드에 따로 설치한다.** X −13…14, Y 63…68, Z −12…16에 바닥과 벽을 놓고, 규칙·카메라·시간·날씨를 바꾸고, 플레이어를 옮기고, 일부 조합에서는 폭발과 화염 피해를 일으킨다.

```sh
node trials/addon-runtime/shutter.mjs shutter-lab
node trials/addon-runtime/shutter.mjs Shutter.mcaddon --demo
node --test scripts/shutter.test.mjs
```

1. `world.mjs`로 측정판을 설치하고 콘텐츠 로그 파일을 켠다. 4·6번은 일부러 짧은 이름과 계열을 무시 목록에 넣어 `shutter`와 `aw_panel`의 참조 누락 두 건을 유발한다. 시연판에는 이 항목이 없다.
2. `/scriptevent aw:shutter start` 후 `/scriptevent aw:shutter run`을 한 번 실행한다. 이후 짧은 인수는 모두 `/scriptevent aw:shutter ` 뒤에 붙인다. 약 6,078틱 뒤 `done,1,183`을 확인한다. 새로 실행한 월드에서는 `run 160 171`처럼 범위를 줄이거나 `one 166`으로 한 발을 쏜다. `flush`로 로그 버퍼를 밀고 `clear`로 장치와 카메라를 정리한다. 바닥과 게임 규칙은 복구하지 않는다.
3. [측정판](shutter-lab.js)에서 사수·방패·표적은 X −5.5, −0.5, 6.5에 놓는다. [기록](results/shutter.json)의 체력 순서는 앞 방패·둘째 방패·표적·사수다. 183개를 나눠 실행한 뒤 한 월드에서 전부 다시 쐈다. 엔티티 명중 372회, 블록 명중 55회, 폭발 19회, 각 조합의 종료 체력이 일치했다. 140번 종료 틱 부근의 추가 화염 피해 때문에 피해 이벤트 수는 185회와 186회였다. `tail`에는 183번 종료 후 화염 피해를, `captures`에는 별도로 찍은 화면의 종료 행 또는 시연 명령을 뒀다.
4. 20·21에서 돼지 런타임을 쓴 방패의 커스텀 ID와 `minecraft:pig`를 대조한다. 93·94는 여러 대상 명중 여부, 131·141은 같은 0.3초 타이머의 발사 방식, 160·161은 돌벽에 박히는 처리, 166·167은 같은 탄을 쏜 사수만 바뀐다. [두 겹 방패](../../static/img/design/addon-runtime/shutter/two-panels.png)와 [회전 방패](../../static/img/design/addon-runtime/shutter/orbit-team.png)는 168·169다.
5. **시연판**은 별도의 빈 평지에 두 팩을 켜고 플레이어 기준 동서 7블록, 남쪽(+Z) 5블록 줄과 그 연장선에 다른 대상이 없는 곳에서 쓴다. 정수 높이의 바닥에 서서 +Z를 보며 `/function shutter/ally`를 실행한다. 3초 뒤 [뒤 표적](../../static/img/design/addon-runtime/shutter/demo-ally.png)이 빨갛게 바뀐다. 매번 같은 자리에서 `/function shutter/clear`로 반경 24블록의 시연 장치를 지운 뒤 다음 명령을 쓴다. `/function shutter/foe`에서는 [앞 방패](../../static/img/design/addon-runtime/shutter/demo-foe.png)가 맞는다. 탄 계열만 비교하는 `/function shutter/marked`와 `/function shutter/blank`도 각각 뒤와 앞이 맞는다. 압축한 BP·RP를 풀어 월드에 직접 설치해 확인했다. OS의 파일 연결을 통한 가져오기는 미측정이다.

[정의 생성기](shutter.mjs) · [네이티브 판독](../../native-notes/addon-runtime/shutter.md) · [원본 화면](../../static/img/design/addon-runtime/shutter/)

## skein

[실측 절차와 생성기](skein/README.md) · [화면 34장 판독](results/skein.json) · [정적 판독](../../native-notes/addon-runtime/skein.md)

Windows 1.26.71.1 정식판의 로컬 평지 크리에이티브. 실험 기능과 멀티플레이를 끄고 명령을 허용했다. 입자 형식은 1.10.0, 최소 엔진은 1.26.70, 스크립트는 없다. 변형별로 빈 월드 하나를 썼다.

- 체험용 `node trials/addon-runtime/skein/build.mjs cage skein-demo`로 RP 하나를 만든다. 남쪽을 바라보고 `/particle skein:cage ~ ~2 ~5`를 한 번 실행한다. 세 방향의 모서리 12개를 16점씩 그려 회전하며 24초 뒤 사라진다. `max_lifetime`에 서로 다른 번호를 넣었으므로 만료는 `expiration_expression`으로 처리한다.
- 비교용 `bench`, `dial`, `precision`은 BP와 RP를 모두 쓰고 함수가 방을 채운다. **버려도 되는 빈 월드에서만** 각각 `/function skein/board`, `/function skein/dial`, `/function skein/precision`을 한 번씩 쓴다. `relative_position`은 시작 간격까지 다시 계산해야 한다. 갱신 식이나 위치 식에서 변수를 만들면 여섯 X 위치가 유지됐다. 렌더 식에서 만든 변수는 여섯 점이 같은 끝 위치를 가리켰다.
- `precision`은 수명 64~255초를 원래 정수와 비교한다. 그대로 읽으면 177칸, 버리면 185칸, `math.floor(v.particle_lifetime + 0.5)`를 쓰면 192칸이 맞았다. 양의 정수 초에만 적용한 결과다.
- `node --test scripts/skein.test.mjs`로 팩과 화면을 대조한다. 투영 결과는 화면에서 맞춘 추정이다. 정확한 틱, 엔티티를 따라가는 움직임, 다른 그래픽 경로, 모바일과 원격 클라이언트는 시험하지 않았다.

## passlight

Windows 정식판 1.26.71.1 x64, 로컬 평지, 명령 허용, 멀티플레이·실험 기능 끔, 월드별 BP와 RP 한 쌍. 최소 엔진과 엔티티 형식 1.26.70, 안정 `@minecraft/server` 2.12.0. **측정판은 반드시 버릴 새 월드에서만 사용한다.** X −13…14, Y 63…68, Z −12…16에 바닥과 벽을 놓고 규칙·시간·카메라를 바꾸며, 플레이어를 옮기고 게임 모드·태그·체력을 바꾼다. 시작할 때 장비를 착용하지 않는다. 측정판과 시연판은 서로 다른 월드에 설치한다.

```sh
node trials/addon-runtime/passlight.mjs passlight-lab
node trials/addon-runtime/passlight.mjs Passlight.mcaddon --demo
node --test scripts/passlight.test.mjs
```

1. `world.mjs`로 측정판을 설치하고 콘텐츠 로그 파일을 켠다. `/scriptevent aw:passlight start`를 한 번 실행한다. 이후 짧은 인수는 모두 `/scriptevent aw:passlight ` 뒤에 붙인다. `/difficulty normal`로 바꾼 뒤 `one 1`, `one 2`, `one 5`를 3초 이상 간격을 두고 실행하면 각각 [태그가 없을 때](../../static/img/design/addon-runtime/passlight/off.png), [취소](../../static/img/design/addon-runtime/passlight/cancel.png), [피해 0](../../static/img/design/addon-runtime/passlight/zero.png) 대조가 된다.
2. [측정판](passlight-lab.js)에서 `run`은 한 번에 41발이다. `[passlight]`의 `done,1,41`까지 약 1,700틱 기다리며 중간에 움직이지 않는다. 평화로움, 보통, 쉬움, 어려움 순으로 `/difficulty peaceful`, `/difficulty normal`, `/difficulty easy`, `/difficulty hard`를 각각 설정한 뒤 `run`을 실행했다. 이 순서를 한 번 더 반복했다. 1~37은 생존, 38~41은 크리에이티브다. 필요하면 `flush`로 로그 버퍼를 밀고 `clear`로 카메라·태그·장치를 정리하고 크리에이티브로 돌아간다. 바닥이나 규칙, 난이도는 복구하지 않는다.
3. [기록](results/passlight.json)의 `before`와 `hurt`는 피해자, `hit`는 맞은 대상을 먼저 보여 준다. 보통 2번은 체력 20인 플레이어에게 피격 시도가 두 번 있었고 둘 다 취소한 뒤 체력 40인 표적이 39가 됐다. 5번은 피해 0이 한 번 기록되고 뒤는 40이었다. 3번은 다른 탄, 9번은 속도 0.35, 11·12번은 돌벽, 15·16번은 모든 플레이어를 무시하는 대조다. 17·18번은 비행 중 태그를 바꾸고 19~35번은 화살 런타임을 대조한다. 36·37번은 뒤 표적에도 같은 태그를 줬다. 실제 플레이어 한 명으로 시험했고 다중 사용자 서버는 미측정이다.
4. **시연판**은 새 월드의 보통 난이도, 생존, 플레이어 한 명, 체력 8 이상, 동서 방향 약 15블록이 비어 있는 평지에서 쓴다. 갑옷을 벗고 바닥에 선 뒤 `/tag @s add aw_passlight`로 표시한다. 동쪽(+X)을 보고 `/scriptevent aw:passlight cancel`을 실행한다. 뒤 표적이 39가 된다. `/scriptevent aw:passlight clear`로 장치를 치우거나 10초 뒤에 `/scriptevent aw:passlight zero`를 실행하면 표적은 40이다. 끝나면 `/tag @s remove aw_passlight`로 표시를 해제한다. 시연 스크립트는 자기 탄만 구별하고 설치한 임시 장치만 정리한다. 지형·모드·난이도·태그를 바꾸지 않는다. 압축한 두 팩을 풀어 새 월드에 직접 설치했다. OS 파일 연결을 통한 가져오기는 미측정이다.

[생성기](passlight.mjs) · [태그 검사](passlight-filter.js) · [시연 스크립트](passlight.js) · [원본 화면](../../static/img/design/addon-runtime/passlight/) · [네이티브 판독](../../native-notes/addon-runtime/passlight.md)

## quayside

빈 목록 스크롤의 원인을 표시 영역, 부모 높이, 목록의 높이로 나눠 재현한다. [한글](../../docs/server-ui/reskinning-server-forms.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/server-ui/reskinning-server-forms.mdx) · [생성기](quayside.mjs) · [스크립트](quayside.js) · [좌표와 패킷](results/quayside.json) · [네이티브](../../native-notes/addon-runtime/quayside.md)

```sh
node trials/addon-runtime/quayside.mjs quay
node --test scripts/quayside.test.mjs
```

Windows 정식판 1.26.71.1 로컬 평지, 클래식 UI, 1920×1034 화면과 480×259 UI 좌표, 휠과 마우스. 실험 기능을 끄고 생성기에서 나온 한 쌍만 사용한다. 최소 엔진 1.26.70, 안정판 `@minecraft/server` 2.12.0과 `@minecraft/server-ui` 2.4.0이다.

1. `quay/Quayside.mcaddon` 또는 `quay/quays`의 BP와 RP를 새 시험 월드에서 켠다. 치트 허용 후 플레이어 본인이 `/scriptevent aw:quays empty`를 실행한다. 빈 상태 안내는 스크롤 바깥에 있다. `few`, `fit`, `more`, `all`로 바꿔 각각 3·4·5·12행을 연다. 창은 80, 한 행은 20이다. 5행과 12행의 마지막 항로를 고르면 선택한 이름을 채팅으로 돌려준다. 아이템, 점수, 위치는 바꾸지 않는다. `stock`은 다른 제목의 기본 폼이다.
2. 별도 새 월드에서 `quay/trace`의 BP와 RP를 켠다. `/scriptevent aw:quays grid 0`과 `stack 0`으로 시작해 끝 숫자를 12, 4, 3, 0, 5로 바꾼다. 서버에서 받은 버튼 수는 패킷의 `elements`와 `AW-QUAYS` 로그로 대조한다. 12행 grid에서는 기본 트리가 위에서 6개, 아래에서 5개 행만 보고했다. 트리에 나온 행 개수를 총 버튼 수로 쓰면 안 된다.
3. `fixed 0`과 `tower 0`은 높이 160의 부모에 grid와 stack을 따로 넣는다. `blank 0`은 같은 부모에서 자식을 모두 뺀다. `exact 0`과 `step 0`은 부모를 80과 81로 바꾼다. `pad 4`는 grid 앞에 높이 8의 패널을 넣는다. `bay 0`과 `pier 0`은 표시 높이를 12로 낮춰 빈 grid와 stack을 비교한다.
4. 콘텐츠 위에서 휠을 내리고 `scrolling_content`의 Y와 `scrollbar_box`의 위치를 기록한다. 화면 좌표를 UI 좌표로 환산할 때 반올림에 유의한다. `step 0`에서 Y는 379에서 375로 바뀌고 손잡이는 379에 그대로 있다. 선택하지 않은 시험은 휠을 위로 돌려 Y가 돌아오는지 확인한다.

배포본을 Windows 포켓 UI로 바꾸고 `empty`, `fit`, `all`을 반복한 뒤 클래식으로 돌렸다. 이동량은 각각 0·0·638px, 12번째 항로 응답은 `11`이었다. 휴대폰의 터치 동작은 확인하지 않았다.

The English article covers the layout and measurements. Run `/scriptevent aw:quays all` in the demo, scroll and choose West Ferry. Use the separate trace pair for the commands under `cmd` in the record. Prefix each command with `/scriptevent aw:quays `. The `rows` field counts rows reported by the default UI tree before and after scrolling. Response bodies are recorded without the packet header. Only the lab logs form results. Touch, other UI packs and remote servers are untested.

## linen

한 모달 폼의 두 번째 입력칸에만 이미지 두 장을 적용한다. [한글](../../docs/server-ui/reskinning-server-forms.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/server-ui/reskinning-server-forms.mdx) · [생성기](linen.mjs) · [스크립트](linen.js) · [측정](results/linen.json) · [네이티브](../../native-notes/addon-runtime/linen.md)

```sh
node trials/addon-runtime/linen.mjs sample-linen
node --test scripts/linen.test.mjs
```

Windows 정식판 1.26.71.1, 로컬 평지에서 각 조합의 BP와 RP 한 쌍만 사용했다. 실험 기능은 껐다. 최소 엔진 1.26.70, 안정판 `@minecraft/server` 2.12.0, `@minecraft/server-ui` 2.4.0이다. 마우스와 키보드를 사용했다.

1. 새 시험 월드에서 `sample-linen/Linen.mcaddon` 또는 `sample-linen/linen`의 BP와 RP를 켠다. 치트를 허용하고 플레이어 본인이 `/scriptevent aw:linen card`를 보낸다. Thread와 Dye에 차례로 포인터를 올리고 Mint와 Clay를 넣은 뒤 Check card를 누른다. 두 번째 입력칸만 청록색과 갈색으로 전환된다. 다시 열고 Dye에 Red부터, Thread에 Blue를 입력해 제출한다. 응답 배열에서 Thread가 첫 값이다.
2. `card`를 `same`으로 바꾸면 제목이 같고 제출 문구만 다르다. `stock`은 제출 문구가 같고 제목만 다르다. 두 폼에는 맞춤 입력칸이 없어야 한다. 배포본은 본인 채팅에 두 값의 문자열 길이만 알린다. 항목을 저장하거나 다른 플레이어에게 보내지 않는다.
3. 별도 새 월드 두 개에 각각 `trace`와 `atlas`를 쓴다. `trace`는 첫 행의 바깥 옵션에 두 변수만 건네고, 두 번째에는 전용 입력 컨트롤을 지정한다. `atlas`는 `common.text_edit_box` 두 개에 각각 기본 배경과 호버 배경 한 가지만 준다. 같은 입력과 역순 입력을 반복한다. 진단판은 고정한 예시 단어만 `AW-LINEN`에 기록한다. 다른 문자열은 가린다. 실측용 가상 단어만 쓴다.
4. 캡처에서 각 칸 중앙을 읽었다. 회색은 RGB 94·94·94, 청록색은 19·49·59, 갈색은 67·42·38이었다. JPEG 압축에 따라 약간 다를 수 있다. `ui_tree`의 자식 이름이 `default`, `hover`, `pressed` 중 어느 것인지 함께 대조했다.

Run `/scriptevent aw:linen card` in the demo and edit Dye before Thread. Check the second field's border and the value order. Try `same` and `stock` for the stock layout. The record contains outgoing response bodies, lab log lines and SHA-256 for the raw JPEGs. The Pocket repetition used a Windows UI setting. Touch, locked fields and remote servers are untested. An earlier dynamic layout ended an isolated client session. Its cause remains unknown. All three kits here use static rows.

## braid

[실측 절차](braid/README.md) · [화면 판독](results/braid.json) · [오류 로그](results/braid-content.txt) · [정적 판독](../../native-notes/addon-runtime/braid.md)

Windows 정식 1.26.71.1, 실험·멀티플레이를 끈 로컬 크리에이티브 평지. 각 변형을 전용 월드 하나에 따로 적용했다. 최소 엔진 및 BP·CE 형식 1.26.70, 입자와 컨트롤러 1.10.0, 애니메이션 1.8.0, 지오메트리 1.12.0. 스크립트 없음.

- **체험판** `node trials/addon-runtime/braid/build.mjs lamp braid-demo`로 만든 BP와 RP를 켠다. 동쪽을 보고 `/summon braid:lamp ~4 ~ ~ 0 0`을 한 번 실행한다. `pre_animation`이 바꾼 변수 부호를 컨트롤러가 읽어 같은 효과에 ±1을 넘긴다. 손잡이와 분사 방향이 4초마다 바뀌고 48초 타이머 뒤 사라진다.
- `bright`, `bench`, `strict`, `axis`는 함수가 방을 채우고 카메라를 옮기므로 **전용 빈 월드에서만** 실행한다. `bright`의 `/function braid/board`, `/function braid/first`, `/function braid/on` 다음 `/function braid/swap`을 실행하면 4~6행만 반전한다. `public`을 둬도 1·2행은 수직으로 남았다. `/function braid/off`로 상태를 나오면 상태에 직접 넣은 5·6행만 멎었다. `axis`에서는 명령, 로케이터와 로컬 공간에 따라 같은 벡터의 방향이 달라졌다.
- `strict`의 오류는 172건이다. `scalar`는 BP 형식 1.26.70의 타이머에 숫자 하나만 넣어 로드에 실패한 대조군이다. 두 변형 모두 의도적으로 실패 조건을 남겼다. `node --test scripts/braid.test.mjs`로 모든 변형과 화면 33장을 검사한다. 다른 엔티티 각도나 모바일과 원격 클라이언트는 미시험이다.

## ohmprint

Windows 정식판 1.26.71.1 x64 로컬 크리에이티브, 명령 허용, 멀티플레이·실험 기능 끔. RP만 넣은 월드와 안정 `@minecraft/server` 2.12.0을 쓰는 계측기 BP·RP 월드를 분리했다. 최소 엔진 1.26.70. **새로 만든 폐기용 평지에서만 측정판과 명령 목록을 실행한다.** X −13…14, Y 63…64, Z −12…16에 바닥·가루·전원을 놓고, 게임 규칙·시간·시점·플레이어 위치를 바꾼다. 측정판은 주 손 슬롯을 덮어쓰니 비워 둔다.

```sh
node trials/addon-runtime/ohmprint.mjs ohmprint-first atlas
node trials/addon-runtime/ohmprint.mjs ohmprint-last reverse
node trials/addon-runtime/ohmprint.mjs ohmprint-remap remap
node trials/addon-runtime/ohmprint.mjs ohmprint-lab lab
node trials/addon-runtime/ohmprint.mjs OhmprintBand.mcpack band
node trials/addon-runtime/ohmprint.mjs Ohmprint.mcaddon demo
node --test scripts/ohmprint.test.mjs
```

1. `world.mjs`로 첫 세 RP를 서로 다른 평지에 설치한다. BP 목록은 빈 배열이다. 각 월드에서 `node trials/addon-runtime/ohmprint-rp.mjs forward`가 출력한 명령을 실행한다. 첫 묶음 뒤 2초 이상 기다렸다가 두 번째 묶음의 `execute if block` 32개를 실행한다. 직선 Z 0과 교차부 가운데 Z 4에서 각 16칸의 `redstone_signal`이 예상값과 같아야 옆 검사 줄의 회색 콘크리트가 연두색이 된다. 후속 명령 목록은 `forward` 대신 `reverse`, `off`를 넣어 얻는다. 각 묶음은 확인 줄부터 회색으로 되돌린다. 이미 공기인 자리에 공기를 다시 지정하는 경고가 나올 수 있다.
2. 숫자 배열을 순서대로 넣은 [첫 월드](../../static/img/design/addon-runtime/ohmprint/atlas.png)는 전원 이동과 제거까지 확인했고, 배열을 뒤집은 [둘째 월드](../../static/img/design/addon-runtime/ohmprint/reverse.png)는 왼쪽 전원만 확인했다. 교차부에서 각각 0과 15가 반복됐다. 직선은 무늬 일부만 보였다. 셋째 월드는 `blocks.json`으로 새 두 키를 연결하고 각 배열 첫 항목에 흰 테두리와 초록 창을 그렸다. 양털은 위치 표시로만 쓴다.
3. **RP 단독 시연판**인 `OhmprintBand.mcpack`은 두 장의 텍스처와 아틀라스, 매니페스트뿐이다. 새 월드에 이 팩만 설치하고 같은 두 방향을 확인했다. [낮의 직선과 교차부](../../static/img/design/addon-runtime/ohmprint/band.png)에서 중앙 G값은 0~12에서 0이고 13·14·15는 6·27·49다. [원본 화면](../../static/img/design/addon-runtime/ohmprint/)의 7×7 픽셀 중앙값을 테스트가 직접 대조한다. 13은 눈으로 구별하기 어렵다.
4. **수치 측정판**은 네 번째 디렉터리로 새 월드를 만들어 콘텐츠 로그 파일을 켠다. `/scriptevent aw:ohmprint start` 뒤 2초 이상 기다린다. `/scriptevent aw:ohmprint run`으로 [측정](ohmprint-lab.js)을 시작하고 `done,2`까지 약 27초 기다린다. 이후 인수는 같은 이벤트 이름 뒤에 붙인다. `flush`로 로그 버퍼를 밀고, `x`, `z`, `gap`, `miss`로 시선 방향과 단절 지점을 바꾸고 `read`로 한 번 더 읽는다. `clear`는 장비·카메라를 치운다. 월드 규칙과 지형은 복구하지 않는다.
5. **계측기 시연판**은 `Ohmprint.mcaddon`의 두 팩만 별도 평지에 켜고 `/give @s aw:ohmprint`를 실행한다. [손에 들고 줄 옆에서 바라보면](../../static/img/design/addon-runtime/ohmprint/front.png) 시선에 가로놓인 가루의 숫자가 5틱마다 표시된다. 같은 높이에서 양쪽 8칸씩 읽다가 끊기면 멈춘다. [18칸 줄에 17개 표시](../../static/img/design/addon-runtime/ohmprint/limit.png)와 [장비를 내려놓은 뒤](../../static/img/design/addon-runtime/ohmprint/released.png)를 비교했다. 파티클 수명은 0.32초다. 짧은 펄스를 놓칠 수 있다. 두 시연 팩은 압축을 풀어 직접 월드에 설치했다. OS 파일 연결을 통한 가져오기와 다른 플레이어에게도 보이는지는 미측정이다.

[생성기](ohmprint.mjs) · [검사 명령](ohmprint-rp.mjs) · [상태 읽기](ohmprint-probe.js) · [표시 코드](ohmprint.js) · [화면과 로그](results/ohmprint.json) · [네이티브 판독](../../native-notes/addon-runtime/ohmprint.md)

## sill

Windows 정식판 1.26.71.1, 평지 오버월드, 단독, 명령 허용, 실험 끔. 2026-12-30. 다른 팩이 없는 **새 시험 월드**를 모드별로 만든다. 팩 UUID가 같아 모드를 겹치지 않는다. 행동·리소스 팩 형식 2, 최저 엔진 1.26.70, 엔티티 형식 1.26.70. 두 계측 모드만 안정 `@minecraft/server` 2.12.0을 쓴다. 준비 명령이 원점 주위 바닥과 블록, 시각, 날씨, 게임 규칙, 카메라, 모드와 위치를 바꾼다. `stop`은 시험체와 화면을 정리하지만 지형과 게임 규칙은 복구하지 않는다.

```powershell
node trials/addon-runtime/sill.mjs Sill.mcaddon
node trials/addon-runtime/sill.mjs SillLab lab
node trials/addon-runtime/sill.mjs SillAim aim
node trials/addon-runtime/sill.mjs SillDemo demo
```

- **demo**. BP와 RP만 활성화한다. 남북으로 곧은 평지 레일에서 두 칸 북쪽에 레일이 있도록 서서 `/summon aw:sill_runner ~ ~ ~-2`를 실행한다. 다른 높이에서 시험할 때는 레일 자체가 놓인 블록의 정수 Y를 지정한다. 탑승·보관·추진 기능은 넣지 않았다. 열차용 속도 모델로 쓰려면 별도 조정이 필요하다.
- **lab**. 위의 월드 준비 절차로 생성 폴더를 적용한다. 크리에이티브로 `/scriptevent aw:sill setup`을 실행하고 전원 반영을 기다린 뒤 `/scriptevent aw:sill sweep`을 한 번 실행한다. 완료까지 약 1,066틱이다. `finished` 뒤 `/scriptevent aw:sill stop`으로 정리한다. 개별 조건은 `sweep` 자리에 `wagon 0.28`처럼 넣는다. 수동 재현 전에는 선로를 다시 설치한다. 전체 실험은 새 월드 두 개에서 각각 처음부터 진행했다.
- **aim**. 손을 비우고 `/scriptevent aw:sill setup`으로 생존 모드와 비활성 가속 레일을 준비한다. `/scriptevent aw:sill aim runner 0.25`처럼 매번 새 대상을 만들고 1초 기다린다. 자동 회전 직후의 `before`는 시선이 수평으로 남아 판정에 쓰지 않았다. `/tp @s -5.5 -61 3.5 180 5.143`처럼 각도를 명시하고 `/scriptevent aw:sill check` → 맨손 공격 한 번 → 0.55초 이상 대기 → 같은 `check` 순으로 진행한다. 두 판독 모두 `after`이고 첫 행이 공격 직전이다. `/scriptevent aw:sill stop`으로 크리에이티브에 돌려놓는다.

| 목표 높이 | aim 인수 | tp 피치(도) |
| ---: | ---: | ---: |
| 0.05 | 0.25 | 8.904 |
| 0.15 | 0.25 | 7.031 |
| 0.25 | 0.25 | 5.143 |
| 0.65 | 0.65 | -2.481 |
| 1.04 | 1.04 | -9.833 |
| 1.20 | 1.04 | -12.771 |
| 1.35 | 1.04 | -15.465 |

`paint`와 `runner`를 각각 높이 0.25, 0.65, 1.04, 0.05, 0.15, 1.20, 1.35 순으로 번갈아 한 번씩 시험하고 역순으로 반복한다. 7번은 중간에 끼운 `regular` 대조다. 체력 값이 없어 28회 집계에서 뺐다. 피치는 눈의 상대 Y가 0.52001인 이 월드 기준이다. 실제 높이는 첫 판독의 눈과 시선으로 대상 중심 Z 평면과의 교점을 계산한다. 1.20의 실측은 반올림하면 1.199였다. 수레 앞면과의 교점이나 실제 피해 지점으로 해석하지 않는다.

**판독**. 콘텐츠 파일 기록을 켜고 각 월드를 저장 후 종료한다. 아래 순서로 각 로그를 넣는다. `sill-read.mjs`는 두 sweep에서 첫 `finished`까지의 `[sill]` JSON과 aim의 전체 JSON을 보존한다. 파일 출력을 앞당기려고 쓴 `pad` 행은 제외한다. 다른 사람이 보낸 채팅이나 사용자 정보가 있는 원본 로그는 올리지 않는다.

```powershell
node trials/addon-runtime/sill-read.mjs sweep1.txt sweep2.txt aim.txt comparison.json
node --test scripts/sill.test.mjs
```

- [측정값](results/sill.json)의 `events`와 `repeat`는 각각 633행이다. 절대 틱 `t`만 빼면 모두 일치했다. `m`은 종류, 소환 높이, +Z 충격량과 선택 동작이다. `start.s`는 소환 시점의 종류·방향·전원 상태다. `tracks`는 설치 직후라 전원 반영 전일 수 있다.
- X 좌표 -8.5부터 9.5까지 3칸씩 일반, 가속 꺼짐·켜짐, 활성화 꺼짐·켜짐, 감지, 레일 없음 순이다. 최초 Z는 0.5다. `read.rows`의 각 열은 위치 Y, AABB 하단 Y, AABB 높이, 월드 Z, 속도 Y·Z, 접지 여부, `aw:latched`(-1은 속성 없음)다. 두 Y는 -60 기준이다. 소환 후 1~16, 19, 20, 22, 30, 40틱에 읽었다. `rays`의 각 자리는 `rayHeights` 순서대로 -Z 수평 탐지가 됐는지 표시한다.
- `wagon`은 기본, `loose`는 레일 이동 제거, `light`는 중력 제거, `low`·`tall`은 높이 변경, `regular`는 광산 수레 런타임 ID 사용, `vanilla`는 실제 광산 수레다. `sensor`는 소환 뒤 중력을 끈다. `paint`와 `runner`는 처음부터 끈 뒤 선로를 벗어나면 복구한다. 둘 중 `runner`에만 선로용 피격 상자가 있다.
- `lower`는 10틱 측정 직후 한 번만 높이 0.05로 이동한다. `level`과 `clear`는 10~40틱 매 판독 뒤(미기록 틱 포함) 높이 0.5로 이동하며 각각 속도를 유지하거나 지운다. `cut`은 12틱 판독 후 수레 아래 레일을 없앤다. `contacts`는 번호, 종류, 조준 높이, 공격 전 시선에 잡힌 대상 수, 공격 후 체력과 피해 이벤트 횟수다. [네이티브 판독](../../native-notes/addon-runtime/sill.md)도 대조했다.

**배포본 확인**. `demo` 폴더를 월드에 직접 적용했다. 아카이브 내부 8개 파일과 같은 바이트다. Y=-60과 64에서 일반·비활성 가속·활성 가속 레일 위 외관을 비교했다. Y=64에서 가운데 수레는 상대 좌표 명령으로 생성했다. [제거 전](../../static/img/design/addon-runtime/sill/sky.png) · [제거 후](../../static/img/design/addon-runtime/sill/sky-drop.png) · [레일 복구](../../static/img/design/addon-runtime/sill/sky-back.png) · [두 줄의 전원 교환](../../static/img/design/addon-runtime/sill/switch.png) · [저장 후 재입장](../../static/img/design/addon-runtime/sill/rejoin.png). 이 월드에서는 별도 콘텐츠 로그가 생기지 않았다. 수치 판독은 계측 월드에서만 했다. 파일 연결을 통한 가져오기, 승객, 경사, 곡선, 원격 서버, 모바일은 미측정이다.

## folio

포켓 UI에서 인벤토리 안의 내용만 클래식으로 바꿨을 때 선택한 보기가 어떻게 열리는지 재현한다. [한글](../../docs/json-ui/modifying-vanilla.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/json-ui/modifying-vanilla.mdx) · [생성기](folio.mjs) · [별도 진단 스크립트](folio.js) · [좌표와 패킷](results/folio.json) · [네이티브](../../native-notes/addon-runtime/folio.md)

```sh
node trials/addon-runtime/folio.mjs layout
node --test scripts/folio.test.mjs
```

Windows 정식판 1.26.71.1 로컬 평지에서 실험 기능을 끄고 휠 마우스와 키보드를 썼다. 포켓은 Windows UI 프로필이다. 터치는 미확인이다.

1. **RP 단독 재현.** `layout/Folio.mcpack`은 화면 변수 두 개만 바꾼다. 새 크리에이티브 시험 월드 한 곳에 적용한다. 설정의 UI 프로필을 포켓으로 바꾼 후 E로 인벤토리를 열고, 위쪽 세 버튼 중 맨 오른쪽 가방을 누른다. Esc로 닫고 E로 열면 전체 목록이 다시 보인다. 닫고 클래식으로 돌린 뒤 다시 열면 가방이 나온다. 처음 보던 전체 목록으로 되돌린 뒤 설정도 원복한다. 이 팩은 현상을 재현한다.
2. **대조군.** 팩 폴더는 각기 다른 새 월드에 적용한다. `trace`는 BP만, `folio`는 같은 RP와 BP, `atlas`와 `linen`은 각각 `cache_screen`만 true와 false로 추가했다. 실측판 BP는 안정판 `@minecraft/server` 2.12.0이다.
3. **표식 확인.** 빈 시험 월드에서 치트를 허용하고 플레이어 본인이 `/scriptevent aw:folio read before`, `/scriptevent aw:folio sample` 순으로 실행한다. 36칸이 모두 비었을 때만 1번에 금 삽과 10번에 가죽 모자를 한 개씩 둔다. 각 아이템에 원래 슬롯 번호 표식이 있다. 두 칸을 옮기지 않는다. 보기 선택 후 닫고 `/scriptevent aw:folio read after`로 34개 빈칸과 표식 쌍, 선택한 핫바 슬롯을 확인한다. 월드 재입장도 같은 방식으로 확인한다. 크리에이티브와 서바이벌을 비교한 뒤 원래 모드로 돌린다.
4. **정리.** `/scriptevent aw:folio restore`는 두 아이템의 슬롯·종류·개수·표식이 모두 맞을 때 두 시험 아이템만 지운다. 위치를 바꾸면 원래 칸으로 되돌린 뒤 실행한다. `/scriptevent aw:folio read final`로 36칸이 비고 표식이 없는지 확인한다. 최종 프로필은 클래식으로 복구했다.

The standalone RP reproduces the issue in a fresh Creative world. Under Pocket UI choose the bag, close and reopen, then switch back to Classic and look again. The lab's `AW-FOLIO` lines check only the marked pair, free slot count, selected hotbar slot and game mode. The record pairs screen captures with outbound `SetPlayerInventoryOptions` bodies. No packet was injected. All lab worlds began and ended with empty inventories. Mobile touch and remote persistence are untested.

## leafmask

**새로 만든 폐기용 평지에서만 측정한다.** Windows 정식판 1.26.71.1 로컬 크리에이티브, 명령 허용, 실험과 멀티플레이 끔. 최소 엔진은 1.26.70이다. 측정판은 X −13…14, Y 63…70, Z −12…16 안에서 바닥과 벽을 만들고 시간·날씨·카메라·게임 규칙·플레이어 위치를 바꾼다. 아래 명령은 시험 월드의 해당 종류 몹 장비를 교체한다.

```sh
node trials/addon-runtime/leafmask.mjs leafmask-lab lab
node trials/addon-runtime/leafmask.mjs leafmask-first vanilla
node trials/addon-runtime/leafmask.mjs leafmask-match match
node trials/addon-runtime/leafmask.mjs LeafmaskGrass.mcpack grass
node trials/addon-runtime/leafmask.mjs Leafmask.mcaddon demo
node --test scripts/leafmask.test.mjs
```

1. `world.mjs`로 첫 세 디렉터리를 각각 새 평지에 설치한다. `lab`에서만 안정 `@minecraft/server` 2.12.0이 필요하다. 콘텐츠 로그를 켜고 `/scriptevent aw:leafmask start`를 실행한다. 이어서 같은 이벤트의 인수를 `rig`, `entity`, `armor`, `fringe`, `layers`, `stock`, `turn`, `trim`, `leaves`, `mob` 순으로 바꾼다. 각 줄의 장비를 확인할 때까지 최소 2초, 명령 알림이 사라지는 데 약 10초 기다린다. `flush`로 로그를 밀고 `clear`로 생성한 개체와 카메라를 치운다. 지형과 게임 규칙은 복구하지 않는다.
2. [시험 코드](leafmask-lab.js)의 `layouts`가 왼쪽부터의 순서다. [슬롯과 픽셀 기록](results/leafmask.json)에는 40개 장착 명령과 12틱 뒤 머리 슬롯 조회 결과가 있다. `rig`에서는 장착 조회가 모두 성공해도 두 모델은 [발에 보인다](../../static/img/design/addon-runtime/leafmask/rig.png). [화면](../../static/img/design/addon-runtime/leafmask/)의 `turn`, `trim`, `leaves`는 각각 한 장, 세 겹, 내장 텍스처를 쓰고 회전은 0, 90, 180, −90도다. 1120×619 화면에서 옆면 윗부분의 RGB는 X 220·445·670·900, Y 242를 중심으로 7×7 픽셀 중앙값을 구했다.
3. `vanilla`와 `match`는 BP 없이 `item`을 `minecraft:grass_block`으로 연결한 대조군이다. `identifier`만 다르다. 별도 평지에 거치대를 소환하고 `/replaceitem entity @e[type=armor_stand] slot.armor.head 0 grass_block`을 실행한다. `/execute as @e[type=armor_stand,hasitem={item=grass_block,location=slot.armor.head}] at @s run setblock ~ ~-1 ~ lime_concrete`로 바닥을 표시한다. 동일한 카메라의 [별도 ID](../../static/img/design/addon-runtime/leafmask/linkedproof.png)와 [같은 ID](../../static/img/design/addon-runtime/leafmask/match.png) 원본은 바이트까지 일치했다.
4. `LeafmaskGrass.mcpack`은 RP 하나다. 별도 월드에서 `/summon husk ~ ~ ~ 0 0 minecraft:as_adult` 뒤 `/replaceitem entity @e[type=husk,c=1] slot.armor.head 0 grass_block`을 실행한다. 머리에 `air`를 넣고 `slot.weapon.mainhand`에만 잔디를 주면 [주 손](../../static/img/design/addon-runtime/leafmask/guarded.png)에만 나타난다. `vanilla` 대조군에서는 [주 손과 머리](../../static/img/design/addon-runtime/leafmask/unguarded.png)에 모두 보였다. 노란 바닥 조건은 `results/leafmask.json`의 `heldProof`에 있다. 두 시연판은 각 렌더 컨트롤러를 `c.item_slot == 'head'`일 때만 그린다.
5. `Leafmask.mcaddon`은 별도 BP·RP 한 쌍이다. [장착 화면](../../static/img/design/addon-runtime/leafmask/custom.png) 왼쪽 둘은 `aw:leafmask_baked`, 오른쪽 둘은 `aw:leafmask_split`이다. 3번 명령에서 잔디 아이템 이름만 바꿔 시험한다. 두 시연판 모두 스크립트가 없고 압축을 풀어 별도 월드에 직접 설치했다. OS를 통한 가져오기, 플레이어 1인칭, 바이옴 착색과 원격 클라이언트는 미확인이다.

[생성기](leafmask.mjs) · [네이티브 판독](../../native-notes/addon-runtime/leafmask.md) · [테스트](../../scripts/leafmask.test.mjs)

## loupe

[한글](../../docs/json-ui/renderers/item.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/json-ui/renderers/item.mdx) · [생성기](loupe.mjs) · [진단 스크립트](loupe.js) · [좌표와 로그](results/loupe.json) · [네이티브](../../native-notes/addon-runtime/loupe.md)

```sh
node trials/addon-runtime/loupe.mjs icons
node --test scripts/loupe.test.mjs
python trials/addon-runtime/loupe-read.py
```

마지막 명령은 Pillow가 있으면 원본 PNG에서 불투명 표식 27장의 좌표와 중첩 지점 네 곳의 색을 다시 센다. Windows 정식판 1.26.71.1, 1920×1034, GUI 480×259, 로컬 평지 크리에이티브, 실험 기능 꺼짐, 마우스와 키보드로 측정했다.

1. **RP만 쓰기.** 새 시험 월드에 `icons/Loupe.mcpack` 하나를 적용한다. 사과, 다이아몬드 검, 잔디 블록을 상자 가운데 줄과 핫바에 놓는다. 클래식에서는 상자 칸과 핫바에서 커진다. 포켓에서는 상자 화면 안의 플레이어 칸도 커진다. 기본 프로필로 돌아가서 비교한다. 인접 슬롯, 화면 가장자리와 기존 UI 패치 간섭에 주의한다.
2. **표식으로 재기.** 다음 다섯 폴더는 각각 별도의 빈 크리에이티브 평지 월드에 적용한다. BP와 RP를 한 쌍씩 쓰고 인벤토리를 비워 시작한다. 기존 플레이 월드에 넣지 않는다. `trace`는 UI 원본, `atlas`는 부모 패널과 기본 템플릿 및 크기 여섯 가지, `folio`는 큰 정사각형, `linen`은 직사각형, `quays`는 배포본 UI와 같은 크기다. 각 월드에서 지면이 y=-61이고 (0,-60,3)과 위 및 옆 네 칸이 공기인지 확인한다. `/tp @s 0.5 -60 0.5 0 21` 후 `/scriptevent aw:loupe place`를 보낸다. 시험 상자와 핫바에 분홍 표식이 생긴다.
3. **겹침과 클릭.** 상자를 열어 13번의 옆 빈칸을 누른다. 번호는 0부터다. `/scriptevent aw:loupe pair`로 14번과 핫바에 청록 표식을 추가한다. `folio`에서 겹친 부분의 경계 양쪽을 눌러 본다. 좌표는 화면과 배율에 맞춰 다시 잡는다. 각 항목을 원래 칸에 놓는다. `/scriptevent aw:loupe read sample`은 로그에 핫바 4·5와 상자 13·14의 상태를 남긴다. `1`은 일치, `0`은 비어 있음, `-1`은 불일치다. 첫 복귀 실패와 재시도도 로그에 보존했다.
4. **정리.** 표식을 모두 원래 칸에 두고 상자를 닫은 뒤 같은 세션에서 `/scriptevent aw:loupe remove`로 정리한다. 지정한 표식이 일치하고 다른 상자 내용이 없을 때만 처리한다. 로그의 `placed:false`, `empty:36`을 보고 프로필을 원복한다. 별도 배포용 RP에는 스크립트와 표식이 없다.

## spool

[움직이는 팔에 화살표 붙이기](../../docs/rendering/particles.mdx#following-an-animated-arm) · [재현 및 조작](spool/README.md) · [판독값](results/spool.json) · [오류](results/spool-content.txt) · [네이티브](../../native-notes/addon-runtime/spool.md)

- Windows 1.26.71.1 정식판 로컬 평지에서 실험 기능을 끄고 한 쌍의 BP·RP를 적용했다. `node trials/addon-runtime/spool/build.mjs ready spool-demo`로 체험판을 빌드한다. `/summon spool:arm ~ ~ ~ 0 0`을 실행하면 두 화살표가 흔들린다. `/event entity @e[type=spool:arm] spool:remove`로 치우거나 약 90초 기다린다.
- 로케이터에 `emitter_transform_xy`로 붙인 화살표는 뼈를 따라간다. 다른 뼈가 각도를 읽으려면 `pre_animation`에서 첫 조회를 한 차례 미루고 TRS를 변수에 넣어 `.r.z`를 쓴다. `ready`에서 표식 둘이 보인 11장의 각도 차이는 최대 1.9°였다. 효과 키의 `pre_effect_script`에서 같은 TRS를 부르자 애니메이션 컴포넌트 오류가 났다.
- `probe`, `facing` 및 `syntax`는 **빈 전용 월드에서만** 실행한다. 시험 함수가 지형과 카메라를 바꾼다. `arm`, `early`는 첫 조회의 오류를 남기는 대조군이다. `node --test scripts/spool.test.mjs`가 여섯 변형과 원본 화면 74장을 점검한다. 복합 회전과 다중 지오메트리, 플레이어 1인칭과 원격 환경은 미시험이다.

## caddy

2026-12-30, Windows 정식판 1.26.71.1 x64, 클래식 UI, 키보드와 마우스. 평지 오버월드(발 Y=-60), 명령 허용, 실험·멀티플레이 끔, 다른 팩 없음. 형식 2인 BP·RP 한 쌍, 최저 엔진과 행동 엔티티 형식 1.26.70. 계측 모드만 안정 `@minecraft/server` 2.12.0을 쓴다. 모드끼리 UUID가 같으므로 **매번 별도의 빈 시험 월드**에 한 쌍만 적용한다. 원점 주위의 바닥과 블록, 위치, 모드, 시간, 날씨와 게임 규칙을 변경한다. 지형과 규칙을 복원하지 않는다.

```powershell
node trials/addon-runtime/caddy.mjs Caddy.mcaddon
node trials/addon-runtime/caddy.mjs CaddyLab lab
node trials/addon-runtime/caddy.mjs CaddyBench bench
node trials/addon-runtime/caddy.mjs CaddyOld untitled
node trials/addon-runtime/caddy.mjs CaddyDemo demo
node --test scripts/caddy.test.mjs
```

**A와 B, 플레이어 조작**. 위의 월드 준비 절차로 `lab` 폴더를 적용한다. 크리에이티브에서 짐과 커서를 비운다. 이후 한 단어로 적은 조작에는 `/scriptevent aw:caddy `를 앞에 붙인다.

1. `setup`이 생존으로 바꾸고 단축바 두 번째 칸(번호 1)에 이름을 붙인 에메랄드 3개를 준다. `original`로 첫 시험체를 소환한다. 각 조건마다 첫 칸을 선택한 채 상자를 맨손으로 한 번 우클릭한다. 빗나갔으면 `/tp @s 0.5 -60 3.5 180 19.2`로 다시 겨눈다.
2. 열리면 단축바 1 → 커서 → 상자 13(가운데)을 차례로 클릭하고 닫는다. `read`로 확인한 뒤 같은 상자를 다시 열어 역순으로 꺼내고 닫는다. 열리지 않아도 `read`로 확인한다. 상자는 비고 3개 모두 원래 칸으로 돌아와야 다음 시험체를 만들거나 `stop`으로 상자와 표본을 없애고 크리에이티브로 돌아갈 수 있다. `pad`는 내용 로그 버퍼를 밀어내는 빈 행이다.
3. A는 `original private absent plain owner both inventory minecart chested offer tame lock` 순서다. `original`에는 27칸, 종류 `container`, 호퍼 허용을 지정했다. `absent`는 세 불리언을 생략하고 `plain`은 모두 끈다. `lock`에서 첫 시도를 기록하고 `/give @s wheat 1`로 밀을 받아 우클릭해 길들인다. 다시 빈손으로 넣고 꺼낸다. A는 초기판을 썼다. B의 언어 파일, 표식 조건, 로거 변경 전후에 공통 행동 엔티티 12개 파일은 바이트가 일치했다.
4. B에서는 `setup` 직후 `signal`, `stick`을 실행하고 막대로 우클릭한다. `empty`로 막대를 치우고 맨손으로 열어 3개를 넣은 채 닫고 월드를 저장·종료한다. 재입장 후 `resume`으로 한 상자를 다시 찾는다. 번호 n은 0으로 돌아간다. [표식](../../static/img/design/addon-runtime/caddy/reload.png)과 [13번 칸](../../static/img/design/addon-runtime/caddy/again.png)을 보고 꺼낸다. 막대를 다시 써서 표식을 끄고 `empty` 후 A의 12조건을 역순으로 실행한다. 이번 `lock`은 길들이지 않는다.

[선별한 기록](results/caddy.json)에서 `a`와 `b`는 스크립트 출력이다. `bag`·`box`는 [칸, 종류, 수, 표본 이름 일치], `cursor`·`hand`는 칸을 뺀 값이다. `hidden`, `owner`, `hopper`는 차례로 private, restrict_to_owner, can_be_siphoned_from 설정값이다. `Use`는 InventoryTransaction에서 행동 종류와 선택 칸을 읽은 것이다. 상호작용 전 이벤트 22/24건과 순서대로 대응시켰다. 한 시도와 다음 시도 사이의 ContainerOpen은 총 16/17건이다. 각 왕복은 28의 1 → 59의 0 → 7의 13과 그 역순의 이동 4건이다. 두 월드에서 각각 32건씩 요청 ID와 응답이 맞고 상태가 0이었다. 에메랄드 이동은 마우스로만 했다.

A에서 처음 `inventory`를 다시 열려던 입력, B에서 재접속 직후 조준이 높았던 입력은 새 상호작용 기록이 없어 세지 않았다. B의 `chested` 재개방 38847에는 이동 요청이 없었고 13번 칸의 3개가 유지됐다. 같은 상자를 다시 열어 꺼냈다. 입력 횟수로 이동 성공률을 계산하지 않는다.

**C와 D, 자동 추출과 사망**. 각각 새 `bench` 월드의 크리에이티브에서 `/scriptevent aw:caddy bench`를 한 번 실행하고 180틱을 기다린다. 8조건에 상자 두 개씩, 각각 13번에 이름 붙인 철 주괴 5개씩 넣는다. 한 줄에만 아래 호퍼를 두고 다른 줄은 10틱에 `Entity.kill()`로 죽인다. `doentitydrops`는 켜져 있다. [배치](../../static/img/design/addon-runtime/caddy/bench.png) · [드롭](../../static/img/design/addon-runtime/caddy/drops.png). `flags`는 위 세 불리언 순서이고 `samples`는 [상자 잔량, 호퍼 양, 상자 Y, 사망 대상 유효 여부, 해당 위치 근처의 표본 드롭 수]다. 절대 틱 t를 빼면 각 14행이 일치했다. 시험품과 호퍼가 남는다.

**E와 F, 스크립트 없는 예제**. 각각 `untitled`, `demo` 폴더를 적용한다. 다음 명령 뒤 막대로 표식을 켜고 세 번째 빈 칸을 선택해 두 상자에서 각각 위 왕복을 한다. E에서 꺼낼 때 이동 요청이 없는 입력을 다시 눌렀다. 각 월드에서 두 번 왕복하고 응답 8개씩을 확인했다.

```mcfunction
/gamemode survival @s
/tp @s 0.5 -60 3.5 180 19.2
/summon aw:caddy_plain "Caddy" -2.5 -60 0.5
/summon aw:caddy_signal "Signal" ~ ~ ~-3
/give @s stick 1
/give @s emerald 3
```

두 행동 엔티티에서 `minecraft:nameable`만 추가했다. [E](../../static/img/design/addon-runtime/caddy/untitled.png)와 [F](../../static/img/design/addon-runtime/caddy/named.png)의 제목을 비교한다. 배포용 아카이브의 13개 파일은 F에 적용한 팩과 바이트가 같다. 스크립트 없는 월드의 제목과 슬롯은 화면 및 패킷으로 판독했다. 운영체제의 가져오기 화면, 다른 플레이어의 소유권, 다른 UI와 원격 서버는 검증하지 않았다. [네이티브 대조](../../native-notes/addon-runtime/caddy.md)

## aftermark

**새로 만든 폐기용 평지에서만 측정한다.** Windows 정식판 1.26.71.1 로컬 크리에이티브, 실험 및 멀티플레이 끔, 명령 허용, 전용 BP와 RP, 안정 `@minecraft/server` 2.12.0. 측정판은 X −10…10, Y 63…66, Z −8…15에서 지형을 덮고 시간·날씨·게임 규칙·카메라·플레이어 위치를 바꾼다. 사선과 뒷공간을 비운다.

```sh
node trials/addon-runtime/aftermark.mjs aftermark-lab lab
node trials/addon-runtime/aftermark.mjs Aftermark.mcaddon demo
node --test scripts/aftermark.test.mjs
```

1. `world.mjs`로 시험 월드를 만들고 콘텐츠 로그를 켠다. `/scriptevent aw:aftermark start` 뒤 2초 이상 기다리고, 같은 이벤트의 인수를 `run`으로 바꾼다. `done,58`까지 약 45초 걸린다. [첫 58회](results/aftermark.json)는 한 발씩 별도의 표적과 돌벽을 판정했다. 표적은 고정 모형과 허스크다. 시험 중 다른 탄을 쏘지 않는다. 1.21.120과 1.26.70은 엔티티 파일 형식이다.
2. `pair`, `map`, `retire`, `mobs`를 차례로 실행한다. 각 입력 뒤 약 10초 기다리면 명령 알림이 사라진다. [바닥의 네 칸](../../static/img/design/addon-runtime/aftermark/pair.png)은 표적에서부터 충돌 통지, `aw:impact` 이벤트, 예약 명령의 블록 설치, 피해 통지다. [좌표 비교](../../static/img/design/addon-runtime/aftermark/map.png)의 별도 연두색 칸은 탄 자신이 놓았다. 한 칸 오른쪽의 하늘색 칸은 명중 Z다. 뒤의 두 줄은 제거도 함께 예약했다. 마지막 `flush`로 기록을 밀고 `clear`로 개체와 카메라를 치운다. 지형과 게임 규칙을 복구하지 않는다.
3. [생성기](aftermark.mjs)의 `shot`과 [시험 코드](aftermark-lab.js)의 `trial`을 함께 본다. `shoot`는 플레이어를 소유자로 설정하고 `shoot()`를 쓰며, 나머지는 `applyImpulse`다. `slow` 0.45, `fast` 1.6, `rush` 3.6, `cross` 계열 8, 그 외 0.8이다. 초회 로드 오류는 `earlyErrors`에 분리했다. 1.26.70 엔티티 형식에서는 피해 범위를 `min`·`max`로 쓰고 기존 `semi_random_diff_damage`를 뺐다. `anchor`는 `middle`로 쓰고 거부된 `minecraft:pushable`도 뺐다. 눈덩이 런타임에서 `isolated_physics`가 무시된다는 로그를 확인하고 `fixed`에는 명시적으로 껐다. 최종 74발 월드의 콘텐츠 오류는 0건이었다.
4. [시연판](aftermark.js)은 별도 새 월드에서 두 팩을 켜고 약 6블록 앞을 조준해 `/scriptevent aw:aftermark fire`를 실행한다. [허스크](../../static/img/design/addon-runtime/aftermark/actor.png)는 하늘색, [블록](../../static/img/design/addon-runtime/aftermark/block.png)은 주황색 고리다. 표시는 1.8초이고 같은 플레이어가 20틱 안에 요청한 두 번째 발사는 무시한다. 시연판은 `impact_damage`와 지형 편집 명령이 없다. 첫 빌드의 숫자형 타이머가 거부되어 `time`을 `{"min":1,"max":1}`로 바꾸고, 새 평지에 배포용 압축을 풀어 적용한 뒤 촬영했다. 빗나간 탄은 생성 직후 조회되고 약 1.6초 뒤 조회되지 않았다. OS를 통한 가져오기, 번개, 원격 멀티플레이는 미측정이다.

[네이티브 판독](../../native-notes/addon-runtime/aftermark.md) · [실측 기록](results/aftermark.json) · [검사](../../scripts/aftermark.test.mjs)

## brass

[명령으로 입자 끄기](../../docs/rendering/particles.mdx#stopping-and-restarting-particles-by-command) · [재현 및 조작](brass/README.md) · [화면 판독](results/brass.json) · [오류](results/brass-content.txt) · [네이티브](../../native-notes/addon-runtime/brass.md)

- Windows 정식판 1.26.71.1, 실험 기능을 끈 로컬 평지 월드. `node trials/addon-runtime/brass/build.mjs fountain brass-demo`의 BP와 RP를 켠다. `/summon brass:manual ~ ~ ~-1.5 0 0`과 `/summon brass:tagged ~ ~ ~1.5 0 0`으로 만든 분수는 약 90초 뒤 사라진다.
- 금색은 `/event entity @e[type=brass:manual] brass:off`, 청록색은 `/tag @e[type=brass:tagged] add off`로 끈다. 각각 `brass:on`과 `remove off`로 다시 켠다. 청록색은 BP 센서가 태그를 동기화 속성으로 바꾼다.
- 입자 만료만으로는 새 생성 이벤트가 이어졌다. 상태를 나오거나 방출기를 비활성화한 뒤 입자도 만료하면 둘 다 멈췄다. 방출기를 아예 만료시키면 같은 상태에서 속성만 바꿔 재개되지 않았다. 비교판에는 고의로 실패하는 쿼리와 지형을 바꾸는 함수가 있어 **전용 빈 월드에서만** 쓴다. `node --test scripts/brass.test.mjs`로 원본 96장과 변형 8개를 확인한다.

## widthline

**실측은 폐기할 새 평지 월드에서만 한다.** Windows 정식판 1.26.71.1 로컬, 보통 난이도, 크리에이티브와 명령 허용, 멀티플레이와 실험 기능 끔, 해당 BP·RP와 안정 `@minecraft/server` 2.12.0. 측정판은 X −24…24, Y 63, Z −10…15의 바닥을 덮고 카메라, 플레이어 위치, 시간, 날씨, 게임 규칙을 바꾼다. 자동 복구하지 않는다. 표적 뒤에는 빗나간 탄이 지나갈 공간을 둔다.

1. `node trials/addon-runtime/widthline.mjs WidthlineLab lab`으로 새 폴더를 만들어 월드에 두 팩을 적용한다. 별도 시연판은 `node trials/addon-runtime/widthline.mjs Widthline.mcaddon demo`로 내보낸다. 두 판의 동시 적용을 피한다. [탄과 표적 정의](widthline.mjs) · [시험 코드](widthline-lab.js)
2. 명령은 모두 `/scriptevent aw:widthline` 뒤에 붙인다. [측정 기록](results/widthline.json)의 세 월드에서 각각 `start`로 준비했다. `primary`의 순서는 `scaled`, `run`, `near`, `source`, `pushed`다. `filters`는 `compare`, `open`, `family`다. `controls`는 `edge`, `known`이다. 긴 측정은 ContentLog의 `[widthline]` 중 `done` 행이 생기거나 스크립트 실행 시간보다 넉넉히 기다린 뒤 `flush`로 마지막 부분을 읽는다. `run` 약 90초, `compare`와 `known`은 각각 약 45초, `edge` 약 25초를 둔다. `clear`는 소환한 개체를 치우고 카메라와 HUD를 돌린다. 각 월드 종료 후 콘텐츠 오류는 없었다.
3. [거리 10](../../static/img/design/addon-runtime/widthline/scaled.png)과 [거리 2](../../static/img/design/addon-runtime/widthline/near.png)에서 일곱 칸의 실제 오프셋은 0, 0.49, 0.60, 0.75, 0.79, 0.81, 1.20이다. 연두색은 HP 감소, [노란색](../../static/img/design/addon-runtime/widthline/source.png)은 접촉만, 회색은 빗나감, [보라색](../../static/img/design/addon-runtime/widthline/open.png)은 수평 이동 0.02 초과다. 한 발당 여러 번 통지될 수 있어 첫 명중을 기준으로 센다. `known`의 위치 고정 실험은 밀림 검증에 쓰지 않는다.
4. [시연판](widthline.js)은 새 월드에서 7블록 앞, 조준선에서 옆으로 1.1블록 떨어진 허스크를 두고 약 5도 아래를 본다. `/scriptevent aw:widthline narrow`와 `/scriptevent aw:widthline wide`를 2초 이상 띄워 실행한다. [폭 0.2](../../static/img/design/addon-runtime/widthline/narrow.png), [폭 2](../../static/img/design/addon-runtime/widthline/wide.png), [옆벽](../../static/img/design/addon-runtime/widthline/corner.png), [앞벽](../../static/img/design/addon-runtime/widthline/block.png) 순으로 확인했다. HP가 있는 개체 중 플레이어·아이템·경험치 구슬을 제외하고, 머리에서 15블록 안의 후보를 찾아 사거리 12로 검사한다. 데모는 피해나 지형 변경 없이 플레이어에게만 점선과 결과를 표시한다. 생성한 압축 안의 두 팩을 풀어 적용했으며 OS의 가져오기 경로는 미측정이다.

[네이티브 판독](../../native-notes/addon-runtime/widthline.md) · [검사](../../scripts/widthline.test.mjs)

## carrack

[한글](../../docs/rendering/render-controllers.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/rendering/render-controllers.mdx) · [생성기](carrack.mjs) · [진단 스크립트](carrack.js) · [좌표와 로그](results/carrack.json) · [네이티브](../../native-notes/addon-runtime/carrack.md)

```sh
node trials/addon-runtime/carrack.mjs carts
node --test scripts/carrack.test.mjs
```

Windows 정식판 1.26.71.1, 1920×1034, GUI 480×259, 실험 기능을 끈 로컬 평지 크리에이티브에서 확인했다. 각 예제를 새 시험 월드에 하나씩 적용한다. 세 예제 모두 스크립트 없이 동작한다. 땅이 y=-61이고 (0, -60, 4)가 빈 곳에서 아래 명령 중 한 줄만 실행한다.

| 원하는 화면 | 파일 | 명령 |
| --- | --- | --- |
| 일반 수레처럼 보이는 상자 수레 한 대 | `carts/Carrack.mcpack` BP | `/structure load aw_carrack:bare 0 -60 4 0_degrees none true false` |
| 이름표만 보이는 상점 수레 한 대 | `carts/CarrackShop.mcaddon`에서 Carrack Marker BP와 Carrack Shop RP 둘 다 활성화 | `/structure load aw_carrack:shop 0 -60 4 0_degrees none true false` |
| 모든 상자 수레 숨기기 | `carts/CarrackAll.mcpack` RP | `/summon minecraft:chest_minecart 0.5 -59.5 4.5` |

1. `/tp @s 0.5 -60 0.5 0 18`로 정렬하고 빈손으로 우클릭한다. 핫바 2번 칸의 다이아몬드 하나를 수레 13번 칸에 넣는다. 칸은 0부터 센다.
2. 창을 닫고 월드를 나갔다가 다시 들어온다. 시점이 바뀌면 위치와 각도를 다시 맞춘다. 같은 칸에서 다이아몬드를 꺼내 핫바에 되놓는다. 예제 세 가지 모두 성공했다. 상자 수레의 빈칸은 27개, 일반 상자와 큰 상자는 27개와 54개였다.
3. 구조물은 새 수레를 만든다. 기존 물건은 옮겨 주지 않는다. 두 RP는 같은 클라이언트 엔티티를 수정한다. 따로 시험한다. 이름 조건은 소문자 `carrack`인 다른 상자 수레에도 적용되며 이름표는 남는다. 이 빌드에서는 `/summon`으로 이름을 준 수레 세 대가 이름 없이 생겼다. 구조물에 이름을 저장하면 재입장 후에도 조건이 유지됐다.

**진단용** `carts/stock`, `bones`, `gates`, `scale`, `named`, `lower`, `upper`, `blank`, `fruit`, `crate`는 각각 별도 새 시험 월드에서 해당 BP와 RP 쌍을 적용한다. 진단에만 `@minecraft/server` 2.12.0을 쓴다. 위 위치에서 인벤토리 36칸을 비우고 주변에 다른 엔티티가 없는 상태로 `/scriptevent aw:carrack place`를 실행한다. 구조물은 잠시 기다린 뒤 `/scriptevent aw:carrack read aim`으로 수레와 대조군을 확인한다. 빈손으로 열고 표식이 있는 다이아몬드를 같은 칸으로 옮긴다. 창을 닫고 `/scriptevent aw:carrack read stored`를 실행한다. 진단 월드에서는 같은 세션에 다시 열어 2번에 되돌리고 `/scriptevent aw:carrack remove`를 실행한다. 대조군 상자를 비우고 표식 두 개가 원위치여야 정리된다. 로그에서 `AW-CARRACK`과 `removed:true`를 확인한다.

이 시험은 정지한 수레의 표시와 보관 동작을 확인한다. 결제나 접근 제어는 별도로 구현한다. 이동 중 보관함, 원격 서버와 모바일 조작은 확인하지 않았다.

## chimebell

[2초 쿨다운과 주기 검사](../../docs/content/entities.mdx#reusing-a-two-second-cooldown) · [재현 및 조작](chimebell/README.md) · [화면 판독](results/chimebell.json) · [틱 기록](results/chimebell-content.txt) · [네이티브](../../native-notes/addon-runtime/chimebell.md)

- `node trials/addon-runtime/chimebell/build.mjs bell chime-demo`의 두 팩을 함께 켠다. `chime:bell`과 `chime:watch`를 소환하고 `/event entity @e[family=chime] chime:use`로 누른다. 왼쪽 일회용 타이머는 매번 40틱, 오른쪽 반복 타이머는 34·24·19틱 동안 태그를 유지했다. `/event entity @e[family=chime] chime:remove`로 치운다.
- Windows 정식판 1.26.71.1 로컬 평지, 실험 기능 끔. 11개 엔티티 파일 형식의 네 가지 시간 표기법, 그룹 시작과 교체, 재사용 시도를 두 차례씩 대조했다. `schema`와 `legacy`는 오류를 내는 전용 대조군이다. `node --test scripts/chime.test.mjs`로 신호와 원본 24장을 확인한다.

## dosemark

**시험판은 비어 있는 폐기용 평지에서만 쓴다.** Windows 정식판 1.26.71.1 로컬 크리에이티브, 명령 허용, 멀티플레이 및 실험 끔, 전용 BP·RP, 안정 `@minecraft/server` 2.12.0. 시험판은 X −19…19, Y 63, Z −12…21을 덮고 플레이어, 날씨, 시간, 카메라, 난이도와 게임 규칙을 바꾼다. 탄이 지나갈 뒤쪽까지 비운다. 지형과 규칙은 자동 복구하지 않는다.

1. `node trials/addon-runtime/dosemark.mjs DosemarkLab lab`으로 새 폴더를 생성해 두 팩을 전용 월드에 적용한다. [정의](dosemark.mjs) · [시험 코드](dosemark-lab.js) · [기록](results/dosemark.json). 명령은 `/scriptevent aw:dosemark` 뒤에 적는다. `start`로 준비하고 `run`, `repeat`, `auto` 순서로 시험한다. 각 작업은 약 70초, 55초, 40초 걸린다. 마친 뒤 `flush`로 ContentLog의 `[dosemark]` 중 `done` 행을 확인한다. `repeat`는 쉬움, 보통, 어려움에서 여섯 속도별로 3회씩 쏜다. `auto`는 발사기 `power`, 탄 `power`와 배율을 나눠 대조한다. 첫 비행 틱의 속도는 다를 수 있어 연속 측정값을 남겼다.
2. `v70two`, `steady`, `v120off`, `variable`을 한 번씩 실행하면 [배율 2](../../static/img/design/addon-runtime/dosemark/v70two.png), [고정 6](../../static/img/design/addon-runtime/dosemark/steady.png), [옛 필드가 false](../../static/img/design/addon-runtime/dosemark/v120off.png), [범위 6~7](../../static/img/design/addon-runtime/dosemark/variable.png)의 비교판이 된다. 왼쪽부터 속도는 0.5~3으로 0.5씩 증가한다. 청록색과 주황색의 합은 HP 감소를 반올림한 값이다. `clear`로 카메라·HUD와 소환 개체를 치운다. 첫 월드 `primary`는 789발이다. 두 번째 새 월드 `boundary`는 `start` 후 `window`로 엔티티 형식 1.26.39와 1.26.40을 90발로 대조한다. 콘텐츠 오류는 두 월드 모두 0건이었다.
3. `node trials/addon-runtime/dosemark.mjs DosemarkReject reject`는 의도적으로 틀린 입력 여섯 가지만 담는다. 세 번째 새 월드에서 `/scriptevent aw:dosemark reject`, `/scriptevent aw:dosemark flush`로 정의 로드와 생성 결과를 확인한다. Log 오류 일곱 건에 Actor 요약 여섯 건이 이어진다. 경로를 뺀 진단과 생성 예외는 `errors`와 `invalid`에 있다. 발사 횟수에서 제외한다.
4. `node trials/addon-runtime/dosemark.mjs Dosemark.mcaddon demo`는 [표적용 시연판](dosemark.js)이다. 별도 월드에 압축 안 두 팩을 풀어 적용했다. 앞이 빈 평지에서 `/scriptevent aw:dosemark place` 후 [활](../../static/img/design/addon-runtime/dosemark/arrow.png)과 [눈덩이](../../static/img/design/addon-runtime/dosemark/snow.png)를 한 번씩 썼다. [막힌 사선](../../static/img/design/addon-runtime/dosemark/blocked.png), 중복 설치 거부, `/scriptevent aw:dosemark clear`, 30초 타이머 후 재설치도 확인했다. 무기와 발사 동작은 제공하지 않는다. 표시는 한 틱 합산이며 원격 동시 사격과 OS 가져오기는 미측정이다.

[네이티브 판독](../../native-notes/addon-runtime/dosemark.md) · [검사](../../scripts/dosemark.test.mjs)

## handbell

[한글](../../docs/rendering/animations-and-controllers.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/rendering/animations-and-controllers.mdx) · [생성기](handbell.mjs) · [진단 스크립트](handbell.js) · [높이와 로그](results/handbell.json) · [네이티브](../../native-notes/addon-runtime/handbell.md)

```sh
node trials/addon-runtime/handbell.mjs bells
node --test scripts/handbell.test.mjs
python trials/addon-runtime/handbell-read.py
```

마지막 명령은 Pillow와 NumPy로 원본 PNG 194장의 해시와 188개 표본의 높이를 확인한다. Windows 정식판 1.26.71.1, 1920×1034, 로컬 평지 크리에이티브, 실험 기능 꺼짐, 마우스와 키보드로 측정했다.

1. 새 시험 월드에서 `bells/Handbell.mcaddon`의 BP와 RP를 함께 켠다. 스크립트나 재생 명령을 쓰지 않는다. 지면 y=-61인 빈 곳에서 `/tp @s 0.5 -60 0.5 0 0`으로 이동하고 `/summon aw:handbell 0.5 -60 4.5 180 0`을 한 번 실행한다.
2. 화면 중앙의 종을 빈손으로 한 번 우클릭한다. 동작이 끝난 뒤 첫 동작이 진행되는 1.6초 동안 세 번 연달아 누른다. 각각 한 번과 두 번 재생된다. 다시 월드에 들어가 빠르게 두 번 더 눌렀을 때 동기화 번호는 4에서 5, 6으로 바뀌었다.
3. 비교하려면 다른 새 월드에서 `bells/board`의 진단 BP와 RP만 적용한다. 위와 같은 위치에서 `/summon aw:bell_board 0.5 -60 4.5 180 0`을 쓴다. `/scriptevent aw:bell double`로 표본 이름을 정하고 잠시 뒤 빈손으로 두 번 누른다. `AW-BELL` 로그의 `input`, `event`, `settled`를 확인한다. 진단만 `@minecraft/server` 2.12.0을 쓴다.
4. 왼쪽 분홍은 기본 `/playanimation`, 청록은 `on_exit`, 연두는 `on_entry`이다. 16틱 간격으로 두 번 누른 시험에서 연속한 두 표본 사이에 분홍은 141픽셀, 다른 두 종은 19픽셀 내려갔다. 첫 동작이 끝난 다음에는 연두가 한 번 더 움직였다. 42틱 간격으로 누르면 세 종 모두 두 번 움직였다.
5. `offsets`는 예약한 입력 간격, `ticks`는 게임이 실제로 수락한 틱이다. 여덟 번의 빠른 입력 중 상호작용 요청은 네 건이었다. 늦게 수집된 다섯 세트는 `sparse`로 남기고 비교에서 제외했다. 화면의 재생 횟수로 보상이나 거래를 처리하지 않는다. 원격 서버, 터치, 다른 명령 옵션, 화면 밖 개체와 프레임 단위의 끊김은 미검증이다.

`bells/music`은 체험판과 파일 내용이 일치하는 풀린 폴더다. 두 팩 묶음을 동시에 켜지 않는다. 시험 후에는 직접 소환한 시험 개체만 정리한다.

## potpath

**측정판은 전용 폐기용 평지에서만 실행한다.** Windows 정식판 1.26.71.1, 로컬 크리에이티브, 명령 허용, 멀티플레이·실험 끔, 전용 BP·RP 한 쌍, 안정 `@minecraft/server` 2.12.0. X −24…24, Y 63…66, Z −13…22를 비운다. 월드의 바닥·표적·벽, 플레이어 좌표, 카메라와 HUD, 날씨·시간·난이도·게임 규칙이 바뀐다. 지형과 규칙은 복구하지 않는다.

1. `node trials/addon-runtime/potpath.mjs PotpathLab lab`으로 새 폴더를 만들고 두 팩을 적용한다. `/scriptevent aw:potpath start`로 준비한 뒤 같은 명령의 마지막 단어만 바꾼다. 각 작업을 마치고 `flush`로 ContentLog의 `[potpath]` 중 `done` 행을 확인한다. 작업 중 보낸 명령은 무시한다. `clear`는 개체·표적·카메라·HUD를 정리한다. [정의](potpath.mjs) · [기록 코드](potpath-lab.js) · [4개 월드 합계 437회](results/potpath.json)
2. 첫 월드 `primary`에서는 `run`, `near`, `mark`, `board` 순서로 143건을 기록했다. [일반 이름](../../static/img/design/addon-runtime/potpath/direct.png)의 마지막 금 블록은 양성 대조다. 비교 화면은 `/camera @s set minecraft:free pos 0.5 72.3 12.0 facing 0.5 64 3.5`로 본다. 주황색 개체는 탐색 중이고 청록색은 `tp:sit_in_pot`이 발동한 상태다. 앞쪽 바닥은 전진과 도착이 모두 없으면 빨강, 전진만 하면 노랑, 도착하면 연두색이다.
3. 두 번째와 세 번째는 **참조 오류가 생기는 입력**을 따로 시험한다. 새 폴더와 새 월드를 각각 사용한다. `node trials/addon-runtime/potpath.mjs PotpathProbe probe`는 `start` 뒤 `probe`로 48건, `node trials/addon-runtime/potpath.mjs PotpathBridge bridge`는 `start` 뒤 `bridge`, `states`, `tagged`로 101건을 기록했다. Json 참조 오류 24건과 16건도 저장했다. 상태값은 개체를 놓기 직전 `block` 행을 사용한다. 양조기 슬롯과 호퍼의 토글은 설정값이 남지 않았다.
4. 네 번째 월드 `clean`은 1번의 정상 측정판을 사용한다. `start` 뒤 `clean`, `route`, `middle`, `porch`, `names` 순서로 145건을 기록했다. [바로 아래 금 블록](../../static/img/design/addon-runtime/potpath/middle.png), [한 칸 앞 금 블록](../../static/img/design/addon-runtime/potpath/porch.png), [직접 지정](../../static/img/design/addon-runtime/potpath/names.png) 순으로 마지막 세 장을 비교한다. `route`에는 표식 위치만 다른 동일 반경·높이 비교도 있다. 첫 번째와 네 번째 월드의 콘텐츠 오류는 0건이다.
5. `node trials/addon-runtime/potpath.mjs Potpath.mcaddon demo`는 스크립트 없는 BP·RP만 묶는다. 한 가지 목표만 가까이 놓고 약 6칸 앞에서 `/summon aw:potpath_beetle`로 [이동](../../static/img/design/addon-runtime/potpath/beetlestart.png)과 [도착](../../static/img/design/addon-runtime/potpath/beetle.png)을 본다. [양귀비를 심은 화분](../../static/img/design/addon-runtime/potpath/petal.png)도 가능하다. 표식 방식은 목표 한 칸 앞의 바닥을 금 블록으로 바꾸고 `/summon aw:potpath_guide`를 쓴다. [네 표식](../../static/img/design/addon-runtime/potpath/guide.png)의 예다. 직접 지정은 엔티티 형식 1.26.0, 금 블록은 1.26.70이고 팩의 최소 버전은 둘 다 1.26.70이다. 개체는 30초 뒤 사라진다. 표식은 직접 치운다.

[네이티브 판독](../../native-notes/addon-runtime/potpath.md) · [검사](../../scripts/potpath.test.mjs)

## gleam

[주문 입자의 색 맞추기](../../docs/rendering/particles.mdx#matching-spell-particle-colours) · [재현과 조작](gleam/README.md) · [중심 픽셀](results/gleam.json) · [실제 소환과 진단](results/gleam-content.txt) · [네이티브](../../native-notes/addon-runtime/gleam.md)

- `node trials/addon-runtime/gleam/build.mjs beacon gleam-demo`의 BP와 RP를 함께 켠다. `gleam:prism`과 `gleam:dummy`를 소환하고 별이 보일 때 `/event entity @e[type=gleam:prism] gleam:rose`를 실행한다. 아래쪽의 다음 주문 예약이 먼저 분홍으로 바뀐다. `/event entity @e[family=gleam] gleam:remove`로 치운다.
- Windows 정식판 1.26.71.1 로컬 평지에서 흰 입자에 빨강을 주고 파란 뒤판 위에서 `particles_add`의 자홍과 `particles_blend`의 빨강을 대조했다. 엔티티 형식 4종과 12개 액터의 실제 주문 선택도 기록했다. 비교판은 지형을 바꾸며 로드 실패 대조군이 있다. `node --test scripts/gleam.test.mjs`로 97장을 확인한다.

## reed

[한글](../../docs/json-ui/input-buttons-toggles.mdx) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/json-ui/input-buttons-toggles.mdx) · [생성기](reed.mjs) · [진단 스크립트](reed.js) · [이동 요청과 로그](results/reed.json) · [네이티브](../../native-notes/addon-runtime/reed.md)

```sh
node trials/addon-runtime/reed.mjs keys
node --test scripts/reed.test.mjs
```

Windows 정식판 1.26.71.1, 1920×1034, GUI 480×259, 실험 기능을 끈 로컬 평지 생존, 클래식 UI, 마우스와 키보드에서 확인했다. 원래 질문의 팩은 첨부되지 않아 바닐라에서 조건을 하나씩 바꿨다.

1. 새 시험 월드에 `keys/Reed.mcpack`만 적용한다. 인벤토리에서 가방과 핫바의 칸을 서로 다른 아이템으로 채운다. 커서에 아이템을 들지 않은 채 가방의 아이템을 가리키고 4를 눌러 넷째 핫바 칸과 교환한다. 다시 4를 눌러 되돌린다. 수동 시험에서는 1~9 모두 왕복했고 스크립트를 쓰지 않았다.
2. 이 RP는 `ui/inventory_screen.json`에서 화면의 숫자 4 매핑과 칸 버튼의 호버 매핑을 한 줄씩 다시 넣는다. 범용 복구 도구는 아니다. 다른 숫자 키는 기존 매핑을 사용한다. 같은 입력의 중복이 여럿이면 정리한 뒤 필요한 부분만 합친다.
3. `keys/ahead`와 `keys/below`는 이 RP와 숫자 4를 지운 RP만 쓰는 새 월드용 묶음이다. `world_resource_packs.json`에서 Reed가 앞이면 4와 5 모두 작동했고 뒤면 4만 안 됐다.
4. 나머지 각 폴더는 표식 진단용 BP와 RP 한 쌍이다. 별도 새 시험 월드에서 한 쌍만 적용한다. 지면 y=-61이고 주변이 비어 있는 곳에서 `/gamemode survival @s`, `/tp @s 0.5 -60 0.5 0 16`을 실행한다. 36칸이 비었을 때 `/scriptevent aw:reed place`를 실행하면 핫바 3·4번과 가방 22번, 주변에 놓은 상자 13번에 표식이 생긴다. 칸은 0부터 센다. 진단은 `@minecraft/server` 2.12.0을 쓴다.
5. 가방의 사과 위에서 4 또는 5를 누른다. 변화를 기록하려면 `/scriptevent aw:reed read inv4`를 쓴다. 창을 연 채로 기록하려면 직접 명령 전송이 필요하다. 화면을 닫은 뒤에도 인벤토리 값은 확인할 수 있다. 교환에 성공했으면 같은 키로 되돌린다. 상자에서 금괴를 가리켜 같은 절차를 대조한다. 마지막에는 커서를 비우고 모든 표식을 원위치에 둔 뒤 `/scriptevent aw:reed remove end`로 정리한다. `AW-REED`와 `"removed":true`를 확인한다.

| 표식 진단 | 바꾼 항목 |
| --- | --- |
| plain, blind, quiet | UI 변경 없음, 4번 매핑 삭제, 호버 매핑 삭제 |
| front, later | 4를 다섯째 칸으로 보내는 중복 매핑을 앞이나 뒤에 추가 |
| paper, shine, glass | 빈 일반 패널, 실제 보이는 반투명 패널, 같은 크기의 버튼 |
| layer | 일반 패널에 매핑을 붙여 알 수 없는 속성 오류를 확인한 실패 대조군 |
| speak, empty, small, under | 매핑 있는 입력 패널, 매핑 없는 입력 패널, 모서리 16×16픽셀 입력 패널, 칸 아래 레이어로 낮춘 입력 패널 |
| fixed | Reed와 같은 RP에 진단 BP만 추가 |

17개 월드에서 확인한 입력 100건 중 84건이 실제 요청을 보내 수락됐다. 16건은 관찰 구간에 요청이 없었다. 원격 서버 정책, 사용자 키 변경과 모바일 조작은 확인하지 않았다.

## quietmark

**측정판은 반드시 폐기용 로컬 평지에서 혼자 실행한다.** Windows 정식판 1.26.71.1, 명령 허용, 실험과 멀티플레이 끔, BP·RP 각 한 개, 안정 `@minecraft/server` 2.12.0. 플레이어 위치·체력·게임 모드·태그, 규칙·시간·날씨·카메라·HUD를 바꾸고 X −14…14, Y 63…75, Z −14…16 일부를 덮는다. 시험 중 방어구나 상태 효과 없는 플레이어는 생존 모드에서 실제 투사체 피해를 받는다. 각 그룹 전에 체력을 채우고 위험 시 피해를 취소한다. 폭발이나 스크립트 피해는 없고 허용 횟수만 센다. 외부 입력과 다른 팩을 끄고 한 작업이 끝나기 전에 다음 명령을 보내지 않는다.

1. `node trials/addon-runtime/quietmark.mjs QuietmarkLab lab`으로 새 폴더를 만들고 두 팩을 적용한다. `/scriptevent aw:quietmark start` 뒤에는 명령의 마지막 단어만 바꾼다. `hold`, `gate`, `train`, `run`, `stop`, `slower` 순서로 그룹을 실행한다. `flush`로 ContentLog의 `[quietmark]` 중 `done` 행을 확인한다. 각 작업은 약 16~70초 걸린다. `primary`는 84그룹 120발이다. `stop`에서는 태그를 읽어 같은 탄의 직접 피해를 취소했다.
2. 두 번째 정상 측정판은 `node trials/addon-runtime/quietmark.mjs QuietmarkBoundary boundary`로 만든다. 별도 새 월드에서 `start`, `boundary`, `flags`, `cross`, `finish`, `long`, `trace`를 실행한다. `boundary`는 77그룹 77발이다. 44틱까지 관찰한 `long`은 첫 월드 `slower`의 17틱 종료에 걸친 피해를 다시 확인한다. `trace`는 옛 키를 남긴 경우와 뺀 경우, 속도 배율을 각각 네 번 반복한다. 두 정상 측정 월드에서 콘텐츠 오류는 없었다.
3. 화면용 `/scriptevent aw:quietmark board hold`는 `hold` 뒤에 쓴다. 같은 방식으로 첫 월드는 `gate`·`train`·`run`, 두 번째는 `boundary`·`flags`·`finish`의 기록을 표시한다. 각 작업 후에 바로 해당 비교판을 보였다. 앞쪽 주황 바닥은 순 체력 감소, 연두는 무피해 발동, 청록은 무피해·미발동이다. 비교판의 숫자는 플레이어 실측이다. 촬영용으로 `start` 직후 `/fill -14 64 -4 14 74 -4 gray_concrete`로 배경을 만들고 비교판마다 `/camera @s set minecraft:free pos 0.5 66.25 9.2 facing 0.5 65.58 0.5`로 봤다. 마지막에 `clear`로 카메라·HUD·개체·태그를 정리하고 크리에이티브로 돌아간다. 바닥·벽과 규칙은 남는다.
4. 선행 월드 두 개의 오류와 기록도 분리해 남겼다. `node trials/addon-runtime/quietmark.mjs QuietmarkDiagnostic diagnostic`에서 `start`·`run`으로 바닐라 런타임의 격리 물리 진단 세 건과 22발을 확인했다. `node trials/addon-runtime/quietmark.mjs QuietmarkTimer timer`는 `start`·`boundary`·`cross`·`finish`로 타이머 형식 오류 세 건과 38발을 기록했다. 각각 다른 전용 평지를 쓴다. 결론에는 두 정상 측정판을 썼다.
5. `node trials/addon-runtime/quietmark.mjs Quietmark.mcaddon demo`는 시험장을 빼고 스크립트와 무피해 탄 두 개, 입자를 넣는다. 평지에서 생존 모드로 앞뒤를 비운다. `/tag @s add aw_quietmark`로 태그를 붙이고 `/scriptevent aw:quietmark test`로 [첫 접촉](../../static/img/design/addon-runtime/quietmark/shield.png), 마지막 단어를 `line`으로 바꿔 [통과와 바닥 발동](../../static/img/design/addon-runtime/quietmark/line.png)을 확인한다. `ground`는 [바닥만](../../static/img/design/addon-runtime/quietmark/ground.png) 본다. `/tag @s remove aw_quietmark`로 태그를 빼고 다시 `test`를 쓰면 [플레이어에게 발동](../../static/img/design/addon-runtime/quietmark/open.png)한다. 호출한 플레이어와 블록에만 반응하며 발사 간격은 20틱이다.

[정의](quietmark.mjs) · [시험 코드](quietmark-lab.js) · [시연 코드](quietmark.js) · [실측](results/quietmark.json) · [네이티브 판독](../../native-notes/addon-runtime/quietmark.md) · [검사](../../scripts/quietmark.test.mjs)

## jamb

[위키](../../docs/scripting/world-and-dimensions.mdx#door-state-and-ray-clearance) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/scripting/world-and-dimensions.mdx#door-state-and-ray-clearance) · [Reader](jamb-pair.js) · [Six game logs and image checksums](results/jamb.json) · [Native notes](../../native-notes/addon-runtime/jamb.md)

### Read a door

```sh
node trials/addon-runtime/jamb.mjs Jamb.mcpack
node --test scripts/jamb.test.mjs
```

Import the BP into a test world with commands enabled. Run `/scriptevent aw:jamb on` as a player. Aim at either half of a vanilla door within six blocks. Open it by hand, watch the brief use result and then move the crosshair from the empty center onto the panel. Use `/scriptevent aw:jamb off` to stop. The [demo](jamb.js) changes only that player's action bar, updating every five ticks and reserving 32 ticks for an interaction result. It does not install fixtures. Unknown, missing and unpaired targets have no open/closed reading.

### Repeat the measurements

Each measurement BP changes terrain, items or game rules. Use a **fresh empty test world per run** with a flat floor at y=−61, empty inventory and a loaded origin. The six runs used Windows x64 retail 1.26.71.1, Creative, local play, commands on, experiments and multiplayer off, one BP and no RP. Minimum engine 1.26.70 and stable `@minecraft/server` 2.12.0 were fixed throughout. A seventh independent world checked only the demo. All variants share a UUID, so install one in each separate world.

```sh
node trials/addon-runtime/jamb.mjs JambLab lab
node trials/addon-runtime/jamb.mjs JambBench bench
node trials/addon-runtime/jamb.mjs JambWrites writes
node trials/addon-runtime/jamb.mjs JambAxes axes
node trials/addon-runtime/jamb.mjs JambPower power
```

Copy the generated world-relative packs and activation lists into a fresh test world. Enable the content log. Below, a short action such as `setup` means `/scriptevent aw:jamb setup`. Send actions as the player. Each run starts with `setup`. End with `done` and leave the world to flush its log. Ignore `pad` flush rows.

- [Lab](jamb-lab.js). Run `wooden_door`, wait for the item and scripted pose, then aim at the floor with `/tp @s 0.5 -60 3.5 180 27.3` and right-click once. The recorded `view` is the pose before the explicit aim. Use `empty` and `read`. Aim at the upper half with `/tp @s 0.5 -60 3.5 180 1`. Right-click, read, then aim at the lower edge with `/tp @s 0.09 -60 3.5 180 21`. Right-click and read again. Send `on` and `off` with at least six ticks after each. The first world also made extra settled reads on oak and iron.
- Repeat with `iron_door`, `cherry_door`, `warped_door`, `bamboo_door`, `copper_door`, `oxidized_copper_door`, `dark_oak_door`. For iron attempt only the first manual interaction and still test power. Finish with `trapdoor` and `fence_gate` as one-block controls. Use x=0.5, pitch 26 and 21 respectively for a single manual interaction, reading before and after. In the second fresh world reverse the list and use lower then upper, starting at x=0.5 and moving to x=0.09 for the open panel.
- [Bench](jamb-bench.js). After setup the player already has the correct pitch. Place the oak door, then run `empty`. Use `matrix` and then `reverse`, waiting for `end` each time. Test `reset` then `upper`, `reset` then `lower`, `open` then `upper_off` and `open` then `lower_off`. Wait 60 ticks for each test. The ray origin varies along the other horizontal axis. A question mark means a different column, including the power block when present.
- [Writes](jamb-writes.js). After setup, issue each of the eight door item names in the lab order, place the item with a real click and run `run` or `reverse` alternately. Wait for `end` each time. Repeat in reverse item order with the opposite operation order per material. Each pass edits one half, records the candidate and reads back both cells for three state keys, both initial values and both halves. The last step adds redstone immediately after writing closed. The power run isolates that order effect.
- [Axes](jamb-axes.js). Use the bench placement and `empty`. Run `/scriptevent aw:axes normal` and then `/scriptevent aw:axes reverse`. Wait for the `series` row after each set of 128. The script reuses the bench's ray reader. Each assignment is followed by the observed states three ticks later.
- [Power](jamb-power.js). Use the bench placement and `empty`. Run `/scriptevent aw:power normal`, `/scriptevent aw:power reverse` and `/scriptevent aw:power long`, waiting for `series` after each. These runs isolate a lower-half close followed by placing a redstone block at (1, −60, 0). Check the actual source block at every poll. The same-tick failure occurred only with an initially open door in this setup. No claim about all neighbor updates, older worlds, remote timing or movement clearance follows from this test.

## tabor

[소환과 순간이동 모션](../../docs/content/entities.mdx#custom-summoning-and-teleport-animations) · [재현과 조작](tabor/README.md) · [화면 판독](results/tabor.json) · [틱 기록](results/tabor-content.txt) · [네이티브](../../native-notes/addon-runtime/tabor.md)

- `node trials/addon-runtime/tabor/build.mjs lantern tabor-demo`의 두 팩을 함께 켠다. `tabor:relay`와 `tabor:dummy`를 9블록 떨어뜨려 소환한다. 순간이동 후 첫 소환 동작이 시작되면 `/event entity @e[type=tabor:relay] tabor:sky`로 다음 주문을 바꾼다. `/event entity @e[family=tabor] tabor:remove`로 치운다.
- Windows 정식판 1.26.71.1 로컬 평지에서 시전 상태와 주문 색으로 날개 동작을 구분하고, 3초 준비 후 목표 순간이동을 허용했다. 비교판은 지형을 바꾸므로 폐기용 세계에 둔다. `node --test scripts/tabor.test.mjs`로 시간 경계와 116장을 확인한다.

## cadence

Discord #34479. Windows retail 1.26.71.1, `@minecraft/server` 2.12.0, local single player, experiments off. One BP and RP per world. [Trace](results/cadence.json) · [Timing paths](../../native-notes/addon-runtime/cadence.md) · [Probe](cadence-lab.js) · [Queue](cadence-queue.js) · [Demo](cadence.js).

- For a non-editing demonstration build `node trials/addon-runtime/cadence.mjs Cadence.mcaddon demo`. Enable the pair and send `/scriptevent aw:cadence start` as the player. Flip a lever within 1,200 ticks. Two notifications on the same player, dimension, block and tick yield a single player-local ring. `/scriptevent aw:cadence clear` disables it. This combines repeated genuine actions with that key as well.
- The measurement pack changes the player, held item, camera, game rules and blocks around the origin. Use a **new disposable creative flat world**. Build `node trials/addon-runtime/cadence.mjs CadenceLab lab`, use the fresh-directory world procedure above, enable content logging and send `/scriptevent aw:cadence start`. Below, each argument uses that same script event ID.
- Send `lever`, `break`, `place`, `throw`, `cancel` or `relay` individually. After setup use the target eight times from the fixed view, once every 0.6 s or slower. Use left click for break and right click otherwise. Wait for the last projectile impact, then send `stop`. For `tap`, send that argument once to arm and eight more times, then `stop`. Wait for `done` between groups. The 80-second group cap and 220 sample cap prevent indefinite logging.
- Send `interval`, `run`, `timer` or `instant` one at a time. Each performs eight pulses, including a spawn, event trigger, damage and script message. Allow six seconds per group. `board lever beforeUse leverAction afterUse`, `board cancel beforeUse leverAction afterUse` and `board relay beforeHurt afterHurt health` draw the recorded counts. `clear` releases the camera and test actors. `flush` pads the log if tail records remain buffered.
- `frame` field 4 gives the occurrence tick. The first field is when the trial printed its buffer. Field 5 preserves entry order. A/B/C are standing one-tick timers set up before subscriptions, after subscriptions and at group start. `loop` is a chained `system.run`. `relay` is the additional second-world control. It schedules the pulse and three series of interval firings from an actual lever event. For each lever group the first delivery adds one further signal. The queue keeps this signal for a later tick.
- Run `node --test scripts/cadence.test.mjs`. Original captures are under `static/img/design/addon-runtime/cadence/`. No claim about other modules, servers, multiple packs or timing guarantees under load.

## windrose

[한글](../../docs/content/items.mdx#holding-the-same-attachable-in-both-hands) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/content/items.mdx#holding-the-same-attachable-in-both-hands) · [생성기](windrose.mjs) · [진단 스크립트](windrose.js) · [색상 판독](windrose-read.py) · [인벤토리 이동과 로그](results/windrose.json) · [네이티브](../../native-notes/addon-runtime/windrose.md)

```sh
node trials/addon-runtime/windrose.mjs signal
node --test scripts/windrose.test.mjs
python trials/addon-runtime/windrose-read.py
```

마지막 줄은 Pillow와 NumPy가 있는 환경에서 원본 JPEG를 다시 판독할 때 쓴다. Windows 정식판 1.26.71.1, 로컬 평지 생존 월드, 실험 기능 끔, 손 숨기기 끔, 클래식 UI, 키보드·마우스, 1920×1034에서 확인했다. 플레이어 파일과 바닐라 애니메이션은 교체하지 않는다.

1. 새 시험 월드에 `signal/Windrose.mcaddon`의 BP와 RP 한 쌍만 적용한다. `/give @s aw:windrose 2`로 두 개를 받아 하나를 들고 E 인벤토리에서 다른 쪽을 보조 손 칸에 옮긴다. F5로 양쪽을 확인하고 빈 핫바 칸을 선택해 보조 손만 확인한다. 재접속한 뒤에도 두 개가 보였다. 이 팩에는 스크립트가 없다.
2. 진단용 `wings`는 별도 새 월드에 적용한다. 두 팩은 같은 아이템 식별자를 쓰므로 겹쳐 적용하지 않는다. 인벤토리와 보조 손이 모두 비었을 때 `/scriptevent aw:windrose place`로 핫바에 표식 8개를 만든다. `@minecraft/server` 2.12.0은 이 진단에만 쓴다. 정면에서 팔을 비교하기 전에 짧게 전진하면 몸이 바라보는 쪽을 정렬할 수 있다.
3. 아래 번호는 키가 아닌 0부터 센 슬롯이다. 주손은 0 또는 빈 8을 선택한다. 인벤토리에서 비교할 한 개만 보조 손에 옮겨 본다. `/scriptevent aw:windrose read hand`로 상태를 읽고 촬영을 마친 뒤 원래 칸으로 돌려놓는다. 마지막으로 `/scriptevent aw:windrose remove end`를 실행해 `AW-WINDROSE` 로그의 `removed`가 `true`인지 확인한다.
4. 비어 있는 진단 월드에서 `/give @s aw:rose_grid 1`로 좌표 표식을 받아 보조 손에 넣을 수 있다. 임시 격자의 일부는 화면을 크게 가리므로 위치를 본 뒤 꺼낸다. 첫 진단에서는 이 아이템도 `menu_category`가 없어 `/give`가 실패했다. 이후 격자에만 `category: items`를 넣어 같은 절차를 확인했다. 표식 8개는 계속 스크립트로 만든다.

| 칸 | 아이템 | 확인할 차이 |
| --- | --- | --- |
| 0, 1 | windrose | 같은 식별자를 양손에 들고 1인칭과 정면을 확인 |
| 2 | rose_pin | 보조 손에 들어가지만 고정한 rightitem 때문에 정면에서 오른손에 보임 |
| 3, 4 | rose_lock, rose_auto | allow_off_hand가 false이거나 생략됨. 마우스로 장착하지 못함 |
| 5 | rose_same | 주손 자세를 공유하면 1인칭에서만 보조 손 표식이 보이지 않음 |
| 6 | rose_turn | 보조 손의 날개만 Y축 180도 회전 |
| 7 | rose_free | 루트 결합을 생략하자 정면에서 얼굴을 가림 |

모바일, 원격 서버, 양손 사용 동작, 다른 플레이어 모델은 미확인이다.

## plumb

[구조물의 회전과 배치](../../docs/scripting/world-and-dimensions.mdx#aligning-a-rotated-structure) · [재현과 조작](plumb/README.md) · [화면 판독](results/plumb.json) · [게임 로그](results/plumb-content.txt) · [네이티브](../../native-notes/addon-runtime/plumb.md)

- `node trials/addon-runtime/plumb/build.mjs preview plumb-demo`의 BP·RP를 켠다. 평지에서 북쪽을 보고 `/scriptevent plumb:preview 90`을 쓴다. 0·90·180·270도를 바꾸면 북쪽 3칸에 노란 입자를 고정하고 배치 양 끝을 알려준다. 블록은 건드리지 않는다. 나머지 세 변형은 폐기용 별도 세계에서만 실행한다.
- 정식판 Windows 1.26.71.1의 로컬 평지, 실험 기능 끔, 안정 `@minecraft/server` 2.12.0. 256회 배치한 5,424칸의 재질과 좌표를 읽어 최소 모서리·지역 좌표 변환을 확인했다. `node --test scripts/plumb.test.mjs`로 계산과 범위 검사, 원본 22장과 호출 예제를 확인한다.

## morsel

Discord #33531. Windows retail 1.26.71.1, stable `@minecraft/server` 2.12.0, experiments off, one BP/RP pair per local single-player world. [Trace and diagnostic counts](results/morsel.json) · [Native bindings](../../native-notes/addon-runtime/morsel.md) · [Generator](morsel.mjs) · [Measurement script](morsel-lab.js) · [Standalone script](morsel.js).

- Build `node trials/addon-runtime/morsel.mjs Morsel.mcaddon demo`, enable both packs and use `/give @s aw:morsel_apple 1`. Tap to cancel, then hold to finish. Only the player sees a diamond and confirmation. This mode omits block edits, test commands and invalid controls.
- For measurements use a **fresh disposable flat world** per mode with content logging enabled. The lab sets up terrain near the origin, changes rules, difficulty, player position, game mode and hunger and **clears the inventory**. Build `node trials/addon-runtime/morsel.mjs MorselLab lab` and use the world procedure above. In the new local world send `/scriptevent aw:morsel start` as the player. Each following argument uses this same event ID. Wait for setup to finish. After each attempt release use, wait a couple of seconds for the end signal and inventory to settle, send `stop`, then `flush` if the log is buffered. `clear` disarms the trial. Attempts automatically stop after 700 ticks.
- `last`, `stack`, `held`, `plain`, `bowl`, `bowls`, `vanilla`, `full`, `hungry` and `creative` use a real right-button hold. Eat one or more units, or both for `held`. `release` is a brief tap. `swap` changes slots five ticks after the start. `cancel` cancels before use. The duration requested by the test driver does not establish consumption. Read the completion events. A1 group 2 stopped before an end signal and is excluded from counts. Groups 3 and 18 used one stack each, with two and one actual completions respectively.
- `evt` records the event stack, use duration where present and an inventory snapshot. `later` repeats the saved ID/amount and reads the live inventory after one tick. `consume` and `customComplete` are component handlers, `complete` and `stop` are global notifications. `mark` records the guard, command and post-write state. The global path places the block only for `plain`. The apple uses only `onConsume`. The pad at `(-2,63,-2)` must still be smooth stone.
- Two additional **diagnostic-only** modes intentionally produce content errors. `legacy` uses `base` and `old` in a new world. Both 1.16.100 items fail creation before use. Compare `last` on that world. `migrate` uses separate `key`, `event`, `port` and `plain` on 1.26.70. The first three invalid items can generate many repeated missing-icon errors. The log stores each diagnostic once with a count. C1 group 5 manually used `/tag @s add aw_morsel_old` between `plain` and `stop` with no food input to check tag visibility. Remove the tag afterward.
- `example` builds a world pack directly from the JavaScript in `src/examples/Morsel.mdx`. Put smooth stone at `(-2,63,-2)` and `(-1,63,-2)`, switch to Survival and eat one apple at each location. Verify only the first pad changes. This mode has no script-event setup.
- Run `node --test scripts/morsel.test.mjs`. Original screenshots are in `static/img/design/addon-runtime/morsel/`. No cross-version or multiplayer claim.

## oriel

[한글](../../docs/content/blocks.mdx#hiding-nested-block-bones) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/content/blocks.mdx#hiding-nested-block-bones) · [생성기](oriel.mjs) · [상호작용](oriel.js) · [진단 스크립트](oriel-lab.js) · [색상 판독](oriel-read.py) · [상태와 패킷 및 로그](results/oriel.json) · [네이티브](../../native-notes/addon-runtime/oriel.md)

```sh
node trials/addon-runtime/oriel.mjs panes
node --test scripts/oriel.test.mjs
python trials/addon-runtime/oriel-read.py
```

마지막 줄은 Pillow와 NumPy가 있는 환경에서 JPEG 원본을 다시 판독한다. Windows 정식판 1.26.71.1, 로컬 평지, 실험 기능 끔, 키보드·마우스, 1920×1034. 블록 포맷 1.26.70, 지오메트리 1.21.0, 정식 `@minecraft/server` 2.12.0. 각 팩 쌍을 서로 다른 새 월드에서 단독으로 시험한다.

1. 체험판은 `panes/Oriel.mcaddon`이다. `crest` 폴더의 BP·RP와 동일하다. 생존에서 `/give @s aw:oriel 1`로 받은 창문을 하나 놓고 빈손으로 사용한다. 다섯 칸에서 두 칸, 세 칸, 틀만 남은 상태로 바뀐다. 이때 월드를 나갔다 들어와도 틀만 보인다. 같은 틀을 다시 누르면 다섯 칸으로 돌아온다. 체험판에는 진단용 명령이나 고정 좌표 쓰기가 없다.
2. 진단용 `posts`에서는 크리에이티브에서 `/tp @s 0.5 -60 0.5 0 2.4`로 이동한다. (0, -59, 3)이 공기여야 시작한다. `/scriptevent aw:oriel show plain`으로 다섯 색을 확인한다. 마지막 인수만 `parent`, `child`, `grand`, `sibling`, `empty`, `chain`, `decouple`, `split`으로 바꿔 비교한다.
3. 같은 자리에서 `/scriptevent aw:oriel show steps`로 바꾸고 `/scriptevent aw:oriel step 0`부터 15까지 바꾼 뒤 다시 0으로 돌아온다. 네 비트는 분홍·노랑·민트·보라 순이다. 파랑은 유지된다. `/scriptevent aw:oriel show oriel`로 실제 창문을 불러 빈손으로 사용하고 `/scriptevent aw:oriel read check`로 상태를 읽는다. 마지막에는 `/scriptevent aw:oriel remove end`를 실행해 AW-ORIEL 로그의 air 복구를 확인한다.
4. 오류 대조용 `wrong`에서는 별도 평지 월드의 같은 좌표에서 `/scriptevent aw:oriel show star` 다음에 마지막 인수를 `childstar`, `emptystar`, `global`, `upper`, `none`, `literal`, `casefold` 순으로 바꾼다. 블록 오류 7건을 의도한 시험이다. 실제로 `bank*`라는 뼈가 있는 `literal`에서만 보라가 사라졌다. 끝나면 같은 제거 명령을 쓴다.

월드에 배치한 블록만 확인했다. 아이템, 어태처블, 엔티티 렌더 컨트롤러, 모바일과 원격 플레이는 미확인이다.

## azimuth

[한국어](../../docs/scripting/world-and-dimensions.mdx#replaying-a-camera-spline) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/scripting/world-and-dimensions.mdx#replaying-a-camera-spline) · [Native](../../native-notes/addon-runtime/azimuth.md) · [Logs, packet bodies and frame samples](results/azimuth.json)

Windows retail 1.26.71.1, new local flat Creative worlds, cheats on, experiments off, one BP at a time. Stable `@minecraft/server` 2.12.0. The labs build walls in the Overworld. Use disposable worlds for the lab and switch modes. The demo changes only the requesting player's camera and action bar.

1. Run `node trials/addon-runtime/azimuth.mjs Azimuth.mcpack demo`. Enable the pack in an open area with overhead clearance. Run `/scriptevent aw:azimuth 0`, then repeat with 180 and 90 within five seconds. The last request replaces the pending one. Only 0 and 90 started in the second demo world, 120 ticks apart. The first demo world included extra requests and `/scriptevent aw:azimuth stop` before the second start. It issued just one spline. The stop command releases the view and drops the pending value, preserving the original wait. Run `node --test scripts/azimuth.test.mjs` for the file, timing, capture and demo checks.
2. Run `node trials/addon-runtime/azimuth.mjs AzimuthLab lab` and apply its files to a separate test world. Run `/scriptevent aw:azimuth setup` once. Blue faces north, red south, lime west and yellow east. Append the `cmd` shown in `labFrames` to `/scriptevent aw:azimuth`. In `go 0 0 exact 0 5` the parameters are initial rotation Y, middle X, mode, final Y and duration in seconds. The path goes from (0,0,0) to (0,20,0) via Y=10. Use `clear` between runs. Compare the four fixed controls, then six pairs of intermediate angles. For runs 42–50 wait for each six-second shot to finish. All 27 samples agreed with the expected centre wall. `reuse` keeps the previous object, `hold` uses a stationary camera.
3. Run `node trials/addon-runtime/azimuth.mjs AzimuthSwitch switch` and repeat setup in another fresh world. In `go 90 40 fresh 0 7` the values are second yaw, delay in ticks, mode, first yaw and second duration in seconds. The first shot lasts five seconds. `shared` reuses the object, `direct` skips the second clear and preset, `gap` inserts five ticks after clear. `offset` changes X and `curve` changes the spline type. `single`, `rotate` and `turn` play only the second request. Wait until the shot finishes, then `clear`. The action bar shows stage A or B, requested spline yaw and elapsed script ticks. Read `switchesFrames` and match its run number to `switches`. The built-in `bounds` command checks two lists independently. Wait for `boundsEnd`. `pad` flushes logs and `done` releases the camera.
4. Each frame summary includes request and return times on the host. These are not the renderer clock. Some captures ran past the animation or showed the idle overlay. In particular disregard the slow captures from boundary runs 15, 17, 25 and 32 for timing comparisons. [Run 18](../../static/img/design/addon-runtime/azimuth/b-bound3-2.png), [19](../../static/img/design/addon-runtime/azimuth/b-bound4-2.png), [23](../../static/img/design/addon-runtime/azimuth/b-bound8-2.png) and [35](../../static/img/design/addon-runtime/azimuth/b-bound20-2.png) all show B at 48 ticks. CameraInstruction records are in reception order within each world. The two controls for key spacing precede the 22 boundary runs. No fixed tick boundary, remote timing, pitch or roll is inferred.

## joint

[블록 연결 규칙 읽기](../../docs/content/blocks-reports-rendering.mdx#reading-block-connection-rules) · [사용과 시험](joint/README.md) · [화면 판독](results/joint.json) · [상태 로그](results/joint-content.txt) · [네이티브](../../native-notes/addon-runtime/joint.md)

- `node trials/addon-runtime/joint/build.mjs guide joint-demo`의 BP·RP를 켠다. `/give @s joint:north`로 받은 블록을 놓고 울타리와 돌을 붙인다. 8칸 이내에서 겨냥해 `/scriptevent joint:read look`을 실행한다. 판독기는 복사한 허용 규칙과 현재 북·동·남·서 상태를 본인에게만 알린다.
- Windows 정식판 1.26.71.1의 로컬 평지에서 7개 중앙 블록과 10가지 이웃을 두 순서로 배치하고 4시점에 읽었다. `survey`는 폐기 세계 전용이다. `node --test scripts/joint.test.mjs`로 스크립트와 원본 화면 14장을 대조한다.

## fortitude

[한 방 사망과 연속 피해](../../docs/scripting/events.mdx#measuring-lethal-damage-in-one-hit) · [생성기](fortitude.mjs) · [기록 및 필드 설명](results/fortitude.json) · [네이티브](../../native-notes/addon-runtime/fortitude.md)

- Windows 정식판 1.26.71.1, 새 로컬 평지, 크리에이티브 1명, 보통 난이도, 실험 및 멀티플레이 끔. 이 BP와 RP만 사용했다. 안정판 `@minecraft/server` 2.12.0. 엔티티 형식과 최소 엔진은 1.26.70이다.
- **시연**. `node trials/addon-runtime/fortitude.mjs Fortitude.mcaddon demo`로 만든 두 팩을 켠다. 눈앞 7칸 지점에 좌우 4칸과 높이 3칸을 비워 둔다. `/scriptevent aw:fortitude start`는 입력 10을, `/scriptevent aw:fortitude low`는 4를 취소하고 관측값을 표시한다. `/scriptevent aw:fortitude clear`로 지우거나 900틱 기다린다. [시연 코드](fortitude.js)는 플레이어나 기존 몹에 피해를 주지 않는다.
- **실측**. `node trials/addon-runtime/fortitude.mjs fortitude-lab lab`으로 만든 팩을 콘텐츠 로그를 켠 폐기용 평지에서만 쓴다. [실험 스크립트](fortitude-lab.js)의 `start`는 게임 규칙을 바꾸고 Y=63에 바닥, Z=-5에 벽을 만든다. 명령 앞에 `/scriptevent aw:fortitude `를 붙인다. `start` 뒤 기록의 `primary`에서 `begin`의 네 번째 원소를 차례로 실행하고 매번 `done`까지 기다린다. `edges`에서 각 경계 양쪽에 새 표적을 세 번씩 쓰고 `repeat`에서는 한 표적에 10틱 간격으로 10을 최대 8회 가한다. 둘의 사망 기준은 `entityDie`다.
- `sample none all 1 3 4 5 10 20`과 `edges` 뒤에 `board bare absorb cut`, `board iron diamond armorres`, `board low resist both`로 표를 확인한다. 판독용 표적이 측정 대상은 아니다. `clear`는 지형이나 규칙을 복원하지 않는다. 장비 컴포넌트가 없는 표적은 명령으로 장착했고, 최종 월드의 각 장비 조건에서 첫 표적은 `hasitem`으로 확인했다.
- B2의 570건과 예비 A3의 446건, B1의 88건은 서로 다른 실행이다. A1·A2는 엔티티 형식 오류로 제외했다. `node --test scripts/fortitude.test.mjs scripts/fortitude-guide.test.mjs`로 로그, 화면, 예제, 양쪽 언어의 표와 방어식 대조를 재검사한다.

## plectrum

[한국어](../../docs/scripting/events.mdx#playing-a-sound-when-selecting-a-mace) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/scripting/events.mdx#playing-a-sound-when-selecting-a-mace) · [생성기](plectrum.mjs) · [신호음](plectrum.js) · [접속 처리](plectrum-main.js) · [진단](plectrum-lab.js) · [출력 측정](plectrum-meter.py) · [로그·수신 패킷·피크](results/plectrum.json) · [네이티브](../../native-notes/addon-runtime/plectrum.md)

```sh
node trials/addon-runtime/plectrum.mjs notes
node --test scripts/plectrum.test.mjs
```

Windows 정식판 1.26.71.1, 새 로컬 평지 크리에이티브 월드 둘, 실험 기능 끔, 정식 `@minecraft/server` 2.12.0, 키보드와 휠. 팩은 월드마다 BP 한 개만 사용한다. 별도 RP가 필요 없다.

1. 체험판은 `notes/Plectrum.mcpack`이다. `chord`와 동일한 BP를 담았다. 빈 핫바에서 1번을 선택하고 2번과 3번에 철퇴를 하나씩, 4번에 막대기를 넣는다. 2, 2, 3을 차례로 누른다. 처음과 마지막에만 소리가 난다. 3번을 든 채 월드를 닫고 다시 연다. 재접속 때는 요청이 없었다. 4번을 누르고 휠을 한 칸 올려 철퇴에 돌아오면 다시 소리가 났다.
2. 다른 새 월드에서 `pluck`의 BP만 사용한다. 이 진단 팩은 생성 검사를 생략하고 선택 이벤트와 호출 결과를 액션 바와 AW-PLECTRUM 로그에 남긴다. 같은 3번을 복원할 때 첫 생성 전에 1→3으로 바뀌었다. 1번 칸에 철퇴를 넣고 그 칸을 선택한 채 다시 들어오는 경우와 비교한다. `/scriptevent aw:plectrum read`로 현재 상태를 읽는다.
3. 진단 월드에서 제자리에 서서 `/scriptevent aw:plectrum reference`를 실행한다. 마지막 단어를 `muted`, `missing`으로 바꿔 음량 0과 정의 없는 소리를 대조한다. 셋 모두 반환값과 수신 패킷이 있었지만 뒤의 둘은 세션 피크가 0이었다. 재접속 중 짧은 피크는 메뉴 클릭과 구별할 수 없었다.
4. 선택한 빈칸과 철퇴를 교대로 만들 때는 **비어 있는 시험 월드에서만** `/replaceitem entity @s slot.hotbar 0 keep minecraft:mace 1`을 실행한 뒤 방금 넣은 아이템만 제거한다. 핫바 키 번호에서 1을 빼면 명령 인덱스다. 내용 변경 이벤트와 선택 이벤트를 구분한다.
5. 선택 사항으로 Windows용 Python 환경에 pycaw, comtypes와 psutil을 설치하고 `python trials/addon-runtime/plectrum-meter.py <PID> 5000`을 실행한다. 대상 클라이언트 PID를 지정하고 두 번째 인수의 밀리초 안에 한 가지 입력만 준다. 스크립트는 해당 클라이언트의 기본 출력 활성 세션 하나에서만 피크를 읽는다. 20 ms 단위의 최대값이며 마이크 녹음이나 음량 변경은 없다. 다른 환경음이 없는 구간에서 무음 대조군도 측정한다. 실제 음압이나 개별 음원의 파형은 알 수 없다.

## sconce

[조명 진단](../../docs/content/blocks-reports-definition.mdx#하위-폴더의-블록이-빛을-내는지-확인하기) · [기록](results/sconce.json) · [판독](../../native-notes/addon-runtime/sconce.md)

`node trials/addon-runtime/sconce/build.mjs a out-a`로 생성한다. `b out-b`와 `guide out-guide`도 각각 새 경로에 만든다. Windows 정식 1.26.71.1, 실험 끔, 최소 엔진 1.26.70, 서버 모듈 2.12.0. 치트를 켠 새 로컬 평지 세 곳에 각각 한 BP만 적용한다.

- a와 b는 폐기할 크리에이티브 월드 전용이다. 원점 근처에서 혼자 `/scriptevent sconce:lab start`를 한 번 실행한다. (-6,130,-6)부터 (6,137,6)까지 빈 공간에 석실을 만들고 카메라를 옮긴다. 9개 순서가 끝나면 `/scriptevent sconce:lab sconce:two` 등으로 다시 표시한다. `/scriptevent sconce:lab clear`는 카메라만 해제한다. a는 one이 루트, b는 two가 루트다.
- guide의 Sconce.mcpack에는 측정 명령만 있다. 같은 석실을 `/fill -6 130 -6 6 137 6 smooth_stone hollow`로 만든 뒤 (0,132,0)에 발광석을 두고 실내에서 겨눈다. 정오에 지붕 위 (0,139,0)에 돌을 두고 밖에서도 측정한다. `/scriptevent sconce:read`의 각 쌍은 전체/하늘빛이다. 로드하지 못한 칸은 `-`로 표시한다.

## roost

[원점과 좌석을 고정한 보관함](../../docs/design/invui/entity-inventory-ui.mdx#roost-cargo) · [사용과 시험](roost/README.md) · [창과 폼](results/roost.json) · [이벤트와 수량](results/roost-content.txt) · [네이티브](../../native-notes/addon-runtime/roost.md)

- `node trials/addon-runtime/roost/build.mjs guide roost-demo`로 예제 BP·RP를 만든다. 빈 시험 월드에서 `roost:fixed`를 한 대 소환해 `[0,5.3,2.3]`에 탄다. `roost:key`를 사용하면 사과나 빵 한 묶음을 실제 보관함의 빈칸으로 옮길 수 있다. 초기 설정용 `replaceitem`은 대상 첫 칸을 덮어쓴다.
- Windows 정식판 1.26.71.1 로컬에서 원래 좌석의 기본 창은 생존 6회·크리에이티브 2회 모두 닫혔다. 원점 보정 대조 2회는 직접 닫았다. 별도 폼은 수량이 달라지거나 플레이어가 내렸을 때 이동하지 않았다. `lab`은 폐기할 월드만 쓴다. `node --test scripts/roost.test.mjs scripts/loft-box.test.mjs`로 두 시험을 확인한다.

## elbow

Discord #34528. [Rotated six-face pipe and exterior neighbor repair](elbow.md) · [Logs](results/elbow.json) · [Native](../../native-notes/addon-runtime/elbow.md). Run `node trials/addon-runtime/elbow.mjs Elbow.mcaddon demo` to build the single-player comparison pack or `node trials/addon-runtime/elbow.mjs ElbowLab lab` for a disposable test world. The demo places blocks. Use `/scriptevent aw:elbow start` and `/scriptevent aw:elbow clear` before leaving. The lab changes rules, blocks and the camera.

## wickline

[한국어](../../docs/content/blocks.mdx#switching-a-remote-lamp-by-hand-and-redstone) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/content/blocks.mdx#switching-a-remote-lamp-by-hand-and-redstone) · [Generator](wickline.mjs) · [Core](wickline.js) · [Observer](wickline-lab.js) · [Reader](wickline-read.py) · [Logs](results/wickline.json) · [Native](../../native-notes/addon-runtime/wickline.md)

```sh
node trials/addon-runtime/wickline.mjs hall
node --test scripts/wickline.test.mjs
python trials/addon-runtime/wickline-read.py
```

1. 새 폴더에 생성한 `hall/Wickline.mcaddon`을 열고 새 월드에 Wickline BP와 RP를 켠다. `hall/wicks`와 같은 일반판이다. 실험 기능은 끄고 두 위치가 모두 로드되도록 한다. Windows 정식판 1.26.71.1 로컬 평지에서 확인했다.
2. `/give @s aw:wickline_switch 1`, `/give @s aw:wickline_lamp 1`, `/give @s amethyst_shard`, `/give @s lever`로 준비한다. 스위치와 등불은 8칸 이상 띄우고 레버는 스위치 바로 옆 바닥에 놓는다. 생존 시험에서는 18칸을 띄웠다.
3. 자수정 조각을 들고 스위치와 등불을 차례로 우클릭한다. 1,200틱 안에 연결한 뒤 빈손으로 스위치를 누르고 레버를 켠다. 스위치를 다시 누르면 초록 표시만 사라진다. 레버까지 끄면 등불이 꺼진다. 같은 조합을 자수정 조각으로 다시 지정하면 연결이 풀린다. 이미 연결된 쪽은 먼저 해제해야 한다.
4. 계측 전용 `hall/flick`은 새 크리에이티브 평지에 따로 적용한다. 오버월드의 `/tp @s 0.5 -47 0.5 0 18`에서 `/scriptevent aw:wickline check`를 보내 로그에 `air` 2,640칸이 찍혔을 때만 결과 JSON의 `chamber` 명령 19개를 순서대로 실행한다. 해당 영역을 교체하므로 기존 월드에서는 실행하지 않는다.
5. 스위치·등불·레버를 볼 때 위 좌표에서 X를 각각 0.5, 8.5, -0.5로 바꾼다. 레버는 아래로 24° 기울인다. 조작 뒤 조명이 안정되면 `/scriptevent aw:wickline manual`처럼 표본명을 보낸다. 소문자·숫자·하이픈 1~24자를 쓴다. `manual → both → powered → power-off`에서 수동·전력·점등 상태와 등불 앞 세 칸의 [전체 밝기, 하늘빛]을 대조한다. 전력만 또는 수동만 켜고 월드를 다시 연 뒤 같은 값을 확인한다.
6. 한 쌍은 `/tp @s 4.5 -47 -3.5 0 7`, 두 등불은 `/tp @s 6.5 -47 -4.5 0 7`에서 비교한다. Pillow를 설치하면 위 Python 명령으로 원본 JPG의 RGB 중앙값을 다시 읽을 수 있다. 클릭 패킷이 없던 두 번은 기록을 남기고 별도로 다시 눌렀다.

## shift

[기계의 생산량 정산](../../docs/content/blocks.mdx#settling-production-after-a-chunk-reload) · [시각과 로드](results/shift.json) · [상자별 틱](results/shift-pair.json) · [네이티브](../../native-notes/addon-runtime/shift.md)

Windows 1.26.71.1 로컬 평지, 실험 끔, 치트 켠 크리에이티브, 한 명, BP 하나. `node trials/addon-runtime/shift/build.mjs guide out-guide`에서 각 모드와 새 경로를 지정한다. `node --test scripts/shift.test.mjs`로 상자 수량과 틱을 재계산한다.

- guide의 Shift.mcpack을 켜고 `/give @s shift:press 1`로 받아 놓는다. 별도 RP가 없어 기본 외형과 번역 키가 보일 수 있다. 빈손으로 사용하면 가상 생산량을 읽고 웅크리고 사용하면 소모한다. 첫 기계는 (8,-60,8)에 명령으로 놓았다. 떠나기 전과 2,048칸 이동 후 복귀, 시각 1,200 추가, 소모, 재접속, 상한을 비교했다. 두 번째는 직접 설치하고 부순 뒤 다시 설치했다.
- lab과 pair는 바닥 윗면이 Y=-60인 **폐기용** 새 월드만 쓴다. 플레이어를 옮기고 블록을 놓는다. lab은 낮밤 주기를 끄고 `/scriptevent shift:lab free` 실행 후 return을 기다린다. held, remote 순으로 바꿔 반복한다. 주기를 켜고 free, remote, held 순으로 반복한다. save는 시험용 생산량을 덮어쓴다. save, `/time add 1200`, check, save, 저장 후 나가기, 재접속, check 순으로 측정했다.
- pair는 `/scriptevent shift:pair 120`, `127`, `flush`를 각각 별도 월드에서 한 번만 쓴다. x=8의 두 대와 틱 영역에 둔 x=40의 두 대를 비교한다. z=8과 11, y=-60이고 상자는 그 위다. 최초 두 회차 뒤 flush 분기를 추가했다. flush는 120틱 실행에서 콜백 수량을 읽은 직후 두 번 더 정산한다. 계측판은 한 세션에서만 작동하며 원료 소모나 가득 찬 상자를 구현하지 않는다.

## routebox

[한국어](../../docs/scripting/entities-and-components.mdx#routing-stacks-between-chests) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/scripting/entities-and-components.mdx#routing-stacks-between-chests) · [Route](routebox/route.js) · [Logs](results/routebox.json) · [Native](../../native-notes/addon-runtime/routebox.md)

```sh
node trials/addon-runtime/routebox/build.mjs guide route-guide
node trials/addon-runtime/routebox/build.mjs lab route-lab
node --test scripts/routebox.test.mjs
```

- Windows 정식 1.26.71.1, 키보드·마우스, 월드별 BP 하나, 최소 엔진 1.26.70, 안정 서버 모듈 2.12.0. 실험 꺼짐, 치트를 켠 1인 크리에이티브 평지에서 실행했다. 두 출력 폴더는 새 경로를 쓴다.
- 체험판은 `route-guide/Routebox.mcpack`이다. BP를 새 월드에 넣어 시험했다. 외부 가져오기 화면은 확인하지 않았다. 철 블록 위에 단일 상자 하나, 에메랄드 블록 위에 단일 상자 두 개를 놓는다. [T자](../../static/img/rendering/routebox/path.png)처럼 상자 높이의 금 블록을 가로세로로 잇는다. 예제 좌표로 재현하려면 결과 JSON의 `guide.setup` 명령을 빈 시험 월드에서만 순서대로 실행한다. 영역과 상자 내용물을 덮어쓴다.
- 6칸 안에서 입력 상자를 조준해 `/scriptevent routebox:send run`으로 시작한다. 전송 중 입력에서 8칸 안에 머문다. `/scriptevent routebox:send stop`으로 중지한다. 전체 27칸을 비우거나 27회 보내면 끝난다. 경로 단절·포화·64개 초과 시 중단한다. 복구 후 다시 시작하면 출구 순서도 초기화된다. 기존 장식과 연결된 금 블록은 구별하지 못한다. 멀티플레이 권한 검사가 없는 1인 시험용이다.
- 사과 6묶음이 비워지면 0번과 1번 칸에 빵 4개와 7개를 두고 재시작한다. 첫 전송 직후 다음 20틱 이내에 `/setblock 0 80 -1 air destroy`로 공통 구간을 끊었다. `/setblock 0 80 -1 gold_block`으로 복구하고 다시 실행해 양쪽 상자를 연다.
- 계측판 `route-lab`은 **폐기할 별도 월드**에서만 쓴다. 원점 근처에 서서 `/scriptevent routebox:lab start`를 한 번 실행한다. (-6,79,-5)부터 (6,80,3)까지 빈 영역에 플랫폼과 상자 세 개를 만들고 카메라를 이동한다. 채팅의 `RB` JSON을 수집한다. `occupied`와 `same`은 점유 칸을 직접 덮어쓰는 대조군이다. 이후 `start` 대신 `cut`, `loop`, `occupied`를 각각 보내 재측정했다. 반복 명령은 세 상자를 비우고 경로를 초기화한다. `/scriptevent routebox:lab clear`는 카메라만 해제한다.

## kilnbox

[한국어](../../docs/server-ui/inventory-menus.mdx#separate-work-and-heat-in-an-entity-kiln) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/server-ui/inventory-menus.mdx#separate-work-and-heat-in-an-entity-kiln) · [Processor](kilnbox/step.js) · [Live script](kilnbox/main.js) · [Raw observations](results/kilnbox.json) · [Native](../../native-notes/addon-runtime/kilnbox.md)

```sh
node trials/addon-runtime/kilnbox/build.mjs out-kiln
node trials/addon-runtime/kilnbox/build.mjs out-control --unfiltered
node --test scripts/kilnbox.test.mjs
python trials/addon-runtime/kilnbox/pixels.py  # optional, requires Pillow
```

- Use the guide's Kilnbox.mcaddon in a fresh world with cheats, both packs, Classic UI and no experiments. Do not combine the two variants. Aim at the top of an empty floor with two clear cells above it within six blocks and run `/scriptevent aw:kilnbox place`. A nearby entity can block placement. Use `/scriptevent aw:kilnbox read` for the nearest machine within six blocks. Display slots are zero-based 7 and 8.
- For the recorded controls use the setup array only on disposable Creative flats. It builds a platform at Y=61, moves the player, spawns the machine, grants supplies and changes game mode. In Survival open the window and move items by mouse. Read before and after each change. The snapshots in results are Script API observations recorded from incoming chat. For a live chamber use `/replaceitem entity @e[type=aw:kilnbox,c=1] slot.inventory 2 brick 64` to prepare a full stack. This replaces the target stack.
- Unfiltered control, rows in order. Put dirt into output, clay into input and sticks into fuel. Remove dirt, then take out the clay partway and put it back. Let fuel expire and take the bricks. Set output to 64 bricks and fuel to one stick. Save and rejoin. Change output to 63 bricks. After completion remove the products and work meter. Put four sand in slot 0 and let heat run out. Return the meter, lift it again, put a wooden sword with damage 5 in its place and restore the meter. Add one stick. Open the adjacent vanilla chest for comparison.
- Guide. Let three clay balls and two sticks finish, then manually take the three bricks. Compare the sword again and restore the meter. Add four sand and one stick, then repeat the sword control. Place a second machine from (-2.5,62,-2.5) facing yaw 0, pitch 28. Give that machine four clay balls and three sticks and read both machines separately. Changing active input resets work when the script samples the new type. Removing and replacing it between samples can go unnoticed.
- Measurements used the generated directories directly. The pack archive contains those same files. Item, fuel and property writes are separate. This demonstration has no access controls, loss recovery or offline progress.

## slotmark

[한국어](../../docs/json-ui/renderers/item.mdx#badges-in-creative-search-and-inventory) · [English](../../i18n/en/docusaurus-plugin-content-docs/current/json-ui/renderers/item.mdx#badges-in-creative-search-and-inventory) · [Results](results/slotmark.json) · [Native](../../native-notes/addon-runtime/slotmark.md)

```sh
node trials/addon-runtime/slotmark.mjs hud MarkDemo
node --test scripts/slotmark.test.mjs
```

1. Use a new output directory. Enable only `MarkDemo/Slotmark.mcpack` in a new local Creative world with commands on and experiments off. Windows 1.26.71.1, Classic UI, Korean, mouse and keyboard. No BP. The test installed the expanded RP in each world directly.
2. Run `/give @s diamond_sword`, `/give @s stone 16` and `/give @s diamond_sword 1 35`. Hold a diamond sword and run `/enchant @s sharpness 2`. Open the search tab and search for a diamond sword, stone and an iron sword in the client language. Click a search result and an empty hotbar slot. Check badges with the inventory closed.
3. For the exact layout, run the commands and key selections in [the log](results/slotmark.json) on an empty test world. These overwrite items. Search for `다이아몬드 검` and put the result in slot nine. Switch to Survival, hover the 64 stone in the third inventory cell and press 7. Inspect both the bag and HUD. For the chest control place a small chest with a diamond sword and 27 stone in the first and third cells.
4. Generate `common`, `lab`, `guide` or `hud` separately. The first two show the number prefixed with n. Common patches only the base cell. Lab also patches the crafting cell. Guide removes labels. Hud adds the in-world hotbar. Check the IDs on the exact target pack set. Apply the full pack before world entry. Adding a new HUD file during play and requesting a UI reload did not show badges in the trial.
5. The lab compared the expressions in the log by changing the gold image's view binding in both files and reloading UI. Its final files use integer division. [Original PNGs](../../static/img/design/addon-runtime/slotmark) include a tooltip occlusion and an unsuccessful reload.

## tally

Windows 1.26.71.1 정식 평지, 실험 끔. `node trials/addon-runtime/tally/build.mjs guide OUT`으로 만든 Tally.mcpack에서 `/scriptevent aw:tally sample` 두 번, 이어 read, clear를 실행한다. 이 BP의 시험 키 64개만 쓴다.

대량 시험은 별도 폐기 월드에서만 guide 대신 lab을 쓴다. keys 실행 후 저장하고 클라이언트를 완전히 종료한 뒤 read로 비교한다. 별도 월드의 idle은 초기 검증 후 클라이언트를 종료하고 다시 열어 bigread로 대조했다. BDS는 접속자 없이 pause-when-empty-seconds=0으로 각 모드를 새 월드에서 한 번씩 실행한다. idle은 채운 뒤 유지, tiny는 숫자 갱신, half는 문자열 절반과 숫자 갱신, same은 같은 값 재기록, rewrite는 한 키에 384번 쓴다. save 접두사는 문서의 저장 명령을 병행한 실행이다. savetiny 재시작 후 bigread로 문자열을 확인한다.

[선별 기록](results/tally.json)의 실험 행은 모드, 경과 틱, 단계, 키 수, API 바이트, 부가 값 순이다. verified 뒤의 부가 값은 일치 수, 기대 수, 길이다. demo는 명령과 전후 키 수·바이트다. hold, ready, resumed는 콘솔 응답, warning은 표시 MB다.

## pindrop

Windows 정식 1.26.71.1 평지. `node trials/addon-runtime/pindrop/build.mjs guide OUT`으로 Pindrop.mcpack을 만든다. 실험 기능 없이 플레이어가 탁 트인 곳을 수평으로 보며 `/scriptevent aw:pindrop self`, 끝난 뒤 all을 실행한다. 각 50틱 동안 좌우 5개 위치를 순환한다.

별도 새 월드는 guide 대신 lab으로 만들고 Beta APIs만 켠다. setup으로 오른쪽 X+2에 모의 플레이어를 소환하고 시점을 그대로 두고 self, other, all, other 순서로 실행한다. [기록](results/pindrop.json)의 runs는 대상, 첫·끝 패킷 번호, 시작·끝 초, 송신·수신 수다. capture는 로컬 SpawnParticleEffect의 번호, 초, 방향, X다. demo는 실험을 끈 체험판의 명령별 마지막 100개 중 수신 수와 양 끝 번호다.

## parcelblock

From the repo root run `node trials/addon-runtime/parcel/build.mjs lab ParcelLab` or `node trials/addon-runtime/parcel/build.mjs guide ParcelDemo` using new output folders. Use one BP at a time in disposable flat Creative worlds with grass at Y=-61, cheats on and experiments off. Measured on Windows 1.26.71.1, local solo, Korean Classic UI, mouse and keyboard, server module 2.12.0. No RP is included.

1. Lab only. This **teleports you and clears 7 -60 7 through 19 -57 9**. The power demo overwrites the middle slot. Use empty hands and run `/scriptevent parcel:lab list`. Each following word is a replacement for `list`. Inspect the chat log between runs and wait for the final row of each operation.
2. Run `seal`, click once to break, then run `read`. Repeat with `deny`. Run `wipe` and `read` without clicking.
3. Run `bottom`, `top`, `late`, `swap` and `both` individually. After `both` finishes save, quit, return and run `load` before resetting.
4. Run `depot`, open it and issue `power` then `low` via the test client's direct chat command channel with the UI still open. Close it and open the result of `untitled`. Run `vanilla` and `hopper` separately, waiting over 100 ticks each.
5. Guide only. Install `ParcelDemo/Parcel.mcpack` or enable the expanded BP as tested. Place `parcel:seal`, `parcel:mast` and `parcel:depot` separately with `/setblock 8 -60 8` followed by the ID. Use an empty hand to increment the seal then break it, toggle both parts of the mast twice, or open a plain titled container. No inventory writes, rewards or lab commands in guide mode.

[Measurements](results/parcelblock.json) · [Screens](../../static/img/rendering/parcelblock) · [Native](../../native-notes/addon-runtime/parcelblock.md)

## dialpad

Build one variant per fresh disposable world with `node trials/addon-runtime/dialpad/build.mjs guide OUT`. Use a new directory for each. Guide includes FieldDial.mcaddon. The retail Windows 1.26.71.1 runs used the unpacked pair, checked byte for byte against the 11 entries of that archive for guide. Item format and engine minimum 1.26.70, server 2.12.0, server-ui 2.0.0 declared.

1. In a flat test world with cheats, use `/give @s dial:reader 1`. Select it in slot 5 with apples and bread in 8 and 9. Right-click the air, try Inspect and Reload, then repeat Reload at capacity. Map spends one charge per entry. The state is shared by the player's readers.
2. For `keys`, put another reader in slot 1 and start on it. This lab replaces global HUD mappings. Press 1, 2, 3, then right-click, press Esc and try 3, 2, 1, 4. Compare [screenshots](../../static/img/design/addon-runtime/dialpad) and [events](results/dialpad.json). The number keys probe the same target IDs as the HUD controls. Touch was not tested.
3. For `trace` and guide, teleport with `/tp @s 0.5 -60 0.5 0 0` and apply the terrain commands from the results only in a disposable flat world. Open Map and select East then West. Repeat facing east (yaw −90). In trace, open the main menu with another reader in slot 2 and remove it before selecting Reload. Check the next scan balance.
4. In the trace rows, tick and action precede payload. Inspect, load and scan show slot, charge, reserve and refill amount. Frames show center X/Z, player X/Z, heading and rows of color codes. See [native notes](../../native-notes/addon-runtime/dialpad.md).

## aimline

[Source](aimline/build.mjs) · [tick log](results/aimline.json) · [native notes](../../native-notes/addon-runtime/aimline.md). Windows release 1.26.71.1, local flat single player, no experiments, BP and RP alone. Use Node 22+ at the repository root. The two variants share IDs, so keep them separate.

1. For the seven-shot demo use `node trials/addon-runtime/aimline/build.mjs guide ../AimlineGuide`. Import the generated `Aimline.mcaddon` in a fresh empty Creative flat world, cheats on, Normal difficulty. Face a cardinal direction with a clear lane nine blocks wide seven blocks ahead. Run `/scriptevent aw:aimline start`. Read the action bar and the final tick pairs. Use `/scriptevent aw:aimline clear` to stop early. Stay out of the line of fire.
2. For measurements use `node trials/addon-runtime/aimline/build.mjs lab ../AimlineLab`. Use the BP and RP directories in a **disposable** new Creative flat world. This version changes game rules, blocks, difficulty, camera, location, effects, mode and slots 0 and 5. It fires at the player and removes all Aimline entities in the dimension. Do not bring items or other players. Use the Overworld and enable commands.
3. Send `/scriptevent aw:aimline init`, then replace `init` with `range`, `test`, `tank`, `flow`, `clear` in order. Wait for each chat record (init, done, done, tank, done) before continuing. Stay still. The tank covers the firing range. Resistance V lasts ten minutes. If it expires, start again in a fresh test world.
4. Compare the fixed and relay emitters, then the five player trials. Count projectile **spawn** ticks separately from target acquisition and hits. The gate is switched explicitly at the two slot changes. It does not test an automatic equipment listener. The tank source row at x=0 produces crossflow in +X. Compare displacements at the same tick in air and water. `steer` compensates only for the measured lane.
5. For `pool` run `/fill 0 83 8 8 83 14 water` after the first flow and repeat `flow` after the water settles. Run `clear`, then `/fill -1 82 -3 9 84 15 air` and `/replaceitem entity @s slot.inventory 0 emerald 1`. Run `inventory` for `extraInventory`. Confirm the extra item with `/testfor @s[hasitem={item=emerald,location=slot.inventory}]`. Rebuild with `tank`, wait for depths and use `testshot` for `repeat`. End with `clear`.

## fresh

Windows 1.26.71.1, 안정 서버 모듈 2.12.0. `node trials/addon-runtime/fresh/build.mjs guide OUT`으로 만든 Fresh.mcpack을 새 실험 끔 월드에서 켠다. 네 칸을 비우고 `/scriptevent aw:fresh sample`, 한 개짜리 막대로 소 우클릭, `/scriptevent aw:fresh read`, sample 순으로 진행한다.

랩은 지형과 인벤토리를 변경한다. 폐기할 빈 평지에서만 guide 대신 lab을 쓴다. `/scriptevent aw:fresh init`, 1번 칸 막대로 소 우클릭, drop 실행 후 stored를 기다린다. 게임 완전 종료 후 재접속하고 read를 실행한다. 서쪽 상자의 0 기준 4번 칸을 우클릭하고 2번에 놓은 뒤 다시 read를 실행한다. 별도 새 평지에서 pair 빌드와 Beta APIs로 pair를 실행한다. 두 랩은 같은 팩 ID이므로 함께 설치하지 않는다.

[기록](results/fresh.json)의 probe는 종류, 최대 수량, 일반 쓰기 결과, 블록용 컴포넌트 유무, 값이다. merge는 종류, 두 번째 값, 병합 판정, 잔량과 슬롯 목록이다. bind는 쓰기 전후 일치 여부와 대상 종류다. 슬롯 기록은 칸, 종류, 수량, 초, 대상 키 유무다. guide는 칸, 수량, 초 또는 대상 종류다. 배열의 undefined는 null로 기록했다.

## bag

Windows 정식 1.26.71.1, RP 한 개, 실험 끔, 명령 허용 평지, Windows 클래식 HUD. [생성기](bag/build.mjs)와 [결과](results/bag.json). `node trials/addon-runtime/bag/build.mjs OUT sample -60129542142 create -68719476735`로 새 폴더에 만든다. 두 ID는 시험 월드에 있던 소와 돼지의 EntityUniqueID다. 다른 월드에서는 실제 음수 ID를 십진수로 넘긴다. 나온 resource_packs/bag을 적용한다. 제목 0과 1을 번갈아 전송한다. 아래 준비 명령은 해당 좌표를 바꾸므로 빈 시험 평지에서만 쓴다.

```text
/fill 3 -60 3 5 -60 5 gold_block
/fill 4 -59 4 4 -57 4 redstone_block
/fill 8 -60 3 10 -58 5 diamond_block
/title @s times 0 600 0
/title @s title 0
/title @s title 1
```

sample 대신 actors, inherit, factory, region, regionB, vectors, arrays, index, numbers, strings, cast, floats, split, dynamic, switch를 별도 폴더에서 빌드한다. factory는 제목 clear 후 부제목에 해당 ID 문자열을 넣고 제목 apt를 보낸다. 부제목이 실제로 찍힌 화면만 판독했다. dynamic은 제목 9007199254740993과 2를 비교한다. switch는 제목 0, 1, 2를 순서대로 보낸다. 중간 재로딩에서 이전 값이 보이는 경우가 있어 페이지별 컨트롤 이름을 분리하고 sample을 클라이언트 재시작 후 재검증했다.

기록은 화면별 전사다. A는 금판과 붉은 기둥, B는 다이아몬드 큐브다. region0과 region1은 직접 A, 직접 B, view B, 제목, 중간 키, 상속 순이다. regionB는 변수, 숫자 문자열 배열, JSON 텍스트, 다른 컨트롤, +0, 키 선택 순이다. vectors는 숫자, 변수 원소, 식 원소, # 키 원소, 변수 식 원소, 실수 순이다. null은 목표 그림이 보이지 않은 조건이다. offset은 제목별 네 라벨의 클라이언트 픽셀 좌표다. split은 미리 둘로 나눈 정수를 사용했다. 20자리 자동 분리 시험에서 UI 응답이 끊겨 원인과 결과를 확정하지 않았고 해당 분기를 재현 팩에서 뺐다.
