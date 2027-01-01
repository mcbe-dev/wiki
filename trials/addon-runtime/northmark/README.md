# Northmark

[한국어 설명](../../../docs/json-ui/controls-and-layout.mdx#northmark) · [English guide](../../../i18n/en/docusaurus-plugin-content-docs/current/json-ui/controls-and-layout.mdx#northmark) · [측정 기록](../results/northmark.json) · [네이티브 판독](../../../native-notes/addon-runtime/northmark.md)

Windows 정식판 1.26.71.1 로컬 평지, 명령 허용, 실험·멀티플레이 끔, 클래식 UI, 키보드와 마우스. 서바이벌에서 측정하고 네더 왕복은 크리에이티브로 전환했다. 최소 엔진은 1.26.70, 아이템 형식 1.26.70, 조합 형식 1.20.10, 안정판 `@minecraft/server` 2.12.0이다. 일반판과 실험판은 각각 새 월드에서 BP와 RP 한 쌍만 적용한다.

## 일반판

저장소 루트에서 의존성을 설치한 뒤 Node.js 22 이상으로 실행한다. 출력은 새 디렉터리를 지정한다.

```sh
node trials/addon-runtime/northmark/build.mjs OUT
node --test scripts/northmark.test.mjs
```

1. `OUT/Northmark.mcaddon`을 가져온다. 시험에서는 압축 안의 BP 6개, RP 8개와 바이트가 일치하는 디렉터리를 월드에 적용했다. 운영체제의 파일 연결로 가져오는 과정은 시험하지 않았다.
2. 제작대에 자수정 조각, 나침반, 구리 주괴를 위에서부터 한 줄로 쌓는다. [조합](../../../static/img/design/addon-runtime/northmark/recipe.png) · [결과를 꺼낸 뒤](../../../static/img/design/addon-runtime/northmark/crafted.png). 명령은 `/give @s nm:northmark`이다.
3. 첫 칸에 놓고 선택한 채 빈 곳을 우클릭하거나 `/nm:point 750000 -250000`으로 목적지를 정한다. 도구가 없거나 선택 칸이 다르면 바꾸지 않는다. 웅크리고 사용하면 지운다. `cheatsRequired: false`로 등록했지만 명령을 끈 월드는 미측정이다.
4. 첫 칸에 남겨 둔 채 다른 아이템을 든다. 움직이면서 이동 방향이 바뀌는지 확인한다. 지도 위가 북쪽이다. `FAR` 또는 `멀리`는 거리 비례 축소를 뜻한다. 이 위젯은 지형과 안전한 경로를 계산하지 않는다.

## Reproduce the positions

Use a flat surface at Y −60 and enable coordinates. Begin at `/tp @s 0.5 -60 0.5 0 0`. Run the sample command above and check the far flag. Walk or teleport inside the same Overworld. Read the top left of `needle` in the visible HUD tree after movement settles. Compare unscaled client pixels, even if a saved screenshot was resized.

| Player X, Z as entered | Target X, Z | Needle X, Y | FAR |
| --- | --- | --- | --- |
| 0.5, 0.5 | 750000, −250000 | 1850, 276 | yes |
| 749984.5, −250024.5 | same | 1785, 424 | no |
| 749984.5, −250023.5 | same | 1785, 420 | no |
| 750000.5, −249999.5 | same | 1721, 321 | no |
| 749968.5, −249967.5 | same | 1850, 189 | no |
| 749967.5, −249966.5 | same | 1850, 189 | yes |

- **Floor the position before subtracting.** Z −250024.5 belongs to block −250025. In the second row the marker points 16 blocks east and 25 south. The normal pack checked 29 states including a physical forward walk, use, sneak-use, returning from another dimension and a local restart. After reopening at block (750015, −250021) the top-left corner was again (1661, 407). A first dimension transition produced an early tree without a marker while the following screenshot already showed it. The table uses the settled return after repeating the trip.
- The [grid](ui.mjs) starts at GUI (396, 46) for a 480×266 GUI on a 1930×1094 client. For projected bytes R and G the expected pixel coordinates are `round((396+R)*1930/480)` and `round((46+G)*1094/266)`. Only these samples are game measurements. The full 65×65 grid is a unit test.
- [Projection](point.js) uses the larger absolute displacement for scaling both axes, then JS rounding. Only the resulting bytes and a tag are encoded. Northmark uses neither a position lookup table nor an action bar command. Each item stores a string containing X, Z and the dimension. Test two copies with targets (17,29) and (−24,−16). At the origin, swapping back restored (1789,440). At (−13,−4), the second instrument produced (1677,271).
- Early build A did not use a separate far tag. A temporary version of its HUD printed collection fields as labels in the same first slot. Its [center](../../../static/img/design/addon-runtime/northmark/color-center.png) and [moving](../../../static/img/design/addon-runtime/northmark/color-move.png) readings are separate from the final pack. English B is the ordinary build. Korean C read the saved string after reopening. D adds the color control.

## Control pack and optional counters

```sh
node trials/addon-runtime/northmark/build.mjs LAB --control
```

Use `LAB/NorthmarkLab.mcaddon` in a separate disposable world. The two packs use the same item identifiers. Keep only one enabled. The control is excluded from the ordinary archive.

1. With Northmark in slot one, run `/nm:point 16777217 -29999991`, reopen the world, then run `/scriptevent nm:lab read`. Compare the JSON string to the input. The command accepted both signed 32-bit endpoints. Values immediately beyond each endpoint produced an error and left the previous target in place. No claim about the size of playable terrain follows.
2. Empty the first hotbar slot of anything valuable. In this lab only, run `/replaceitem entity @s slot.hotbar 0 nm:sample` and `/scriptevent nm:lab mimic`. The sample has a dyeable component and no Northmark use handler. Run `/scriptevent nm:lab read` to verify `no pin`. The marker appears at (1649,382) with RGB (14,47,197). Try `wrong`, `outside`, `limit`, `far` and `white` in place of `mimic`. The comparison proves a false positive. The ordinary script will not save a target on this item. A separate vanilla leather helmet returned no dyeable component through this call, so it did not serve as the color control.
3. For timed readback, use a fresh unpacked copy of the lab and run `node trials/addon-runtime/northmark/trace.mjs LAB` before mounting the directories. This adds [readback](readback.js) and write counters to the loose files only. The original lab archive stays unchanged. The initial test appended the same readback handler to the lab control and reloaded scripts. Then we restored that control and used the combined tracer.
4. Use `/scriptevent nm:check write` on `nm:sample` to set (23,7,198). The held copy and a fresh slot read matched immediately and 1, 5, 20 and 40 ticks later. The optional immediate RGB message in the original control was absent in our chat. Consult [timed readback](../../../static/img/design/addon-runtime/northmark/readback.png) for the measured value. Use `/scriptevent nm:check read` with the ordinary tool and [repeat after moving](../../../static/img/design/addon-runtime/northmark/tool-readback.png).
5. With one player, one marked Northmark in slot one and no other inputs, run `/scriptevent nm:count now` three times, waiting at least 100 ticks between runs. Move once in the middle run, for example by teleporting from (10.5,−13.5) to (12.5,−15.5) with a target at (0,0). We saw [20 checks per interval and 0, 1, 0 writes](../../../static/img/design/addon-runtime/northmark/writes.png). This counts calls to `Container.setItem` from the marked tool, without measuring network packets or frame cost.

Touch, gamepad, multiplayer and other packs using this HUD area remain untested. Never treat the color tag as an authentication or ownership signal.
