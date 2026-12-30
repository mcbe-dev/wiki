# Braid

[Using an entity variable to choose a particle direction](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/particles.mdx#using-an-entity-variable-to-choose-a-particle-direction) · [Images](../../../static/img/rendering/braid) · [Measurements](../results/braid.json) · [Content log](../results/braid-content.txt) · [Native notes](../../../native-notes/addon-runtime/braid.md)

## Try the signal

Build **lamp** from the repository root with Node.js 22+ and the project dependencies installed. Pick a fresh output folder each time.

```sh
node trials/addon-runtime/braid/build.mjs lamp braid-demo
node --test scripts/braid.test.mjs
```

Enable both packs from `braid-lamp.mcaddon` in a new Creative world with commands. Face east (+X) on flat ground and run `/summon braid:lamp ~4 ~ ~ 0 0` once. The indicator and green stream switch sides every four seconds. Old points can remain for one second. The actor has a 48-second removal timer. To remove the nearest test lamp early, use `/event entity @e[type=braid:lamp,c=1] braid:remove`.

The demo defines a custom entity, geometry, texture, animation, controller and a single particle effect. No player override, script, function or terrain change. The demo uses a client variable driven by `q.life_time` and needs no synced property. Replace the right-hand side of the assignment in `pre_animation` with your sign calculation. The two transitions assume ±1. Entering a state writes its constant to the emitter through `pre_effect_script`. Use a separate off transition for zero. For a continuously varying number, see the [property experiment](../README.md#relaydot).

## Conditions

Windows x64 release 1.26.71.1 on 2026-12-30, local flat Creative worlds, commands enabled, multiplayer and experiments off. One generated BP/RP pair per fresh world. Manifest minimum 1.26.70, server and client entity formats 1.26.70, animation 1.8.0, geometry 1.12.0, controller and particle formats 1.10.0. We installed the unpacked packs via the world pack lists. We checked all 195 archive entries across six variants against both the installed files and fresh builds. OS import, other graphics paths, mobile and remote play remain untested.

## Compare the routes

**The lab functions replace blocks in a 27 × 27 × 27 room, move the player and camera and hide the HUD.** Use disposable worlds and keep these variants separate. Set clear weather, noon, daylight cycle off, peaceful difficulty and command feedback off. The commands below run as the local player. Restore the view with `/camera @s clear` and `/hud @s reset`. This does not restore replaced blocks.

```sh
node trials/addon-runtime/braid/build.mjs bright braid-bright
node trials/addon-runtime/braid/build.mjs bench braid-original
node trials/addon-runtime/braid/build.mjs strict braid-errors
node trials/addon-runtime/braid/build.mjs axis braid-axis
node trials/addon-runtime/braid/measure.mjs
```

In **bright**, run each command once and observe between steps. Each trail uses 16 points per second and a one-second point lifetime. Wait at least 1.5 seconds after each step to read the settled direction. Look immediately after the swap as well.

```mcfunction
/function braid/board
/function braid/first
/function braid/on
/function braid/swap
/function braid/off
/function braid/on
/function braid/first
/event entity @e[family=braid] braid:remove
```

Read the six rows top to bottom. A and C use ordinary variables. Only B and D mark `variable.movement_sign` public. The small sliding block above each column follows the actor's variable. A/B begin positive and C/D negative. The swap reverses all four, then the second `first` restores their signs.

| Row | Direction control | Start | Swap | Off | On again |
| --- | --- | --- | --- | --- | --- |
| 1 | Direct variable read with fallback | ↑ | ↑ | ↑ | ↑ |
| 2 | Copy variable in animation key with fallback | ↑ | ↑ | ↑ | ↑ |
| 3 | Property read once in key | ↖ ↖ ↗ ↗ | ↖ ↖ ↗ ↗ | ↖ ↖ ↗ ↗ | Both arms |
| 4 | Read property on each emission | ↖ ↖ ↗ ↗ | ↗ ↗ ↖ ↖ | ↗ ↗ ↖ ↖ | ↗ ↗ ↖ ↖ |
| 5 | Controller state sets a constant in one alias | ↖ ↖ ↗ ↗ | ↗ ↗ ↖ ↖ | Empty | ↗ ↗ ↖ ↖ |
| 6 | Two fixed aliases | ↖ ↖ ↗ ↗ | ↗ ↗ ↖ ↖ | Empty | ↗ ↗ ↖ ↖ |

The two arms in row 3 survived the return to the first state. This distinguishes repeated time-key emission from the brief overlap in rows 4–6 during a sign change. All six rows cleared after removing the actors. In **bench** the original camera, lack of lighting and label placement make the top row harder to read. The direction classifications were identical. For `bench-world` after actor removal use the following commands in that world only. The two effects loop until the world closes.

```mcfunction
/camera @s set minecraft:free pos -8.5 102 0.5 rot 0 -90
/particle braid:pos 0.5 102 -1.0
/particle braid:neg 0.5 102 2.0
```

**strict** deliberately removes the missing-variable fallbacks from the two direct reads. Run only the first three commands in the sequence and then remove the actors. The failing reads produced 4 animation key errors and 168 particle errors in the observation window. Counts depend on time and emission rate. The [two closed logs](../results/braid-content.txt) retain the errors with local path prefixes removed and the failed timer world's name replaced. The first live read returned 161 matching lines. Closing the client flushed further entries.

## Direction in different spaces

In **axis**, run `/function braid/axis` once, then `/function braid/on`, `/function braid/spin`, `/function braid/off` and `/function braid/on`. Wait about two seconds per step. These dots last 0.64 seconds. The camera looks east, so right is +Z. The command in row 1 is independent of the controller. A and B have direction `[0,-1,1]`, C and D `[0,-1,-1]`. The starting yaws are 0°, 180°, 0°, 180°. Spin sets the opposite headings.

| Row | Setup | First view A–D | After spin |
| --- | --- | --- | --- |
| 1 | Command | ↘ ↘ ↙ ↙ | ↘ ↘ ↙ ↙ |
| 2 | Bound, no locator | ↙ ↘ ↘ ↙ | ↘ ↙ ↙ ↘ |
| 3 | Locator, local space omitted | ↖ ↗ ↗ ↖ | ↗ ↖ ↖ ↗ |
| 4 | Locator, local position | ↗ ↗ ↖ ↖ | ↗ ↗ ↖ ↖ |
| 5 | Locator, local position and rotation | ↖ ↗ ↗ ↖ | ↗ ↖ ↖ ↗ |
| 6 | Locator, `bind_to_actor: false` | ↘ ↘ ↙ ↙ | ↘ ↘ ↙ ↙ |

Turning off left only the command row, even though row 6 was not attached. The locator sits on a stationary, unrotated bone. This comparison does not predict arbitrary bones or yaw angles.

## Timer control and capture method

The first build used a scalar `time: 48` for `minecraft:timer`. Run `node trials/addon-runtime/braid/build.mjs scalar braid-rejected` only to reproduce the deliberate error. In entity format 1.26.70, two loads logged `expected an object` and summoning failed. **lamp** changes this entity field to `{"min":48,"max":48}`. It uses new pack IDs. The lamp appeared and cleared. We did not locate the first format version requiring this object.

For the outdoor lamp shots use a flat world at noon. Run `/tp @s -7.5 -60 0.5 -90 0`, `/hud @s hide all` and `/camera @s set minecraft:free pos -2.9 -58.55 0.5 rot 6 -90`, then `/summon braid:lamp 0.5 -60.0 0.5 0 0`. The post was visible in the request window at 45.916–46.270 seconds and absent by 51.007–51.371 seconds. These wall-clock windows include state checks and do not measure the exact tick of removal.

The measurements use original 1700 × 900 crops starting at (115,84) in a 1930 × 1067 view. The `scalar-reload` command error is a separate 1180 × 680 upper-left crop. The script checks that image's dimensions and hash. On each chart it samples the expected dye near the source, allowing a summed RGB error under 35. A side requires more than 20 matching pixels beyond 12 px from the centre. The vertical sign comes from the mean relative Y. The little block is read independently, using two red-channel samples in bright/strict and two blue-channel samples on the lamp. Thresholds apply only to these captures.
