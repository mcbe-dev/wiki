# Bellhop · 블록 크기와 위장 발판

Windows 정식판 1.26.71.1, 로컬 평지 서바이벌, 명령 허용, 실험 기능·LAN·멀티플레이 끔, 한국어, 클래식 UI, 키보드와 마우스다. 월드마다 BP와 RP 한 쌍만 썼다. 팩 최소 엔진은 1.26.70이고 안정판 `@minecraft/server` 2.12.0이 필요하다. BP 엔티티·블록·조합은 파일 형식 1.26.70, RP 클라이언트 엔티티는 1.26.0이다.

## 일반판

저장소 루트에서 Node.js 22 이상과 설치된 의존성을 사용한다. 출력 디렉터리는 새 경로로 지정한다.

```sh
node trials/addon-runtime/bellhop/build.mjs build/bellhop
node --test scripts/bellhop.test.mjs
```

[빌더](build.mjs)가 만든 `Bellhop.mcaddon`을 가져와 BP와 RP를 함께 켠다. 일반판은 실험용 명령과 크기 비교용 엔티티를 포함하지 않는다.

| 조합 | 2×2 아무 칸에 하나씩 | 결과 |
| --- | --- | --- |
| [발판](../../../static/img/design/addon-runtime/bellhop/landing.png) | 엔더 진주, 철괴, 레드스톤 가루 | `bellhop:pad` 두 개 |
| [시험 타일](../../../static/img/design/addon-runtime/bellhop/mosaic.png) | 청금석, 점토 덩이 | `bellhop:tile` 두 개 |

1. 재료는 명령으로 지급했다. 일반판을 넣은 새 서바이벌 평지에서 직접 [두 조합을 만들고](../../../static/img/design/addon-runtime/bellhop/crafted.png) X 8, Z 8의 Y −60과 −54에 발판을 하나씩 설치했다. 두 곳 모두 위 두 칸이 공기다. 각 설치 직후 `/testforblock 8 Y 8 bellhop:pad`의 성공을 확인했다.
2. 서 있는 상태로 우클릭했다. [위층](../../../static/img/design/addon-runtime/bellhop/lobbyBase.png)은 [시험 타일](../../../static/img/design/addon-runtime/bellhop/penthouse.png)로, [아래층](../../../static/img/design/addon-runtime/bellhop/libraryBase.png)은 [다이아몬드 블록](../../../static/img/design/addon-runtime/bellhop/libraryDiamond.png)과 [짙은 참나무 판자](../../../static/img/design/addon-runtime/bellhop/disguise.png)로 바꿨다. [가위로 초기화](../../../static/img/design/addon-runtime/bellhop/shorn.png)한 뒤 짙은 참나무 판자를 다시 입혔다.
3. 두 발판의 가운데 위를 기준으로 반경 0.3에서 `/testfor @s[x=8.5,y=-59,z=8.5,r=0.3]`와 Y −53 대조를 한 쌍으로 확인했다. 처음과 웅크리기 후에는 아래층, 점프 후에는 위층만 일치했다. [기록](../results/bellhop.json)의 `ride`는 입력별 두 명령의 응답에서 계정 이름을 뺀 값이다.

[동작 코드](main.js)가 발 밑의 발판을 기억하는 기간은 3틱이다. 점프 입력 때 이미 발이 떨어져 있는 경우를 처리한다. [경로 검사](route.js)는 같은 수직선에 있는 가장 가까운 발판만 본다. 거리는 3~32칸, 머리 위까지 빈 공간 두 칸, 성공 뒤 재사용 대기는 10틱이다. 이 값들은 예제에서 정했다. 입력, 이동 옵션과 표시 엔티티 생성은 각각 [PlayerButtonInputAfterEvent](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/playerbuttoninputafterevent?view=minecraft-bedrock-stable), [TeleportOptions](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/teleportoptions?view=minecraft-bedrock-stable), [Dimension.spawnEntity](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/dimension?view=minecraft-bedrock-stable#spawnentity)를 참고한다.

### 일반판에서 다시 확인한 차이

- 첫 일반판은 실험판에서 켜 두었던 `is_summonable`을 껐다. 발판을 만들어 설치했으나 [표시가 나타나지 않았다](../../../static/img/design/addon-runtime/bellhop/beforeFix.png). 켜고 `spawnEntity`까지 오류 처리 범위에 넣은 다음 두 일반판에서 모두 위장과 이동을 확인했다. 첫 시도의 예외 기록이 남지 않아 정확한 실패 지점은 확정하지 않았다.
- `rightArm`이 기본 각도일 때 [판자의 결이 주변과 직각이었다](../../../static/img/design/addon-runtime/bellhop/crossGrain.png). `/tp`로 표시 엔티티에 Y 회전 90도를 줬더니 [비스듬히 돌아 모서리가 보였다](../../../static/img/design/addon-runtime/bellhop/askYaw.png). 최종판은 RP의 `rightArm` 본에서 직접 Y축 90도를 회전해 결의 방향을 맞췄다. 이 시험은 기본 아이템의 윗면에 한한다.
- 아래 실험 C와 D에서는 `rightArm`을 돌리기 전의 모형을 썼다. 당시 높이 비교를 그대로 재현하려면 빌더의 `rightArm`에서 `rotation`을 뺀 사본을 쓴다. C의 발판까지 원래 높이로 되돌려 비교할 때는 `heldModel` 호출의 높이 인수를 10으로 고정한다. 최종판과 같은 조건은 원본 그대로 빌드한다.

## 실험판

**새로 만든 폐기용 평지에서만 실행한다.** `start`는 소지품을 비우고 월드 규칙과 테스트 구역의 블록을 바꾼다. 원본 템플릿은 지표면의 발 위치가 Y −60인 크리에이티브 평지를 한 번 저장하고 닫아 준비한다. 명령 허용, 멀티플레이와 실험 기능 끔을 확인하고 플레이어가 원점 근처에 있는 템플릿만 사용한다. [변환 스크립트](../keyring/survival.mjs)는 원본을 읽어 별도 파일을 만든다.

```sh
node trials/addon-runtime/bellhop/build.mjs build/bellhop-lab lab
node trials/addon-runtime/keyring/survival.mjs build/bellhop-lab PATH_TO_CLOSED_CREATIVE_FLAT build/BellhopLab.mcworld
node trials/addon-runtime/bellhop/measure.mjs offset twin oldHeight newHeight sameHeight
```

일반판을 끈 별도 월드에서 실험한다. 아래 명령의 앞에는 매번 `/scriptevent bellhop:lab `을 붙인다. [실험 스크립트](lab.js)가 채팅에 출력한 `BH` 행과 [측정값](../results/bellhop.json)을 비교한다. 이미지 측정기는 저장소에 담긴 원본 크기 캡처를 읽는다.

### 배율과 높이

1. `start`, `compare`를 실행한다. `bellhop:probe`가 든 블록이 왼쪽에, 실물 블록이 오른쪽에 보인다. `equipped` 행은 이 엔티티의 `minecraft:equippable` 조회가 비어 있음을 보여 준다. 대신 `minecraft:equipment`와 `replaceitem`을 썼다.
2. 마우스를 고정하고 HUD를 숨긴다. `size 0.25`처럼 아래 값을 차례로 넣고 각 변경 후 서너 틱 이상 기다린다. 이 실험에서는 Bedrock MCP를 통해 같은 플레이어로 명령을 넣고 1930×1094 캡처의 왼쪽 115, 위 351에서 1700×380 구역을 잘라 크기를 유지했다. 두 창에서 붉은색보다 녹색과 파란색이 각각 35 이상 높고 두 값의 합이 170 이상인 픽셀의 경계를 구했다. 정면과 옆면을 합친 폭이다.

| `size` 인수 | 표시 폭 × 높이 | 실제 블록 |
| --- | --- | --- |
| [0.25](../../../static/img/design/addon-runtime/bellhop/quarter.png) | 46 × 35 | 184 × 153 |
| [0.5](../../../static/img/design/addon-runtime/bellhop/half.png) | 92 × 73 | 184 × 153 |
| [1](../../../static/img/design/addon-runtime/bellhop/whole.png) | 186 × 154 | 184 × 153 |
| [1.375](../../../static/img/design/addon-runtime/bellhop/large.png) | 256 × 220 | 184 × 153 |
| [0](../../../static/img/design/addon-runtime/bellhop/zero.png) | 69 × 54 | 184 × 153 |
| [−0.5](../../../static/img/design/addon-runtime/bellhop/negative.png) | 69 × 54 | 184 × 153 |
| [0.3734129948](../../../static/img/design/addon-runtime/bellhop/unit.png) | 69 × 54 | 184 × 153 |
| [다시 1](../../../static/img/design/addon-runtime/bellhop/again.png) | 186 × 154 | 184 × 153 |

`size`가 건드리는 것은 동기화한 속성 하나다. RP 식은 여기에 2.678을 곱한다. 0과 음수는 배율 1.0에 해당하는 대조군과 일치했다. 0.25에서는 더 작아졌다. [네이티브 판독](../../../native-notes/addon-runtime/bellhop.md)의 대체값과 맞는다. JSON 숫자 0 상수의 오류 분기는 별개다.

- 실험 C에서 [기존 높이로 다이아몬드](../../../static/img/design/addon-runtime/bellhop/diamondC.png), [시험 타일](../../../static/img/design/addon-runtime/bellhop/tileC.png), [가위 사용](../../../static/img/design/addon-runtime/bellhop/cleanC.png)을 비교했다. `/tp @e[type=bellhop:probe] 20.5 -59.0625 8.5`로 [1/16칸 낮춘 경우](../../../static/img/design/addon-runtime/bellhop/offset.png)와 [그 자리에 놓은 실물](../../../static/img/design/addon-runtime/bellhop/twin.png)은 상단이 1 px 차이였지만, 발판의 표시 엔티티를 같은 방식으로 내리면 [어둡게 보였다](../../../static/img/design/addon-runtime/bellhop/tileFit.png).
- 새 월드의 실험 D에서는 `start`, `compare`, `size 1`, `fit`, `twin` 순서다. [기존 피벗](../../../static/img/design/addon-runtime/bellhop/oldHeight.png)에서 왼쪽 모형의 위쪽은 110 px, [피벗 Y를 9로 내린 뒤](../../../static/img/design/addon-runtime/bellhop/newHeight.png) 119 px, [실물로 바꾼 뒤](../../../static/img/design/addon-runtime/bellhop/sameHeight.png) 120 px였다. 실물 교체 후에는 잔여 엔티티 정리 주기인 100틱을 기다린다.

### 작동 대조

1. `view`로 돌아가 [준비한 발판](../../../static/img/design/addon-runtime/bellhop/readyD.png)에 슬롯 1, 2, 3, 4, 2의 물건을 차례로 사용하고 매번 `read`를 호출한다. [다이아몬드](../../../static/img/design/addon-runtime/bellhop/diamondD.png), [시험 타일](../../../static/img/design/addon-runtime/bellhop/tileD.png), [가위로 해제](../../../static/img/design/addon-runtime/bellhop/baseD.png), [책장](../../../static/img/design/addon-runtime/bellhop/shelfD.png), 시험 타일로 바뀐다. `paintD`의 아이템 수량은 그대로다. 저장된 ID는 스크립트가 기록한 값이라 실제 표시도 함께 확인했다.
2. `floor -60`으로 발판에 선다. 잠깐씩 점프 두 번, 웅크리기 두 번을 누른다. 21틱 후 Y는 −53, −47, −53, −59였다. 두 점프 모두 누름 이벤트에서 이미 공중에 떠 있었고 8틱 후에는 바닥에 닿았다. `read`를 남기고 재접속해 `view`, `read`를 실행한다. [재접속 뒤 타일](../../../static/img/design/addon-runtime/bellhop/rejoinedD.png)이 남았고 표시 엔티티도 하나였다. 슬롯 8의 곡괭이로 [발판을 부순 뒤](../../../static/img/design/addon-runtime/bellhop/breakD.png) `read`에서 공기와 빈 엔티티 목록을 확인했다.
3. 별도 대조는 깨지지 않은 상태에서 `floor -60`, `jam on`, 점프, `jam off`, 점프 약 1.3초 유지, 짧은 점프 두 번과 웅크리기 세 번 순서다. `allC`를 보면 가운데 층 머리 칸을 막았을 때 위층을 건너뛰지 않는다. 막힘을 풀고 누르고 있으면 일반 점프가 이어지지만 다음 층으로 한 번만 이동했다. 맨 위에서 점프하거나 맨 아래에서 웅크려도 다른 층으로 가지 않았다.

초기 A에서는 채굴 시간 키를 `base_time_to_destroy`로 고치고 지원되지 않는 `minecraft:pushable`을 뺐다. 초기 B에서는 JSON 직렬화로 실수 속성 초깃값이 정수 표기 `1`이 되어 속성 설정에 실패했다. 테스트 값은 소수 `0.5`로 바꿨다. 이전 오류는 측정값의 `errors`에 따로 기록했다.

표시 엔티티는 블록의 상태, 저장 내용과 기능을 보관하지 않는다. 얇은 블록이나 투명한 블록은 안쪽 발판이 보일 수 있다. 명령을 끈 월드, 다른 팩, 원격 서버, 여러 플레이어와 터치 입력은 확인하지 않았다.
