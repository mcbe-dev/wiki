# Spool

[Following an animated arm](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/particles.mdx#following-an-animated-arm) · [Original regions](../../../static/img/rendering/spool) · [Readings](../results/spool.json) · [Content log](../results/spool-content.txt) · [Native notes](../../../native-notes/addon-runtime/spool.md)

## Try the guarded marker

From the repository root with Node.js 22+ and the project dependencies installed, build **ready** into a new output directory.

```sh
node trials/addon-runtime/spool/build.mjs ready spool-demo
node --test scripts/spool.test.mjs
```

Enable the BP and RP in `spool-ready.mcaddon` in a local test world. Stand to the south of an open spot, look north and summon the pair there. The `leftarm` bone at X = +27 uses a sine wave. The `follower` bone at X = −27 uses its sampled Z rotation. Each arrow points inward from the tip. Remove the entity early with the second command, or let the 90-second timer clear it.

```mcfunction
/summon spool:arm ~ ~ ~ 0 0
/event entity @e[type=spool:arm] spool:remove
```

This variant has no Script API module, vanilla entity replacement or world-editing function. The two bones use the same particle. A single direct attachment only needs the first arm, its locator, its animation and its controller effect. The second arm demonstrates what to do if another bone needs the numeric angle.

Windows x64 release 1.26.71.1 on 2026-12-30. Fresh local flat Creative worlds with commands enabled, no experiments or multiplayer. One generated pack pair per world, minimum engine 1.26.70. Entity and client entity 1.26.70, geometry 1.12.0, animation 1.8.0, controller and particles 1.10.0. The demo and controls share identifiers. Keep them separate. The controls below intentionally exercise errors.

## Sampling at spawn

Use `arm` for the immediate query and `ready` to skip the first evaluation. Both declare the single `default` slot without `queryable_geometry`. For **early**, summon `spool:early_a` through `spool:early_d` separately. They use the four declarations in the table below, with `geometry.spool.rig` for B. Remove each one with the event targeted at its own type before summoning the next.

```mcfunction
/gamerule sendcommandfeedback false
/gamerule dodaylightcycle false
/time set noon
/weather clear
/difficulty peaceful
/tp @s 0.5 82 0.5 0 0
/hud @s hide all
/camera @s set minecraft:free pos 0.5 95.0 5.0 rot 0 180
/summon spool:arm 0.5 93.0 0.5 0 0
```

For `arm` and `ready`, capture a swing, then switch to `/camera @s set minecraft:free pos 0.5 95.0 -4.0 rot 0 0`. Remove the pair manually. Switch back and summon again for the timer check. In `ready` both arrows were present at about 79 seconds and absent at about 98 seconds. The second summon of `arm` was visible at about 76 seconds and gone by 96. These are host-time checks, not exact tick measurements. Both the entity timer and the particle lifetime are set to 90 seconds.

- On each immediate summon, `arm` logged one missing bone and then visibly followed the source. The four `early` variants each logged one missing bone too. The later images show movement with all four declarations.
- In `ready`, initialize `v.ready` and `v.angle` to zero. Only sample when `v.ready` is set. Set it to one at the end of `pre_animation`. Two summons gave no additional error in the same log as `early`. The largest angular difference over the 11 visible captures was 1.9° after rounding. There is no claim of exact synchronization or a measured frame delay.
- Close the world and client before checking file logs. The combined record preserves all 22 nonblank error entries and six continuation lines in session order. It shortens local pack paths and omits blank lines. A path of `entity/arm.entity.json` at 12:26 belongs to the immediate variant. The four `entity/early_*.entity.json` entries precede the guarded summons in the last session.

## Reading after a pose settles

**Only run the board controls in fresh disposable worlds.** The `probe`, `syntax` and `facing` functions replace terrain with a hollow room from −13 81 −13 to 13 107 13 and change the camera and HUD. Build a new pack pair for each one by replacing the stage and output folder in the build command. Use the first five time and world settings above, then these commands.

```mcfunction
/function spool/board
/fill -7 90 10 7 98 10 air
/camera @s set minecraft:free pos 0.5 95.2 11.5 rot 0 180
/event entity @e[family=spool] spool:tilt
```

After the pose settles, send `/event entity @e[family=spool] spool:sample` in **probe** only. Send `/event entity @e[family=spool] spool:on` once in each board. This starts the seven effects. For `probe` the effects are on the 0.2-second animation key. The other boards start them from the controller state. Read while the 180-second particles are visible.

| Column | `queryable_geometry` in probe | Visible slot |
| --- | --- | --- |
| A | Omitted | `default` |
| B | `geometry.spool.reader` | `default` |
| C | `default` | `default` |
| D | `geometry.default` | `default` |

Issue events using `/event entity @e[family=spool] spool:reverse` and replace the suffix in turn with `minus`, `left`, `flat`, `small`, `tilt`, `right` and `over`. Those poses are 180°, −30°, −90°, 0°, 30°, 60°, 90° and 120°. Wait at least 0.7 seconds and capture **before**. Send the `sample` event, wait at least 0.65 seconds and capture **after**. Only the actor’s sample is gated. The keys never fire again.

| Row | Read path | Observation from the south |
| --- | --- | --- |
| 1 | Plane on the original arm | Follows the current pose clockwise |
| 2 | Second bone driven by the last `v.trs.r.z` | Keeps the old pose until the signal, then agrees with row 1 within the image tolerance |
| 3 | `q.bone_rotation` followed by `.z` on the saved value | Level at the initial pose |
| 4 | Actor variable copied in the effect key with `?? 0` | Consistent with the fallback |
| 5 | `q.bone_orientation_trs` in the effect key and `.r.z` on the saved value | Level, with a missing animation component diagnostic |
| 6 | Key reads a synchronized pose once for initial spin | Remains at +60° counterclockwise |
| 7 | Parametric rotation reads the property repeatedly | Follows later poses counterclockwise |

In the first run a capture took over 110 seconds. The arrows disappeared during that interval. `probe-late` preserves the empty result. We repeated all eight poses in a new world. The eight before/after frames for 30°, 60°, 90° and 120° that could be compared between the two runs matched byte for byte. The repeat supplies every nonempty `probe` image in the record.

## Parser and angle controls

In **syntax**, one actor uses the first column. After `on` switch to `left`. Rows 1, 2 and 5 chain a field directly onto the query call. They reported multiple operations at load. Rows 3 and 4 store TRS first and reported a missing animation component at emission. Row 3 tries `.rotation.z` and also reported two member errors. Row 6 saves the initial bone query but could not find the bone in this context. Row 7 stores the initial +60° pose from the property even when the source arm changes.

In **facing**, use the posed events for `tilt`, `flat`, `small`, `right`, `minus`, `left`, `over` and `reverse`. Capture each pose from the south as above and again with `/camera @s set minecraft:free pos 0.5 95.2 -10.5 rot 0 0`. The four columns repeat the same settings at different horizontal positions. The north view reverses their order. The nominal screen angles below are modulo 360°. Let Z be the actor pose, positive counterclockwise on the screen for a positive camera-facing spin.

| Row | Mode and extra rotation | South | North |
| --- | --- | --- | --- |
| 1 | Local XY | −Z | 180° + Z |
| 2 | Local XY, inverted UV height | −Z | 180° + Z |
| 3 | `lookat_xyz` with Z | Z | Z |
| 4 | `lookat_xyz` with −Z | −Z | −Z |
| 5 | `rotate_xyz` with −Z | −Z | −Z |
| 6 | Local XY with Z | −2Z | 180° + 2Z |
| 7 | Local XY with −Z | 0° | 180° |

The pink tail mark distinguished the mirrored plane from a change in angle. The UV flip changed its side in both views. Toward the edges, `lookat_xyz` varies with projection. The largest difference from the nominal angle in that mode was 4.8° on this board and 8.9° in the lower row of `probe`. The frame tests use separate tolerances for each row.

## Reading the evidence

Run `node trials/addon-runtime/spool/measure.mjs` to read all 74 original regions. Each is an unscaled 1700 × 740 PNG at (115,250) in the 1920 × 1034 client. The script computes the screen angle from the cyan shaft centroid to the gold tip centroid and uses the cross product with the pink notch to record its side. A null entry means insufficient color samples, never a measured zero angle. `spool.test.mjs` also verifies the file digests and the three snippets against the guarded pack. The results do not establish multi-model selection, first-person player arms, mixed-axis rotations, other clients or network behavior.
