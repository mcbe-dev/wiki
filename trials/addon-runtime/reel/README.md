# Weighted flipbooks and saved block colors

[Captures](../../../static/img/rendering/reel/) · [Results](../results/reel.json) · [Native trace](../../../native-notes/addon-runtime/reel.md)

Windows retail 1.26.71.1. Separate Creative flat worlds, experiments off, clear noon, one player, no other packs. The block format and minimum pack engine are 1.26.70. All 16×16 static lenses and 16×64 strips are generated here. No original game images are included.

## Two usable examples

From the repository root with the regular dependencies installed, supply **new** output folders.

```sh
node trials/addon-runtime/reel/build.mjs gem reel-gem
node trials/addon-runtime/reel/build.mjs signal reel-signal
```

- `reel-gem/reel-gem.mcpack` changes the appearance of vanilla diamond blocks. Use this RP by itself. Place several blocks next to each other. Each face keeps its colored center as a white dot moves. `terrain_texture.json` lists three paths under `diamond_block.textures.variations`. The three flipbooks share `atlas_tile`. Use variant numbers 0 through 2 in list order. The file names run zinc, amber, iris, deliberately out of alphabetical order.
- `reel-signal/reel-signal.mcaddon` provides one custom block and uses stable `@minecraft/server` 2.12.0. Activate its BP and RP, run `/give @s reel:signal 16`, then place by hand. `beforeOnPlayerPlace` rolls once and sets `reel:color`. The base material maps 0 to cyan. Two permutations map 1 and 2 to amber and purple. Each uses a separate atlas key with its own strip. Look at a block within six blocks and run `/scriptevent reel:inspect now` to read the stored number. The optional readout writes `AW reel` and the block coordinates to the local content log. Repeating a color is possible.

Choose the first design for location-dependent variety. Use the second if gameplay needs the color, or players should be able to replace a block at a fixed position and roll again. Random selection in the second example is tied to player placement. A command that sets an explicit color does not need that callback.

## Diagnostic walls

```sh
node trials/addon-runtime/reel/build.mjs stock reel-stock
node trials/addon-runtime/reel/build.mjs custom reel-custom
```

These are diagnostic builds. Both intentionally include two rows that log bad outer indices. They share a resource UUID. Use each in its own **disposable** flat world, with its own loose pack files and world lists. Avoid stacking them or relying on a cached global import. The stock wall uses a vanilla RP override, the custom wall uses a BP and RP with no script. Both contain a different tile key per row. No file path is reused across rows.

For each of the rows below, fill X 1 through 16 at Z 11, Y from 89 down to 80. Replace only the block ID between the two worlds. Face the north sides of the wall. The first three commands below demonstrate a single row, the camera and its reset. Set up a standing platform near the wall before running the camera command. The coordinates must be empty.

```mcfunction
/fill 1 89 11 16 89 11 minecraft:iron_block
/camera @s set minecraft:free pos 9 85 0 rot 0 0
/camera @s clear
```

| Y | Vanilla block | Custom ID | Binding | Moving in each wall |
| --- | --- | --- | --- | --- |
| 89 | iron_block | reel:still | Weighted static colors | 0/16 |
| 88 | gold_block | reel:once | One strip, no indices | 16/16, all cyan |
| 87 | diamond_block | reel:variant | Variant 0, 1, 2 | 16/16, three colors |
| 86 | emerald_block | reel:index | Outer 0, 1, 2 | 16/16, all cyan |
| 85 | lapis_block | reel:both | Outer and variant both increment | 8/16, cyan only |
| 84 | coal_block | reel:middle | Only variant 1 | 2/16, amber only |
| 83 | cobblestone | reel:outer | Plain path array, both increment | 16/16, all cyan |
| 82 | obsidian | reel:shuffled | Declare variants in order 2, 0, 1 | 16/16, three colors |
| 81 | brick_block | reel:strip | The terrain paths point to the strips themselves | 16/16, three colors |
| 80 | redstone_block | reel:plain | One path, one strip | 16/16, all cyan |

All rows except `outer` and `plain` have three equally weighted paths in a single outer slot. The stock brick block uses the atlas key `brick`. The incorrect indices 1 and 2 on both `index` and `both` produced four errors per load. An omitted variant with one valid outer index bound one strip across all three colors. Selecting only variant 1 retained static marks at the other two colors. The rotation of individual obsidian faces can change the position of a corner mark even within one frame.

Wait for the UI to clear. Capture multiple frames with the same camera. Replace the complete wall with air, confirm it disappears, fill it again and take another pair of frames. Save and leave, enter again and repeat without filling. Each diagnostic wall retained the same 160 center colors through all of these steps. For `gem` the entire wall was diamond blocks. All 160 dots moved between the two selected captures. This records distinct frames, without claiming an exact time difference from screenshots alone.

## Saved state

Place a solid backing at Z 12. Face +Z and use the signal item to place a row at X 4 through 13, Y 84, Z 11. For the clean comparison the player stood at Z 10.5 looking at each cell, ran the inspection command, then stepped out of the shot. The first approach from Z 8.5 had also placed blocks in front of the intended row. We cleared the foreground and kept the row at Z 11. Only its unobstructed frames and reads were used for the comparison.

Save and rejoin. Read all ten blocks, then remove the middle four at X 7 through 10 and replace them by hand. Compare the original, rejoined and replaced images with the recorded state values. The screen order runs from X 13 at left to X 4 at right.

## Recheck offline

```sh
node trials/addon-runtime/reel/measure.mjs
node --test scripts/reel.test.mjs
```

The 1700×900 PNGs are unscaled crops beginning at (110,67) in a 1920×1034 client area. `measure.mjs` uses the same PNG reader as the Lumen trial. It classifies 5×5 center patches by hue and checks the four inset corners for white marks. The corner numbers start at the upper left and run clockwise. A dash means that no white mark was found. This compares the visible north faces at one distance. Other viewing distances, inventory icons, different pack priorities and other client builds remain open.
