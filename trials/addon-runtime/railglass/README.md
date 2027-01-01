# Railglass

**일반 광산 수레의 수평 속력과 구간 거리.** 루트에서 아래 첫 명령으로 `Railglass.mcpack`을 만들고 빈 월드에 리소스 팩 하나만 적용한다. 평평한 직선 선로에서 수레가 처음으로 움직이면 청록색 속력과 주황색 거리가 보인다. 멈춘 후에는 거리가 남고 후진해도 증가한다. 월드에 저장되지 않는다. 아래 선로 설치 명령과 별도 Lab은 지형과 게임 규칙을 변경하므로 새 실험용 평지에서만 실행한다.

**Horizontal speed and trip for an ordinary minecart.** In a checkout with Node 22+ and the repository dependencies installed, build into a fresh directory. From the repository root run

```sh
node trials/addon-runtime/railglass/build.mjs out-railglass
node --test scripts/railglass.test.mjs
```

Import `out-railglass/Railglass.mcpack` and activate it as the only resource pack. The AB release contains seven files, no behavior pack and no JavaScript. It uses the client definition for `minecraft:minecart`. Another pack replacing that same definition can prevent it from appearing. Do not stack the test variants. The two release rows first appear after more than 0.01 blocks of accepted horizontal travel and only within 12 blocks of the camera. One block is displayed as one meter.

![First-person speed and trip](../../../static/img/rendering/railglass/bEastCab.png)

## Two straight tracks

Windows 1.26.71.1 release, keyboard and mouse, local classic flat world, Survival after setup, cheats on, experiments off, no other packs. Both frame limits were set to 30. This setting does not certify a sustained frame rate. The screenshots are 960 × 531 samples of a 1920 × 1061 client. No BDS or third-party server was connected. Reproduction commands deliberately modify blocks and rules. **Use a new disposable world** and confirm its identity before setup. In particular, a menu highlight or a HUD by itself does not identify the loaded save. The existing cart, rails and redstone work without commands during regular use.

Start on the Z line. The unpowered rail at 44 brakes the cart. A regular rail at 43 isolates that brake. Leave the backstop at 4 open for now.

```mcfunction
gamemode survival @s
tp @s 0.5 -60 2.6 0 26
time set noon
weather clear
gamerule doweathercycle false
gamerule dodaylightcycle false
fill -5 -61 0 5 -61 50 gray_concrete
fill -4 -61 0 -4 -61 50 light_blue_concrete
fill 4 -61 0 4 -61 50 light_blue_concrete
fill 0 -61 5 0 -61 42 redstone_block
fill 0 -60 5 0 -60 44 golden_rail
setblock 0 -60 43 rail
setblock 0 -60 45 blue_concrete
fill -5 -60 5 -5 -60 45 stone_brick_slab
fill 5 -60 5 5 -60 45 stone_brick_slab
summon minecart 0.5 -59.85 5.5
```

The captures also have optional lane marks in the road surface at Y −61. From Z 6 through 41 at five-block intervals use white concrete at X −3 and −2, orange at 2 and 3. Build the X line next.

```mcfunction
tp @s 5.6 -60 10.5 -90 26
fill 5 -61 6 47 -61 14 gray_concrete
fill 5 -61 7 47 -61 7 yellow_concrete
fill 5 -61 13 47 -61 13 yellow_concrete
fill 8 -61 10 39 -61 10 redstone_block
fill 8 -60 10 41 -60 10 golden_rail ["rail_direction"=1]
setblock 40 -60 10 rail ["rail_direction"=1]
setblock 42 -60 10 orange_concrete
summon minecart 8.5 -59.85 10.5
```

1. Board the X cart with Use, then look level along +X. Place the backstop with `setblock 7 -60 10 stone`. Toggle the perspective with F5. The eastbound stop read 33.0. To go back, keep looking east and reverse the power and brake as below.
2. Stop at the starting point, then dismount. The westbound stop read 66.0, even though the net displacement was zero.

```mcfunction
setblock 8 -61 10 gray_concrete
setblock 9 -60 10 rail ["rail_direction"=1]
setblock 40 -60 10 golden_rail ["rail_direction"=1]
setblock 41 -61 10 redstone_block
```

3. Remain on foot by the X line and start the empty Z cart with `setblock 0 -60 4 stone`. After it stops, move to `tp @s 0.5 -60 39 0 9` to read 39.0. This cart was still simulated. The observation does not guarantee counting after an entity or chunk unload.
4. Move to `tp @s 0.5 -60 41.7 0 26`, board and look level along +Z. Switch the brakes with the commands below. Cycle F5 twice and return to first person before getting off. The return stop read 78.0.

```mcfunction
setblock 0 -61 5 gray_concrete
setblock 0 -60 6 rail
setblock 0 -60 43 golden_rail
setblock 0 -61 44 redstone_block
```

5. Remove the Z backstop with `setblock 0 -60 4 air` and dismount. From `tp @s 0.5 -60 1 0 9` the second cart retained 78.0. Leave the display radius with `tp @s 0.5 -60 -7.5 0 3` and return to the previous viewpoint. Both totals were visible from `tp @s 4.5 -60 1.2 0 9`.
6. With just these two test carts present, move to `tp @s 0.5 -60 -1 0 0` and lift the nearest one with `execute as @e[type=minecart,c=1] at @s run tp @s ~ ~3.5 ~`. Both the airborne and landed frames showed zero horizontal speed and 78.0.

![Independent trips for two carts](../../../static/img/rendering/railglass/bBoth.png)

## How to adapt the display

- The base model, texture, material, movement animation and render controller are referenced by their installed aliases. The second controller draws the board in [display.mjs](display.mjs). Its segments, unit glyphs, atlas and icon are generated from scratch. There is no HUD override. World geometry can obscure the board.
- `movement` in [build.mjs](build.mjs) reads X and Z in `pre_animation`. The first sample contributes zero. The sum of accepted step lengths grows on either travel direction. A single step above 1.5 blocks changes the origin without adding distance. A short teleport can still count. A hitch or long step can lose real travel. A newly created client entity starts with no accumulated state.
- Speed uses the [Tachplate calculation](../../../native-notes/addon-runtime/crossgear.md#a-three-component-magnitude). A negative vertical speed is squared. A small negative residual is clamped before taking the square root. It shows magnitude only. For a reverse lamp use a separate signed direction test.
- Round speed and trip to tenths and cap the readouts at 99.9 and 999.9. Each of seven display positions uses seven independently visible bones. An occupied cart within 1.75 blocks of the camera uses camera yaw. The other view uses the yaw toward the camera. This proximity test cannot identify a particular player. The most recent accepted step over 0.001 selects a correction of 180° on X or 90° on Z. Keep the last correction at rest. These angles depend on this model and its stock minecart animation.
- The pack minimum is 1.26.70. The client entity is format 1.10.0, geometry 1.16.0, animations and controller 1.8.0. The only tested client was Windows release 1.26.71.1. Corners, slopes, entity unloading, multiplayer, touch, Preview and other vehicles are untested.

## Control builds

The optional final argument selects a recorded variant. Omit it for AB. Each needs a separate directory. A lab build emits folders for a fresh local world and its own pack lists. Do not replace pack lists in an existing save.

```sh
node trials/addon-runtime/railglass/build.mjs out-railglass-lab lab
```

| Mode | Purpose and observed limit |
| --- | --- |
| X | RP and diagnostic BP. Subtracting body yaw showed the [back of the board](../../../static/img/rendering/railglass/xBack1.png) on reverse travel. The blue control summed frame deltas. |
| Y or lab | RP and diagnostic BP. A fixed 90° correction worked for the straight Z run. The [eastbound panel](../../../static/img/rendering/railglass/yEast1.png) was edge-on. The blue control used elapsed entity life time. |
| Z | RP only. A fractional-height guard and X 180° correction still showed the back on X. The visible trip changed from [78.0](../../../static/img/rendering/railglass/zBeforeClose.png) to [0.0](../../../static/img/rendering/railglass/zReopen.png) across a world reload. |
| AA | RP only. The X 0° alternative with the same height guard also [failed on X](../../../static/img/rendering/railglass/aEastRear.png). Idle panels hidden before movement. |
| AB | RP only. Removing the height guard and using X 180° and Z 90° worked in both directions. Re-entry was not verified for AB. |

### Diagnostic procedure

With X or Y activate only the matching BP and RP in a separate fresh classic flat world. The BP uses stable `@minecraft/server` 2.12.0. It changes terrain, game rules, game mode, the HUD and the player's camera. The command form is `/scriptevent rg:lab start`. Replace `start` with each following action as needed.

1. Run `start`, `cart 5.5`, `ride` and `go`. Let the sampler finish 220 ticks, then use `front`, `side`, `normal`, `exit` and `rear`. Use `log` before the next run to drain the 420-row buffer. The same rows appear in the content log prefixed with `[railglass]`.
2. Use `cart 35.5` and `back` without a rider. In Y the board faced away after leaving the rail. Use `lift`, wait for landing, then `jump 24.5`. The panel was readable again and the large horizontal reposition had not added the entire jump to the trip.
3. Repeat the first launch. Once the cart stops, use `exit` and `lift`. In Y the unoccupied cart fell from −53.5 to −60 at fixed X and Z. Use `log`, then `clear` to remove the lab cart and reset the HUD and camera. This does not undo terrain or rule changes.

The cyan and amber readings come from the same expressions in every build. Two control rows are exclusive to the lab. Blue divides traveled distance by a window of at least 0.4 seconds. Purple is the magnitude of `q.modified_distance_moved` rounded to a tenth. Purple still showed 000.0 at the 35.4-block stop. The X and Y scripts both measured ±8 blocks per 20 ticks in straight 60-tick spans. Blue showed 3.9 or 4.0 in some moving frames. AB's instantaneous cyan value varied and reached 10.6 in a captured frame. The frame and tick samples were not synchronized, so they do not establish a per-tick error or a speed limit. Treat this as visual feedback. Use separate server-side measurements for scoring and persistent records.

[Tick samples and frame readings](../results/railglass.json) · [Native trace](../../../native-notes/addon-runtime/railglass.md)
