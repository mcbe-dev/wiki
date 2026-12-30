# Brass

[Stopping and restarting particles by command](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/particles.mdx#stopping-and-restarting-particles-by-command) · [Screen data](../results/brass.json) · [Original regions](../../../static/img/rendering/brass) · [Content log](../results/brass-content.txt) · [Native notes](../../../native-notes/addon-runtime/brass.md)

## Try the fountains

With Node.js 22+ and the project dependencies installed, run these commands at the repository root. Each build needs a fresh output directory.

```sh
node trials/addon-runtime/brass/build.mjs fountain brass-demo
node --test scripts/brass.test.mjs
```

Enable both packs in `brass-fountain.mcaddon` on a local test world with commands enabled. The demo contains two custom entities, one property per entity and no Script API or functions. The gold fountain listens to events. A sensor on the turquoise fountain keeps that same property in step with its `off` tag. Each entity removes itself after about 90 seconds.

```mcfunction
/summon brass:manual ~ ~ ~-1.5 0 0
/summon brass:tagged ~ ~ ~1.5 0 0
```

Step west, look east and wait for the two streams to fill. Run one command at a time, leaving several seconds between changes. The selectors target all fountains of each type in the test.

```mcfunction
/tag @e[type=brass:tagged] add off
/event entity @e[type=brass:manual] brass:off
/tag @e[type=brass:tagged] remove off
/event entity @e[type=brass:manual] brass:on
```

The first two steps stop turquoise and then gold. The next two restart them in that order. For the crossed control, add `off` to the manual fountain and issue `brass:off` on the untagged sensor fountain. Both streams were visible at the next check. Clear the test entities with `/event entity @e[family=brass] brass:remove`.

Windows x64 release 1.26.71.1 on 2026-12-30. Fresh local flat Creative worlds with commands enabled. Experiments and multiplayer were off. One BP/RP pair at a time, minimum engine 1.26.70. BP and RP entity formats 1.26.70, geometry 1.12.0, animation 1.8.0 and controller and particle files 1.10.0. All variants share identifiers. Do not combine them.

For the captured demo move the player to (0.5, 82, 0.5), hide the HUD, set noon and clear weather, and use `/camera @s set minecraft:free pos -6.0 95.0 0.5 rot 0 -90`. Summon at (0.5, 92.0, −1.0) and (0.5, 92.0, 2.0), yaw and pitch 0. The `tap` control sends the same particles downward with [0,1,0] in local position mode. Its first camera cuts off the bottom. `tap-down` shows the whole stream from camera Y 92.4. `fountain` uses [0,−1,0] and points up in this setup. On a second summon the two upright streams were present at about 78 seconds and gone at about 97 seconds.

## Controlled comparisons

**Use fresh disposable worlds for all six board variants.** Their functions replace terrain from −13 81 −13 to 13 107 13 and change the HUD and camera. Their first row deliberately produces two load errors. To reproduce one, substitute its name for `fountain` and choose a new output directory.

- **bench** uses world-space motion. The left-moving stream overlaps the left row labels. Read the matching labels on the right.
- **local** enables `emitter_local_space.position`. The streams move right.
- **witness** adds a white child on each particle’s `creation_event` with the `particle` event type. It uses manual rate, a one-second emitter and 0.7-second particles. Ceiling and floor lights brighten the two sliders.
- **world** is the same child test with local position disabled on the parent.
- **long** differs from `witness` only in the child’s `active_time`, extended from 1 to 120 seconds, apart from pack identity.
- **bound** uses `emitter_bound` with an instant child of one particle instead. Its white marks appear just below each row.

Start each board with these commands.

```mcfunction
/gamerule sendcommandfeedback false
/gamerule dodaylightcycle false
/time set noon
/weather clear
/difficulty peaceful
/function brass/board
```

Wait at least five seconds. The square beside each letter moves from right to left when the property changes to off. A uses direct events. B also has a `minecraft:environment_sensor` with `has_tag` and `bool_property`. It only emits an event when the tag and property differ. The tag command targets both actors to expose a possible change in the manual column.

```mcfunction
/tag @e[family=brass] add off
/event entity @e[type=brass:manual] brass:off
/tag @e[family=brass] remove off
/event entity @e[type=brass:manual] brass:on
```

In `bench`, `local` and `witness` capture each change early, then again after five seconds. Repeat both off commands, wait, repeat both on commands and wait again. For `world`, `bound` and `long` capture the first tag change early and late, then both stopped, then both restarted. Remove the two actors and check again after five seconds. The first three boards also include an early removal image.

## Reading the rows

All parent particles have a five-second maximum lifetime. Each emitter requests six per second, capped at 36. The terms **expire particle**, **expire emitter** and **activate emitter** refer to different conditions. The first two use `expiration_expression` on different components. Activation uses `activation_expression` on `minecraft:emitter_lifetime_expression`.

| Row | Action when the property is off | First tag change on B | White marks after five seconds on B | Removing the tag |
| --- | --- | --- | --- | --- |
| 1 | Attempt to read `q.any_tag('off')` directly | Full | Present | No change |
| 2 | Expire particles | Empty | Present | Restarts |
| 3 | Expire emitter | Tail | Absent | Stays off |
| 4 | Expire emitter and particles | Empty | Absent | Stays off |
| 5 | Leave the controller state | Tail | Absent | Restarts |
| 6 | Leave state and expire particles | Empty | Absent | Restarts |
| 7 | Deactivate emitter and expire particles | Empty | Absent | Restarts |

White marks in this table come from `bound` and `long`. In row 2 a parent continued to produce creation events even though the colored dots were gone. The child marks live only 0.7 seconds, well below the observation interval. In rows 3 and 4 the controller stays in the same state throughout. Reopening a gate to create a new emitter is a separate operation. The term *empty* refers to the captured color. These images cannot establish a particular simulation tick, memory use or processing cost.

## Controls for false negatives

- In `local` after removing both actors, run `/particle brass:raw 0.5 97.15 -5.0` and repeat for `drop`, `emitter`, `both`, `gate`, `gate_kill` and `pause` with Y reduced by 1.05 each time. Only rows 1 and 5 appeared after five seconds. The actor guards on the other rows matter. The trial does not provide a general command to remove effects spawned by unrelated packs.
- After the main comparison in `world`, `long` and `bound`, summon `brass:manual 0.5 94.0 -5 0 0` again. Capture the first half-second or so, then after two seconds and after four to six seconds. The integer Z puts the extra actor half a block away from the original station. The one-second manual child in `world` was visible only on the first image. The longer and bound controls showed white marks on all three. Missing white dots alone would not prove the parent stopped.
- In `witness` the extra actor was first checked at about 2.3 seconds. A supplementary camera at (−4, 0.7, 0), rotation (0, −90) showed no near-white marks in the cropped region. Back at the board, remove that actor and call `/particle brass:witness 0.5 94 2.0`. The short-lived white mark in `witness-manual` confirms the child can render. A single camera near the origin cannot rule out other spawn locations.
- The file log contains two errors per raw row from six packs. They occurred while loading the expression, before testing the command. The parser could not resolve `query.any_tag` in this context and reported an unrecognized token. No additional messages appeared for the two demo variants in their sessions. The raw log preserves every nonblank line.

## Offline checks

`node trials/addon-runtime/brass/measure.mjs` reads the 96 unscaled 1700 × 740 PNG regions from (115,250) of a 1920 × 1034 client. For each row and station it reports the first and last matching pixel along the stream and a pixel count. Distances are from the emitter, positive in the expected direction. The tests distinguish a gap near the outlet from a newly growing short stream, verify the color and white child independently, and check the SHA-256 of each original capture. Timings in the result file are host measurements around command delivery and screenshot requests. Mobile, networked clients and effects outside the tested entities remain unverified.
