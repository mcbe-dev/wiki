# Cirrus

The [wiki walkthrough](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/particles.mdx#keeping-a-child-particle-on-a-moving-locator) separates an event's **position**, the actor used to read the **clock**, and the coordinate frame in which the new particle **moves**. This is an original two-layer weather marker and a set of laboratory controls. The small post is an entity with gravity and collision disabled. No player replacement, Script API, custom materials or experiments.

Run from the repository root with Node.js 22+ and project dependencies installed. Each command writes a new folder. The archive contains the same BP and RP files as the loose world layout.

```sh
node trials/addon-runtime/cirrus/build.mjs sky cirrus-out
node --test scripts/cirrus.test.mjs
node trials/addon-runtime/cirrus/measure.mjs
```

## Standalone marker

Apply **cirrus-sky.mcaddon** in a disposable Creative world with commands. Look toward +Z in open space above ground.

```mcfunction
/summon cirrus:lantern ~ ~ ~4 0 0
/event entity @e[type=cirrus:lantern,c=1] cirrus:start
/time set 18000
/event entity @e[type=cirrus:lantern,c=1] cirrus:move
/time set 6000
```

Pause between commands. The post has a synchronized integer `cirrus:reach` defaulting to 2. The sun in its RP controller starts on `tip_sun`, then the sun's particle creation event starts the cloud. Both use the same point offset and local position. Only the cloud reads the clock. Each lives for 60 seconds. Change the offset with `cirrus:reach1`, `cirrus:reach2` or `cirrus:reach3` before activating it. After the old pair expires, send `cirrus:stop`, `cirrus:home` and `cirrus:start` to repeat. Turning the controller off is not a reliable way to remove existing particles.

## Measurement conditions

Windows retail 1.26.71.1, local Creative flat worlds with experiments and multiplayer off. One generated BP and its matching RP were active per world, both requiring 1.26.70. Entity files use 1.26.70, client entities, controllers and particles 1.10.0, geometry 1.12.0 and animation 1.8.0. Each board has one stationary camera looking toward +Z. Increasing screen X means decreasing world X. Use the same settings for each trial in a **fresh** world. Variants share UUIDs within a group. The following commands change rules, fill a small test platform, move the test player and can move the camera.

```mcfunction
/gamerule sendcommandfeedback false
/gamerule domobspawning false
/time set noon
/gamerule dodaylightcycle false
/weather clear
/gamerule doweathercycle false
```

### Two-layer captures

Build `lantern` for the first overlapping textures or `sky` for the released cutout. The cutout removes sun pixels covered by the cloud and trims lower rays. Run the setup above and then these commands. The first six captures begin after `cirrus:start`.

```mcfunction
/fill -2 79 -1 3 79 2 gray_concrete
/tp @s 0.5 80 0.5 0 0
/hud @s hide all
/summon cirrus:lantern 1.5 80 8.0 0 0
/camera @s set minecraft:free pos 0.5 81.5 3.5 rot 0 0
/event entity @e[type=cirrus:lantern] cirrus:start
/time set 18000
/event entity @e[type=cirrus:lantern] cirrus:move
/time set 6000
/tp @e[type=cirrus:lantern] 0.5 80 8.0 0 0
/time set 12000
```

Capture in order as `noon`, `night`, `shift`, `return`, `follow`, `dusk`. In the original `lantern` variant we also reset the time to 6000 and the post with stop, home, reach1 and start (`near`), then changed it to reach3 (`stretch`, `still`), set time 12000 (`againDusk`) and 6000 (`againNoon`). The same sun center remained at X 1060 across those last five captures. In the released `sky` control, return the post to `1.5 80 8.0 0 0` at noon. Send stop, home and reach3 (`reset`), start (`far`), then reach1 (`change`). The new marker remained at X 1266 after the change. The original composite changed which texture was visible at the center. The images cannot determine the renderer's tie-breaking rule.

### First two boards

Use `bench` for the failed actor read and `anchor` for the constant-offset control. After the common rules, run the following.

```mcfunction
/fill -2 79 -1 3 79 2 gray_concrete
/tp @s 0.5 80 0.5 0 0
/hud @s hide all
/summon cirrus:panel 0.5 80 8.18 0 0
/summon cirrus:meter 2.5 80 8.0 0 0
/camera @s set minecraft:free pos 0.5 83.5 0.5 rot 0 0
/event entity @e[type=cirrus:meter] cirrus:start
/time set 12000
/event entity @e[type=cirrus:meter] cirrus:move
```

`early-*` records the first and third steps after the camera was set on `bench`. Its emitter creation expression could not read the actor property. All seven rings were on the locator. The identically named A–G rows in `anchor` use −2 on the parent. The parent omits local position. Silver ledges mark the locators.

| Row | Child type | Offset X | Child local position |
| --- | --- | --- | --- |
| A | emitter | omitted | omitted |
| B | particle with manual rate | omitted | omitted |
| C | emitter_bound | omitted | omitted |
| D | emitter_bound | omitted | true |
| E | emitter_bound | −2 | omitted |
| F | emitter_bound | −2 | true |
| G | emitter_bound | −reach | true |

For the rest of `anchor-*`, send reach1 and teleport the meter to `1.5 80 8.0 0 0` (`shift`), set time 18000 (`midnight`), send home and set time 6000 (`home`). Return to the original location with reach2 (`reset`) and switch to reach1 (`short`). Remove only the test meter with `/kill @e[type=cirrus:meter]`, summon a fresh one at the original position, send reach1 (`respawn`), then start (`restart`). Some old world-space particles remained, including blue diamonds at C and E. Do not infer new spawn counts from those two rows. The old diamond at G had disappeared before the new G was recorded.

### Property timing, event transfer and moving parents

Build `relay` for four boards. Each setup function builds a small platform, teleports the player, hides the HUD, summons one panel and meter and sets the camera. Use each setup **once**. At time 6000, run `/function cirrus/meter` followed by `/event entity @e[type=cirrus:meter] cirrus:start` (`test-relay`). Set time 12000 (`test-relayEvening`). In turn replace `meter` with `timing`, `fixed` and `drift`. For each one, set time 6000 before setup, start it (`Start`), send `cirrus:move` (`Move`) and set time 12000 (`Dusk`). For drift capture `Start` while rings are in flight and wait for the three-second lifetime to expire (`Late`) before moving. Rows and send expressions are in [effects.mjs](effects.mjs).

- `meter` tests an event's `pre_effect_expression`. A uses a constant, B tries the parent's variable directly, C transfers via a temporary and D uses the actor property. E uses the same temporary with an unbound emitter. F writes a value derived from time and G reads the shared temporary without writing.
- `timing` gives both effects local position. Parent X comes from the property at emitter creation (A), in the point offset (B), during emitter update (C) or at the controller key (D). E uses a constant. F and G multiply the clock by −4 at emitter creation or in the point offset. The child always reads the property in its point offset.
- `fixed` repeats `anchor` with local position also enabled on the parent. A and B were absent from the panel. The camera pair below found a blue diamond at the world origin. Use the separate color control to distinguish the overlapping effects.
- `drift` gives the parent velocity [−0.5,0,0] for 3 seconds and fires the event on expiration. Its parent omits local position. Only A and B appear at the end of that path.

### Reversing registration and checking the origin

Build `transfer` in another fresh world. Repeat the `meter` setup (`check-relay`, `check-relayEvening`). Repeat with `reverse` (`check-back`, `check-backEvening`). Within each board B writes −1, E writes −3. D reads an unrelated name. All other rows read the board's shared temporary with zero fallback. The controller list reverses while the physical row labels stay in A–G order. The second board uses a fresh name to avoid preloading it with an earlier write.

Set time 6000, run `/function cirrus/delay`, then take a blank reference with the first camera command below. Return to the board with the third command. Start `cirrus:delay`, capture before its two-second timeline and again after it (`delayStart`, `delayLast`). Use all three cameras (`originFront`, `originSide`, `delayLate`), then move and set time 12000 (`delayMove`, `delayDusk`).

```mcfunction
/camera @s set minecraft:free pos 0.0 0.0 -6.0 rot 0 0
/camera @s set minecraft:free pos -6.0 0.0 0.0 rot 0 -90
/camera @s set minecraft:free pos -15.5 83.5 0.5 rot 0 0
```

All parents use local position. A and C fire at creation. B and D fire at 2.0 seconds. A/B are mint rings from emitter events. C/D are pink diamonds from manual particle events. E–G are bound at 2.0 seconds and use no offset, a fixed offset or a fixed offset with local position respectively. To repeat the meter after the other trials, use the original meter commands above with X values −31.5 for camera, player and panel, −29.5 for the new meter and a platform from −34 through −29. Set time 6000. Use `/event entity @e[type=cirrus:meter,c=1] cirrus:start` (`check-again`).

Finish each world with `/camera @s clear` and `/hud @s reset`. The diagnostics in [results](../results/cirrus.json) come from content logs checked after closing the game. No new matching log file was found for the other worlds. This does not rule out every warning.

### Reading the images

[measure.mjs](measure.mjs) reads the [unscaled 1700 × 900 PNG crops](../../../static/img/rendering/cirrus) from 1920 × 1034 frames at (110,67). It locates colored spans near seven row centers and samples 7 × 7 RGB patches. Null means no span matching the threshold, including the night-darkened silver ledge. Overlapping shapes can hide a few pixels, and a span is not an internal particle count. At this zoom 120 pixels are about one block on the board. The sky cameras use another zoom. Compare only matching layouts. See [the native notes](../../../native-notes/addon-runtime/cirrus.md) for how the event position is selected.
