# Signalbox · 전력으로 열린 보관함의 두 칸 교환

Windows 정식판 1.26.71.1, 로컬 평지, 명령 허용, LAN과 멀티플레이 끔, 한국어 클래식 UI, 마우스와 키보드로 측정했다. 팩 최소 엔진과 블록 포맷은 1.26.70, 스크립트는 안정판 `@minecraft/server` 2.12.0이다. Node.js 22 이상과 설치된 의존성으로 저장소 루트에서 실행한다. 각 출력 경로는 아직 없는 폴더여야 한다.

```sh
node trials/addon-runtime/signalbox/build.mjs build/signalbox
node --test scripts/signalbox.test.mjs
```

## 일반판

`build/signalbox/Signalbox.mcpack` 하나만 가져와 월드에서 활성화한다. 이 행동 팩에는 [교환 코드](main.js), 블록, 제작법, 매니페스트만 들어간다. 실험 기능을 끄고 서바이벌에서 아래 순서로 확인했다.

1. 명령으로 받은 [상자와 레드스톤 중계기를 한 개씩 조합](../../../static/img/design/addon-runtime/signalbox/sbCraft.png)해 [파란 보관함](../../../static/img/design/addon-runtime/signalbox/sbBox.png)을 직접 설치했다. `/testforblock 8 -60 8 signalbox:relay`로 위치를 확인했다. 아래 세 줄은 **시험 월드의 빈 보관함**에 넣을 시작 물건을 지정한다. 해당 칸의 물건을 덮어쓴다.

```mcfunction
/replaceitem block 8 -60 8 slot.container 0 apple 2
/replaceitem block 8 -60 8 slot.container 4 diamond 4
/replaceitem block 8 -60 8 slot.container 8 paper 3
```

2. [창을 연 상태](../../../static/img/design/addon-runtime/signalbox/sbBefore.png)에서 옆칸 `9 -60 8`을 레드스톤 블록 → 공기 → 레드스톤 블록으로 바꿨다. [첫 입력에 양끝 물건이 바뀌고](../../../static/img/design/addon-runtime/signalbox/sbAfter.png) [두 번째 입력에 원래대로 돌아왔다](../../../static/img/design/addon-runtime/signalbox/sbAgain.png). 전력은 각 단계에서 최소 10틱 이상 유지했다.
3. [종이 3개를 직접 단축바로 옮겼다](../../../static/img/design/addon-runtime/signalbox/sbTake.png). 전력을 껐다 켠 뒤 닫고 [다시 열자](../../../static/img/design/addon-runtime/signalbox/sbReturn.png) 사과 2개가 오른쪽에 있고 가운데 다이아몬드 4개도 남았다. 창 번호 3에서 세 번 교환한 뒤 닫았고 다시 열 때 번호 4를 받았다.

열린 창에서의 명령은 로컬 플레이어 입력 도구로 전달했다. 직접 조작할 때는 레버와 지연 회로를 준비해 창을 연 뒤 전력이 도달하게 할 수 있다. 시험은 인접 레드스톤 블록만 사용했다. [교환 코드](main.js)는 전력 유무를 동적 속성에 기록하고 관측한 낮음 → 높음 전환에만 반응한다. 처음부터 높거나 계속 높을 때, 전체 월드 재시작, 짧은 펄스와 동시 사용자 충돌은 별도 실측하지 않았다.

## 진단판

**폐기할 평지 월드에서만 사용한다.** [시험 코드](lab.js)는 `8 -60 8`과 `9 -60 8`에 블록을 바꾸고 물건과 속성을 설정하며 플레이어를 이동시킨다. 난이도, 시간, 날씨와 게임 규칙도 바꾼다. `lab`은 두 블록만, `gate`는 여기에 명시적 참·거짓 두 종류를 추가한다. 실제 대조는 `gate`를 썼다.

```sh
node trials/addon-runtime/signalbox/build.mjs build/signalbox-gate gate
node trials/addon-runtime/signalbox/build.mjs build/signalbox-lab lab
```

각 출력의 `behavior_packs`와 `world_behavior_packs.json`을 따로 만든 새 시험 월드에 적용한다. `gate`용 크리에이티브 월드는 두 개 만들고 하나에서만 Upcoming Creator Features를 켠다. 베타 API는 양쪽 다 끈다. 처음 들어오면 `SB_GATE`가 나온다. 아래 표에서 각 동작은 플레이어로 `/scriptevent signalbox:lab <동작>`을 보내며, 조작 간 최소 20틱, 설치 뒤 최소 25틱을 기다린다. 각 행에서 새로 설치하고 빈손으로 한 번 우클릭한 뒤에 나머지 동작을 실행한다. 창이 남아 있으면 마지막에 Escape로 닫는다.

| 시작 동작 | 연 뒤의 동작 | 기록 |
| --- | --- | --- |
| `place control` | `power on` → `power off` → `slot` → `slot clear` → `indicator on` → `indicator off` → `swap` → `clear` | 한 창에서 가운데 칸에 에메랄드 7개, 빈칸, [다이아몬드](../../../static/img/design/addon-runtime/signalbox/sbPower.png), [석탄](../../../static/img/design/addon-runtime/signalbox/sbLow.png)이 이어졌다. 끝 칸 교환과 전체 비우기까지 유지됐다. 표시용 쓰기는 시험 전용이다. |
| `place control` | `lamp on` → `lamp off` → `same` | 빛 상태 변경과 기본 상태에서 같은 종류 지정 뒤에도 속성값 17과 기존 컨테이너가 남았다. |
| `place control` | `replace` 또는 `rebuild`를 따로 시험 | 다른 블록으로 바꾸거나 [공기를 거쳐 재생성](../../../static/img/design/addon-runtime/signalbox/sbRebuild.png)하면 그 틱에 닫히고 기존 컨테이너가 무효가 됐다. |
| `place control` | `away` | 보관함과 약 21블록 거리에서 창이 닫혔다. 물건과 기존 컨테이너가 유지됐다. 경계 거리를 잰 실험은 아니다. |
| `place relay` | `power on` → `power off` 두 차례 | 전력을 올릴 때만 양끝이 바뀐다. |
| `place hidden` | `read` | 두 월드 모두 [상호작용 이벤트](../../../static/img/design/addon-runtime/signalbox/offHidden.png)가 오고 물건이 남았다. 열림 이벤트나 창 열림 패킷은 없었다. |
| `place visible` 또는 `place control` | 값이 각각 참과 생략 | 두 월드 모두 [창을 열었다](../../../static/img/design/addon-runtime/signalbox/offVisible.png). 실험을 켠 월드의 `control`에서도 `indicator on` → `indicator off` → [`swap`](../../../static/img/design/addon-runtime/signalbox/onSwap.png) 뒤 창을 유지했다. `rebuild`는 같은 틱에 닫혔다. |

[원시 행과 수신 패킷 발췌](../results/signalbox.json)에서 `events`는 스크립트 틱, `inbound`는 별도 패킷 일련번호다. 중복 수신은 남겼다. 스크립트 이벤트와 창 번호를 같이 보고 닫힘·이송 횟수를 판정했다. [입력 기본값과 닫힘 이벤트의 네이티브 근거](../../../native-notes/addon-runtime/signalbox.md)도 참고한다. 이 실측은 26.50의 문제를 재현하거나 수정 시점을 확정하지 않는다.
