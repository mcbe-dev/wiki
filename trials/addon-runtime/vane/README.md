# Vane

An original signal post and a seven-row board for [repeating particles on a moving locator](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/particles.mdx#repeating-particles-on-a-moving-locator). No script module, experiments or player override. Run from the repository root with Node.js 22+ and the project dependencies installed.

```sh
node trials/addon-runtime/vane/build.mjs bench vane-out
node --test scripts/vane.test.mjs
```

Use `vane-out/vane.mcaddon` with a fresh Creative world, commands enabled. The archive contains the unpacked files used in the Windows retail 1.26.71.1 trial. Each variant writes to a new folder and shares pack UUIDs with the others. Use just one variant per disposable world.

## Signal

```mcfunction
/summon vane:signal ~ ~ ~4 0 0
/event entity @e[type=vane:signal,c=1] vane:on
/event entity @e[type=vane:signal,c=1] vane:move
/event entity @e[type=vane:signal,c=1] vane:home
/event entity @e[type=vane:signal,c=1] vane:off
```

Pause between commands. The diamond uses alias `spin` and locator `tip_spin` on the animated `rail` bone. To reuse it, copy the generated particle and texture, put that locator on the intended bone, add the alias and controller to the client entity and map the two transitions to your state. The signal's test pose and the board are optional. Existing dots have three-second lifetimes.

## Two independent moves

Use a **fresh default flat test world** with empty space near the origin. These commands move the player and camera in that world. The .0 on the meter's Z keeps it in front of the panel. With an integer argument, the half-block adjustment put the meter behind the board in a setup attempt.

```mcfunction
/tp @s 0.5 -59 0.5 0 0
/time set noon
/weather clear
/hud @s hide all
/summon vane:panel 0.5 -52 8.18 0 0
/summon vane:meter -1.5 -52 8.0 0 0
/camera @s set minecraft:free pos 0.5 -48.5 0.5 rot 0 0
/event entity @e[type=vane:meter] vane:on
```

- For just the bone, run `/event entity @e[type=vane:meter] vane:move` once. It adds 64 geometry units. The recorded bone comparison used the same relative positions over spawn. C appears on both sides for a short time.
- For the actor, start from a fresh meter at the original position with `vane:on` active. Run `/tp @e[type=vane:meter] 2.5 -52 8.0 0 0` once. Check immediately and again after older particles expire.
- Run `/event entity @e[type=vane:meter] vane:off`. After B through F disappear, move the actor back to X = -1.5 before G expires. A remaining dot can still track the meter.

| Row | Emitter | Local space | Particle lifetime |
| --- | --- | --- | --- |
| A | One instant burst | Omitted | 1.5 s in bench, 8 s in turn |
| B | One instant burst per 0.75 s loop | Omitted | 3 s |
| C | Steady, 4/s | Omitted | 3 s |
| D | Steady, 4/s | Position | 3 s |
| E | Steady, 4/s | Position and rotation | 3 s |
| F | As E, control at the locator center | Position and rotation | 3 s |
| G | One instant burst | Position and rotation | 60 s |

For `turn`, use X = 0.5 for the meter. All rows except F use a 1.25-block offset along the emitter's X axis. Trigger `vane:turn` while lit, then `vane:reset`. These rotate the bone by 180 degrees and back. F remains centered. G is a single long-lived dot, which rules out a second burst as the reason it moved.

## Binding diagnostics

`legacy` and `flags` are intentionally failing trial builds. They only output unpacked files. Do not ship them. In `legacy`, turning on the meter and signal failed while direct `/particle vane:spin` and `/particle vane:trail` with visible coordinates drew the effects. Use `flags` in another flat test world for isolated controllers.

```mcfunction
/tp @s 0.5 -59 0.5 0 0
/time set noon
/weather clear
/hud @s hide all
/function vane/spawn
/camera @s set minecraft:free pos 0.5 -48.5 -0.5 rot 0 0
/function vane/light
/function vane/shift
```

Wait for the posts to load before lighting them. Observe them again before shifting. Columns from left to right omit `bind_to_actor`, set true, set false. Rows use 1.10.0 with and without a locator and 1.26.70 with and without one. Look for the four rejected controllers ending in `_yes` in the content log. To compare two restart positions, leave the third row where it is.

```mcfunction
/tp @e[type=vane:classic_no] -2.5 -46 8.0 0 0
/event entity @e[type=vane:classic_no] vane:off
/event entity @e[type=vane:recent_no] vane:off
/function vane/light
/tp @e[type=vane:classic_no] -1.5 -46 8.0 0 0
```

Leave a moment for the off state to reach the client before restarting. Check directly after lighting, directly after moving and later. The [results](../results/vane.json) give host capture call windows in milliseconds from submission of that last light command. They do not measure the game's internal tick or exact particle lifetime.

Restore with `/camera @s clear` and `/hud @s reset`. Do not reuse a board carrying old effects for another control. The [comparison frames](../../../static/img/rendering/vane/) are unchanged game crops from a 1920 × 1034 client. [The scanner](scan.mjs) uses row-specific colors within five channel levels, keeps horizontal runs at least nine pixels wide and bridges occlusion by the narrow posts in the flag comparison. It does not count overlapping particles. The tests compare all fifteen board and flag frames. [Native notes](../../../native-notes/addon-runtime/vane.md)
