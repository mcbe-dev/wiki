# Windspire

Four models share a rotor animation. The visible model changes when the camera passes the chosen thresholds. Tested on Windows Bedrock release 1.26.71.1, keyboard and mouse, two local flat Creative worlds, cheats on, experiments off, only the BP and RP of the corresponding build. The pack minimum is 1.26.70. The behavior entity uses 1.21.90, client entity 1.10.0, geometry 1.16.0, animation and render controller 1.8.0.

## Scriptless windmill

Use Node 22+ in the wiki root after installing dependencies. Use different empty output directories for the release and lab. Run `node trials/addon-runtime/windspire/build.mjs OUT`. Import `OUT/Windspire.mcaddon` and activate both parts in a new flat world. The BP adds the entity and the RP selects one of four geometries with [a geometry array](https://learn.microsoft.com/en-us/minecraft/creator/documents/animations/animationrendercontroller). The near, middle, far and outline models contain 157, 68, 29 and 14 cubes. They use the same atlas and a `rotor` bone rotating at 22 degrees per second.

On level ground, `/summon aw:windspire ~ ~4 ~10` places the hub four blocks above the ground. The small collision box is at the hub. The visual base has no physical foundation. To match the [release frames](../results/windspire.json) exactly, start on the flat surface at Y −60, use a clear site and run these commands once.

```mcfunction
tp @s 0.5 -60 0.5 0 0
summon aw:windspire 0.5 -56 11.5
camera @s set minecraft:free pos 0.5 -56 1.5 rot 0 0
```

1. Look at the hub, mast and sail bands. Change only camera Z to 1.49, −8.5, −8.51, −18.5 and −18.51. The six samples span distances 10, 10.01, 20, 20.01, 30 and 30.01 with visible levels 0, 1, 1, 2, 2 and 3. The diamond and teal mast inlay disappear first. The middle level still carries crossbars across the sails. The far level retains colored tips. The outline has plain sails.
2. Set camera Z to 3.5. Keep it there while running `/tp @s 25.5 -60 11.5 0 0`. The near ornament remains even with the player 25 blocks to the side. Set camera Z to −21.5. The outline appears. Use `/camera @s clear` to return to the player.
3. The tested archive is recorded by SHA-256. Build timestamps can change zip bytes. Compare the unpacked contents when rebuilding. Both inner archives matched the installed 10 RP and 3 BP files.

## Instrumented pack

Run `node trials/addon-runtime/windspire/build.mjs LAB lab`. Copy the generated pack folders and two world pack lists into a fresh test world while closed. This variant adds a stable `@minecraft/server` 2.12.0 script that positions a free camera and records the requested offsets. Use only one windmill in the test area. Use `/scriptevent windspire:camera 10` for a frontal shot, `/scriptevent windspire:camera 8 6` for an oblique shot, `/scriptevent windspire:camera log` for the last 40 camera commands in this session and `/scriptevent windspire:camera clear` to restore the normal view. Wait for the image to settle after each jump. The recorded offsets are the requested values, not a client camera telemetry stream.

The hub marks the geometry selected by `q.lod_index(10,20,30)`. Teal, amber, pink and violet represent 0, 1, 2 and 3. Read the three lower cells from **screen left to right** with the free camera looking along +Z.

| Cell | Expression | What to check |
| --- | --- | --- |
| Left | `q.lod_index(10,10,30)` | Just above 10 it jumps from 0 to 2. |
| Center | `q.lod_index(20,10,30)` | Up to 20 it stays at 0. Just above 20 it jumps to 2. |
| Right | [`q.distance_from_camera`](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_distance_from_camera) with ordered `<=` comparisons | This cell matches the hub in all 42 visible frames. |

The [record](../results/windspire.json) gives offsets and zero-based pixel coordinates in each [PNG](../../../static/img/rendering/windspire/). At an angle the center pixel may hit the rim. Use the listed vertical hub sample instead. For the cells, sample at X = 400 minus the spacing, 400 and 400 plus the spacing at the listed row. The test compares each point to the closest reference RGB color. The two missing models have null readings. The 72, 80 and 92 block samples establish a limited visible range in this setup. No exact culling rule, frame-time effect, mobile result or remote multiplayer behavior was measured.

Run `node --test scripts/windspire.test.mjs` to validate the generated files and re-read the captures. See the [native notes](../../../native-notes/addon-runtime/windspire.md) for the ordered scan and equality branch.
