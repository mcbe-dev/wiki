# Hearthpin · 개인 목적지 세 곳을 저장하는 행동 팩

Windows 정식판 1.26.71.1과 같은 버전의 Windows 전용 서버에서 키보드와 마우스로 확인했다. 일반판의 최소 엔진은 1.26.70이고 스크립트 모듈은 안정판 `@minecraft/server` 2.12.0이다. 실험 기능과 리소스 팩을 쓰지 않는다. [측정 기록](../results/hearthpin.json) · [클라이언트와 전용 서버 판독](../../../native-notes/addon-runtime/hearthpin.md)

## 일반용 팩

저장소 루트에서 의존성을 설치하고 다음을 실행한다. 출력 디렉터리는 처음 만드는 경로를 지정한다.

```sh
node trials/addon-runtime/hearthpin/build.mjs build/hearthpin
node trials/addon-runtime/hearthpin/build.mjs build/hearthpin-en en
node --test scripts/hearthpin.test.mjs
```

한국어 `Hearthpin.mcpack`이나 영어 `HearthpinEN.mcpack` 하나를 적용한다. 두 언어판은 같은 UUID를 쓴다. 실측한 일반판은 한국어다. 행동 팩을 직접 복사하는 경우 출력 폴더의 `behavior_packs/hearthpin`과 `world_behavior_packs.json` 첫 항목을 쓴다. 다른 팩을 쓰는 월드라면 기존 항목을 보존한다.

1. 평지에서 X 0.5, Z 0.5에 서서 남쪽(+Z)을 바라본다. 아래 세 줄을 채팅에 한 줄씩 입력한다. 첫 칸은 청록 원, 둘째는 주황 네모, 셋째는 분홍 별이다. [등록 화면](../../../static/img/design/addon-runtime/hearthpin/finalThree.png)을 대조한다.

```mcfunction
/hp:pin 1 10 10
/hp:pin 2 -10 10
/hp:pin 3 0 24
```

2. `/hp:seek 1`로 목표를 확인한다. X 10, Z 10은 [왼쪽 45°, 14m](../../../static/img/design/addon-runtime/hearthpin/finalLeft.png), X −10, Z 10은 [오른쪽 45°, 14m](../../../static/img/design/addon-runtime/hearthpin/finalRight.png)다. 세 번째 칸을 `/hp:pin 3 0 -21`로 바꾸면 [뒤로 돌아보라는 안내](../../../static/img/design/addon-runtime/hearthpin/finalTurn.png)가 뜬다. `/hp:here 2`는 현재 블록을 기억한다. `/hp:unpin 2`는 그 칸만 지운다.
3. 월드를 나갔다가 돌아오면 40틱 뒤에 저장된 표시를 복원한다. `/hp:seek 1`로 세 칸을 다시 그릴 수도 있다. 같은 차원에 있는 목표만 그린다. 지면 높이와 길을 찾지 않는다. `playerSpawn`에서 등록을 지연한 것은 재현 조건이다. 지연값을 필수 요건으로 해석하지 않는다.
4. [좌표 계산](point.js)은 정수 X·Z 범위를 −29999999~29999999로 제한한다. X·Z는 각 블록의 중심, Y는 저장할 때 플레이어가 있던 블록의 높이다. [갱신 코드](main.js)는 자기 팩이 이 기능만 제공한다는 전제에서 표식을 지우고 다시 만든다. 한 팩에서 다른 기능도 표식을 만든다면 기능별로 인스턴스를 보관하고 필요한 것만 제거한다.

## 재접속 대조

```sh
node trials/addon-runtime/hearthpin/build.mjs build/hearthpin-probe probe
```

이 모드는 배포 파일을 만들지 않는다. [계측 스크립트](probe.js)는 첫 접속자 한 명용이다. 명령을 허용한 **새 시험 월드**에서만 사용한다. 서버에는 출력한 폴더의 행동 팩과 월드 행동 팩 목록을 설치한다. 플레이어 이름과 계정 정보는 계측값에 넣지 않는다.

- 정식 클라이언트 한 개로 같은 로컬 평지 월드에 세 번 입장한다. 스폰 40틱 뒤 현재 위치에서 X와 Z에 10씩 더한 지점에 흰 원을 등록한다. `now`와 `t100`의 맨 앞 두 수는 이 팩에서 읽은 표식 수와 바의 `count`다. [두 번째](../../../static/img/design/addon-runtime/hearthpin/localReopen.png)와 [세 번째](../../../static/img/design/addon-runtime/hearthpin/localAgain.png) 모두 새 스크립트의 1회차였다.
- 서버 대조에서는 루프백으로 접속한다. 접근 허용 목록 한 명, 온라인 모드 켬, LAN 알림 끔, 최대 한 명 조건에서 여덟 번 접속하는 동안 서버는 계속 켜 둔다. `[hpobs]` 뒤의 JSON을 기록한다. 1~3회는 그대로 접속한다. 이후 접속을 바꾸려면 **직전 회차에** 아래 표의 서버 콘솔 명령을 보낸 뒤 나갔다가 다시 들어온다. 이 대조는 한 스크립트에 한 사람만 추적하므로 두 명이 함께 쓰지 않는다.

| 다음 접속 | 서버 콘솔 |
| --- | --- |
| 4 | `scriptevent hp:probe mode none 40` |
| 5 | `scriptevent hp:probe mode reuse 40` |
| 6 | `scriptevent hp:probe mode fresh 0` |
| 7, 8 | `scriptevent hp:probe mode fresh 40` |

6회차에 같은 객체를 한 번 더 등록하는 `scriptevent hp:probe reuse`와, 같은 지점에 새 객체를 추가하는 `scriptevent hp:probe fresh`를 순서대로 보낸다. `toggle`은 마지막 객체의 `isEnabled`를 바꾼다. `replace`는 이 팩의 모든 표식을 지운 뒤 하나만 다시 등록한다. 7, 8회차에는 북서쪽을 바라보고 들어간다. 8회차의 `t100` 이후 `scriptevent hp:probe center`로 현재 위치에서 남동쪽을 바라본다. [뒤를 향했을 때](../../../static/img/design/addon-runtime/hearthpin/bdsAway.png)와 [정면을 향했을 때](../../../static/img/design/addon-runtime/hearthpin/bdsFacing.png) 모두 개수는 1이다.

## 화면 표시 조건

- 로컬 시험에서 스폰 후 `/scriptevent hp:probe move 0 20`으로 +Z 방향 20블록 앞에 목표를 고정한다. `/tp @s ~ ~ ~ 60 0`의 첫 각도를 바꾸고 정지 후 로케이터 바를 찍는다. [각도별 기록](../results/hearthpin.json)의 픽셀 좌표는 1930 × 1094 화면에서 (566, 907)을 왼쪽 위로 하는 798 × 108 원본 영역 기준이다. 다른 UI 배율과 비교할 때는 절대 픽셀보다 중심과 양끝을 기준으로 삼는다.
- `/gamerule playerwaypoints off`와 `/gamerule playerwaypoints everyone`에서 각각 `/scriptevent hp:probe read`를 호출한다. 이 월드에는 다른 실제 플레이어가 없으므로 바닐라 플레이어의 표시 여부를 측정하지 않았다.
- 서바이벌로 바꾸고 `/xp 1 @s`로 경험치 1점을 준다. 원이 돌아온 뒤 같은 명령을 한 번 더 실행했다. 화면을 요청한 시각과 요청이 끝난 시각 사이에 렌더된 표본이며 틱과 동기화한 수치는 아니다.


## 두 팩과 첫 표시 상태

```sh
node trials/addon-runtime/hearthpin/quota.mjs build/hearthpin-other
```

새 시험용 전용 서버 월드에 **일반판 1.0.1과 이 진단 팩만** 활성화한다. 두 출력의 `behavior_packs` 안에 있는 서로 다른 폴더를 설치하고 두 `world_behavior_packs.json` 배열의 항목을 한 목록에 넣는다. 이 [진단 팩](quota.js)은 서버 콘솔에서 보낸 이벤트만 처리하고, 한 명일 때만 동작한다. 플레이어는 (0.5, −60, 0.5)에서 남쪽을 향한다. 게임 명령은 /로 시작한다. 나머지는 서버 콘솔에서 `scriptevent hp:quota` 뒤에 한 단어씩 보낸다. 각 단계의 `[hpquota]` 로그와 막대를 확인한 뒤 다음 단계로 넘어간다.

1. `read`, `start`로 흰 원 하나를 만든다. 게임에서 `/hp:pin 1 -10 10`과 `/hp:pin 2 0 20`을 입력하고 콘솔에서 `read`를 보낸다. [두 팩이 그린 세 표식](../../../static/img/design/addon-runtime/hearthpin/bothPacks.png) 중 진단 팩의 개수는 1이다. 게임에서 `/hp:unpin 1`을 실행한다. 흰 원과 주황 네모가 남는다.
2. `fill`은 틱마다 8개씩, 등록 전에 꺼 둔 원을 추가한다. `limit`과 20틱 뒤 `later`를 확인하고 `clear`로 진단 팩 표식만 비운다. `fill`과 `clear`를 한 번 더 반복한다. 처음에는 255개, 다음에는 256개를 추가한 뒤 한도에 도달했다. 이때 [두 번째 실행의 흰색 부분](../../../static/img/design/addon-runtime/hearthpin/disabledBatch.png)은 켜진 객체 수가 0이어도 남았다. 겹침과 각도 제한이 있어서 화면으로 총 개수를 세지 않는다.
3. 실측에서는 이 단계까지 초기 진단판을 사용했다. 아래 한 개 대조를 추가한 뒤 같은 월드를 다시 열었다. 저장소의 확장판으로는 두 실험을 모두 실행할 수 있다. `clear` 뒤 주황 네모만 남은 상태에서 아래 각 행을 왼쪽부터 순서대로 보낸다.

| 회차 | 서버 콘솔의 인자 | 살펴볼 지점 |
| --- | --- | --- |
| A | `pre read off on off move drop again clear` | 등록 전에 끈 원은 보인다. 켰다가 꺼야 숨는다. 제거 후 같은 객체를 다시 등록하면 보인다. |
| B | `post read on off clear normal off on move off clear` | 등록 직후 끈 원은 보이지 않는다. 기본값은 보인다. |
| C | `pre on off clear post read clear` | 새로운 두 객체로 순서를 반복한다. |
| D | `post move on read off drop again clear pre move on clear` | 처음에 숨긴 원을 이동한 뒤 켜는 경우와 처음부터 보이는 경우를 비교한다. |

`pre`는 끄고 등록하고, `post`는 켜진 채 등록한 직후 같은 콜백에서 끈다. `normal`은 켜진 채 등록한다. `move`는 상대 위치 (+10, +10)을 (+5, +10)으로 바꾼다. `drop`은 객체 참조를 보관한 채 등록을 취소한다. `again`은 보관한 객체를 등록한다. `clear`는 진단 팩만 초기화한다.

[관측값](../results/hearthpin.json)의 `ordering.runs`에는 콘솔 요청 39개마다 스크립트 상태와 수신 표식 데이터의 일부, 화면 파일명을 묶었다. `images.crops`에는 798 × 108 화면에서 색마다 픽셀 수와 열의 범위를 기록했다. 화면당 실측은 한 번이므로 짧은 중간 프레임을 배제하지 않는다. 두 번째 플레이어, 실제 차원 전환, 모바일, Preview와 Realms는 다루지 않았다.
