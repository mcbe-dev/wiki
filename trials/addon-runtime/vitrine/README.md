# Vitrine

A single BP for manually placed display glass, with optional blast cancellation for one marked Overworld exhibit. Intended for a trusted single-player gallery. It uses vanilla glass textures and leaves vanilla entity definitions intact.

## Play

Use Node.js 22+ at the repository root with dependencies installed. Give the builder a new output path.

```sh
node trials/addon-runtime/vitrine/build.mjs vitrine-play
```

Turn on `vitrine-play/Vitrine.mcpack`. On Windows release 1.26.71.1 we loaded the files unpacked in a fresh local flat world, with experiments off. The binary archive contains those same files. We did not test operating-system file association. Format 1.26.70, stable `@minecraft/server` 2.12.0.

1. Combine glass with one iron nugget in the 2×2 grid. Place the result **by hand** in front of the object. The block records the placing player's ID. Enclose every reachable angle if the object needs protection on several sides. The screen intercepts interaction too. Use a real opening for a usable vehicle.
2. In Survival use an amethyst shard on your glass to mark or unmark it. Only one Overworld marker is available. Reclaim your panel by using an iron nugget on it. This clears its mark and returns one item when tile drops are enabled. The tool items are retained. A block placed by command has no recorded owner.
3. A marked panel must still be loaded and armed. At least one affected block in the same dimension must fall within four blocks of the marker on **each** axis. This cancels the whole event, possibly beyond the box. It does not inspect the TNT center. An empty affected list cannot trigger the test. Side routes, other damage sources and removal of a support can still break exhibits. A forced block replacement can leave a stale marker. This example does not implement a server permissions system or a marker recovery command.

## Repeat the measurements

The other build erases the nearby fixture, non-player entities and player inventory. Use **only** a new disposable flat Overworld with this pack, commands enabled and a sole test player. Use an empty area near X/Z 0 with Y -55 clear, daytime, mob spawning disabled and normal drops. No setup runs at world load.

```sh
node trials/addon-runtime/vitrine/build.mjs vitrine-probe lab
```

1. Run `/scriptevent vitrine:test set armor_stand cancel`. Substitute painting, boat, minecart or cow. Use the painting once on the stone support before arming. Wait for a clear target. For the cart, run `/tp @e[type=minecart,r=7] 0.5 -53.75 0.5` after setup and let it settle. In the pilot it spawned below the fixture. With a deny floor, temporarily replace the floor with smooth stone to hang the painting and then put deny back. Check that the entity exists.
2. For sword rows give yourself a diamond sword before arming. Use `/scriptevent vitrine:test arm`, then `/scriptevent vitrine:test read before`. Inspect the target, aim and block. Make one normal attack or a short burst on a stand. Use `/scriptevent vitrine:test read after` after about 0.7 s. Read the two VT chat rows. `n` counts requested presses. A removed object cannot receive the rest of a burst.
3. Repeat on fresh fixtures with modes `open`, `cancel`, `case`, `adventure` and `deny`. Compare bare-hand taps, then a separate `/scriptevent vitrine:test damage` instead of attacking. In the panel test hold attack bare-handed for about 2.12 s with glass, case or barrier in front, read once, release, then attack once more and read again. The post-attack drop list is a snapshot of nearby items.
4. For TNT, reset a smooth stone floor at Y −56 over obsidian at −57 and enable TNT. Set and hang a new painting for each mode. Use `case`, `filterblast` and `cancelblast`. These put three display blocks at X 0, Z 2 from Y −55 to −53. The latter two modes inspect the same lab region. Only the later lab build contains those two handlers. Arm, read, stand at least eight blocks away, run `/summon tnt 0.5 -55 4.5`, wait for the fuse, then read. Repeat open and with a barrier. No gameplay marker is active during the lab comparison.
5. In the **playable** build, hang a painting on the south face of (0, −54, 0). Place the crafted glass at (0, −54, 2) on a temporary pedestal. Mark it and test TNT at (0.5, −55, 4.5), then at (16.5, −55, 4.5). Save and rejoin. Test the near case, unmark and repeat. The final gallery uses three exhibits at X 6, 9 and 12 and the middle mark.

The first lab recorded direct interactions, panels and three TNT controls. The next added a scoped explosion handler and repeated the case control. The playback build added opt-in marking to the original owner-based recovery. The checked-in lab combines those pieces. The unmarked diagnostic fixtures do not activate the gameplay handler.

[Readouts](../results/vitrine.json) · [Native trace](../../../native-notes/addon-runtime/vitrine.md) · [Screens](../../../static/img/rendering/vitrine) · [Checks](../../../scripts/vitrine.test.mjs)
