# Crumb · 쿠키와 용기 반환 / Container returns

Windows 정식판 1.26.71.1 로컬 서바이벌, 클래식 UI, 마우스·키보드, 각 월드 BP 하나, 실험 기능·멀티플레이·LAN 끔. manifest 2, 최소 엔진 1.26.70, 레시피 형식 1.20.10. 두 월드에 독립된 새 DB를 사용했다.

## 일반용 / Play

```powershell
$out = Join-Path $env:TEMP ("crumb-" + [guid]::NewGuid())
node trials/addon-runtime/press/build.mjs "$out" demo
```

Import **Crumb.mcpack** and enable its BP. This mode contains only two shaped recipes and the manifest. Both recipes fit a 2×2 area at a crafting table or inside a crafter. Take the output once per craft. The automated setup needs an empty barrel at the output and a separate redstone pulse for each set.

| Recipe | Top row | Bottom row | Result |
|---|---|---|---|
| [Press](press.json) | Bowl, cocoa beans | Wheat, honey bottle | Four cookies, bowl, glass bottle |
| [Twin](twin.json) | Cocoa beans, honey bottle | Wheat, honey bottle | Six cookies, two glass bottles |

- 일반판은 스크립트가 없다. [제작대에서 그릇 2개와 나머지 각 3개](../../../static/img/design/addon-runtime/press/demoRepeat.png)를 사용해 세 차례 제작했다. [자동 제작기](../../../static/img/design/addon-runtime/press/demoMachine.png)는 그릇, 코코아콩, 밀, 꿀병을 각 2개씩 넣고 레버를 켜고 끄고 다시 켜 [통의 수량](../../../static/img/design/addon-runtime/press/demoDone.png)을 확인했다.
- 일반판의 두 레시피와 매니페스트를 압축을 푼 실제 월드 BP와 대조했다. 팩 가져오기 UI는 미확인이다. Twin은 실험판에서 양쪽 제작 동작을 확인했다. 두 팩을 함께 적용하지 않는다.

## 실험판 / Lab only

**The lab replaces inventory, blocks near the origin and dropped items in its test area. Use a disposable flat single-player world only.** The shapeless multi-output control is deliberate. Neither that recipe nor the script is included in Crumb.mcpack.

```powershell
$out = Join-Path $env:TEMP ("crumb-lab-" + [guid]::NewGuid())
node trials/addon-runtime/press/build.mjs "$out" lab
node trials/addon-runtime/world.mjs "$out" "D:\Lab\closed-creative-world" "$out.mcworld"
```

평화로움, 블록 드롭 켬, 낮으로 설정한다. 외부의 아이템 엔티티를 섞지 않는다. `/scriptevent crumb:lab init`이 서바이벌로 전환해 (4, -60, 6)에 제작대를, (6, -59, 8)에 남쪽 출력 제작기를 둔다. 실험판은 안정판 `@minecraft/server` 2.12.0을 사용한다.

1. `/scriptevent crumb:lab kit press 1`로 재료를 받는다. 마우스로 단축바 1~4의 재료를 [격자 왼쪽 위 네 칸](../../../static/img/design/addon-runtime/press/pressGrid.png)에 한 줄에 둘씩 놓는다. 결과를 집어 단축바 5번에 두고 [제작대를 닫은 다음](../../../static/img/design/addon-runtime/press/pressStored.png) `/scriptevent crumb:lab bag`으로 수량을 기록한다.
2. [twin](../../../static/img/design/addon-runtime/press/twinStored2.png), [loose](../../../static/img/design/addon-runtime/press/loose_1Stored.png), single도 각각 같은 방법으로 실행한다. loose는 코코아콩을 달콤한 열매로 바꾼 모양 없는 조합이다. single은 설탕을 쓰고 결과가 쿠키 한 항목인 모양 있는 조합이다. 격자 배치가 누락된 시도는 입력이 소비되지 않았고 `placement-incomplete`로 제외했다.
3. `kit press 3` 뒤에 `/replaceitem entity @s slot.hotbar 0 bowl 1` 또는 마지막 수량을 2로 지정한다. `bag`으로 시작 수량을 읽고, [그릇 1개](../../../static/img/design/addon-runtime/press/oneBefore.png)와 [2개](../../../static/img/design/addon-runtime/press/pairBefore.png)로 각각 결과가 빌 때까지 집는다. 첫 경우 [그릇이 가방에 들어갔고](../../../static/img/design/addon-runtime/press/oneDone.png), 둘째는 [세 차례 제작 후에도 격자에 남았다](../../../static/img/design/addon-runtime/press/pairDone.png). 같은 실험을 [그릇 3개](../../../static/img/design/addon-runtime/press/repeatSlots.png)로도 했다.
4. `kit press 1 full`은 나머지 32칸을 돌로 채운다. 재료를 격자에 옮겨 네 칸이 비면 결과를 단축바 3번에 둔다. `kit press 3 full`의 [첫 결과](../../../static/img/design/addon-runtime/press/batchResult.png)를 집을 때 Shift를 입력했지만 한 번만 제작됐다. 제작대를 닫은 후 가방에 안 들어간 밀과 꿀병 각 2개는 바닥에서 확인했다. 단축키 인식 자체는 검증하지 않았다.
5. `/scriptevent crumb:lab all`로 13회 신호를 보낸다. 첫 11회는 입력 한 세트, 마지막 둘은 같은 제작기에 두 세트를 넣고 한 번씩 진행한다. 각 회는 레드스톤 블록을 12틱 두고 제거해 6틱 더 기다린다. 전체를 새로 한 번 더 반복했다. 입력 변경이 관찰된 첫 틱은 두 실행에서 각각 6, 7이었다. 배출된 아이템의 열거 순서는 달랐지만 종류별 합계가 같았다.
6. `/scriptevent crumb:lab set press 2 room`으로 [재료 두 세트](../../../static/img/design/addon-runtime/press/pressPreview.png)를 놓는다. (6, -60, 7)에 돌, 그 위에 레버를 놓고 마우스로 켜기, 끄기, 켜기를 차례로 누른다. 매번 `/scriptevent crumb:lab read`로 확인한 뒤 [남쪽 통](../../../static/img/design/addon-runtime/press/barrelDone.png)을 연다.

[원시 기록](../results/press.json)은 시험판의 채팅 출력 중 관련 행이다. `bench`는 판정, 지급, 종료 순서다. `oneBowl`, `twoBowls`는 지급, 수량 변경 후, 종료 순서다. 슬롯은 0부터 센다. 출력 대상 블록이 없으면 `barrel`이 null이다. 재료를 구분할 때는 숫자보다 이름을 먼저 확인한다. `recipe_crafting` 조회에서 `grid` 기록을 얻지 못해 제작대 화면과 인벤토리로 수량을 확인했다. 조회 오류와 미지원은 이 기록으로 구별할 수 없다.

[네이티브 판독](../../../native-notes/addon-runtime/press.md) · `node --test scripts/press.test.mjs`
