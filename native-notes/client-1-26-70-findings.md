# Windows 1.26.70.3 클라이언트 분석과 실측 조건

짝이 되는 사이트 페이지는 절마다 적었다. 코드 절의 분석 대상은 Windows 1.26.70.3 `Minecraft.Windows.exe`(이미지 베이스 `0x140000000`)이고 주소는 이 판의 VA다. 판 번호가 바뀌면 주소도 바뀐다. 실측 절은 사이트 페이지에 실은 결론의 환경, 팩 구성, 관찰값이다. JSON UI 엔진 분석은 `native-binary/json-ui-1.26.70.3/`에 있다.

## 엔티티 컴포넌트 엔진 기본값

짝: `docs/content/entities.mdx` "인게임 문서와 MS Learn 레퍼런스의 기본값 차이".

기본값이 정해지는 경로는 셋이다.

- 스키마 등록 함수: `SharedTypes` 정의를 쓰는 goal이다. 필드를 등록할 때 `definition::DEFAULT_*` 상수를 기본값 인자로 넘긴다(등록 도우미 `0x14452dae0`, `0x14453b480` 등). drop_item_for, explore_outskirts, fire_at_target, offer_flower, play, ranged_attack이 이 경로다.
- 공용 goal 파서: `0x149af1310`이 공용 정의 생성자 `0x1444f8c40`을 부른 뒤 파서 `0x1444f9730`을 부른다. 파서는 모든 goal 키를 한 함수에서 차례로 읽고, 키마다 없을 때 쓸 값을 인자로 넘긴다. 인자가 기존 멤버 값이면 생성자 값이 남는다. float_wander, follow_mob, follow_owner, move_to_village, stroll_towards_village, pickup_items, share_items, random_look_around, random_look_around_and_sit, roll이 이 경로다.
- 일반 컴포넌트 스키마: 필드 설명자에 멤버 오프셋과 기본값을 함께 적는다. boostable, looked_at이 이 경로다.

| 컴포넌트 | 필드 | 엔진 기본값 | 근거 |
| --- | --- | --- | --- |
| `behavior.drop_item_for` | `cooldown` | 0.25 | `DEFAULT_TOTAL_COOLDOWN_SECONDS` (`0x14f4b2740`) |
| `behavior.explore_outskirts` | `min_dist_from_target` | 2.25 | `DEFAULT_MINIMUM_DISTANCE_FROM_TARGET` (`0x14f4ca9e0`) |
| `behavior.fire_at_target` | `attack_range` | 2 ~ 16 | 등록할 때 (2.0, 16.0)을 함께 넘김 (`0x14f4d7020`). 키가 없을 때 쓰는 값이라는 것은 추정 |
| `behavior.float_wander` | `surface_xz_dist`, `surface_y_dist` | 8, 8 | 공용 파서 기본값, 생성자도 8, 8 |
| `behavior.float_wander` | `use_home_position_restriction` | true | 공용 파서, 멤버 `+0x798` |
| `behavior.follow_mob` | `use_home_position_restriction` | false | 공용 파서, 멤버 `+0x88`. 키 순서로 짝지은 추정 |
| `behavior.follow_owner` | `ignore_vibration` | true | 공용 파서 |
| `behavior.follow_owner` | `post_teleport_distance` | -1 | 공용 파서. goal이 -1을 어떻게 바꾸는지는 따라가지 않았다 |
| `behavior.offer_flower` | `chance_to_start` | 0.000125 | `DEFAULT_CHANCE_TO_START` (`0x14453d1f0`) |
| `behavior.play` | `chance_to_start` | 0.0025 | `DEFAULT_CHANCE_TO_START` (`0x14f5577f0`) |
| `behavior.pickup_items`, `behavior.share_items` | `max_dist` | 1.0 | 공용 파서, 멤버 `+0x3c` |
| `behavior.random_look_around`, `behavior.random_look_around_and_sit` | `min_look_time`, `max_look_time` | 20, 40 | 공용 파서, 멤버 `+0x1a8`, `+0x1ac`. `look_time`(없으면 2, 4)도 같은 두 멤버에 먼저 쓰인다 |
| `behavior.random_look_around`, `behavior.random_look_around_and_sit` | `min_angle_of_view_horizontal`, `max_angle_of_view_horizontal` | -180, 180 | 공용 파서, 멤버 `+0x1b4`, `+0x1b8` |
| `behavior.roll` | `probability` | 0.02 | 공용 파서 |
| `boostable` | `speed_multiplier` | 1.35 | 필드 설명자. 같은 곳에서 `duration`은 3.0 (`0x14417dd80`) |

- `follow_owner`의 `post_teleport_distance`에 키가 없으면 1을 넣는 업그레이드 함수 `0x1440ccac0`도 있다. 언제 불리는지는 확인하지 않았다.
- `move_to_village`, `stroll_towards_village`: 공용 파서에 같은 이름 키가 여럿이라 어느 멤버를 읽는지 짝짓지 못했다. `cooldown_time`은 세 곳 모두 0.0, `goal_radius`는 한 곳뿐이고 0.5, `start_chance`는 한 곳이 0.1(`random_sitting` 묶음), 다른 한 곳이 생성자 값 1.0(`goal_radius`와 같은 묶음)이다. 두 goal의 JSON 스키마 `0x14f60fa20`, `0x14f615ba0`은 기본값을 넘기지 않는다.
- `ranged_attack`의 `attack_interval`: 스키마 `0x14f56def0`이 기본값 인자 없이 등록한다. 기본값을 넣는 생성자는 찾지 못했다.
- `looked_at`의 `set_target`: 스키마 `0x14505e1e0`이 전용 파서 `0x145063d80`으로 읽고 정의 `+0x140`에 쓴다(`never` 0, `once_and_stop_scanning` 1). 옛 불리언 값을 바꾸는 업그레이드 함수는 `0x1440ccc70`이다. 키가 없을 때 남는 생성자 값은 찾지 못했다.

## minecraft:trail의 26.70 스키마

짝: `docs/content/entities.mdx`의 `minecraft:trail` 행.

- 스키마 등록 함수는 `0x14b562690`이다. `TrailComponentDefinition`(타입 해시 `0x493528b7`)의 26.70 멤버를 `placement_filter`, `block_type`, `offset`, `placement_conditions`, `shape`, `extent`, `placement_checks`, `place_only_on_block_position_change` 순서로 등록한다.
- `placement_conditions` 항목 타입은 `SharedTypes::v1_26_70::TrailComponentDefinition::PlacementCondition`(`0xed20bfc3`)이고 멤버는 `y_offset`(`0x4b95f515`)과 `block_types`(`0xccf7ed9d`) 둘이다.
- 열거형은 `TrailShape`(`corners`, `square`, `circle`)와 `TrailPlacementChecks`(`none`, `block`, `standard`)다.

## 엔더 드래곤 타입과 원거리 렌더

짝: `docs/content/entities.mdx` "ender dragon 런타임 ID".

엔더 드래곤의 ActorType 값은 `0xb35`다. 이 상수를 직접 비교하거나 넘기는 곳을 모두 찾아 함수의 역할을 읽었고, 시야 절두체, 거리 컬링, 렌더 거리를 다루는 함수는 없었다. 드래곤의 C++ 클래스가 가상 함수를 재정의해서 생기는 차이는 확인하지 않았다.

| 함수 | 역할 |
| --- | --- |
| `0x141324a30` | Realms Story 이벤트 보고 |
| `0x14307bae0`, `0x145f52510` | 죽을 때 몸을 눕히는 회전을 드래곤과 위더만 건너뜀 |
| `0x143fed890` | 피해 출처가 드래곤이면 무적으로 판정 |
| `0x14404a380`, `0x144060b80` | 오래된 엔티티 정의를 올릴 때 드래곤과 위더에 `minecraft:boss` 등을 추가 |
| `0x143067560` | 드래곤 렌더러에 `entity_beam` 렌더 파트를 붙임 |
| `0x14868a5a0` 외 7개 | 드래곤 전용 goal의 타입 검사 |
| `0x148025d90` 외 3개, `0x149cf0070` | 드래곤 타입 액터 조회 |
| `0x143733800`, `0x144275830` | 액터 타입 등록표 |
| `0x145c88890` | 음악 선택(추정) |

실측(2026-12-10)은 같은 12 px 상자 지오메트리, scale 6, 중력과 AI 없음인 두 엔티티를 나란히 두고 20블록씩 멀어지며 보았다.

## server-wakeup-frequency 기본값 (프리뷰 Windows BDS 1.26.70.26)

짝: `docs/server/server-software.mdx`의 `server-wakeup-frequency`. 이 절의 주소는 `bedrock_server.exe`의 VA다.

- 문자열 `0x14dcfca81`을 읽는 곳은 `server.properties` 파서 `0x1407f8880` 하나다. 값을 정수로 바꿔 설정 구조체 `+0x100`에 쓴다. `server-performance-warning-threshold-ms`는 `+0x104`다.
- 설정 구조체 생성자 `0x1407c9d40`이 `+0xf8`부터 16바이트를 상수 `0x14d9361d0`(정수 `32, 30, 200, 125`)으로 채운다. 키가 없으면 파서가 이 필드를 건드리지 않는다.

## 커스텀 블록 위 자연 스폰 (2026-12-10)

짝: `docs/content/entities.mdx` 스폰 절의 "커스텀 블록 위 스폰".

평지 오버월드, 정오, 낮 주기 끔, 난이도 보통에서 플레이어 둘레 y -61에 97블록 길이의 띠를 깔았다. 스폰된 몹은 2틱 뒤에 지우고 발밑 블록별로 세었다. 약 5분 동안의 수다.

| 블록 | 띠 폭 | animal 규칙 몹 | `brightness_filter` 없는 monster 규칙 몹 |
| --- | --- | --- | --- |
| 잔디 | 32 | 16 | 16 |
| `geometry.full_block`과 `material_instances`, render method 기본값 | 16 | 7 | 해당 없음 |
| 같은 구성에 `render_method: opaque` | 16 | 5 | 해당 없음 |
| 컴포넌트 없음 | 16 | 0 | 해당 없음 |
| `render_method: alpha_test` | 16 | 0 | 해당 없음 |

animal 규칙은 `spawns_on_surface`와 다섯 블록을 모두 적은 `spawns_on_block_filter`를 썼다. monster 규칙은 잔디만 걸렀다.

## 상자 칸과 폼 슬라이더 입력 (2026-12-10)

짝: `docs/json-ui/input-buttons-toggles.mdx`의 마커 칸, `focus_enabled: false`, Q만 막기, 폼 슬라이더 손잡이 항목.

- 입력은 실제 마우스와 키보드다. 약 100 ms보다 짧은 클릭은 상자 클릭으로 처리되지 않아 누름마다 150 ms를 유지했다.
- 작은 상자 grid의 칸 버튼에 `focus_enabled: false`를, 큰 상자 grid의 칸 버튼에 drop 매핑 두 항목을 뺀 `button_mappings`를 주었다. 행동 팩은 `minecraft:item` 엔티티 스폰을 모두 채팅으로 알렸다.
- drop 매핑을 뺀 칸: Q를 두 번 눌러도 10개 그대로였고 아이템 엔티티가 없었다. 같은 화면의 바닐라 칸은 Q 한 번에 16개에서 15개가 됐다.
- 슬라이더는 0에서 100까지 하나뿐인 `ModalFormData`다. 40x40 손잡이의 위쪽 가장자리를 끌어 80에서 45로, 왼쪽 위 모서리를 끌어 45에서 76으로, 가운데를 끌어 50에서 80으로 움직였다.

## damage_sensor의 deals_damage 형식 (BDS 1.26.70.3 Linux, 2026-12-10)

짝: `docs/content/entities.mdx` "damage_sensor".

format 1.21.40, 1.21.50, 1.26.30, 1.26.70 엔티티에 값을 하나씩 주고 `applyDamage(5)`를 entityAttack과 fall로 한 번씩 불렀다. 시작 체력은 20이다.

| 값 | 로그 | `applyDamage` | 체력 |
| --- | --- | --- | --- |
| `false`, `true` | `unknown child schema option type. Allowed types: 'string'` | 피해를 받음 | 15 |
| `"no"`, 배열이 아닌 객체 안의 `"no"` | 없음 | false | 20 |
| `"no_but_side_effects_apply"` | 없음 | true, `entityHurt` 없음 | 20 |

## 어태처블을 그리는 장비 칸과 지도 렌더러

짝: `docs/rendering/attachables-and-items.mdx` "몸에 보이는 장비 늘리기", "장비 칸의 지도". 게임 확인은 `docs/design/content-rendering-claims.mdx` 24절에 있다.

| 주소 | 내용 |
| --- | --- |
| `0x142fbf730` | 액터 렌더 갱신. 호출하는 곳은 `0x145ed1f90` 하나다. `0x142fc22e0`을 정확히 7번 부른다. 갑옷 컨테이너(`0x1433a7c60`)의 0부터 4까지, 이어서 손 컨테이너(`0x1433a7b80`)의 주손과 보조손이다 |
| `0x142fc22e0` | 칸 하나의 갱신. 칸 번호가 6보다 크면 바로 돌아간다. `enable_attachables`와 갑옷 숨김 플래그를 확인한다 |
| `0x142fc2a50` | 칸의 어태처블 설정 |
| 액터별 칸 벡터 | 크기 `0x230`, 칸 하나가 `0x50`이므로 7칸이다 |
| `0x1503cef40` | `c.item_slot` 값 표. 0 `head`, 1 `torso`, 2와 3은 빈 문자열(다리, 발), 4 `body`, 5 `main_hand`, 6 `off_hand` |
| `0x145ee3e80` | 지도 그림 렌더러. 호출하는 함수는 `0x145caccb0`과 `0x145ee0b00` 둘뿐이다 |
| `0x145caccb0` | 1인칭 손의 지도. 지도 렌더러를 세 곳에서 부른다. 호출하는 곳은 1인칭 손 렌더러 `0x145cb4260`의 두 곳이다 |
| `0x145cb4260` | 1인칭 손 렌더러. `variable.is_first_person`, `variable.player_arm_height` 같은 1인칭 변수를 쓴다. `0x140e68bc0`에서 한 번 불린다 |
| `0x140e68bc0` | 게임 화면(`in_game_play_screen`)의 그리기에서 손을 그리는 단계. 앞의 가상 호출 검사를 통과할 때만 손 렌더러를 부른다 |
| `0x145ee0b00` | 블록에 놓인 아이템이 지도일 때 그리는 함수. 아이템의 `map_uuid`를 읽는다. 호출하는 곳은 `0x145edecd0` 하나다 |
| `0x145edecd0` | 블록에 놓인 아이템 하나를 그리는 공용 함수. 마지막 인자가 0이고 아이템이 지도일 때만 `0x145ee0b00`으로 간다 |
| `0x145ee9860` | 액자 렌더러(가상 함수 표 `0x1504fb9d0`의 2번). `0x145edecd0`을 마지막 인자 0으로 부른다 |
| `0x145f105c0` | 선반 렌더러(가상 함수 표 `0x1504fc040`의 2번). 칸 3개를 돌며 `0x145edecd0`을 마지막 인자 1로 부르므로 지도도 아이콘으로 그린다 |
| `0x145f006d0` | 지도 ID별 인스턴스를 찾거나 만든다. 이름 `map/<ID>_<n>`의 `<n>`은 지도 렌더러를 만들 때 받은 1바이트(`+0x1d8`)다. 호출하는 곳은 지도 렌더러 `0x145ee3e80`과 지도 패킷 처리 `0x1479dc440` 두 곳이다 |
| `0x145ef8c30` | 지도 렌더러 생성자. `0x143067560`에서 한 번 불리고, 뒤의 1바이트는 소유 객체의 `+0xe0`에서 온다 |

지도 렌더러 `0x145ee3e80`을 부르는 곳은 위의 네 곳(`0x145caccb0` 안 세 곳, `0x145ee0b00` 안 한 곳)뿐이고, 함수 포인터로 가리키는 곳도 없다. 지도 제작대 화면은 지도 그림 대신 `textures/ui/cartography_table_*` 고정 그림을 쓴다.

## 소리의 볼륨 채널 선택 (2026-12-25)

짝이 되는 페이지: `docs/rendering/sounds.mdx` "`category`와 볼륨 슬라이더". 1.26.70.3을 정적 분석했고 1.26.71.1에서도 주요 함수를 대조했다(그 판의 주소는 기록하지 않았다).

| 주소 (1.26.70.3) | 역할 |
| --- | --- |
| `0x149667a60` | 채널 목록 생성. `non_positional_music`은 있고 `music`은 없다 |
| `0x141aabf50` | 음악 슬라이더 볼륨 설정. `non_positional_music`에 연결된다 |
| `0x14966bb90` | 채널 선택. 목록에 없는 이름은 기본값(음향 효과)이 된다 |
| `0x1479ea960` | `PlaySoundPacket` 처리 |
| `0x141a6f7c0` | `sound_definitions.json` 정의 파싱 |

`PlaySoundPacket` 처리에서 사운드 엔진으로 넘어가는 호출 하나는 직접 따라가지 못한 추론이다. 게임 관찰: `music`으로 등록한 배경 음악은 음악 볼륨 0에서도 들리고 음향 효과 슬라이더를 따랐으며, `non_positional_music`으로 바꾸면 음악 슬라이더를 따랐다. 게임 관찰의 빌드 번호는 기록되지 않았다.

### 배경 음악의 재생 경로

바이너리 SHA-256은 1.26.70.3이 `5c4e95001e6c63124f01c3dd0c45e2c740ea06c8303efe7a86cd2dc3a573efe2`, 1.26.71.1이 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`다. 주소는 1.26.70.3 기준이다.

| 주소 | 역할 |
| --- | --- |
| `0x149667a60` | Sound, Music, TTS 그룹을 만든다. ambient, block, hostile, neutral, player, record, weather는 Sound 아래, `non_positional_music`은 master 바로 아래다 |
| `0x141a749f0`, `0x149668f10` | 음악 슬라이더(`0x141aabf50`)가 부르는 `non_positional_music` 볼륨과 Music 그룹 볼륨 설정 |
| `0x145c88890` → `0x145c8a440` | 음악 관리자 갱신, 재생 시작 |
| `0x141a75fd0`, `0x141a76bc0` → `0x141a76280` → `0x14966f2b0` | SoundPlayer의 음악 전용 함수에서 엔진까지. `category`를 넘기지 않고 Music 그룹에 재생한다 |
| `0x1479ea960` → `0x141a756f0` → `0x14966e190` → `0x14966bb90` | `PlaySoundPacket` 경로. 첫 연결은 가상 호출이라 추론이다. 채널이 없으면 Sound 그룹을 쓴다 |
| `0x14a75d650` | `/music`. 레벨 이벤트 1900~1903을 보낸다 |
| `0x14cd5e870`, `0x14cd5d0a0` → `0x14bb41af0` | 스크립트 `playMusic`, `queueMusic`이 같은 이벤트를 만든다 |
| `0x1479d5f10` | 클라이언트가 그 이벤트를 받아 음악 관리자로 넘긴다 |
| `0x14cd793b0`, `0x14bc06d20` | `SoundInstance`를 돌려주는 `playMusic` 바인딩. 만드는 패킷은 못 밝혔다 |
| `0x141a6f7c0` | 파서. `is3D` 생략 시 `music`과 `ui`는 false, 나머지는 true. 이름이 `music.`으로 시작하고 `category`가 `music`이 아니면 경고 |
| `0x141a7a6b0` | 재생 종류 값 2에서 `category`를 `non_positional_music`으로 덮어쓴다. 값 2가 `ConcurrentMusic`이라는 것은 등록 순서로 본 추론이다 |

1.26.71.1 대조: 핵심 함수 25개가 앞부분 바이트 패턴(최대 0x300바이트)으로 하나씩 대응한다. 채널 구성, 두 볼륨, Music 그룹 고정, Sound 그룹 대체, 덮어쓰기는 해당 위치를 직접 확인했다. 파서의 `is3D` 기본값 분기는 새 판에서 따로 읽지 않았다.
