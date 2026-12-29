# Amber steps and water

[Game captures](../../../static/img/rendering/riser/) · [Observations](../results/riser.json) · [Static notes](../../../native-notes/addon-runtime/riser.md)

Use the step or the bench BP/RP pair. Use a new folder for each command and a different empty Creative world for each pair. Both pairs define `riser:step` and the same wood atlas key. Use one pair at a time. The orange texture, geometry and scripts are original to this example.

```sh
node trials/addon-runtime/riser/build.mjs step riser-step
node trials/addon-runtime/riser/build.mjs bench riser-bench
node trials/addon-runtime/riser/measure.mjs
node --test scripts/riser.test.mjs
```

## Place the example

Import `riser-step/riser-step.mcaddon` and activate its resource and behavior packs. It needs no script or experiments. In Creative, run `/give @s riser:step 4`. Place a step on a level floor, face another direction for the next one, then use a water bucket. The authored high side is north. The placement trait stores `minecraft:cardinal_direction`. Each rotated permutation supplies both a transformation and a full water rule. The high side and bottom appear in its stop list. Keep enough walls around the test to stop a stream leaving through the side and reappearing behind the step. The two collision boxes form a straight staircase. The example does not implement corner joining or upside-down stairs.

## Measure the panels

The `bench` pair uses stable `@minecraft/server` 2.12.0. Tested in a local flat single-player Creative world on Windows retail 1.26.71.1 with no experiments or other add-ons. Both packs use a minimum of 1.26.70 and block format 1.26.70. The pilot used a direct air fill to reset the stage. Removing waterlogged blocks could then leave water from the previous layout. Two wet panels failed the air-neighbor check. Those frames were discarded. The included bench fills with stone first, clears that layer and checks every cell before staging the next test.

Use an empty disposable world with cheats. The following commands change that world and move the only player. The rig first checks for air in a 23 × 5 × 22 volume starting 12 blocks above the player's feet. It builds a raised floor, then replaces the central 23 × 1 × 19 layer on each test. Keep that area empty and stay in the same session and dimension. Finish by clearing the camera and restoring the HUD.

```mcfunction
/time set noon
/gamerule dodaylightcycle false
/weather clear
/gamerule doweathercycle false
/hud @s hide all
/scriptevent riser:build start
/scriptevent riser:show off north
/scriptevent riser:look angle
/scriptevent riser:show on north
/scriptevent riser:show on side
/scriptevent riser:show edges side dry
/scriptevent riser:flow out
/scriptevent riser:flow pair
/scriptevent riser:end now
/hud @s reset
```

Wait at least 50 game ticks for a panel or 78 for a flow test. Use the corresponding `AW riser` content log entries as the completion signal. While a run is busy, the script ignores additional requests. `look` moves the camera only. On a fresh side panel, `/scriptevent riser:look side 2` puts the third sample at the original location of the first one on screen. The allowed range is 0–5. This moves the camera two blocks south for each increment. Use `show` to rebuild a panel along a different axis. The omitted third argument means wet. The initial `build` frames `off north dry`.

| Panel | Left to right in `north`, `angle`, `top` or a freshly built `side` |
| --- | --- |
| `off`, `on`, `omit` | Two-box step, vertical half wall, step with a wall collider, wall with a full collider, lower slab, centered post |
| `edges` | Bare step off, bare step on, model inflations 0.001, 0.03, 0.125, then a north-only 0.125 extension |
| `paint` | Opaque off, opaque on, alpha test on, blend on, step with wall collider, half wall |

The two mismatched colliders are deliberate controls. The step with one wall collider can let a player fall through the lower part. Never substitute it for a walkable step. The wall with a full collider obstructs empty space. All these panels stop water in six directions. `south` and `reverse` reverse the order. `side` looks east. The highest side of each unrotated step is north. `lip` moves each cube's north face by 0.125 model units and leaves the south face and colliders in place.

## Measure the channels

Use `/scriptevent riser:flow` followed by one mode from the table. Each isolated cross has a center and four open arms above a solid floor. No test lets water go around the corner. In the top-down view, screen up is south and screen right is west.

| Mode | Source |
| --- | --- |
| `out` | `setWaterlogged(true)` in the center, or `minecraft:flowing_water` in the empty control |
| `north`, `south`, `west`, `east` | One neighboring `minecraft:flowing_water` block in the named direction |
| `pair`, `across` | Two `minecraft:flowing_water` sources at north and south, or west and east |
| `still` | `minecraft:water` at the southern neighbor |

| Row counted from bottom | Left to right |
| --- | --- |
| 1 | open step, sealed step, north + down without clipping, same with clipping, same turned 180° |
| 2 | 180° with south + down, 90° with north + down, 90° with west + down, north + down with blocking reaction, half wall with north + down |
| 3 | Open wall without/with clipping, then the example step in north, south and west states |
| 4 | Example step in east state, oak stairs with `weirdo_direction` 0, 2 and 3, empty control |

Each record reports the setup's `canContainLiquid`, `isLiquidBlocking` and `liquidCanFlowFromDirection` values for water. The six digits of `allows` follow north, south, west, east, down, up. A sample starts with center `isWaterlogged`, or `liquid_depth` for a liquid block, then the north, south, west and east arm readings. A dash means air. A number gives liquid depth. `L` means liquid without a depth value and `#` means another solid. A depth of 0 in the empty control is distinct from Boolean false. The captures show the view after sampling. Retain tick 0 separately from ticks 8, 24 and 60.

## Read the pictures

The captures use a fixed free camera and a 1700 × 900 crop at (110, 67) of a 1920 × 1034 view. No resizing or channel correction was applied. `measure.mjs` uses the narrow PNG decoder from the [particle comparison](../lumen/measure.mjs). For each panel it counts 3 × 3 patch means on a three-pixel grid. Dry wood has red minus blue at least 50. The wet counterpart counts as dark blue when blue minus red is at least 8, green exceeds red and blue is below 160. Each `[blue, wood]` pair measures the color over the original wood in one screen column. It does not count open water or prove a depth-buffer cause. Separate 9 × 9 probes on the north view include the region just outside the right edge of the post. They are pixel comparisons on this capture, not portable engine constants.

## Additional controls

For the placement check, we placed the script-free step by right click in four separate crosses and used a water bucket in each one. Their center coordinates were X = 15, 11, 7, 3 with Z = 5 and Y = 80. We stood two blocks away on the surrounding wall at foot Y = 81. We used yaw 180, 0, 90 and −90, pitch 52.65° to place and 46.65° to aim the bucket. We moved outside the shot and set a free camera at (9.5, 91, 5.5), pitch 90, yaw 0. Compare the [dry](../../../static/img/rendering/riser/hand-dry.png) and [water-filled](../../../static/img/rendering/riser/hand-wet.png) views.

The channel photos sample four 9 × 9 patch means per cross near the arm centers. The scale is 52.4 pixels per block on the 20-cross bench and 88 on the four-cross placement check. A blue value more than 18 above red with red < green < blue marks water. The test compares the five bench photos against 400 individual arm readings from tick 60. For the four-cross check it compares the dry and wet photographs without using any script in that world.

For model comparisons, `edges-side` supplies the first step at slot 0. Use `look side 1` through `look side 5` to line up each of the other five with that screen position. Repeat `look side 2`, `3` and `4` on `paint side`. In the aligned comparison we always sample the original projected wood area of the first unmodified, dry step. The 1,883 sample locations are fixed. Animated water can move a few locations across the threshold between frames. This is a view-specific measurement at one camera angle and time. Check model overlap in the actual build.

## Negative control

The optional command `node trials/addon-runtime/riser/build.mjs duplicate riser-duplicate` creates a deliberately invalid pack. Use it only in another disposable local world. It adds a duplicate north entry to `riser:clipped`, with distinct manifests to keep imports separate. Use `build start`, `flow out` and `flow north` as above. Compare the fourth cross from the left in the bottom row with the same spot in the regular bench. Do not distribute this variant as the example.

Both packs contain the two-box `riser:clipped` block. The ordinary bench lists `["north","down"]`. The negative control lists `["north","down","north"]`. The game reported a duplicate north direction. The six allowed faces changed from `011101` to `111111`. A direct fill released water north, and a source from the north wet the center. Compare [normal outflow](../../../static/img/rendering/riser/flow-out.png) with the [duplicate](../../../static/img/rendering/riser/duplicate-out.png), and [normal inflow](../../../static/img/rendering/riser/flow-north.png) with the [duplicate](../../../static/img/rendering/riser/duplicate-north.png).

## Removing exposed water

After the 60-tick sample in a second copy of the bench, we captured `before-south`, `before-pair`, `before-out` and `before-across` and then compared the same arm locations in `drain-south`, `drain-pair`, `drain-out` and `drain-across`. Run the following two commands after **each** mode, starting at the spot where the bench teleported you. Keep the free camera and wait for the view to settle. The comparison here waited over ten seconds. The two filters select water blocks in the 23 × 1 × 17 channel area, so the solid centers are left in place. Keep this to the disposable single-player trial.

```mcfunction
/fill ~ ~ ~3 ~22 ~ ~19 minecraft:air replace minecraft:water
/fill ~ ~ ~3 ~22 ~ ~19 minecraft:air replace minecraft:flowing_water
```

Use the third cross from the left in the third row from the bottom. This step stops north and down. North alone did not wet its center. The southern source by itself gave depth 2 in the east and west arms. Starting with north and south together gave depth 1 there. After the two fills the single-source cross looked dry and the paired cross still showed wet arms at south, west and east. The empty cross at the top right dried in every case. A directly waterlogged center refilled its open arms. This last check compares photos after removal. The script sampled depths only before the two fills. The comparison does not establish long-term persistence or behavior across a reload.
