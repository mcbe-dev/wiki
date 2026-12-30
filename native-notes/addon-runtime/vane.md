# 움직이는 뼈의 로케이터에서 입자 반복하기

2026-12-29 Windows 정식판 1.26.71.1. [공통 파일 식별](README.md)의 SHA-256과 일치한다. REA 6.7.0 PE 리소스 기록 `ev_f2dd796bbe2682fa60094d4e3de697150711563e1594ce17a1ef0d39a5324f3d`는 대상 식별에만 사용했다. 아래는 같은 설치본의 예외 디렉터리, RIP 상대 참조와 함수 표를 Capstone으로 확인한 정적 VA다. [재현](../../trials/addon-runtime/vane/README.md) · [화면 좌표](../../trials/addon-runtime/results/vane.json)

## 컨트롤러의 항목

[기존 변수 전달 실험](relaydot.md)은 애니메이션 시각 키에서 시작하는 경로도 다뤘다. 이번에는 컨트롤러 형식 등록부 `142F6DD30`을 기준으로 삼았다. `142F71569`의 참조가 `locator`, `142F716C1`이 `pre_effect_script`, `142F71825`가 `bind_to_actor`를 가리킨다. [공식 참조](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/visualreference/actor_animation_controller.v1.10.0?view=minecraft-bedrock-stable)는 마지막 키를 불리언으로 설명하며 생략 시 액터에 붙는다고 안내한다. 등록 자체로 허용하는 실제 값을 판단하지 않았다.

- 첫 실행인 `legacy`에서 `lit.particle_effects`에 `bind_to_actor: true`를 적자 같은 입자를 명령으로는 띄울 수 있었으나 두 컨트롤러 모두 `Value 'true' not allowed`에 이어 `can't find animation light`가 기록됐다. `bench`에서 바인딩 필드를 빼자 [표지등](../../static/img/rendering/vane/signal.png)과 비교판이 동작했다.
- `flags`는 컨트롤러마다 파일과 액터를 분리했다. [세 열](../../static/img/rendering/vane/flags.png)은 생략, 참, 거짓이다. 1.10.0과 1.26.70의 각 두 줄은 로케이터 사용, 생략 순이다. 참인 `classic_yes`, `plain_yes`, `recent_yes`, `origin_yes`만 해당 값 오류가 났고 `light`를 찾지 못한 오류도 총 네 건이었다. 로케이터를 빼면 점이 기둥 아래의 원점으로 옮겨갔다. [한 칸 이동한 뒤](../../static/img/rendering/vane/flags-shift.png) 생략한 열은 모두 기둥과 같은 방향으로 이동했다.
- 거짓인 첫째와 셋째 줄만 [다시 켰다](../../static/img/rendering/vane/flags-again.png). 첫째 줄의 기둥만 [반대쪽으로 옮겼을 때](../../static/img/rendering/vane/flags-moved.png) 점의 중심은 그대로 841px였다. 셋째 줄 점은 947px였다. [나중에는](../../static/img/rendering/vane/flags-late.png) 두 점 모두 사라졌다. 움직인 쪽과 가만히 둔 쪽이 같아 이동 자체가 소실 원인이라는 결론은 내리지 않았다. 이 비교는 RP 컨트롤러 상태에 한정된다.

## 로컬 공간 판독

`1438923CF`에서 준비한 표 `1504657B0`과 `1438923F3`의 `minecraft:emitter_local_space`를 짝지었다. +10의 `1438E7D20`이 `1438E7D69`에서 지정하는 표는 `1504657E0`이다.

- +18인 `14C460EB0` 안에서 `14C460EC2`, `14C460ED4`, `14C460EE6`은 차례로 `position`, `rotation`, `velocity`다. 값은 각각 +40, +41, +42에 쓴다. `14C460FF4–14C461017`에서 회전이 켜지고 위치가 꺼진 경우 진단 뒤 +41을 0으로 만든다. 이 마지막 조합은 정적 확인만 했다.
- +30인 `14C461030`은 세 바이트를 EDX, R8D, R9D로 읽어 가상 슬롯 +118로 보낸다. 세 플래그를 같은 동작으로 간주할 수 없다. [위치만 켠 D와 둘 다 켠 E](../../static/img/rendering/vane/after-turn.png)의 점이 같은 쪽으로 이동한 관측은 속도 0, 한 점 오프셋, 카메라를 향한 빌보드에서만 나왔다.

## 반복과 잔존

| 등록부 이름 참조 | 팩토리 +10 | 생성된 표 | +18 판독 | +30 처리 |
| --- | --- | --- | --- | --- |
| `14389254A`의 `emitter_lifetime_looping` | `1438E7FF0` | `1504658C0` | `14C460750` | `14C460A70` |
| `1438928D2`의 `emitter_rate_steady` | `1438E88F0` | `150465BB0` | `14C4615B0` | `14C461880` |

`14C4607F6`과 `14C460865`가 `active_time`과 `sleep_time`을 읽고 `14C460AAE`와 `14C460AEA`에 식 평가 호출이 있다. 다른 표의 `14C461656`과 `14C4616DC`는 `spawn_rate`, `max_particles`이며 `14C4618E2`와 `14C461957`에 별도 식 평가 호출이 보인다. 이 두 컴포넌트와 이미 방출된 입자의 수명은 따로 지정했다.

[몹 이동 직후](../../static/img/rendering/vane/jump.png) C는 양쪽에 보이고 D부터 G는 새 위치에만 보였다. [뼈 이동](../../static/img/rendering/vane/slide.png)에서도 같은 차이가 났다. [상태 종료 뒤](../../static/img/rendering/vane/exit.png) 3초 입자가 사라진 뒤에도 G의 60초 입자가 남았고 [다시 움직였을 때](../../static/img/rendering/vane/drift.png)에도 따라갔다. 이 결과는 방출기가 새로운 입자를 계속 만들었다는 증거가 아니다. [화면 판독기](../../trials/addon-runtime/vane/scan.mjs)는 색이 보이는 가로 구간을 세므로 겹친 입자나 메모리상의 방출기 수를 세지 못한다.
