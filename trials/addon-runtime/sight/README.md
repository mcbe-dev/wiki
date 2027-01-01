# Lookout

Build the script-free sentry or the instrumented field pack from the repository root, using Node.js 22 or newer after `npm ci --omit=dev`. Give each build a new output folder.

```sh
node trials/addon-runtime/sight/build.mjs sentry lookout-demo
node trials/addon-runtime/sight/build.mjs field lookout-lab
node --test scripts/sight.test.mjs
```

Each output includes a `.mcaddon` and loose world pack directories. The variants share UUIDs. Use **one at a time** in a fresh, local flat world with both the BP and RP active. The game runs used the world directories. The tests compare each archive entry with its loose file. Neither pack edits the player or requires experiments. The engine minimum and BP entity format are both 1.26.70. The measurements used Windows retail 1.26.71.1, Normal difficulty, one stationary player and no other add-ons.

## Try the sentry without scripts

Use `lookout-sentry.mcaddon`. The only custom mob is `sight:chase`. Both its `entity_types[].max_dist` and the `value` and `max` of `minecraft:follow_range` are 96. A `has_target` filter toggles the client-synced boolean `sight:lock` through `minecraft:environment_sensor`. The RP displays orange for true and blue for false.

Start in Creative, on the ground, with cheats on, clear sight along +Z and space for a seven-chunk ticking area. Use an unused area name. Stay still, stand upright and run the commands one at a time.

```mcfunction
/difficulty normal
/gamerule domobspawning false
/time set noon
/gamerule dodaylightcycle false
/tp @s 8.5 ~ 5.5 0 0
/tickingarea add ~-5 ~-1 ~-4 ~5 ~4 ~105 sightstrip true
/tickingarea list
```

Wait until the area has loaded. Confirm a single spawn in the starting band.

```mcfunction
/summon sight:chase ~ ~ ~90 0 0
/testfor @e[type=sight:chase,rm=89,r=91]
/gamemode survival @s
```

**The robot will attack you.** Start with full health. Once it arrives, check the radius and return to Creative promptly. Remove only the area created for this trial.

```mcfunction
/testfor @e[type=sight:chase,r=6]
/gamemode creative @s
/tickingarea remove sightstrip
/tickingarea list
```

Both selectors found the same single spawn in the recorded test. The [idle view](../../../static/img/content/sight/idle.png) and [approach](../../../static/img/content/sight/approach.png) use a free camera. Moving that camera does not place the player at the sentry. The Korean client showed the localized name. The English entry is supplied but was not tested in an English client.

## Record individual stages

Use `lookout-field.mcaddon` in a different fresh world. This variant uses stable `@minecraft/server` 2.12.0. Enable content file logging for the trial. Start in Creative with the same difficulty, no natural spawns and fixed noon. Do **not** add a manual ticking area or summon an actor here. The script builds a permanent nine-block-wide elevated lane, teleports the player to the start each stage and requests seven chunks through `world.tickingAreaManager`. Discard the test world afterwards.

Run `/scriptevent sight:test build` once on clear flat ground. Wait for the ready message. Then enter `/scriptevent sight:test mode`. Replace `mode` with each subsequent stage below. Wait for “Lookout complete” after each stage. Commands sent during a stage are ignored. Stay in the same dimension without moving, jumping or flying.

| Player | Stages in order | What to note |
| --- | --- | --- |
| Creative | `mode`, `far` | One 60-tick control and the three blue sentries at 90 |
| Survival | `near`, `far`, `wall` | Three sentries at 8, 90 and 90 with a wall |
| Survival | `scan`, `edge` | 17 targeting rows and 12 boundary rows, 60 ticks each |
| Survival | `route` | Four 100-tick rows, with and without melee |
| Survival | `chase` twice | End each run at the first matching player injury or 600 samples |
| Survival, sneaking | `crouch` | Hold sneak for both 60-tick rows, check `sneaking` equals 60 in each |
| Survival, upright | `pause`, `crouch` | Suspend the area for 120 ticks and restore it for 120, then verify the two standing controls |
| Survival, sneaking | `crouch` | Repeat the first sneaking pair |
| Creative | `finish` | Remove test actors and the temporary area, clear the camera |

Use `/gamemode survival @s` and `/gamemode creative @s` yourself. `/camera @s clear` restores the view independently. If an error interrupts a stage, check the log and use `finish` before leaving. Restore the content log preference after saving and leaving the world.

## Read the measurements

Extract the JSON after `AW sight` in the content log. See [the measured rows](../results/sight.json) and [native distance checks](../../../native-notes/addon-runtime/sight.md). A complete final run contains 42 individual rows, four three-actor controls and one suspension record. The separate `early` array preserves the interval-2 run that emitted performance diagnostics. Both current builds use `scan_interval: 10`.

- `watch` uses the sentry's targeting settings without melee. `close`, `exact` and `hover` change `max_dist` to 16, 90 and 90. `hover` also disables gravity. `short` and `fence` set both follow fields to 16 and 90. `uncapped` omits only the explicit follow `max`.
- `base` omits follow range. `radius` also supplies `within_radius: 96`. `narrow` keeps both follow fields at 96 and sets `within_radius: 16`. `blind` disables `must_see`, `path` enables `must_reach` and `steady` sets `target_sneak_visibility_multiplier: 1`.
- `chase`, `sprint` and `patrol` add melee to `watch`, `short` and `radius` respectively. All use the same movement speed. `wait` delays targeting until a three-second timer fires. The other actors use a half-second timer only as an activity signal.
- `seen` latches the first positive filter result. `lock` follows the latest result. `held` counts positive samples. Compare `changes` with `path` and `hit` to distinguish a brief lock, a stable target without movement and an actual attack. A lock alone does not establish a successful path or an attack. An individual run samples once per tick. `hit.tick` is measured from spawn and can differ from the sample index.
- In the four group views the camera faces `close`, `watch` and `blind` from left to right. The outer actors stand two blocks off the centerline. The wall spans the full lane 44 blocks from the player. [The pixel check](lights.mjs) compares all twelve visor states against the recorded properties. Only solo rows keep X identical.
- The suspension result depends on the world's simulation settings. Check `loaded90` and the two `awake` values before drawing conclusions. Here the distant chunk was initially unloaded and became unloaded again after unpinning. A world where it stays active is a different control.

The measurements cover flat terrain. They do not establish an exact formula for the player position used by the AI, a single path length, pursuit around obstacles, moving targets or remote server behavior.
