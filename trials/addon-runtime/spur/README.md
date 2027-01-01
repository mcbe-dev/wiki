# Spur

A directional selector for four short circuits. In an empty directory build, the playable version is a single behavior pack. Uses vanilla materials. No resource pack, experimental toggle, setup command or polling loop in the playable version.

## Play

From the repository root with Node.js 22+ and installed dependencies, use a new output directory.

```sh
node trials/addon-runtime/spur/build.mjs spur-play
```

Apply the behavior pack in `spur-play/Spur.mcpack`. Combine a lever, a redstone block and an iron ingot in any order. Place the blue selector on a flat floor. Starting on each of its four horizontal faces, lay two dust pieces and then a lamp. Keep the four lines apart. You can also replace each first dust piece with stone. With a command-enabled practice world, `/give @s spur:selector` skips the recipe.

Use the selector with an empty hand. Its top changes from blue (off) to red (east), gold (south), emerald (west), diamond (north), then blue again. The active side looks like glowstone. These are world directions. Each active step sets the output and strong face to the same direction, at strength 15. The off step has four connected faces, no strong face and power 0. The script changes one state. It does not place neighboring blocks.

## Reproduce

Windows release 1.26.71.1, English UI, local flat Overworld, mouse and keyboard, multiplayer and experiments off. Block format 1.26.70 and stable `@minecraft/server` 2.12.0. The demo was built in a separate world. We loaded the unpacked files listed by the build and verified the archive contains those bytes. Shell import and phones were not tested.

The diagnostic version overwrites blocks and creates temporary fixtures between X −19…19 and Z −19…11 at Y −56 and −55. Use a **new disposable flat world** with commands and this BP only. Stand near the center in the Overworld, with all cells loaded. All plans use a smooth stone base.

```sh
node trials/addon-runtime/spur/build.mjs spur-lab lab
```

- Run `/scriptevent spur:test wire`, then repeat with `feed`, `side`, `sideon`, `through` and `last`. Wait for 20 `SPUR` chat rows (+40 ticks) between commands. The center is placed first in `wire` and after its wires in `last`. In `through`, stone replaces the inner wires. In `sideon`, power the north end of the north–south line east of the block. In `feed`, point dust straight into the block from the east, with a separate wire and lamp to the west.
- Following `last`, run `/scriptevent spur:test change 1`, then `change 2`, `change 3`, `change 4`, `change 0` and `fresh 1`. Wait past tick 60 after each. The last command inserts air before re-placing each variant. `pivot` changes face or level directly. `spin` alternates Y rotations 0° and 90°.
- Use `rack` and `rackon` for the two visual comparisons on an otherwise empty floor. The block is west of each line. From left to right the top row is plain, consumer, consumer + conductor, propagating consumer + conductor. Below it are east 0, east 15, west 15 and east 9 without a strong face. Extra floor outside the fixture in the screenshots was prepared with commands.
- Use `selector` on an empty floor to set up the switch and lamps at X/Z 0. Use `poll` after each empty-hand use and after rejoining, without rebuilding the fixture. Read the chat after 20 ticks. In the playable version, use ordinary crafting and placement instead. North is up in the camera captures.
- `near` reads the block state. `far` reads a different API and position. Early samples can disagree. The +1, +10 and +60 sampling points are not a bound on circuit latency.

[Results](../results/spur.json) · [Native trace](../../../native-notes/addon-runtime/spur.md) · [Screens](../../../static/img/rendering/spur) · [Checks](../../../scripts/spur.test.mjs)
