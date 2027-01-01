# Emberclock

Show a looping pixel flame above the XP bar with one resource pack. This example only draws UI. The art, strip builder and JSON UI are local sources. Use one edition at a time in a fresh world with no other HUD overrides.

## Make a pack

Run from the wiki root after installing the repository dependencies. Choose a new output directory for each build.

```sh
node trials/addon-runtime/emberclock/build.mjs build/emberclock-edge --edge
node trials/addon-runtime/emberclock/build.mjs build/emberclock-center
node --test scripts/emberclock.test.mjs
```

- **EmberclockEdge.mcpack** keeps the item popup and actionbar where they are. Its mount is attached to the left edge of the XP image. See [level zero](../../../static/img/rendering/emberclock/edge-zero.png) and [level 123 with armor and three lines of text](../../../static/img/rendering/emberclock/edge.png). [The smaller GUI](../../../static/img/rendering/emberclock/edge-small.png) used a scale offset of −1. Leave room to the left of the bar. The icon can run out of space on narrower layouts.
- **Emberclock.mcpack** adds a centered flame. It inserts a 20-unit gap below the item popup while the XP bar is active. The item name stack is shared with other popup text. This pack also raises the actionbar by 32 units unconditionally. Two lines of item text fit in the tested scenes. [Three lines while wearing a chestplate](../../../static/img/rendering/emberclock/three-lines.png) overlapped a simultaneous actionbar. This is a fixed layout.
- Edit [flame.mjs](flame.mjs) for the original eight poses. You can substitute a 16×128 PNG at `textures/ui/emberclock.png` inside the RP. Use equal cells without gutters. For a 128×16 row, set `orientation` to `horizontal`. The image `size` controls layout. Use `uv_size` for the source cell. The animation is assigned to `uv` in [build.mjs](build.mjs).

## Reproduce the side-by-side test

```sh
node trials/addon-runtime/emberclock/build.mjs build/emberclock-lab --lab
node trials/addon-runtime/emberclock/build.mjs build/emberclock-overlap --overlap
```

Both commands produce extracted diagnostic packs and world references. The overlap variant omits the two popup adjustments. Neither creates a user archive. The test used one diagnostic world and separate user-pack worlds on Windows retail 1.26.71.1, all local and flat with no BP, experiments, LAN or multiplayer. Commands were enabled to set up test conditions. No gameplay command is required for the icon to animate. Client size 1930×1094, default GUI 480×266, mouse and keyboard. The manifest minimum is 1.26.70.

1. Use Survival at level 0 under clear skies. Read the row above the hotbar. It shows a raw strip, omitted orientation, three `frame_step` settings, half the frame count, omitted `uv_size` and a horizontal strip. Capture the original PNG region (290,520) sized 1350×224. The first 10 samples used the overlap version. After a UI reload with only the popup gap, take 10 more and repeat 9 after rejoining.
2. [measure.mjs](measure.mjs) compares the center of each of the 256 source texels in the step and horizontal cells to the eight original poses. Any pixel outside the six-color palette counts as background. For compressed controls it counts orange bands lasting at least eight scanlines with at least three pixels where red exceeds 170 and red minus green exceeds 70. This keeps the tiny spark and short intervals out of the count in this scene. It is specific to this art and background.
3. All 29 samples matched across the three step settings and the horizontal row. The raw strip had eight bands and the four-frame setting had two. The default orientation gave a narrow slice or a blank. The control without `uv_size` was present in the tree but had no matching palette pixels. These controls had no explicit `keep_ratio`. The [observations](../results/emberclock.json) record the pose indices. The links below give one unedited comparison and a separate full-resolution crop from each user pack per pose. The table is in source order. Irregular capture intervals cannot establish frame rate.

| Pose | Comparison | Center | Edge |
| --- | --- | --- | --- |
| 0 | [Lab 0](../../../static/img/rendering/emberclock/lab-0.png) | ![Frame 0](../../../static/img/rendering/emberclock/frame-0.png) | ![Edge 0](../../../static/img/rendering/emberclock/edge-frame-0.png) |
| 1 | [Lab 1](../../../static/img/rendering/emberclock/lab-1.png) | ![Frame 1](../../../static/img/rendering/emberclock/frame-1.png) | ![Edge 1](../../../static/img/rendering/emberclock/edge-frame-1.png) |
| 2 | [Lab 2](../../../static/img/rendering/emberclock/lab-2.png) | ![Frame 2](../../../static/img/rendering/emberclock/frame-2.png) | ![Edge 2](../../../static/img/rendering/emberclock/edge-frame-2.png) |
| 3 | [Lab 3](../../../static/img/rendering/emberclock/lab-3.png) | ![Frame 3](../../../static/img/rendering/emberclock/frame-3.png) | ![Edge 3](../../../static/img/rendering/emberclock/edge-frame-3.png) |
| 4 | [Lab 4](../../../static/img/rendering/emberclock/lab-4.png) | ![Frame 4](../../../static/img/rendering/emberclock/frame-4.png) | ![Edge 4](../../../static/img/rendering/emberclock/edge-frame-4.png) |
| 5 | [Lab 5](../../../static/img/rendering/emberclock/lab-5.png) | ![Frame 5](../../../static/img/rendering/emberclock/frame-5.png) | ![Edge 5](../../../static/img/rendering/emberclock/edge-frame-5.png) |
| 6 | [Lab 6](../../../static/img/rendering/emberclock/lab-6.png) | ![Frame 6](../../../static/img/rendering/emberclock/frame-6.png) | ![Edge 6](../../../static/img/rendering/emberclock/edge-frame-6.png) |
| 7 | [Lab 7](../../../static/img/rendering/emberclock/lab-7.png) | ![Frame 7](../../../static/img/rendering/emberclock/frame-7.png) | ![Edge 7](../../../static/img/rendering/emberclock/edge-frame-7.png) |

## Check layout and visibility

1. For icons at a fixed side of the XP bar, compare the early wrapper on `resizing_xp_bar_with_hotbar` at [level 0](../../../static/img/rendering/emberclock/parent-zero.png) and [level 123](../../../static/img/rendering/emberclock/parent-123.png). Its zero-size mount used top left to bottom right and offset `[-4,0]`. Changing level moved X by 36 pixels. The unmodified popup coordinates can leave a long item name on top of an actionbar even with no icon. The [vanilla layout](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L133-L209) includes the level label in the parent's child-width sum. Both the edge pack's `empty_progress_bar` insertion and the centered pack's parent insertion use a zero-width wrapper. The visible bar had the same geometry after temporarily removing both insertions and the text adjustments from the lab.
2. In the centered release, switch from [Creative](../../../static/img/rendering/emberclock/creative.png) to Survival. The icon appeared before gaining any XP. Four different samples are [A](../../../static/img/rendering/emberclock/zero-a.png), [B](../../../static/img/rendering/emberclock/zero-b.png), [C](../../../static/img/rendering/emberclock/zero-c.png) and [D](../../../static/img/rendering/emberclock/zero-d.png). Calibration for these crops uses the painted lower outline, three pixels to the right of the control tree's reported X. The sampling origin stayed fixed across all poses, including the hidden controls.
3. Run `/xp 123L @s`. Compare [hide progress_bar](../../../static/img/rendering/emberclock/hide-xp.png) and [reset progress_bar](../../../static/img/rendering/emberclock/reset-xp.png), then [hide hotbar](../../../static/img/rendering/emberclock/hide-bar.png) and [reset hotbar](../../../static/img/rendering/emberclock/reset-bar.png) with [the HUD command](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/hud?view=minecraft-bedrock-stable). F1 [hid the HUD](../../../static/img/rendering/emberclock/f1-hide.png) and a second press [restored it](../../../static/img/rendering/emberclock/f1-show.png).
4. Give yourself an iron sword. Switch to an empty slot and back. Compare the [initial overlap](../../../static/img/rendering/emberclock/item-overlap.png) with [the 20-unit gap](../../../static/img/rendering/emberclock/item-gap.png). Send `/title @s actionbar Emberclock` just before reselecting the sword. The [gap alone](../../../static/img/rendering/emberclock/action-overlap.png) caused a second collision. Add Sharpness I. Compare the [control without the icon or either adjustment](../../../static/img/rendering/emberclock/baseline.png), [final pack in English](../../../static/img/rendering/emberclock/stack.png), [GUI scale offset −1](../../../static/img/rendering/emberclock/stack-small.png) and [Korean after restart](../../../static/img/rendering/emberclock/stack-ko.png). Add Unbreaking I and wear an iron chestplate for the three-line limit above.
5. Windows `gfx_ui_profile=1` moved hearts and hunger to the top. Check the [lab](../../../static/img/rendering/emberclock/profile-1-lab.png) and [release](../../../static/img/rendering/emberclock/profile-1.png) after a UI reload. Both [the normal branch](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L1492) and [the Pocket branch](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L3407) in this sample reference `exp_progress_bar_and_hotbar`. The pack also includes a patch for the separate `_pocket` definition. This profile check cannot establish use of that definition on phones.

[Native reading](../../../native-notes/addon-runtime/emberclock.md) and [measurements](../results/emberclock.json) are separate. Each user archive's three entries matched the extracted world files. New builds generate new UUIDs. Double-click import, mobile and controller input, mounted players, the locator bar, other HUD packs and remote servers remain untested.
