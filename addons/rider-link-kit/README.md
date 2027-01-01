# rider-link-kit

탑승자(플레이어)가 카트 애니메이션(출렁임, pitch, roll, 점프)을 따라가게 하는 최소 팩. 좌석 위치는 서버가 탈것 yaw로만 돌리는 고정 좌표라서 카트 애니메이션이 탑승자를 움직이지 않는다. 이 팩은 카트와 탑승자가 같은 식을 같은 시계(`q.time_stamp`)로 계산하게 해서 맞춘다. 조사 내용은 `native-notes/rider-link/findings.md`에 있다.

Windows 1.26.71.1 클라이언트, 로컬 월드에서 확인했다. Android 1.26.71.1에서는 출렁임, pitch, roll을 확인했고 점프는 확인하지 않았다. 다른 플레이어 시점은 확인하지 않았다.

## 구성

| 파일 | 내용 |
| --- | --- |
| `bp/entities/kart_red.json`, `kart_blue.json` | 카트 엔티티. family `rlk_kart`, 애니메이션 프로퍼티, 좌석 1개(`lock_rider_rotation: 120`) |
| `bp/entities/player.json` | 바닐라 1.26.70 플레이어에 `rlk:*` 프로퍼티를 더한 덮어쓰기 |
| `bp/scripts/main.js` | 매 틱 카트 프로퍼티와 좌석 위치를 탑승 중인 플레이어에게 복사, 점프 이벤트 |
| `rp/entity/kart_*.entity.json` | 카트 클라이언트 엔티티. `drive` 루프와 점프 컨트롤러 |
| `rp/entity/player.entity.json` | 바닐라 1.26.70 플레이어에 탑승자 보정 `pre_animation`과 애니메이션을 더한 덮어쓰기 |
| `rp/animations/rlk.animation.json` | 카트 `drive`, `hop`, 탑승자 `follow`, `hop` |
| `rp/animation_controllers/rlk.ac.json` | 점프 카운터가 바뀌면 `hop`을 한 번 재생 |
| `rp/models/entity/rlk_karts.geo.json` | 카트 지오메트리(`root` 아래 `hop` 본) |

빨강 카트는 좌석 `[0, 0.4, 0]`, 주기 0.8초, 출렁임 3px, pitch 6도, roll 4도. 파랑 카트는 좌석 `[0.3, 0.9, -0.4]`, 주기 0.5초, 출렁임 6px, pitch -8도, roll 10도.

## 프로퍼티

카트(`client_sync: true`):

| 이름 | 타입 | 뜻 |
| --- | --- | --- |
| `rlk:per` | float | 출렁임 주기(초) |
| `rlk:amp` | float | 출렁임 높이(픽셀, 1블록 = 16) |
| `rlk:pit` | float | pitch 최대 각도(도). 주기의 cos로 흔든다 |
| `rlk:rol` | float | roll 최대 각도(도). 주기의 두 배 속도 sin으로 흔든다 |
| `rlk:off` | float | 위상(0~1). 카트가 생길 때 스크립트가 무작위로 정한다 |
| `rlk:hop` | int | 점프 카운터(0~999). 값이 바뀔 때마다 점프 애니메이션을 한 번 재생 |

플레이어: 위 6개를 같은 이름으로 받고, 더해서 아래를 가진다.

| 이름 | 타입 | 뜻 |
| --- | --- | --- |
| `rlk:on` | bool | `rlk_kart` 카트에 타고 있는지 |
| `rlk:sx`, `rlk:sy`, `rlk:sz` | float | 지금 탄 카트의 좌석 위치(`getSeats()[0].position`) |

스크립트는 값이 바뀔 때만 `setProperty`를 부른다.

## 카트 추가하는 법

탑승자 쪽은 고치지 않는다.

1. `bp/entities/kart_red.json`을 복사해 identifier를 바꾸고, family `rlk_kart`는 그대로 둔다.
2. 프로퍼티 `default`로 그 카트의 주기, 높이, 각도를 정한다. float 값은 `0.0`처럼 소수점을 붙여 쓴다. `0`으로 쓰면 타입 불일치로 프로퍼티 전체가 빠진다.
3. `minecraft:rideable` 좌석 `position`을 정하고 `lock_rider_rotation`을 둔다. 몸 yaw가 카트 yaw와 같아야 탑승자 루트 본의 축이 카트 축과 맞는다.
4. 리소스 쪽은 `rp/entity/kart_red.entity.json`을 복사해 identifier와 geometry를 바꾼다. 카트 애니메이션은 `q.time_stamp`와 `rlk:*` 프로퍼티만 써야 한다. 카트만 아는 `v.` 변수나 컨트롤러 상태 시간을 쓰면 탑승자가 같은 값을 계산할 수 없으므로 그 값도 프로퍼티로 옮긴다.
5. 좌석이 여러 개면 `main.js`의 `getSeats()[0]`을 탑승자의 좌석 번호로 바꿔야 한다.

## 점프 이벤트

```
/scriptevent rlk:hop
```

오버월드의 모든 `rlk_kart` 카트와 그 카트에 탄 플레이어의 `rlk:hop`을 같은 호출에서 1 올린다. 두 엔티티의 애니메이션 컨트롤러가 값 변화를 보고 `hop`을 재생한다. 프로퍼티 변경은 같은 틱 또는 1틱 뒤에 도착했다.

## 1인칭

1인칭 카메라는 루트 본 애니메이션을 따라가지 않고, 루트 본을 움직이면 1인칭 손만 흔들린다. 그래서 `follow`와 `hop`은 `!variable.is_first_person`일 때만 켠다. 1인칭에서는 탑승자가 기본 좌석 위치에 그대로 있다.

## 플레이어 파일 덮어쓰기 주의

- `bp/entities/player.json`과 `rp/entity/player.entity.json`은 바닐라 플레이어 파일 전체를 덮어쓴다. 같은 파일을 덮어쓰는 다른 애드온과 함께 쓸 수 없고, 나중에 올린 팩이 이긴다.
- 바닐라 1.26.70 파일에 덧붙인 것이다. 바닐라 플레이어 파일이 바뀌는 버전에서는 새 바닐라 파일에 `rlk:*` 부분을 다시 옮겨야 한다. 오래된 바닐라 파일을 쓰면 `melee_spear_equipped` 관련 오류가 났다.
- 플레이어 지오메트리에 `root` 본이 있어야 한다. 클래식 스킨에서 확인했고 페르소나 스킨은 시험하지 않았다.
