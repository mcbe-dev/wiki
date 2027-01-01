# Crossgear

한 자리 카트를 빈손으로 탄 다음 변속기를 든다. 전진하며 화살표가 초록색일 때마다 한 번씩 사용하면 3단까지 올라간다. 감속하면 자동으로 한 단씩 내려간다. 웅크려 내린다. 일반용은 `Crossgear.mcaddon`이다. 실험용은 지형과 게임 규칙을 바꾸므로 폐기할 수 있는 새 평지 월드에서만 실행한다.

[카트 주행](../../../docs/content/entities.mdx#crossgear) · [수평 속력](../../../docs/rendering/molang.mdx#tachplate) · [Screenshots](../../../static/img/rendering/crossgear/) · [Native notes](../../../native-notes/addon-runtime/crossgear.md)

Windows release 1.26.71.1, local Survival on a flat world after setup, keyboard and mouse, cheats on, experiments off. Both frame limits were set to 30. Each test world used one BP and one RP. Minimum engine 1.26.70, behavior and item format 1.26.70, client entity 1.10.0, geometry 1.16.0, animation and render controller 1.8.0, stable `@minecraft/server` 2.12.0. The first load rejected [`minecraft:pushable`](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_pushable?view=minecraft-bedrock-stable) on both entities. The cart now uses `minecraft:pushable_by_block`. The telemetry board omits both keys.

## Playable cart

After installing the wiki dependencies, use Node 22+ at the repository root. Choose an output directory that does not exist.

```sh
node trials/addon-runtime/crossgear/build.mjs OUT
```

Import `OUT/Crossgear.mcaddon` and enable the BP and RP together. The unpacked files in the same directory support local test worlds. The [tested archive](../results/crossgear.json) matched all 5 BP and 12 RP files in the final world. Only the ordinary drive script ships. The pack has no telemetry actor, free camera or test commands.

1. Leave a long, clear path in the +Z direction. Run `/summon aw:crossgear ~ ~ ~3 0 0` and `/give @s aw:ratchet`. To match the [initial view](../../../static/img/rendering/crossgear/wmMount.png) precisely, first use `/tp @s 0.5 -60 0.5 0 26` in a world with its surface at Y −60 and summon at `0.5 -60 3.1 0 0`.
2. Right-click the cart with an empty hand. Select the shifter. Use rear third person to see the digit on the vehicle and the action bar. Hold forward. Right-click once each time the arrow turns green. The [first](../../../static/img/rendering/crossgear/wmOne.png), [second](../../../static/img/rendering/crossgear/wmTwo.png) and [third](../../../static/img/rendering/crossgear/wmThree.png) gears use movement settings 0.11, 0.20 and 0.34. `MAX` marks top gear.
3. Release forward or keep driving into a wall. Wait for automatic downshifts. Using the item at rest leaves first gear engaged. For the [blocked release run](../../../static/img/rendering/crossgear/finalWall.png), a wall at Z 43 covered X −3 through 3 and Y −60 through −58. Sneak to exit. The [dismount notice](../../../static/img/rendering/crossgear/wmStop.png) replaces the meter. An earlier [empty action bar](../../../static/img/rendering/crossgear/vIdle.png) left a stale 15.0 reading on screen.

### How it works

The player controls one seat using [ground input](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_input_ground_controlled?view=minecraft-bedrock-stable). The [driver](drive.js) resolves the [ridden entity](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityridingcomponent?view=minecraft-bedrock-stable#entityridingon) and limits writes to this cart. For an accepted shift it calls [`setCurrentValue`](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entityattributecomponent?view=minecraft-bedrock-stable#setcurrentvalue) on `minecraft:movement`. The effective range was 0 through 0.45. The driver handles neither steering nor propulsion through script.

Every four ticks it measures XZ displacement over elapsed ticks and scales to 20 ticks. Gaps over ten ticks and apparent speeds over 18 return zero. Short teleports, lateral pushes and reverse travel can still count. The shifter checks the latest sample against thresholds of 1.7 and 3.4. The downward thresholds are lower at 1.1 and 2.7, and speed must stay below them for eight sampled ticks. All changes are separated by at least eight ticks while driving. Entry and exit reset to first gear. The action bar consumes the driver's display while mounted. Coordinate other packs that use it.

Successful writes update the script's gear and queue a synced integer, `aw:gear`. During all ten upshifts, the item-use observer saw the new movement and old gear property. This agrees with [the next-tick property update](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entity?view=minecraft-bedrock-stable#setproperty). The next two-tick sample saw both updated. The meter uses the script's state and the rear digits use `q.property`. The wheel animation integrates the displacement projected onto the body's forward direction. Slopes, reverse-specific gearing, touch and remote multiplayer remain untested.

## Instrumented runs

Use `node trials/addon-runtime/crossgear/build.mjs LAB lab`. Copy both generated pack folders and both pack lists into a **new disposable flat world** while it is closed. Leave the playable pack disabled. The lab changes game rules, weather, time and player mode. It teleports the player and can overwrite the roadway. Use one player, a surface at Y −60 and a clear origin.

```mcfunction
scriptevent cg:lab start
scriptevent cg:lab road
scriptevent cg:lab drive
```

The road has a barrier at Z 62. The last command spawns a single cart at Z 3.5 and uses `addRider` after six ticks. Select the shifter, then drive with real input. Repeat `drive` to start a new run. The `side` and `rear` commands position a fixed camera and `manual` clears it. Use `/scriptevent cg:lab quit` to stop sampling, `/scriptevent cg:lab log` to print and drain the last 375 records, and `/scriptevent cg:lab clear` to remove the lab actor and restore the HUD. The content log also receives each sample with a `[cross]` prefix. `clear` leaves the road and world settings in place.

The [five driving logs](../results/crossgear.json) use build U. Its arrow depended on speed alone. Later builds also require the shift delay for a green arrow and changed exit feedback. The same movement logic was used throughout. The current lab contains the final display logic. The uninstrumented W images form a separate dataset.

- For each gear, take full-forward samples before Z 60. Skip the first 12 ticks and calculate `20 × hypot(ΔX, ΔZ) / Δticks`. All 15 measured intervals fall within 0.0002 of 4.8458, 8.8105 and 14.9778 blocks per 20 ticks for the respective gears. Treat these as measurements of this vehicle and surface.
- In `uWall` forward input stayed at 1 when the cart fell to second at tick 26328 and first at 26336. The tick 26383 click left first engaged at Z 61.175. In `uCoast` releasing forward caused downshifts before the wall. A generic Shift input in `uExit` left the rider aboard. The configured Sneak control in `uThird` dismounted, with first gear read back at tick 27265.

## Tachplate

The RP-only expression in [the shared example](../../../src/examples/Tachplate.mdx) can run on the client entity. The lab adds a script to supply controlled motion. After `start`, run one command at a time and let the image settle. Capture before the board travels 15 blocks.

```mcfunction
scriptevent cg:lab plate 0 0 0
scriptevent cg:lab plate 0.15 0 0
scriptevent cg:lab plate 0 0.2 0
scriptevent cg:lab plate 0 -0.2 0
scriptevent cg:lab plate 0.15 0.2 0
scriptevent cg:lab clear
```

[The probe](probe.js) clears the gravity-free board's velocity and applies the requested impulse each tick. A free camera follows from 4.4 blocks behind. The board returns to its origin after traveling 15 blocks and the run ends after 500 ticks. Use `clear` to restore the HUD. The first immediate post-impulse reads were zero, then the second sample matched the request in all 11 runs.

Read [the three rows](../../../static/img/rendering/crossgear/tachDiag.png) from top to bottom. Amber gives [`q.ground_speed`](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_ground_speed?view=minecraft-bedrock-stable), red gives [`q.vertical_speed`](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_vertical_speed?view=minecraft-bedrock-stable), and teal gives horizontal magnitude computed before rounding. Pure vertical travel gave 4, ±4, 0 in representative frames. Another rising frame showed 4.3, 4.3, 0. A diagonal 0.15, 0.2, 0 gave 5, 4, 3. The faster 0.2, 0.4, 0 run showed 6, 5.3, 2.7 despite the script reading 0.2, 0.4, 0 per tick. Frame captures and script samples were not clock-matched. A cropped frame near a position reset has only its bottom row visible and is excluded.

[The record](../results/tachplate.json) keeps all 11 input sequences and the centers of the three colored reference bars for each complete image. Run `node --test scripts/crossgear.test.mjs` to check the archive, driver, measured intervals, visible gears and all 16 complete seven-segment readouts.
