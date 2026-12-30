# Skein

[Guide](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/particles.mdx#moving-individual-points-after-emission) · [Unscaled crops](../../../static/img/rendering/skein) · [Readings](../results/skein.json) · [Native notes](../../../native-notes/addon-runtime/skein.md)

For the moving wireframe use **cage**. From the repository root, use Node.js 22+ with the project dependencies installed. Pick a new output folder.

```sh
node trials/addon-runtime/skein/build.mjs cage skein-demo
node --test scripts/skein.test.mjs
```

Enable the single `skein-cage.mcpack` resource pack in a local Creative world with commands. Face south (+Z) and use `/particle skein:cage ~ ~2 ~5` once in open space. It requests 192 points along 12 edges and expires at 24 seconds. Wait for it to disappear before repeating at the same spot. The RP has one particle definition and one original texture. No script, BP, function or world changes are required.

## What was tested

2026-12-30, Windows x64 release 1.26.71.1, local flat Creative worlds with commands, experiments and multiplayer off. Particle format 1.10.0, manifest minimum 1.26.70, no Script API. One fresh world per variant. We enabled unpacked packs with the world pack lists, then checked every archived entry against the installed files and a fresh build. OS file association and import were not tested. No ContentLog file was available. Only the images, pack data and static code underpin these findings.

The following **lab variants replace the blocks in a 27 × 27 × 27 room**, teleport the player, change the camera and hide the HUD. Use a separate disposable world for each. Enable both generated packs. Set peaceful difficulty, clear weather, noon and daylight cycle off. Disable command feedback. Run the indicated function as the local player once. Repeat in a new world if needed. Use `/camera @s clear` and `/hud @s reset` to restore the view. These commands do not restore the replaced blocks.

```sh
node trials/addon-runtime/skein/build.mjs bench skein-bench
node trials/addon-runtime/skein/build.mjs dial skein-dial
node trials/addon-runtime/skein/build.mjs precision skein-precision
node trials/addon-runtime/skein/measure.mjs
```

All three charts use a camera at `0.5 94 9.5 rot 0 180`, looking at the plane z = 0.5. All PNGs are the original 1700 × 900 crops from (115, 84) in a 1930 × 1067 view. Measure reads the checked-in images at that size. Its colour and position thresholds are specific to this run.

## Bench

Run `/function skein/board`. The six requested points in each cell have successive lifetimes from 180 through 185. The tint runs from red to cyan with lifetime. In row 1, A has the initial X spread only, B sets relative X to zero, C sets it to 0.42 and D reverses the sequence. At the centre line there are six coloured runs, one at x = 680, one at x = 1067 and six in reverse order respectively. A single visible run cannot tell how many points coincide.

In rows 2–7, A calculates relative X from the individual lifetime, B sets the same value in the update expression, C sets it in the render expression and D reads the shared counter used for the initial spread. A and B keep six distinct X positions. C and D show one spot at the positive end.

- Rows 2 and 4 start spread out. Rows 3 and 5 start together. Rows 4 and 5 move the initialization entry below motion in JSON.
- Row 6 omits local space and row 7 sets position to false. This compares stationary command emitters only.
- Compare `bench-spread`, `bench-hold` and `bench-return`. For `bench-turned` set the camera to the same position with yaw 0, then restore yaw 180. The three forward images have identical bytes.

## Dial

Run `/function skein/dial`. Look after a short wait, then about six and twelve seconds later. In each cell, height separates the same six lifetimes. A, B and C use the same three methods as in Bench. D calculates a value in X and uses it again in Y. Rows 1 and 2 are fixed, with opposite signs. Rows 3 and 4 flip X every six seconds. Row 4 also reverses the component order.

`dial-early`, `dial-late` and `dial-early2` show all 16 × 6 points each. In C3 and C4 all six colours share x = 1110–1111, then x = 940, then x = 1110–1111. A, B and D show diagonals, each width about 170 pixels. Using the render expression for X did not remove five points. It put all of them at one end.

## Integer lifetime probe

Run `/function skein/precision`. Read left to right and top to bottom, 16 columns spanning 64 to 255 seconds. Each cell is a separate emitter with one point. The commanded position and reference literal are fixed by the generator, independently of the lifetime returned to the expression. The lit letter selects the comparison. Each phase lasts six seconds. Read the first cycle before any point expires.

| Phase | Comparison against the integer literal | Lower | Equal | Higher |
| --- | --- | ---: | ---: | ---: |
| A | raw lifetime | 7 | 177 | 8 |
| B | floor of lifetime | 7 | 185 | 0 |
| C | floor after adding 0.5 | 0 | 192 | 0 |

Red means lower, green equal, blue higher. A repeated with the same image. In B the missed values are 72, 104, 144, 163, 195, 208 and 227. The [native notes](../../../native-notes/addon-runtime/skein.md) explain the single-precision conversion. A test independently predicts every affected value and direction from the arithmetic. This only covers small positive whole seconds.

## Reproducing the cage views

For the black background use a disposable world. The first lines match the chart room and **replace blocks**. The demonstration command above does not need this room. Each camera below has its own run. Record the empty room, trigger one effect, then wait until it clears before changing the camera and triggering the second.

```mcfunction
/tp @s 0.5 82 0.5 0 0
/fill -13 81 -13 13 107 13 black_concrete hollow
/hud @s hide all
/camera @s set minecraft:free pos 0.5 96.4 6.5 rot 21.8 180
/particle skein:cage 0.5 94 0.5
```

Use `/camera @s set minecraft:free pos 0.5 95.7 5.2 rot 19.89 180` for the closer `near` run. The lower edge touches the crop in `near-rise` and is partly outside it in `near-wave`. The empty room, first clear frame and final frame match byte for byte within each room view. `near-last` contains points in the 23.209–23.722 second request window. `near-gone` has none in the 24.712–25.155 second window.

For the open field, use the flat world at night. Start the second emitter about 5.8 seconds after starting the first. The first appears on the left of the image.

```mcfunction
/camera @s clear
/tp @s 28.5 -60 2.5 0 0
/time set 13000
/camera @s set minecraft:free pos 28.5 -56.7 2.5 rot 10.65 0
/particle skein:cage 30.9 -57.9 9.0
/particle skein:cage 26.1 -57.9 9.0
```

In order the field images show neither, left, both, both again, right, neither. The two empty sky images differ slightly. The JSON records wall-clock intervals around capture requests, including a state check. For the room runs timing starts after the command returns. For the field it starts before requesting the first command. The `field-fire` interval marks the second command. These are not tick boundaries.

## Checking the motion

`measure.mjs` reads exact gold, cyan and blue samples every third pixel to find the occupied halves. `project.mjs` independently constructs four lines per axis with 16 positions each. Eight corners belong to three edges, leaving 176 distinct positions. It uses chart spacings to estimate focal lengths, then projects the transformed points into each view. A hit requires the sum of absolute RGB differences at the projected centre to be below 45. Any axis colour can win at a shared corner.

For every visible cage the script searches ages from 0 to 23.99 in 0.01 second steps without looking at the time log. It reports the first maximum and the best score more than 0.20 seconds away. The zero-hit half in a single-cage outdoor view has no estimated age. Across 17 visible cages in 15 images, 2,912 of 2,989 projected centres inside the crop matched the expected colour. `cage-full` scored 175/176. The paired estimates differ by 5.77 and 5.80 seconds. The fits support the intended motion. Overlap, occlusion and finite point size prevent a particle count or tick-accurate timing.

In the pack, `max_lifetime` encodes indices as 64–255 seconds. The separate expiration expression removes points at 24 seconds. Use a common elapsed-time divisor for normalized animation. Do not use this scheme where an existing lifetime, curve or flipbook depends on the original maximum. Continuous emission, moving attachments, other rendering paths, mobile and remote clients remain untested.
