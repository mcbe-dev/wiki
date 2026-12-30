# Pennant

[One-sided signs](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/particles.mdx#one-sided-particle-signs) · [Captured images](../../../static/img/rendering/pennant) · [Readings](../results/pennant.json) · [Native notes](../../../native-notes/addon-runtime/pennant.md)

Build `post` to try the signs. From the repository root, use Node.js 22+ with the project dependencies installed. Choose a new output folder each time.

```sh
node trials/addon-runtime/pennant/build.mjs post pennant-demo
node --test scripts/pennant.test.mjs
```

Enable the single `pennant-post.mcpack` resource pack in a fresh Creative world with commands. These examples use only custom particles and the included arrow texture. Stand in open space, facing north (−Z). Place three markers once. First view them from the south, then walk around and turn back to face them.

```mcfunction
/particle pennant:south ~-2 ~1 ~-4
/particle pennant:mirror ~ ~1 ~-4
/particle pennant:pair ~2 ~1 ~-4
```

The first marker is visible only from the south. The second shows the reverse of the same image. The pair points to the viewer's right from either side. Use `/particle pennant:random ~ ~1 ~3` for a fixed random heading, or `/particle pennant:look ~ ~1 ~3` at a different spot to face the viewer. Each marker lasts 240 seconds. Wait for it to expire before reusing the same spot.

## Conditions and controls

The captures are from Windows x64 retail 1.26.71.1 in local flat Creative worlds with commands on, experiments and multiplayer off. The generator sets a minimum engine version of 1.26.70. Effects use format 1.10.0. There are no scripts. The laboratory entity uses format 1.26.70, its client definition and animation controller use 1.10.0, its geometry uses 1.12.0 and its animation uses 1.8.0. A separate fresh world loaded each set of unpacked files. Each archive's contents were compared to the corresponding packs in the saved world. Opening the archive through the OS was not tested.

| Build argument | World files | Captures | Purpose |
| --- | --- | --- | --- |
| `post` | RP only | `post-*` | Delayed second face and fixed directions |
| `signs` | RP only | `signs-*`, `instant-*` | Two fresh worlds with an immediate second face |
| `bench` | BP + RP | `grid-*`, `rig-*` | Three planes, material overrides and a rotating bone |
| `tilt` | BP + RP | `tilt-*` | Vectors near the vertical axis |

The variants reuse identifiers. **Use just one variant at a time.** The remaining procedures use disposable test worlds only. The two BP setups teleport the player, replace blocks with hollow 27×27×27 rooms, hide the HUD and set a camera. The manual layouts below also replace blocks. Keep the test areas empty. Restore the view with `/camera @s clear` followed by `/hud @s reset`.

## Trying just the rolling marker

For the locator comparison, use the `bench` BP and RP together in a new flat test world. You can summon the two rigs directly without running the room-building functions. The captures use the full four-rig setup described below. This shorter arrangement uses identical definitions and was not captured separately.

```mcfunction
/summon pennant:rig_c ~-1 ~4 ~-8 0 0
/summon pennant:rig_d ~1 ~4 ~-8 0 0
/event entity @e[family=pennant_rig] pennant:start
/event entity @e[family=pennant_rig] pennant:roll
/event entity @e[family=pennant_rig] pennant:flat
```

Face north, level with the center of the rigs. Pause after each event. Compare the top two rows, then remove only these two test actors with `/kill @e[type=pennant:rig_c,c=1]` and `/kill @e[type=pennant:rig_d,c=1]`. Reload the disposable world if you need to clear long-lived particles immediately.

## Rebuilding the sign boards

These are reproduction coordinates for the same spacings and camera distances. The trials compare directions within a board, not absolute world positions other than the origin control. Use a fresh flat world with air from Y = −10 to 108. Keep the player within the loaded area around X = 0, Z = 0. Build the origin room only in a disposable world where Y = 0 is accessible.

```mcfunction
/fill -13 81 -13 13 107 13 black_concrete hollow
/fill -10 -10 -10 10 10 10 black_concrete hollow
/tp @s 0.5 82 0.5 0 0
/hud @s hide all
/camera @s set minecraft:free pos 0 0 -7 rot 0 0
```

Check the empty origin. Then run these commands with `post` or `signs` enabled. The main board has 2-block spacing, 2.8 blocks between rows and a 7-block camera distance. The side board sits above it, out of the main view.

```mcfunction
/particle pennant:south -4.5 95.4 0.5
/particle pennant:north -2.5 95.4 0.5
/particle pennant:mirror -0.5 95.4 0.5
/particle pennant:pair 1.5 95.4 0.5
/particle pennant:angle 3.5 95.4 0.5
/particle pennant:look 5.5 95.4 0.5
/particle pennant:random -4.5 92.6 0.5
/particle pennant:random -2.5 92.6 0.5
/particle pennant:random -0.5 92.6 0.5
/particle pennant:random 1.5 92.6 0.5
/particle pennant:random 3.5 92.6 0.5
/particle pennant:random 5.5 92.6 0.5
/particle pennant:east 0.5 103 2.5
/particle pennant:cross 0.5 103 0.5
/particle pennant:west 0.5 103 -1.5
```

Wait for the delayed effect before checking both sides. Photograph the south view, north view, return, east view, west view and the origin from two axes.

```mcfunction
/camera @s set minecraft:free pos 0.5 94 7.5 rot 0 180
/camera @s set minecraft:free pos 0.5 94 -6.5 rot 0 0
/tp @s 6.5 82 7.5 90 0
/camera @s set minecraft:free pos 0.5 94 7.5 rot 0 180
/camera @s set minecraft:free pos 7.5 103 0.5 rot 0 90
/camera @s set minecraft:free pos -6.5 103 0.5 rot 0 -90
/camera @s set minecraft:free pos 0 0 -7 rot 0 0
/camera @s set minecraft:free pos -7 0 0 rot 0 -90
```

In the `instant` trial, `pair` and `cross` used a particle `creation_event`. Both missing backs aligned with the origin in separate views. The `post` trial used a 0.1-second timeline and both backs appeared at the signs. The `signs` trial also added the backs manually with the following two commands before taking the `joined` images. Its original origin controls were taken in open air. Use `instant-origin-before` and `post-origin-before` for the matched black-room comparison. The tests do not establish a minimum delay.

```mcfunction
/particle pennant:north 1.5 95.4 0.5
/particle pennant:west 0.5 103 0.5
```

## Checking a random heading

The lower six markers use the same per-particle random value in the sine and cosine of their direction. A return to the original camera reproduced all three south captures byte for byte. This alone would also be consistent with an arrow that always faces the eye. We therefore compared **both signed widths of each marker against a single heading** in [headings.mjs](headings.mjs).

- The observed center spacing is about 256.3 px per two blocks. The opaque artwork spans 28 of 32 columns, giving a half-width `a = 0.53 × 28 / 32`. The horizontal positions relative to the eye are `x = −5, −3, −1, 1, 3, 5`. The board is `d = 7` blocks away.
- For a candidate angle θ from +Z to +X, the two ends are `(x + t cos θ, −t sin θ)` relative to the board center, for `t = ±a`. From the south, project X by multiplying by `128.15 d / (d + t sin θ)`. From the north, flip the X axis and use `d − t sin θ` in the denominator. Subtract the projected endpoints in each view.
- A mirror image has negative width in this comparison. Where a marker is too thin to classify, compare magnitudes only. Try headings from 0° through 359.9° in 0.1° steps and minimize the larger absolute error in the two views.

The 0° and 40° controls missed by at most 0.141 px and 0.586 px at their known angles. The largest residual among the 18 fitted random signs was 0.732 px. No single heading fit the camera-facing control (best residual 62.31 px) or the two separate faces (101.945 px). These are estimates from pixels. They establish consistency across the two views, not a unique stored angle or behavior between frames. Newly spawned particles may use other headings.

## Three planes and a tilting normal

```sh
node trials/addon-runtime/pennant/build.mjs bench pennant-bench
node trials/addon-runtime/pennant/build.mjs tilt pennant-tilt
```

Apply one lab's BP and RP in each world. The `bench` setup centers are XY (0,94,0), YZ (32,94,0), XZ (−32,94,0) and rack (0,94,32). Run each setup once, after moving close enough for the room's corners to load. In each room the board initially faces the positive camera. For example, compare the south and north views with these commands.

```mcfunction
/function pennant/xy
/function pennant/xy_minus
/function pennant/xy_plus
```

Replace `xy` with `yz` for east/west or `xz` for above/below. Each setup uses the coordinates in [effects.mjs](effects.mjs). Labels remain readable on both sides. A–G change the material, 1–7 the mode, vector or size. Compare the second row to the sixth for UV reflection and to the seventh for negative width. Only columns B–D show the back of row 2. In the separate `tilt` world use the XZ commands alone. The first four rows cross the vertical threshold between D (2.562°) and E (2.563°). The last row scales row 2's vector by six. There was no measurement at the precise equality boundary.

## Rotating a bone

Use the `bench` world. The setup makes four rigs with individual locators and leaves their particle controllers off. Photograph the empty board first, then advance one command at a time. Each capture is a steady pose. The marker lifetime is 300 seconds.

```mcfunction
/function pennant/rack
/event entity @e[family=pennant_rig] pennant:start
/function pennant/rack_minus
/event entity @e[family=pennant_rig] pennant:roll
/function pennant/rack_plus
/event entity @e[family=pennant_rig] pennant:flat
/event entity @e[family=pennant_rig] pennant:turn
/event entity @e[family=pennant_rig] pennant:front
/event entity @e[family=pennant_rig] pennant:pitch
/event entity @e[family=pennant_rig] pennant:level
```

Read rows 1 and 2 on the positive side after `roll`. With a camera-facing billboard only D turns the artwork up. With an XY plane B and C turn it down while D turns it left. [rig.mjs](rig.mjs) applies the same synced Boolean to the Z rotation of the bone and the explicit parametric rotation of D. The recipe does not read the current arm rotation of an arbitrary player. Mixed axes and inherited velocity were not tested.

## Rechecking the captures offline

```sh
node trials/addon-runtime/pennant/measure.mjs
node trials/addon-runtime/pennant/headings.mjs
```

[measure.mjs](measure.mjs) reads 43 unscaled 1700×900 crops. The gold head and teal tail determine the nearest cardinal direction. A pink notch distinguishes rotation from reflection. Positions are reported in positive-camera label order even when the screen order reverses. Thin edges have their own code, including one visible column at the bottom right of `instant-south`. The tests also check all four variants, three article examples, the row controls and the angle estimates. These offline steps do not start a game. Different camera spacing, FOV, resolution or graphics settings require new sample locations.

No Pennant-specific content error was found in the available session logs. The tilt run ended on its own after returning to the menu. Its cause is unknown. No preview, mobile, remote-client or alternate-renderer comparison was made.
