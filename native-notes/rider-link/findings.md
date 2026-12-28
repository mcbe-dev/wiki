# 탑승자와 탈것 애니메이션: 정적 판독과 실측

사이트 결론은 docs/content/entities.mdx 탑승 절

카트 애드온에서 탑승자를 카트 애니메이션(출렁임, 기울기, 점프)에 맞추는 방법을 찾으려고 좌석 위치 계산을 리버싱하고 게임에서 방법별로 시험했다. 결론부터:

- 좌석 위치는 서버가 계산하는 고정 좌표다. 탈것의 actor yaw로만 돌리고, 본, 로케이터, 애니메이션, pitch, roll은 읽지 않는다. 그래서 탈것 애니메이션으로 루트 본을 움직여도 탑승자는 따라가지 않는다(실측 확인).
- Molang에는 탈것이나 탑승자를 엔티티 참조로 돌려주는 쿼리가 없다. 탑승자 쪽에서 탈것의 `v.` 변수, `q.anim_time`, `q.property`를 `->`로 읽는 길은 없다.
- 실제로 되는 방법은 "탈것 애니메이션을 두 엔티티가 똑같이 계산할 수 있는 값으로만 구동하고, 탑승자 애니메이션이 같은 식을 카트의 좌석 피벗 기준으로 다시 적용"하는 것이다. 공통 시계는 `q.time_stamp`, 카트별 값(주기, 진폭, 각도, 위상, 좌석 위치, 이벤트 카운터)은 엔티티 프로퍼티로 두고 스크립트가 탑승 중인 플레이어에게 복사한다. 최소 재현 팩은 `addons/rider-link-kit/{bp,rp}`에 있다(`.mcworld`는 저장소 미포함).

## 대상과 방법

- 클라이언트: Windows 1.26.71.1 (`Minecraft.Windows.exe`). 주소는 이미지 기준 주소 `0x140000000`의 가상 주소다. RTTI와 심볼이 없어 컴포넌트는 엔트 `[Type = X]` 문자열의 FNV-1a 32 해시로 이름을 붙였다(`re-scripts/hn.py`).
- 실측: 같은 클라이언트(실행 중인 설치본 v26.71), 로컬 월드, BedrockMCP(127.0.0.1:18080)로 명령, 스크린샷, 패킷을 읽었다. 시험 월드는 로컬의 `RL-1`부터 `RL-6`, `RL-KIT`이고 게임 월드 목록에도 같은 이름으로 들어 있다(`.mcworld`는 저장소 미포함).
- 서버 쪽 수치 일부는 클라우드 세션의 BDS 1.26.71.1 측정 결과를 받아 함께 적었다(표에 "BDS"로 표시).

## 1. 좌석 위치 계산 (리버싱)

### 시스템 등록

`0x147fe3590`에서 시스템을 등록한다. `0x147fe513b`의 `cmp byte [r12+1],0`이 0이면 서버 블록으로 간다.

| 시스템 | vtable | 엔티티별 함수 | 하는 일 |
| --- | --- | --- | --- |
| `VehicleServerMolangSeatPositionSystem` | `0x150452a50` | `0x14361e750` -> `0x1435ff370` | `rotate_rider_by` 평가 |
| `VehicleServerSeatPositionSystem` | `0x150452af0` | `0x143624c70` -> `0x1435ff6d0` | 좌석 선택과 오프셋 |
| `VehicleServerPositionPassengerSystem` | `0x150452aa0` | `0x143622f30` -> `0x143621720` | 월드 위치 |
| `VehicleClientPositionPassenger` | | `::setPosition` `0x14361cdb0`, `::setRotationLock` `0x14361d740` | 클라이언트 재적용 |

좌석 계산은 서버만 한다. 클라이언트는 동기화된 좌석 오프셋을 탈것의 렌더 위치와 렌더 yaw로 다시 돌려 놓을 뿐이다.

### 좌석 선택과 오프셋 (`0x1435ff6d0`)

- 탑승자 번호 i는 탈것 `VehicleComponent`(해시 `0x161f61ea`) 승객 목록에서의 순서, N은 승객 수다.
- `RideableComponent`(해시 `0x80aae216`)의 seats(좌석당 0x40바이트)를 돌며 `(min==0 && max==0) || (min <= N && N <= max)`인 좌석을 고르고, i번째 해당 좌석을 쓴다. 없으면 기본 좌석 `0x153aefb98`.
- 오프셋: `x = pos.x * s`, `z = pos.z * s`, `y = pos.y * s + H`. s는 탈것 `ActorDataBoundingBoxComponent`(해시 `0x5acd5a3e`)의 첫 float이다. BDS에서 `minecraft:scale` 2일 때 좌석 오프셋이 2배가 되어 이 값이 크기 배율이라는 해석과 맞는다.
- H는 탑승자 쪽 값이다. `RidingHeightComponent`(`0x332d837e`)가 있으면 그 값, 없으면 `OffsetsComponent`(`0xde21c316`)[0]에 아기가 아닐 때(액터 플래그 비트 11) `AdultRidingHeightOffsetComponent`(`0x2b518eb1`)를 더한다. 같은 식이 `0x141be2700`에도 있다. RidingHeight와 AdultRidingHeightOffset은 하드코딩된 몹 팩토리가 붙인다(예: `0x14401c3b0`이 0.2를 쓴다). JSON으로 바꾸는 키는 없다.
- 이 단계에서는 회전하지 않는다. `0x1452093c0`이 결과를 탑승자의 `ActorDataSeatOffsetComponent`(`0x29c70bd3`)에 쓰고 동기화 표시를 한다.

### 월드 위치 (`0x143621720`, 서버)

- 기준점은 탈것 `StateVectorComponent`의 위치(일반 몹은 발밑). 같은 틱에 위치 변경 요청이 있으면 그 값.
- 회전은 탈것 `ActorRotationComponent`의 y(actor yaw) 하나뿐이다(`0x143622860`). 상수 `0x1502aa350` = -0.0174533.
- `a = yaw * -pi/180`일 때 `x = bx + ox*cos(a) + oz*sin(a)`, `y = by + oy`, `z = bz + oz*cos(a) - ox*sin(a)`. 좌석 +Z는 탈것 앞, +X는 탈것 왼쪽이다.

### 클라이언트 (`0x14361cdb0`)

같은 회전식을 탈것의 `RenderPositionComponent`와 `RenderRotationComponent`.y(보간된 렌더 자세)와 동기화된 좌석 오프셋으로 다시 계산한다. 그래서 화면에서 탑승자는 탈것의 보간 위치와 보간 yaw를 따라가지만, 애니메이션 결과는 어디에도 들어가지 않는다.

### 하드코딩된 예외: 낙타

- 팩토리 `0x1442cf5c0`(액터 종류 `0x138a`, 낙타. `0x11398`에도 등록되는데 낙타 허스크로 보이나 이름 문자열로 확인하지 못함)가 `VehicleRenderingRidingOffsetComponent`(`0xe21dbc36`)를 붙인다.
- `0x1451decb0`이 `root_standing`/`root_sitting`과 `driver_seat`/`back_seat` 본 이름 쌍을 만들고, `0x145137230`이 그 두 본의 Y 차이를 탑승자 `PassengerRenderingRidingOffsetComponent`(`0x33675bf2`)에 넣는다. `0x147d52a60`(case 4)이 그 값을 부분 틱으로 보간해 렌더 Y에 더한다.
- 즉 낙타만 본 자세로 탑승자 렌더 높이를 바꾼다. 본 이름과 엔티티 종류가 코드에 박혀 있어 커스텀 엔티티에는 쓸 수 없다. `0x141bdc480`이 애니메이션 본 자세를 돌려준다는 점과 `0x147d52a60`을 부르는 렌더러는 확인하지 못했다.

## 2. `minecraft:rideable` 키 (스키마 `0x14faf9150`)

| 키 | 타입 | 비고 |
| --- | --- | --- |
| `seat_count` | int | |
| `controlling_seat` | int | |
| `crouching_skip_interact` | bool | |
| `interact_text` | string | |
| `pull_in_entities` | bool | |
| `rider_can_interact` | bool | |
| `on_rider_enter_event`, `on_rider_exit_event` | 이벤트 | |
| `passenger_max_width` | | 타입 미확인 |
| `family_types` | | 타입 미확인 |
| `dismount_mode` | enum | `default`, `on_top_center`, `look_direction` (`0x14fb22f50`) |
| `seats` | 객체 하나 또는 배열 | 분기 `0x14fafa893`, `0x14fafc0cf` |

좌석 항목:

| 키 | 타입, 기본값 | 비고 |
| --- | --- | --- |
| `position` | vec3, (0,0,0) | Molang 아님. BDS에서 문자열을 주면 "Expected [x, y, z]" 오류 |
| `min_rider_count` | int, 0 | |
| `max_rider_count` | int | 기본값 미확인 |
| `rotate_rider_by` | Molang | Molang 표지 `0xdead4915c9c6c0d8`. 서버 틱마다 탈것 문맥과 탑승자 문맥으로 두 번 평가 |
| `lock_rider_rotation` | float, 181 | 181이 "제한 없음" 표지(`0x14fafbc56`) |
| `third_person_camera_radius` | float, 선택 | |
| `camera_relax_distance_smoothing` | float, 선택 | |

파서는 문서에 있는 키만 참조한다. 숨은 키는 찾지 못했다.

## 3. 탑승 관련 Molang (등록 `0x14194a4f0`)

| 쿼리 | 콜백 | 읽는 값 |
| --- | --- | --- |
| `query.ride_body_x_rotation` | `0x14198fe70` | 탈것 pitch 보간 |
| `query.ride_head_x_rotation` | `0x141990050` | 위와 같은 코드 |
| `query.ride_body_y_rotation` | `0x14198ffb0` | 탈것 몸 yaw (vtable +0x68) |
| `query.ride_head_y_rotation` | `0x141990190` | 탈것 yaw 보간. 인수 1개면 말 계열 판정(`0x141bd65f0`, `0x205300`)일 때 두 yaw 차이를 -인수 ~ +인수로 자름 |
| `query.rider_body_x_rotation(i)` 등 4종 | `0x14198ecf0`, `0x14198f0e0`, `0x14198f4e0`, `0x14198f8d0` | 자기 승객 목록의 i번째 탑승자 회전 |
| `query.has_rider` | `0x141990b80` | |
| `query.has_player_rider` | `0x14199ca10` | |
| `query.is_riding` | `0x1419948c0` | 탈것이 있거나 블록에 앉아 있으면 참 |
| `query.is_riding_any_entity_of_type` | `0x14304efb0` | |

- 탈것이나 탑승자를 엔티티 참조로 돌려주는 쿼리는 없다. 바이너리의 `query.`/`context.` 문자열 348개 가운데 엔티티 참조는 `context.other`(피해 문맥에서만 채워짐, `0x147d91390`)와 `context.owning_entity`뿐이다. `get_ride`, `get_riders`, `get_nearby_entities` 같은 이름은 없다. `getRiders`, `getRider`는 스크립트 API 문자열이다.
- 승객 수, 같은 탈것 여부는 필터(`is_vehicle_family`, `in_same_vehicle`)로만 있고 Molang에는 없다.
- 따라서 탑승자 Molang이 읽을 수 있는 탈것 정보는 회전 4종(`ride_*`)과 탈것 종류(`is_riding_any_entity_of_type`)뿐이다.

## 4. 탑승자 몸 회전

- 클라이언트 `0x14361d740`: 동기화된 잠금 표시가 꺼져 있으면 탑승자 몸 yaw를 머리 yaw로 맞추고 제한을 181로 둔다. 켜져 있으면 몸 yaw = 탈것 렌더 yaw + 동기화된 회전값(탑승자 문맥으로 평가한 `rotate_rider_by`), 제한은 `lock_rider_rotation`.
- 서버 `0x143621720`: 잠금이면 중심 = 탈것 yaw + 탈것 문맥으로 평가한 `rotate_rider_by`. 플레이어가 아닌 탑승자는 제한 0으로 완전히 고정된다.
- 동기화 슬롯: `0x1C8` 잠금 표시, `0x1D0` 잠금 각도, `0x1D8` 회전 있음, `0x1E0` 회전 각도(탑승자 문맥 값), `0x430`/`0x438` 카메라 값. 프로토콜의 SeatLockPassengerRotation 등과 순서로만 맞춘 이름이다.
- 플레이어 렌더러가 탈것 회전을 탑승자 모델에 거는 경로는 찾지 못했다.

## 5. 실측 판정표 (1.26.71, 로컬 월드)

| 방법 | 판정 | 조건과 관찰 | 근거 |
| --- | --- | --- | --- |
| 탈것 애니메이션만으로 탑승자 이동 | 불가 | `rl:kart_c`: 루트 본 pitch 25도 고정에서 탑승자는 똑바로 선 채 그대로 | `shots/01` 첫 칸 |
| (a) 탑승자 애니메이션을 `is_riding_any_entity_of_type`로 켜고 자기 시계(`q.life_time`)로 구동 | 동작하나 어긋남 | 카트와 위상이 맞지 않음. 카트마다 시작 시각이 달라 맞출 수 없음 | `shots/05` |
| (b) 공통 시계 `q.time_stamp` + 카트 프로퍼티를 스크립트로 탑승자에게 복사 | 가능 | pitch, roll, 출렁임, 좌석 피벗 보정까지 일치. 더미(비로컬 엔티티)와 로컬 플레이어 3인칭 모두 확인 | `shots/01` 3, 4칸, `02`, `04`, `11`, `13` |
| (b) 이벤트(점프)를 int 프로퍼티 카운터로 전달 | 가능 | 카트와 탑승자 SetActorData가 같은 틱 또는 1틱(50ms) 뒤 도착. 스크립트가 카트와 탑승자에 같은 호출에서 쓰면 같은 틱 | 패킷 #283722 이후, `shots/12` |
| `->`로 탈것 값 읽기 | 불가 | 참조를 주는 쿼리가 없음(3절) | 리버싱 |
| (c) `rotate_rider_by` Molang (`q.life_time * 90`, lock 20) | 몸 yaw만 매 틱 바뀜 | 위치는 그대로. 탑승자 몸이 계속 돈다 | `shots/06` |
| (c) `rotate_rider_by` 평가 문맥 | 탑승자 문맥 | `q.has_rider ? 90 : 0`을 준 카트에서 더미가 0도(탑승자는 탑승자가 없음). 상수 90은 90도 | `shots/07` 2, 3칸 |
| (c) BDS 서버 회전값 | 영향 없음 | `rotate_rider_by`, `lock_rider_rotation`이 `getRotation()`을 바꾸지 않음 (BDS) | 클라우드 측정 |
| (d) 컴포넌트 그룹으로 좌석 교체 | 가능, 순간 이동 | 1초마다 y 0.2와 1.2를 오가며 보간 없이 바뀜. BDS에서 3틱 안에 반영 | `shots/08` |
| (d) `seats[].position`에 Molang | 불가 | "Expected [x, y, z]" (BDS) | 클라우드 측정 |
| (e) 탑승자를 숨기고 카트 지오메트리에 운전자 그리기 | 가능 | 플레이어/더미 렌더 컨트롤러 조건 `!q.is_riding_any_entity_of_type('rl:kart_h')`로 숨김. 카트 쪽에는 플레이어 스킨을 쓸 방법이 없어 고정 모양만 가능 | `shots/09` 오른쪽 |
| 1인칭 | 카메라는 안 따라감 | pitch 0, 25, -25에서 시야 수평선이 그대로. 루트 본 애니메이션이 1인칭 손 위치를 바꾸므로 키트는 1인칭에서 끈다 | `shots/10` |
| 다른 플레이어 시점 | 미시험 | 클라이언트 하나뿐. 비로컬 엔티티(더미)는 같은 방식으로 맞았고 프로퍼티는 모든 클라이언트에 동기화되므로 같게 동작할 것으로 예상 | |

그 밖의 관찰:

- 스크립트 `location` 기준 탑승자 높이: 더미(커스텀, 크기 1.8)는 좌석 y 그대로, 플레이어는 좌석 y보다 0.4 낮다(kart_b 0.8 -> 0.4, kart_a 0.35 -> -0.05). BDS에서는 좀비, 스켈레톤이 0.5 낮았다.
- `input_ground_controlled` 카트는 조종하는 플레이어의 시선 yaw로 바로 돈다(탑승자 회전 103.9 = 카트 103.9).
- `q.time_stamp`는 `doDaylightCycle` false에서도 계속 증가했다(애니메이션이 멈추지 않음).
- 엔티티 프로퍼티 float의 `default`와 `range`는 소수점이 있는 숫자로 써야 한다. `0`, `1`처럼 쓰면 "'default' value does not match the specified type 'float'"로 프로퍼티 전체가 빠진다.
- 플레이어에 커스텀 프로퍼티를 다는 것(`player.json` 덮어쓰기의 `description.properties`)은 된다.
- 뼈대 애니메이션 회전과 위치 부호(실측): 탑승자 루트 본에 카트 루트 본과 같은 회전 `[pitch, 0, roll]`을 주고, 좌석 벡터 s(좌석 좌표, +X 왼쪽, +Z 앞)를 pitch(X) 다음 roll(Z) 순서로 돌린 차이 d를 위치로 더한다. 이때 roll은 수학 방향과 반대(`-roll`)로 돌리고, 위치는 `[dx, dy, -dz] * 16 / 0.9375`(플레이어 렌더 크기 0.9375 보정)이다. 25도/20도에서 루트 표지가 좌석 표지 위에 있었고(`shots/02`, `03`), 50도/45도에서 순서를 바꾼 경우와의 차이는 이 각도에서 판별하지 못했다. Blockbench Bedrock 형식의 회전 순서(X 먼저, Z 나중)와 같은 가정이다.

## 6. 자동 맞춤 팩 (`addons/rider-link-kit/`)

원본 생성 스크립트(`build.mjs`, 저장소 미포함)가 `addons/rider-link-kit/bp`, `addons/rider-link-kit/rp`와 `RL-KIT.mcworld`(저장소 미포함)를 만든다.

- 카트(`rlk:kart_red`, `rlk:kart_blue`)는 좌석 위치와 애니메이션 값을 각자 다르게 가진다. 애니메이션 값은 프로퍼티 기본값(`rlk:per` 주기, `rlk:amp` 출렁임 픽셀, `rlk:pit` pitch, `rlk:rol` roll, `rlk:off` 위상, `rlk:hop` 점프 카운터)이다. 카트 애니메이션은 `q.time_stamp`와 이 프로퍼티만 쓴다.
- `scripts/main.js`가 매 틱 탑승 중인 플레이어에게 카트 프로퍼티와 좌석 위치(`getSeats()[0].position`)를 복사한다(값이 바뀔 때만 씀). 카트가 생길 때 `rlk:off`를 무작위로 정해 카트마다 타이밍을 다르게 한다. 점프는 카트와 탑승자 카운터를 같은 호출에서 올린다.
- `player.json` 덮어쓰기에 `rlk:*` 프로퍼티를 추가하고, `player.entity.json` 덮어쓰기의 `pre_animation`이 같은 식으로 pitch, roll, 출렁임과 좌석 피벗 보정 위치를 계산해 `root` 본에 건다. 1인칭에서는 끈다.
- 좌석에 `lock_rider_rotation: 120`을 줘서 몸 yaw를 카트 yaw에 묶는다(4절). 그래야 탑승자 루트 본의 축이 카트 축과 같다.
- 새 카트를 추가할 때 탑승자 쪽은 고칠 것이 없다. 카트 JSON에 프로퍼티 기본값과 좌석 위치만 정하면 된다.

한계:

- `player.json`과 `player.entity.json`을 덮어쓰므로 같은 파일을 덮어쓰는 다른 애드온과 함께 쓸 수 없다. 바닐라 1.26.70 파일에 덧붙인 것이라 바닐라가 바뀌면 다시 만들어야 한다.
- 플레이어 지오메트리에 `root` 본이 있어야 한다. 클래식 스킨(`geometry.humanoid.custom`)에서 확인했고 페르소나 스킨은 시험하지 않았다.
- 카트 애니메이션이 프로퍼티와 공통 시계로 표현되지 않는 값(예: 카트만 아는 `v.` 변수, 컨트롤러 상태 시간)을 쓰면 그 값도 프로퍼티로 옮겨야 한다. 프로퍼티 변경은 탑승자에게 0~1틱 늦게 도착할 수 있다.
- `q.time_stamp`는 float라 월드 시간이 매우 커지면 해상도가 떨어진다(약 1,000만 틱부터 1틱 단위). 장시간 서버는 주기적으로 위상을 다시 맞추는 편이 안전하다.
- 몸 yaw가 카트 yaw와 다르면(잠금을 쓰지 않을 때) 보정 축이 틀어진다.

스크립트 없는 대안: 루프 애니메이션만이라면 카트 애니메이션을 `q.time_stamp`와 카트별 상수로 쓰고, 탑승자 애니메이션이 `q.is_riding_any_entity_of_type`로 카트 종류를 골라 같은 상수를 쓰면 스크립트 없이 위상이 맞는다. 카트를 추가할 때마다 플레이어 애니메이션 표를 고쳐야 하고, 이벤트 애니메이션은 전달할 수 없다.

## 7. 확인하지 못한 것

1. `ActorDataBoundingBoxComponent` 첫 float이 크기 배율인지(정적 판독으로는 미확정, BDS의 2배 결과와는 맞음).
2. `OffsetsComponent[0]`의 정체와 플레이어 -0.4의 출처.
3. `max_rider_count` 기본값, `passenger_max_width`와 `family_types` 타입.
4. [후속 판독과 형식별 대조](../addon-runtime/rideyaw.md)에서 기존 등록 경로의 키 존재 표시를 찾았다. `MobPassengerRotationSystem`은 플래그 126에서 두 방향을 복사한다. 머리 yaw 제한 전체와 새 형식의 콜백 실행 여부는 남아 있다.
5. 낙타 본 자세 경로의 렌더러 쪽 소비자.
6. 다른 플레이어 시점, 멀티플레이 서버, 페르소나 스킨.
7. 회전 순서(X 다음 Z)를 큰 각도에서 판별하는 것.

## 파일

- `addons/rider-link-kit/bp`, `addons/rider-link-kit/rp`: 6절의 최소 재현 팩(`kit/RLK_BP`, `kit/RLK_RP`).
- `native-notes/rider-link/re-scripts/`: 판독에 쓴 스크립트(이 문서의 `re-tools/`). 환경 변수로 위치를 받는다. `RE_TOOLS`는 `pe.py`, `env.bat`, `DecompileTargets.java`가 있는 폴더, `RE_INPUTS`는 `mcbe-win-<버전>/Minecraft.Windows.exe`가 있는 폴더, `GHIDRA_PROJECTS`는 Ghidra 프로젝트 폴더다.
- `native-notes/rider-link/shots/`: 판정표의 스크린샷.
- 시험 월드 생성기(`build.mjs`, `rl:*` 엔티티)와 `.mcworld`는 저장소에 넣지 않았다.
