# Sift · 개인별 자동 습득 필터 / Personal pickup filter

Windows 정식판 1.26.71.1의 로컬 평지. 실험 기능을 모두 끄고 한 번에 한 BP만 적용했다. 각 팩은 manifest 2, 최소 엔진 1.26.70, `@minecraft/server` 2.12.0, `@minecraft/server-ui` 2.4.0을 선언한다. 별도 RP가 없다.

## 직접 사용하기 / Play

저장소 루트에서 새 출력 폴더를 지정한다. **일반용은 demo 모드의 Sift.mcpack**이다.

```powershell
$out = Join-Path $env:TEMP ("sift-" + [guid]::NewGuid())
node trials/addon-runtime/sift/build.mjs "$out" demo
```

Import `Sift.mcpack` from the new directory, enable its BP, and open chat. Run `/sift:filter`, turn on the types to leave on the ground and press **Save filter**. Toggle them off to resume pickup. The form lists blocked IDs first, then inventory and up to eight nearby drops within five blocks. Identical IDs share one switch. The cap of 16 blocked IDs is a pack choice. Changes take effect per player after saving. No commands with operator privileges are required.

- `/sift:filter`에서 차단할 종류를 켜고 **Save filter**로 저장한다. 선택을 취소하면 기존 설정을 유지한다. 인벤토리가 비어 있어도 5블록 이내에 떨어진 아이템을 최대 8개까지 후보에 넣는다.
- 이미 차단한 종류는 소지하지 않아도 첫 부분에 나타난다. 툴팁은 아이템 ID를 표시한다. 목록은 플레이어 동적 속성 `sift:blocked`에 보관한다.
- 같은 ID인 묶음은 이름에 관계없이 함께 차단한다. 종류가 16개를 넘으면 변경을 거절한다. 바닥의 아이템 소멸·병합·다른 주체에 의한 수거는 막지 않는다. 다른 팩이 이미 취소한 요청을 허용으로 되돌리지 않는다.

일반판은 치트를 끄고 블록 드롭을 켠 별도 서바이벌에서 확인했다. 잔디 블록을 손으로 깨고 가방이 빈 채 표시에 뜬 흙을 골랐다. 구덩이에 들어간 뒤 차단을 풀자 흙이 들어왔다. 채팅에 직접 명령을 입력해 여는 동작도 확인했다. 블록 드롭을 끈 첫 월드에서는 바닥 아이템이 없어 빈 목록 안내만 떴다. 게임에는 압축을 푼 BP를 설치해 사용했다. `.mcpack` 가져오기 화면, 모바일, 독립 두 계정, 호퍼는 미확인이다.

[채팅 명령](../../../static/img/design/addon-runtime/sift/typed.png) · [치트 거부와 채굴](../../../static/img/design/addon-runtime/sift/dug2.png) · [근처 흙 선택](../../../static/img/design/addon-runtime/sift/blockDirt.png) · [차단 중](../../../static/img/design/addon-runtime/sift/dirtBefore.png) · [해제 후](../../../static/img/design/addon-runtime/sift/dirtAfter.png)

## 수량 실험 / Lab only

**The lab clears the inventory and removes nearby item entities. Use a disposable single-player world only.** It has a separate UUID and is excluded from the demo archive.

실험판은 인벤토리를 초기화하며 주변 6블록 안의 아이템 엔티티를 지운다. 반드시 버려도 되는 1인 시험 월드에서만 쓴다. 명령을 켠 로컬 크리에이티브 평지의 닫힌 설정을 지정한다.

```powershell
$lab = Join-Path $env:TEMP ("sift-lab-" + [guid]::NewGuid())
node trials/addon-runtime/sift/build.mjs "$lab" lab
node trials/addon-runtime/world.mjs "$lab" "D:\Lab\closed-creative-world" "$lab.mcworld"
```

1. 평화로움, 낮으로 설정하고 `/scriptevent siftlab:step kit`로 서바이벌에서 다이아몬드 3개, 에메랄드 2개, 돌 9개를 준비한다. `/sift:filter`에서 [다이아몬드만 차단](../../../static/img/design/addon-runtime/sift/select.png)한다.
2. `/scriptevent siftlab:step state`로 목록과 수량을 기록한다. `/tp @s ~ ~ ~ 0 90`으로 발밑을 보고 `/scriptevent siftlab:step watch` 직후 Q로 하나를 버린다. 180틱 뒤 결과가 나오면 `state`를 기록한다. 월드를 저장하고 다시 들어가 `state`를 한 번 더 읽는다.
3. `watch` 다음에 폼에서 차단을 풀고 저장한다. 결과와 `state`를 기록한다. 다이아몬드만 다시 차단하고 `/scriptevent siftlab:step batch`를 실행한다. `done`까지 기다린 후 한 번 더 반복한다.
4. 마지막 묶음 7개가 바닥에 있다. 폼에서 차단을 끄고 Esc로 닫은 뒤 `state`를 기록한다. 이번에는 `watch`를 시작하고 같은 선택을 저장한다. 결과와 `state`를 확인한다.

[기록](../results/sift.json)에서 `batchA`, `batchB` 각 시험은 하나의 7개 묶음을 만들고 64틱 관찰했다. `watch`는 180틱 동안 사람이 직접 버리거나 차단을 해제했다. 행동 시점에 따라 횟수가 달라진다. `sampledAttempts`에는 처음 3회, 마지막, 수량 변경 시점만 남겼다. `diamondFilterCalls`는 별도 필터 구독 횟수다. `afterItems`는 받은 각 스택의 상대 틱과 수량이다. `iteratorType`은 습득 후 이벤트가 없으면 빈 문자열이다. `sameID`는 습득 전 호출과 남은 아이템을 함께 대조한다. 첫 호출이 없는 `full`과 `fullBlock`의 false는 비교할 ID가 없다는 뜻이다.

[정적 분석](../../../native-notes/addon-runtime/sift.md) · `node --test scripts/sift.test.mjs`
