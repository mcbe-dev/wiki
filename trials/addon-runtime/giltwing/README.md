# Giltwing

An original travel chest with a real 27-slot entity inventory. The behavior pack tracks viewers, the resource pack animates the rear hinge and the clasp, and the game handles moving items. No custom screen, polling or experimental toggles.

![Open chest and stock inventory with three emeralds](../../../static/img/design/addon-runtime/giltwing/rShow.png)

## Build and try the release

Use Node.js 22+ and the repository's npm dependencies from the repository root. Choose an unused output directory each time.

```sh
node trials/addon-runtime/giltwing/build.mjs out-giltwing
node --test scripts/giltwing.test.mjs
```

Import `out-giltwing/Giltwing.mcaddon`. Enable **Giltwing BP** and **Giltwing RP** together in a new world. The pack also builds as expanded folders. The game run loaded the expanded files directly. The tests unpack the nested archives and compare every file with that build. Opening the archive in the OS was not tested.

Summon `/summon aw:giltwing ~ ~ ~` on a level surface, step back, and use the chest with an empty hand. A spawn egg is defined but the runs used the summon command. A new chest gets the name Giltwing if the name is blank. There is no automatic arena setup or camera change. The chest has public access, hopper extraction disabled, persistence and 35 health. It can be damaged. Use expendable items in a test world.

### Survival check

Environment was Windows x64 release 1.26.71.1, Classic UI, local flat world, keyboard and mouse, 1920 × 1034 and both frame rate settings at 30. One BP/RP pair per world with all experiments off. Cheats were on for setup and camera controls. Stable `@minecraft/server` 2.12.0, minimum engine and behavior entity format 1.26.70, client entity 1.10.0 and geometry 1.16.0.

For the recorded layout, use **a fresh Classic Flat test world with its floor at Y = -61**, an empty hotbar, and an empty first slot selected. The setup below changes the game mode and overwrites slot 4. Planks under the chest and decorative walls in the captures are optional.

```mcfunction
/gamemode survival @s
/tp @s 0.5 -60 0.5 0 18
/replaceitem entity @s slot.hotbar 4 emerald 3
/summon aw:giltwing 0.5 -60 3.5
/execute as @e[type=aw:giltwing,c=1] at @s run tp @s ~ ~ ~ 180 0
/tp @s 0.5 -60 1.98 0 37
```

1. Open with the use button and click the [fifth hotbar slot](../../../static/img/design/addon-runtime/giltwing/rOpenNear.png), then the [center chest slot](../../../static/img/design/addon-runtime/giltwing/rStoredNear.png). These are slots 4 and 13, counting from zero. Press Escape. The first-person window covers much of the model.
2. For a side view, return with `/tp @s 0.5 -60 0.5 0 18` and run `/camera @s set minecraft:free pos -2.5 -58.2 0.6 rot 17 -10`. Open again and compare the [moving lid](../../../static/img/design/addon-runtime/giltwing/rMoving.png) to the [raised lid](../../../static/img/design/addon-runtime/giltwing/rFull.png). Click X, then compare [just after X](../../../static/img/design/addon-runtime/giltwing/rCancelHold.png) and [shut](../../../static/img/design/addon-runtime/giltwing/rCancel.png).
3. For the unobstructed closing sequence, hide the HUD with `/hud @s hide all` and set `/camera @s set minecraft:free pos -0.87 -58.47 1.32 rot 17 -32`. Face the chest with the player before opening. For photos only, the player was turned away using `/tp @s 0.5 -60 0.5 96 14` during the open window from a separate command source to hide the name tag. This turn is optional. Press Escape. Clear the camera with `/camera @s clear` and restore the HUD with `/hud @s reset`.
4. Save and return. Aim at the same chest again. Inspect the [retained stack](../../../static/img/design/addon-runtime/giltwing/rReopen.png), [move it back](../../../static/img/design/addon-runtime/giltwing/rTaken.png) and press the inventory key (E here). Check the [closed chest and three emeralds on the hotbar](../../../static/img/design/addon-runtime/giltwing/rDone.png).

| Escape | Lowering | Latched |
| --- | --- | --- |
| ![High](../../../static/img/design/addon-runtime/giltwing/rUnlatched.png) | ![Midway](../../../static/img/design/addon-runtime/giltwing/rGap.png) | ![Shut](../../../static/img/design/addon-runtime/giltwing/rShut.png) |

The release opened four times, including one after rejoining. The observed `small_chest_screen` and four incoming open packets agreed with the visible storage sessions. Each leg of a transfer used a cursor step and a place step. All four requests received status 0. There were two incoming close packets per window in the local capture. Do not use that packet count as a count of script callbacks.

## Reproduce the controls

```sh
node trials/addon-runtime/giltwing/build.mjs out-giltwing-lab lab
```

Use only the expanded **Giltwing Lab** pair in another **disposable, empty Classic Flat world**. Both builds define the same entity identifier. Give this new world the two pack folders and their matching world pack lists at creation. Never combine the two variants. The lab retains the earlier test geometry with two pairs of lights, its original atlas and the unnamed inventory header. Both builds use [the same session code](main.js). Only the release imports [the default name handler](title.js). The lab imports [the diagnostic script](lab.js).

The lab waits for an explicit `/scriptevent aw:trunk start`. It switches to Survival, changes the time, weather and gamerules, teleports the player, places a test floor and walls within X -8…9, Y -61…-60, Z -5…12, replaces hotbar slot 4 and spawns two chests. Run the command as the player only once. Face both chests toward the starting side with `/execute as @e[family=aw_giltwing] at @s run tp @s ~ ~ ~ 180 0`. Commands below are arguments after `/scriptevent aw:trunk`.

| Step | Input | Check |
| --- | --- | --- |
| Store | `camera on`, open, move the stack from 4 to 13, Escape, `camera off` | [Three in the center](../../../static/img/design/addon-runtime/giltwing/hStore.png). The first camera is close to the case. |
| Cancel | `mark on`, `cancel on`, `slow on`, `front`, use | [No screen](../../../static/img/design/addon-runtime/giltwing/hDenied.png). Only the pink attachment lamp is on. |
| Hold open | `cancel off`, side camera command from step 2 above, use | [Opening](../../../static/img/design/addon-runtime/giltwing/hFirst.png), [later](../../../static/img/design/addon-runtime/giltwing/hThird.png), [open](../../../static/img/design/addon-runtime/giltwing/hHeld.png). Cyan follows the synchronized property. The slow switch scales the animation step by 0.16. |
| Close | Click X | The [screen disappears](../../../static/img/design/addon-runtime/giltwing/hX1.png) before the [cyan lamp goes out](../../../static/img/design/addon-runtime/giltwing/hX2.png). [Pink stays on](../../../static/img/design/addon-runtime/giltwing/hX4.png). |
| Reverse | Use, Escape, use again quickly, Escape | A [quick reopen](../../../static/img/design/addon-runtime/giltwing/hFlipAgain.png) seven ticks after close reversed the target. |
| Block access | `lock`, use | The [second chest](../../../static/img/design/addon-runtime/giltwing/hLock.png) sets `private: true`. The observer watches both targets. Only the before-interaction sample arrived. |
| Distance | `front`, `mark off`, `slow off`, side camera command, use, then `/tp @s 0.5 -60 -8.5 0 18` from a separate command source targeting the player | [Cyan alone](../../../static/img/design/addon-runtime/giltwing/hAgain.png) while open, then [closed](../../../static/img/design/addon-runtime/giltwing/hDistance.png). Use `front` again. |
| Return | Save and rejoin, `resume`, `front`, side camera command, use | [Three remain](../../../static/img/design/addon-runtime/giltwing/hReopen.png). [Take them back](../../../static/img/design/addon-runtime/giltwing/hTaken.png), press E and verify [the lid is down](../../../static/img/design/addon-runtime/giltwing/hInventory.png). Finish with `front`. |

`log` prints the buffered rows in chat and clears the buffer. Each row is also written to the content log. The two negative controls registered an attempt without a container-open event. The blocked target has its own type ID, so use the observer's callbacks and packet record to check that it stayed closed. The release handler deliberately ignores all other entity types.

## Reading the evidence

- [Measurements](../results/giltwing.json) include 63 lab samples before saving and 13 on return. The lab registered six player opens and six closes. The open and close callbacks read the previous value of `aw:lid_open`. The next scheduled server read showed the new value in all twelve cases. A close on tick 27273 was followed by an open on 27280. At 27285 the delayed read from the old close saw true. No delayed callback writes the target.
- The [entity property](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/entity?view=minecraft-bedrock-stable#setproperty) drives the lid. Each RP sample advances or reverses the current progress by a capped time step. A cubic easing curve drives the lid to -102°, while the clasp rotates -24° over the first quarter. At 20 or more updates per second the formula targets 0.40 s open and 0.3125 s close. These are animation parameters. Screenshots and packet clocks do not establish exact frame latency.
- [Native reading](../../../native-notes/addon-runtime/giltwing.md) separates the chest attachment bit from the property lookup and identifies the event bindings. The tests also use a simulated second viewer and exercise disconnect cleanup. Remote access, concurrent viewers in game, an absent player source, unloading or killing an open chest, abrupt exit, BDS and mobile remain untested. A missing close could leave the flag set.
- An earlier definition with `minecraft:pushable` failed to load on this test entity and was discarded. The release removed the diagnostic lights, added UV margins and capped the atlas color channels to prevent green flecks in bright brass. All release captures and hashes refer to that corrected build. The lab keeps its recorded texture for comparison.
