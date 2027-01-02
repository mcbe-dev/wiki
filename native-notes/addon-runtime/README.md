# 애드온용 런타임 분기 대조

- 2026-12-28 Windows 정식판 1.26.71.1의 `Minecraft.Windows.exe`, x86-64, 342,161,224바이트. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. 실측 프로세스가 사용한 설치 패키지의 실행 파일과 정적 판독용 파일의 SHA-256이 일치했다. 이미지 베이스는 `0x140000000`이다. 정적 VA에서 이를 빼면 RVA다.
- REA CLI 6.7.0의 PE 리소스 검사 기록 `ev_c1ff567a56cc636c36fcd8e4fd02ef71faa6ece733642e349b83b4d261128d5d`는 로컬 대상 식별에 한정한다. 명령과 분기는 로컬 파일을 읽기 전용으로 열고 PE 섹션·예외 디렉터리, 직접 호출, RIP 상대 참조와 가상표를 따라가며 Python, NumPy, Capstone 5.0.7로 확인했다.
- 문자열 하나나 해시 하나만으로 동작을 확정하지 않았다. 정의 등록, 실제 콜백과 필드 접근을 이어 보고 [별도 월드의 실측](../../trials/addon-runtime/README.md)과 대조했다. 판독 중 붙인 역할명은 공개 API 외에는 기호 이름을 보증하지 않는다. 메모리 주소, 실행 파일 및 전체 저장본을 다음 빌드에 그대로 대입하지 않는다.

| 주제 | 먼저 확인할 위치 |
| --- | --- |
| [화염 저항 물약 두 병](potion.md) | 조합 재료의 data, 물약 이름과 와일드카드 |
| [조합 도구의 내구도](filetool.md) | 결과 목록의 크기 검사와 제작 이벤트 등록 |
| [피스톤에 의한 파괴](pistontrace.md) | 파괴 원인 속성과 연결 좌표 배열 |
| [횃불 부착면과 전력](torchpower.md) | 소비자 설정과 위치별 전력 조회 |
| [입자 생성 위치와 렌더 식](edges.md) | 초기화 식 등록과 좌표 평가 |
| [클릭 중 상자 설명](hover.md) | 문자열 생략과 칸 숫자, 보임 변화 조건 |
| [인벤토리 토글](retain.md) | 비라디오 토글의 기본값과 현재 상태 |
| [기계 틱과 클릭](switchboard.md) | 사용 요청의 블록 후보 비교와 두 훅의 진입 조건 |
| [양조품 검색](brew.md) | 양조 플래그 쓰기와 스택 검색 인수 |
| [업데이트와 동적 속성](storage.md) | 월드·엔티티의 팩 헤더와 아이템 스크립트 모듈 |
| [용량](capacity.md) | 구형 선언 등록, 현재 단건 쓰기 |
| [블록 저장](locker.md) | 블록의 1,024바이트 비용 계산, 팩 구분, 아이템 속성과 전리품 함수 |
| [블록 상태별 콜백](blocks.md) | 훅의 사전 검사와 실제 대상 합성 |
| [이벤트 취소](events.md) | 신호 내부와 외부의 반복 경계, 종류·상태 필터와 구독 교체 |
| [액션 폼](forms.md) | 행 수, 선택 인덱스, 보이기 조건 |
| [아이템 아이콘](items.md) | 등록 순서와 숫자 상수 변환 |
| [피처 룰](generation.md) | 이름 진단 후 합류, 청크 조회와 장식 작업 선택 |
| [전리품 수량](counts.md) | set_count의 범위 내림과 추첨 순서 |
| [도구 내구도](wear.md) | set_damage 입력과 소모량 계산 |
| [이름과 설명](labels.md) | 수량 지정과 표시 태그 교체 |
| [전리품 조건](gates.md) | 풀·항목·개별 함수의 조건 목록과 확률 비교 |
| [블록 광선](reach.md) | 방향 정규화, 끝점과 별도 정수 인수 |

## sift

[Sift](sift.md) · `entityItemPickup`에서 item, items, cancel 등록 위치와 읽기·쓰기 비교

## solwing

[Solwing](solwing.md) · 양손 스택의 염색과 마법 부여 여부를 분리해 확인했다.

## tideboard

[Tideboard](tideboard.md) · PlayerInteractWithEntityBeforeEvent에 등록된 필드와 외부 취소를 확인했다.

## press

[그릇과 빈 병](press.md)을 돌려주는 모양 있는 조합에서 자동 제작기가 결과별로 저장과 배출을 시도하는 경로를 추적했다.

## quarry

[상자 한 칸의 수량 아홉 개](quarry.md)에서 툴팁 조회와 바이트 자르기 후 타입 재판정을 대조했다.

## glasswork

[바닐라 물약과 철 도끼의 손 모델](glasswork.md)에서 아이템 등록, 효과 읽기, 모델 전환 조건을 확인했다.

## shaftline

[견인과 지면 판정](shaftline.md)에서 이동 뒤 발밑 블록과 지면 플래그가 어긋나는 경우를 확인하고 속도 조회와 대조했다.

## pantry

[자동 제작기 미리보기](pantry.md)의 첫 번째 결과와 경쟁 레시피 선택 경로를 확인했다.

## trilock

[아이템 색 읽기](trilock.md)에서 완전한 흰색의 예외와 부호 있는 정수를 대조했다.

## stepcast

[계단을 가로지르는 발판](stepcast.md)에서 수직 레이의 면 좌표 계산과 계단 방향을 대조했다.

## slipway

[상자 칸 옮기기](slipway.md)에서 토글 초기값, 수량 글자와 입력 패널 등록을 대조했다.

## windspire

[카메라 거리로 모델 고르기](windspire.md)에서 LOD 경계와 같은 값에서 반환하는 순서를 확인했다.

## keyring

[태그로 제작법 열기](keyring.md)에서 아이템 태그와 블록 태그의 구분, 게임 규칙에 따른 해금 경로를 확인했다.

## gradeleaf

[등급별 툴팁](gradeleaf.md)에서 커서 위치를 쓰는 두 렌더러와 같은 이름의 아이템을 구분하는 경로를 대조했다.

## crossgear

[Crossgear와 Tachplate](crossgear.md)에서 주행 입력과 속성 반영 시점, 몰랑의 두 속력 쿼리가 읽는 성분을 구분한다.

## emberclock

[Emberclock](emberclock.md)에서 `flip_book`의 축 선택과 프레임 폭 계산, `#hotbar_with_xp_bar` 조건을 추적했다. `progress_bar`와 `hotbar`를 따로 숨긴 화면을 대조한다.

## bellhop

[Bellhop](bellhop.md)에서 `held_item_scale`의 표현식 입력과 양수가 아닌 값의 대체 배율을 화면의 폭과 대조한다.

## northmark

[Northmark](northmark.md)에서 단축바 색의 세 채널을 두 축의 절대 크기와 표시 상태에 연결한다. 입력한 좌표와 UI에서 실제로 쓰는 숫자의 범위를 구분한다.

## veil

[Veil](veil.md)에서 HUD 좌표를 내림하는 경로와 종이 인형 여백, 채팅 좌표 라벨의 별도 등록을 대조한다.

## flume

[Flume](flume.md)에서 호퍼의 방향별 컨테이너 탐색과 기본 통, 사용자 정의 블록의 처리 차이를 대조한다.

## railglass

[Railglass](railglass.md)에서 수레가 읽는 위치의 갱신과 이동 거리 쿼리를 비교한다.

## signalbox

[Signalbox](signalbox.md) 보관함 상호작용 설정과 창 닫힘 이벤트

## routebadge

[RouteBadge](routebadge.md) 보관함 화면 분기와 같은 번역을 쓰는 다른 키의 구별

## hearthpin

[Hearthpin](hearthpin.md) traces the client bearing test and the dedicated server registration branch. It compares initial visibility with the first received marker and bar crop.

## twin

[Twin](twin.md) follows the action bar factory, conversion of score text and the lifetime of a caption.

## trailbell

[Trailbell](trailbell.md) examines family selection in follow_mob and distinguishes target selection from pathfinding.

## camp-list

[Camp List](camp-list.md) follows custom_toggle responses and tooltips in mixed forms.

## outpost

[Outpost](outpost.md) follows participant names and scores into a shared sidebar row.

## splitstone

[Splitstone](splitstone.md) traces the Silk Touch branch that bypasses the block loot table.

## giltwing

[Giltwing](giltwing.md) distinguishes the chest flag from the open and close events that move the lid.

## spur

[Spur](spur.md) follows the neighboring face test, strong face and power byte of a redstone producer.

## vitrine

[Vitrine](vitrine.md) separates hurt and explosion cancellation fields from the vector of affected block positions.

## finial

[Finial](finial.md) traces the older rotation component name, 90-degree rounding and body display after a turn.

## join-warning

`%multiplayer.packErrors`는 `15084E0E0`에 있다. `147683B10` 안의 `147683F73–147683F8B`에서 포인터 +150이 있고 `142EDC410`이 참일 때 경고를 구성한다. `147683FDC`의 `realms` 분기와 `147684032`의 표준 메시지는 구분된다. `142EDC430–142EDC447`에서 항목 +78/+80의 범위가 비지 않았거나, 두 번째 목록의 `142EDC4D0–142EDC4DE`에서 범위가 비지 않으면 참일 수 있다. 이 지점만으로 문제가 된 팩 이름을 특정할 수 없다. 팩을 빼고 저장한 대조군에서도 경고를 받았으므로 경고 유무만으로 팩의 활성화나 적용 실패를 판정하지 않았다.

## daylight

[자식 입자의 시각 쿼리와 이벤트 형식](daylight.md)

## positions

[입자 위치 쿼리의 엔티티 참조와 축 선택](positions.md)

## walls

[입자 재질과 깊이 검사](walls.md)

## rails

[같은 방향에 본 두 개 지정](rails.md)

## extra

[큰 상자 화면과 실제 크기](extra.md)

## spin

[60방향 블록의 시각 회전과 축별 상태 참조](spin.md)

## registry

[팩 사이의 ScriptEvent 전달과 구독 필터](registry.md)

## aim

[공격 목표 교체와 queue_command의 실행자](aim.md)

## vault

[지정 슬롯의 이동과 교환, 전송 잔량과 상자 저장](vault.md)

## bench

[블록 클릭의 좌표 두 경로와 모의 플레이어의 연속 사용 간격](bench.md)

## levels

[스크립트 모듈 승격 로그와 이벤트 버전 등록](levels.md)

## faces

[블록 면 좌표를 쓰는 공통 함수와 음수 보정](faces.md)

## palette

[블록 상태 목록, 유효값 배열과 퍼뮤테이션 해석](palette.md)

## jobs

[runJob 등록과 clearJob의 두 취소 경로](jobs.md)

## ledger

[오프라인 점수와 동명 가상 참가자 전환](ledger.md)

## blockguard

[상호작용의 첫 입력 표시, 취소값과 열림 신호](blockguard.md)

## armorgauge

[장비 손상량과 어태처블의 내구도 쿼리](armorgauge.md)

## swing

[공격 휘두름의 손 아이템과 출처 필터](swing.md)

## ricofmt

[투사체 고정 피해와 두 가지 범위 판독](ricofmt.md)

## ricochet

[벽 반사에 쓰는 투사체 접촉과 재발사](ricochet.md)

## tint

[점수 쿼리가 허용되는 위치와 동기화 속성](tint.md)

## rideyaw

[장식용 승객의 yaw와 좌석 회전 설정](rideyaw.md)

## pushlab

[피스톤과 엔티티 밀림의 조건](pushlab.md)

## city

[구조물 크기 상한과 월드 저장 키](city.md)

## statepool

[한 블록 피처의 소수 가중치와 방향 선택](statepool.md)

## rockpatch

[월드젠 노이즈 초기값과 고정 격자의 높이 오프셋](rockpatch.md)

## pinlab

[타이틀 문자열과 이미지 좌표 바인딩](pinlab.md)

## alphatest

[부모 이미지의 투명도와 자식 토글의 입력](alphatest.md)

## skystrip

[마우스 추종, 버튼의 호버 전환과 상자 밖 클릭](skystrip.md)

## present

[엔티티 보관함의 실제 크기와 화면에 그린 칸 수](present.md)

## folded

[상자 슬롯의 인덱스와 접기 토글을 같은 칸에서 읽기](folded.md)

## framequery

[두 칸 문과 맞닿은 AABB를 구분하는 두 조회 경로](framequery.md)

## thinfoot

[얇은 발판에서 두 종류의 발밑 조회가 고르는 깊이](thinfoot.md)

## rolecmd

[직업 명령의 열거형 등록과 태그 변경 경로](rolecmd.md)

## allyhit

[아군 피격에서 취소와 피해 0을 구분하는 두 쓰기](allyhit.md)

## weave

[플레이어 행동 정의와 외형 정의를 읽는 두 경로](weave.md)

## boxstore

[아이템의 동적 속성 인수와 통 구조물 저장 경로](boxstore.md)

## journals

[월드 동적 속성 총량이 바뀌는 위치와 분할 저장 대조](journals.md)

## nozzle

[수동 방출기와 자식 이벤트의 등록, 입자 상한](nozzle.md)

## vapour

[트레일 자식의 필수 상한과 두 수명 경로](vapour.md)

## relaydot

[입자와 액터 간 값 전달 및 액터 제거 후 속성 읽기](relaydot.md)

## arcgate

[점 방출기의 세 축 배치와 입자 이동 식](arcgate.md)

## ochre

[평원 대체의 등록·형식 판독과 클라이언트 이름 대조](ochre.md)

## glance

[고개 동작에 반복 지연과 대기 상태를 썼을 때의 차이](glance.md)

## clockface

[세션 시각과 액터 생존 시간, 동기화한 단계 비교](clockface.md)

## picktwo

[Chest-UI의 27칸 생략과 폼 취소, 아이콘 식 진단](picktwo.md)

## fluid-lanes

[옆과 위의 원천, 수로의 낙차와 낙하 뒤 수위](fluid-lanes.md)

## holdtag

[HUD에 표시되는 눌림과 플레이어 입력, 태그 유지](holdtag.md)

## arm-pose

[아이템별 휘두름 길이와 플레이어 공격의 진행도](arm-pose.md)

## timber

[원목을 바꿀 때 블록 상태를 전달하는 경로](timber.md)

## heart-desk

[하트 토큰 지급의 칸 검사와 현재 체력의 범위](heart-desk.md)

## sightmark

[시계판의 청크 경계와 카메라 상자, 벽 뒤의 표식](sightmark.md)

## foothold

[이동 전에 충돌을 검사하는 대상과 발판 판정](foothold.md)

## menu-icons

[고정된 이름과 바인딩된 아이템 렌더러의 적용 시점](menu-icons.md)

## graphics-switch

[그래픽 설정과 실제 적용 모드의 경계](graphics-switch.md)

## sightline

[승객을 정렬하는 회전값과 머리 본의 목표 각도](sightline.md)

## disc-label

[음반의 아이템 ID, 그림 키와 공통 이름](disc-label.md)

## facets

[엔티티 메시의 법선과 삼각형](facets.md)

## trident-jab

[삼지창의 공격 출처와 창 태그](trident-jab.md)

## pack-toggle

[매니페스트 토글을 찾는 이름과 적용 범위](pack-toggle.md)

## stride-hold

[보행 클립의 시간을 그대로 돌려줄 때](stride-hold.md)

## hand-lens

[손에 든 아이템의 ID, 태그와 컴포넌트](hand-lens.md)

## chime

[상호작용에서 직접 만든 소리 연결하기](chime.md)

## night-ferry

[대화가 잠근 입력만 돌려주기](night-ferry.md)

## seat-choice

[메뉴 없이 누른 좌석 고르기](seat-choice.md)

## roe

[물속과 수면에 알 놓기](roe.md)

## switchyard

[맞은 뒤 반격 목표를 다시 고르는 조건](switchyard.md)

## vane

[움직이는 로케이터에서 입자 반복 방출하기](vane.md)

## loft-box

[높은 좌석의 보관함 유지하기](loft-box.md)

## trail-note

[PC에서 기본 인벤토리 위에 실제 폼 열기](trail-note.md)

## pact

[목표가 있는지와 누구를 노리는지 구별하기](pact.md)

## rover-steer

[시선을 돌려도 직진하는 차량](rover-steer.md)

## band-finch

[커스텀 몹의 목띠만 염색하기](band-finch.md)

## fender

[고체 승객과 본체의 미끄러짐](fender.md)

## post

[플레이어가 통과하지 못하는 검문소](post.md)

## sight

[90칸 떨어진 플레이어를 찾아 추격하기](sight.md)

## sun-kiln

[열린 엔티티 상자에 실시간 진행 막대 넣기](sun-kiln.md)

## retaliation

[피격 몹이 실제로 반격하는 상대](retaliation.md)

## lumen

[Vibrant Visuals와 Fancy에서 빛나는 결정 파티클](lumen.md)

## lasso

[수평 벡터에서 끌어당기는 힘까지](lasso.md)

## waypoint

[F1로 HUD를 숨길 때 제목과 13개 요소가 갈리는 지점](waypoint.md)

## reel

[플립북은 어느 변종에 기록되는가](reel.md)

## quiver

[포탑의 탄종 선택과 실제 화살 차감](quiver.md)

## parcel

[개인 인벤토리의 빠른 이동 입력과 빈 커서](parcel.md)

## pace

[로컬 입력 두 축을 월드의 수평 힘으로 바꾸기](pace.md)

## sidecars

[월드를 다시 열 때 더미 승객 복구](sidecars.md)

## harbor-light

[저장값과 사이드바, 보스 표시를 분리하기](harbor-light.md)

## hop

[점프 버튼을 두 번 누르는 동안의 입력과 속도](hop.md)

## waycar

[좌표 폼으로 차량과 승객 함께 옮기기](waycar.md)

## riser

[물에 잠긴 계단과 막힌 면](riser.md)

## twin-signals

[모달 폼을 두 열에 배치하고 다른 폼의 응답 길이 지키기](twin-signals.md)

## clamp

[고정 블록 위아래와 피스톤의 왕복](clamp.md)

## cirrus

[부모 입자의 이벤트 위치와 자식의 시간](cirrus.md)

## first-ink

[모달 폼을 열고 클릭하기 전에 문자 받기](first-ink.md)

## twins

[내용물을 건드리지 않고 큰 상자의 짝 추정하기](twins.md)

## tread

[차체 기준으로 전진과 후진 구별하기](tread.md)

## pennant

[입자 표식이 보이는 면과 방위각, 뼈의 Z축 회전](pennant.md)

## fuse

[발사체의 수명과 저장 제외를 나눠 읽기](fuse.md)

## brass-gauge

[상자 슬롯의 내구도 값과 막대 표시 조건](brass-gauge.md)

## shutter

[탄이 방패를 지나갈 때 검사하는 값](shutter.md)

## skein

[입자 좌표를 다시 쓰는 시점과 수명에서 복원한 번호](skein.md)

## passlight

[태그를 읽는 시점과 투사체로 입힌 피해](passlight.md)

## quayside

[빈 목록의 높이와 스크롤 막대 계산](quayside.md)

## linen

[입력 행 하나의 배경과 컨트롤 판독](linen.md)

## braid

[엔티티에서 선택한 부호와 입자의 초기 방향](braid.md)

## ohmprint

[레드스톤 가루의 상태값, 색, 텍스처 번호](ohmprint.md)

## sill

[가속 레일의 제동과 커스텀 수레 높이](sill.md)

## folio

[포켓 UI 프로필과 클래식 인벤토리의 첫 화면](folio.md)

## leafmask

[머리 장식의 잔디 무늬와 면별 UV](leafmask.md)

## loupe

[아이콘 너비와 슬롯 클릭 경계](loupe.md)

## spool

[움직이는 팔의 회전과 입자 쿼리의 평가 위치](spool.md)

## caddy

[엔티티 보관함의 열기, 호퍼와 사망 처리](caddy.md)

## aftermark

[투사체 이벤트를 보낸 개체와 예약 명령의 위치](aftermark.md)

## brass

[태그 조건과 입자·방출기의 만료 판독](brass.md)

## widthline

[투사체의 외형, 충돌 상자와 표적의 판정 여유](widthline.md)

## carrack

[Chest minecart display block, scale and persistent slots](carrack.md)

## chimebell

[Entity timer schemas, reinitialization and expiry](chimebell.md)

## dosemark

[Impact damage, legacy conversion and speed at contact](dosemark.md)

## handbell

[Finishing a motion under repeated input](handbell.md)

## potpath

[Target names and goal offsets for move_to_block](potpath.md)

## gleam

[Spell data, active colour and particle material comparison](gleam.md)

## reed

[Inventory number keys, hovered slots and blocking panels](reed.md)

## quietmark

[Repeated contacts, legacy damage and first allowed hits](quietmark.md)

## jamb

[Door pair reads, single-half writes and horizontal ray bounds](jamb.md)

## tabor

[Summon choices, cast signals and teleport timing](tabor.md)

## cadence

[Timer queues, interval rearming and after callbacks](cadence.md)

## windrose

[Equipment slots and first-person offhand poses](windrose.md)

## plumb

[Structure rotation, offsets and placement coordinates](plumb.md)

## morsel

[Food consumption, completion and item stack snapshots](morsel.md)

## oriel

[Literal bone names and nested block visibility](oriel.md)

## azimuth

[Camera replay and key validation](azimuth.md)

## joint

[Block connection policy and the current four directions](joint.md)

## fortitude

[피격 전 이벤트의 피해 수치와 취소 플래그](fortitude.md)

## plectrum

[핫바 선택 이벤트와 효과음 출력](plectrum.md)

## sconce

[좌표의 빛과 발광 설정](sconce.md)

## roost

[고정 좌석의 기본 창과 별도 화물 메뉴](roost.md) · [재현](../../trials/addon-runtime/roost/README.md)

탑승물 컨테이너 열림과 닫힘 이벤트의 등록 경로, `ActionFormData.show`에서 폼의 버튼과 그림을 구성하는 경로, `Container.moveItem` 등록을 확인했다. 창 번호별 첫 회신과 폼 응답은 구분한다. 거리 후보에서 창을 닫는 호출까지는 확인하지 못했다.

## elbow

[Structure rotation and six custom pipe flags](elbow.md)

## wickline

[우클릭과 레드스톤으로 원격 등불 제어](wickline.md)

## shift

[작업 시계와 청크 로드 상태 구분](shift.md)

## routebox

[파이프 분배와 상자 슬롯 이동의 반환 형식](routebox.md)

## kilnbox

[엔티티 화로의 진행도와 잔열](kilnbox.md)

## slotmark

[크리에이티브 검색과 가방의 아이템 표식](slotmark.md)

## tally

[월드 속성 개수와 저장 경고 구분하기](tally.md)

## pindrop

[한 플레이어에게만 파티클 보내기](pindrop.md)

## parcelblock

[블록 저장값과 파괴 알림, 보관함, 다중 블록](parcelblock.md)

## dialpad

[HUD 버튼, 도구 메뉴와 지형 지도](dialpad.md)

## aimline

[표적 선택과 발사 순서, 물속 투사체](aimline.md)

## fresh

[커스텀 묶음의 숫자와 단일 도구의 대상 저장](fresh.md)

## bag

[큰 정수와 좌표 배열을 읽는 HUD](bag.md)
