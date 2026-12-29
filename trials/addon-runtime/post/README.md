# Checkpoint

Build from the repository root after `npm ci --omit=dev` with Node.js 22 or newer. Use a new folder for each command.

```sh
node trials/addon-runtime/post/build.mjs demo checkpoint-lab
node trials/addon-runtime/post/build.mjs block checkpoint-tile
node --test scripts/post.test.mjs
```

The `block` build produces `checkpoint-block.mcaddon` with just the painted stop block, texture and names. The `demo` build adds the measuring script and twelve lookalike actors. The packs share UUIDs so use one build at a time. Both have an engine minimum of 1.26.70. Only the demo needs stable `@minecraft/server` 2.12.0. Neither modifies the player definition.

## A fixed checkpoint

In a clear doorway of a test world, run `/setblock ~ ~ ~4 post:stop keep` and `/setblock ~ ~1 ~4 post:stop keep` without moving between commands. Check both results. The two blocks occupy adjacent cells in the +Z direction from you, regardless of where you look. You can remove them individually by targeting them in Creative. This is ordinary block collision. It does not protect an area from players able to remove blocks. An animated attendant can stand alongside the opening.

## Measuring passage

Use the demo in a new, local, flat Creative test world. Turn commands and content file logging on and experiments off. Stay on the ground with no effects. The lane consumes empty space eight blocks above you, leaves a permanent platform and moves your character. Discard the test world afterwards.

1. Run `/scriptevent post:build lane` once. Stay in the same dimension. For the actor-only control issue `/scriptevent post:pair all` and wait for “Actor pairs complete.” Each row places a probe at local Z=4 and a plain marker at 4.5. Six subsequent ticks give position and velocity changes with no walking input.
2. Type `/scriptevent post:walk zero`. Wait for the action bar, then hold forward for at least three seconds without moving the mouse, sprinting, jumping or flying. Release it after the result. Change `zero` to another row from the table. The harness teleports only before each walk. It never writes velocity during sampling.
3. After releasing forward use `/scriptevent post:view side` for the fixed side camera. The walker starts on the right. Yellow marks the original checkpoint. A new walk clears this camera. To remove the last probe and return to the start run `/scriptevent post:reset clear`. To restore the view alone use `/camera @s clear`.
4. To repeat the walks in Survival, change only `/gamemode survival @s` before the walk and restore Creative afterwards. Save and leave, then inspect `AW post` lines. Ignore interrupted samples. A complete walk has 48 positions over 47 tick intervals, with 0 input misses. The final screenshot after release can be later than the last position sample.

| Row | Push-through | Pushable by entity |
| --- | --- | --- |
| `air`, `block` | no actor | empty control, two solid blocks |
| `plain`, `zero`, `one` | omitted, 0, 1 | omitted |
| `loose`, `slide0`, `slide5`, `slide1`, `slide2` | omitted, 0, 0.5, 1, 2 | empty object |
| `none` | 0 | mode none |
| `brace0`, `brace5`, `brace1` | 0, 0.5, 1 | default mode, self scale 0, other scale 1, strength 0.4 |

Each walk path entry is [player Z, current marker Z] relative to the start. For the controls the reference stays at 4. The game supplies both widths via `getAABB().extent.z` for actors. `overlap` counts samples with a center distance below the sum of half-widths minus 0.0001. `crossed` records the first positive difference and `cleared` requires the entire player to be past the marker. These tests assume the measured lane alignment. Pair entries use [probe Z, reference Z, probe Z velocity, reference Z velocity] relative to the initial probe position.

[Walks and pairs](../results/post.json) · [Native trace](../../../native-notes/addon-runtime/post.md)
