# Crystal particles in a dark room

[Recorded samples](../results/lumen.json) · [Original client crops](../../../static/img/rendering/lumen/) · [Native notes](../../../native-notes/addon-runtime/lumen.md)

Windows retail 1.26.71.1. Four local Creative flat worlds, cheats on, experiments off, clear noon, no other packs. Each run used its own world-local packs. The three labs reuse the same UUIDs and version. Do not stack them or rely on an earlier global import. Use the loose files and world pack lists produced in each output folder in a **different, disposable** test world. For the labs, use a single player with permission to run commands.

## Resource pack only

Run this at the repository root after installing the normal dependencies. Supply a new output folder.

```sh
node trials/addon-runtime/lumen/build.mjs sparks lumen-demo
```

Use `lumen-demo/lumen-sparks.mcpack` on its own. It includes six effects and original textures. In a dark room, face +Z with space ahead, then try one command at a time. Each effect lasts 16 seconds. Wait until it clears before using the same spot.

```mcfunction
/particle lumen:control ~ ~2 ~3
/particle lumen:ember ~ ~2 ~3
/particle lumen:shade ~ ~2 ~3
/particle lumen:star ~ ~2 ~3
/particle lumen:halo ~ ~2 ~3
/particle lumen:stack ~ ~2 ~3
```

[All six effects](../../../static/img/rendering/lumen/sparks.png) were also spawned side by side with commands, without a script. In that capture the camera was at `8.5 85 0.5`, rotation `0 0`, with a light gray concrete shell from `-4 80 -3` through `20 90 12`. The exact six commands are under `sparks` in the results. The game option was 2. Only the labs have an independent mode indicator.

| Effect | Change from the previous effect |
| --- | --- |
| `control` | Set the MER array to zero. Use `particles_alpha`, omit lighting. |
| `ember` | Change the array to `[0,255,0]`. |
| `shade` | Include `minecraft:particle_appearance_lighting`. |
| `star` | Return to the unlit definition and switch to `particles_add`. |
| `halo` | Draw a translucent halo in the sprite. |
| `stack` | Emit six copies in one place. |

The first two were both bright in the [Fancy lab](../../../static/img/rendering/lumen/fancy-parade.png). Only the second was bright in [VV](../../../static/img/rendering/lumen/vv-parade.png) in that pair. With [bloom off](../../../static/img/rendering/lumen/vv-parade-bloom0.png) the painted halo was still visible. Six copies lost color at the center.

## Labs

```sh
node trials/addon-runtime/lumen/build.mjs room lumen-lab
node trials/addon-runtime/lumen/build.mjs paths lumen-paths
node trials/addon-runtime/lumen/build.mjs noflag lumen-noflag
```

The BP uses stable `@minecraft/server` 2.12.0. Use flat empty air overhead. The script checks a 25 × 11 × 16 space starting eight blocks above your feet, builds a **permanent** room there, teleports you inside and sets the camera. Keep the same world session open for each series. Freeze time at noon and use clear weather. Enable file logging if you want the `AW lumen` records. Start with

```mcfunction
/scriptevent lumen:room build
```

Replace `build` with a view below. Wait for “Lumen ready” and capture before the particles expire. Allow 20 seconds between commands that spawn particles. A guard waits 340 ticks from the last spawn. For a bloom pair, change the setting while the **same** effect is still visible. Use `view` to restore the camera if needed.

| View | What to compare |
| --- | --- |
| `open`, `plates` | Roof open then shut. Two solid blocks share color bytes. MER emission is 0 on the left and 255 on the right. Both set `minecraft:light_emission` to 0. The initial build shows `open`. |
| `matrix`, `day` | Same grid in a closed room and with the roof open. |
| `ramp` | Seven values of G in a uniform MER array. |
| `blank`, `ember`, `lamp`, `lit` | Empty room, one particle, a light block, then both at the same place. The run used `minecraft:light_block_15`. The script logs which block it found. |
| `parade` | The six effects in the order shown above. Each effect ID also works as a view by itself. |
| `finish` | Clear the camera, remove the sign and clear test blocks. The room and floor remain. Use `/camera @s clear` if interrupted. |

In the room, the orange D is selected by `q.graphics_mode_is_any('deferred')`, the purple F by `q.graphics_mode_is_any('fancy')`. Start with VV on a supported device and repeat the grid in Fancy. Under `noflag`, the same files as `room` with only the RP's `capabilities` removed produced F despite the game option still reading 2. All 48 center samples matched Fancy. Check the sign and the blocks in addition to the option. The precise mode selection on other clients remains open.

Read each grid from the top in pairs of rows for `particles_alpha`, `particles_blend`, `particles_add` and `particles_opaque`. The first in each pair omits the lighting component. The second includes it.

- `room` and `noflag` use six columns. Compare no set, MER zero, MER with G=255, an RGB image with the same values, MERS with subsurface zero, and MER with roughness 255. All use the same color bytes.
- `ramp` uses 0, 1, 4, 15, 64, 128 and 255. Every row in the bloom-off VV capture had increasing green values across all seven samples. These are display colors, not a linear response curve.
- In `paths`, run `matrix` for the seven layouts in [paths.mjs](paths.mjs). The first five worked. In the last two, a misnamed set with the intended `color` and a loose green MER PNG without a set both stayed dim.

## What the measurements mean

The script waits 24 ticks after changing the room, samples five cells, runs the spawn step and samples the same cells 36 ticks later. Each pair in the log gives total light then sky light. The first three cells are the source, the neighboring cell toward the wall and the cell over the floor. All were zero under a closed roof with only particles. They read 15, 14 and 13 with the light block, with or without the particle. The script does not measure shader brightness.

The client area was 1920 × 1034. The PNGs are unscaled 1700 × 900 crops starting at (110,67). [measure.mjs](measure.mjs) averages 9 × 9 patches in image RGB, including a point 135 pixels to the right of the single sprite center, outside the roughly 103-pixel half-width. The single-particle, particle-with-light and six-effect bloom pairs used quality preset 2 and upscaling percentage 100 in both frames. The later matrix and path pairs also changed preset and upscaling when bloom changed. Use those for within-frame comparisons. The room photos are scene-specific, including any exposure changes. The API samples and bloom captures answer different questions.

```sh
node trials/addon-runtime/lumen/measure.mjs ember-bloom0:single ember-bloom1:single
node --test scripts/lumen.test.mjs
```

Run the measurement script without arguments to read every saved crop. The offline test checks the recorded files, it does not start Minecraft. Restore the initial graphics and logging settings after testing. None of these runs establishes RTX behavior, another platform, or interactions with additional resource packs.
