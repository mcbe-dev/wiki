# Elbow · Rotating a six-face pipe

[한국어](https://wiki.mcbe.dev/content/blocks-reports-definition/#rotating-scripted-pipe-connections) · [English](https://wiki.mcbe.dev/en/content/blocks-reports-definition/#rotating-scripted-pipe-connections) · [Evidence](results/elbow.json) · [Native analysis](../../native-notes/addon-runtime/elbow.md)

## Try the standalone copy

1. With the repository dependencies installed, run `node trials/addon-runtime/elbow.mjs Elbow.mcaddon demo` from the repository root. Each run generates fresh pack IDs. Choose an unused output path.
2. Enable the included BP and RP together in a fresh single-player Creative world with commands on. Face a cardinal direction toward a large open area. Run `/scriptevent aw:elbow start` to compare two copies seven blocks ahead. The left uses saved flags. The right rebuilds all six flags from neighboring blocks. Look down from above the display to compare the arms.
3. Replace `start` with `0`, `90`, `180` or `270` to change the angle. Use `clear` before moving away or leaving. While the area stays loaded the pack also attempts cleanup after 900 ticks. It skips blocks with a different type or state. It cannot distinguish an identical replacement or recover its in-memory list after a world reload.

![Saved and rebuilt faces at 90°](../../static/img/design/addon-runtime/elbow/demo.png)

This demo places ten actual custom blocks in clear space. It does not move the player or camera, change game rules or set a floor. The floor, wall and camera in the screenshot were set up in a disposable world. The packaged scripts are [elbow.js](elbow.js), [elbow-shape.js](elbow-shape.js) and [elbow-repair.mjs](elbow-repair.mjs) copied as `elbow-repair.js`.

## Reuse the repair

Call `repair(dimension, min, size)` in a writable phase once the structure is present. Use the **placed** dimensions. At 90° or 270°, exchange X and Z before calling this helper. The example accepts up to 512 input cells. Adjust the block identifier and state prefix together. The test connects identical types only. A pipe with filters or one-way ports needs its own compatibility predicate.

Include every affected cell, even a removed pipe. The helper reads one more layer to determine the other arms of the adjacent pipes. If a read fails, retry the whole box after loading the area. Writes are not atomic. Run the repair again after any subsequent edits.

## Reproduce the controls

- Run `node trials/addon-runtime/elbow.mjs ElbowLab lab`. Install its single BP and RP in a different disposable flat world. It replaces blocks around the origin, changes game rules and moves the player and camera. Keep the measurement and demo packs separate.
- Run `/scriptevent aw:elbow start` once. The [measurement script](elbow-lab.js) creates a temporary memory structure, places it through the Script API and `/structure load`, and logs the rows described in [the trace](results/elbow.json). Wait for `done` with 32 staged and 16 direct trials. Use `/scriptevent aw:elbow clear` to delete the memory copy and reset the camera and HUD. Discard the world after use.
- For the exterior comparison, move the player off the board with `/tp @s 7 66 8` and use `/camera @s set minecraft:free pos -1.5 74 8.2 facing -1.5 66 6` before clearing. The colored floor marks the footprint. Outside the orange area one branch is missing and another extends into air. The same positions next to lime have been repaired.
- Run `node --test scripts/elbow.test.mjs` to compare each observed pipe with an independent six-neighbor calculation, check repeated trials and inspect the standalone archive.

The original question concerned the structure block UI. The measured routes were immediate, unmirrored script and command placement on Windows retail 1.26.71.1 with stable `@minecraft/server` 2.12.0, block format 1.26.70 and experiments off. Manual UI loading, animation, multiplayer and mobile were not measured.
