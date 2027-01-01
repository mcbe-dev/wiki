# Tideboard — one actor with three working keys

The idea of placing a control panel in the world came from a discussion in the Bedrock Add-Ons Discord community. This experiment has its own projection, artwork, entity and interaction logic. See [the Korean article](../../../docs/scripting/entities-and-components.mdx), [English article](../../../i18n/en/docusaurus-plugin-content-docs/current/scripting/entities-and-components.mdx), [event fields](../../../native-notes/addon-runtime/tideboard.md) and [readbacks](../results/tideboard.json).

![Dive station ready on a pier](../../../static/img/rendering/tideboard/turn.png)

## Build and use

Run from the repository root with the wiki's Node dependencies installed. Choose a fresh output path each time.

```sh
node trials/addon-runtime/tideboard/build.mjs /path/to/new-demo
node --test scripts/tideboard.test.mjs
```

The demo emits Tideboard.mcaddon plus the unpacked packs. Enable only this BP and RP in a local test world with commands. Start on a **level, clear patch of ground** wide enough for a 2.5-block board three blocks ahead. The board is an entity with no gravity. It will not choose the terrain height, avoid walls or build the scenery shown in these screenshots.

1. Run `/scriptevent tide:board place`. The station faces you and refuses a second station within three blocks of its new origin.
2. Stand still on the ground, looking from the front in first person, roughly 2.5–3 blocks away. Empty your main hand. Right-click AIR for Water Breathing, EYE for Night Vision or FIN for Speed. Each starts at amplifier 0 for 600 ticks. Pressing a key again while its effect is active does not replace or extend that effect. Distinct effects can coexist.
3. To remove the nearest station within five blocks, run `/scriptevent tide:board remove`.

![EYE gives Night Vision](../../../static/img/rendering/tideboard/eye.png)

In the release-pack test, we placed stations facing the player at yaw 0° and 37°. The following two captures are from a fresh process after selecting AIR, clearing all effects and saving. AIR is still highlighted. Right-clicking FIN changes the highlight and gives Speed.

![Before the next press](../../../static/img/rendering/tideboard/reloadA.png)
![After the next press](../../../static/img/rendering/tideboard/reloadB.png)

Windows Bedrock retail 1.26.71.1, `@minecraft/server` 2.12.0 stable, no experiments, local flat world, mouse. The packs have min_engine_version 1.26.70 and the actor uses format 1.26.70. The 15 files in the two mcpack archives matched the actual unpacked demo files after testing. The archive import dialog was not tested. The game was in English. Korean strings are provided but have not been checked on screen.

## Lab build and raw records

**Use an isolated disposable flat world at Y = −60.** The lab moves the player, clears the three effects and replaces every loaded Tideboard in the dimension on each `new`. None of those diagnostic commands ship in the demo.

```sh
node trials/addon-runtime/tideboard/build.mjs /path/to/new-lab --lab
```

Enable the generated pair in a separate test world. Use Survival mode and commands. In chat, run the following, wait for the view to settle and press the right mouse button. Do not enter these commands from a console. The script only aims the test player. Mouse input is required.

```mcfunction
/scriptevent tide:test new start 37
/scriptevent tide:test aim trial 80 58 -1.2 2.8 0
```

The first command places a board at (−2,−60,−2). The second sets a case label, target pixel u and v, floor offset to the right, distance in front of the origin and vertical offset. `keep` in place of `aim` preserves existing effects. The trial used the same placement math to aim at known texels, not to select an effect. The selection ran only in the actual entity interaction event. We also checked visual alignment in the uninstrumented demo.

Each log record is a Tide message. Keys in `point` are zero-based and −1 is a miss. `lastBefore` and `lastAfter` reflect the replicated integer, where 0 is idle and 1–3 indicate AIR, EYE or FIN. Remaining effect ticks are read at the event and four ticks later. `headPoint` is the corresponding row and index using the unadjusted head location. Null points indicate an angle or distance rejection. Cases without captured events are retained separately. The yaw readback for 180° was −180°.

| Cases | Input and result |
| --- | --- |
| raw84, raw25 | First run with the selector using the unadjusted `player.getHeadLocation()` and the lab's independent 1.62 aiming origin. At u=80, side=0, front=3, v=84 missed and v=25 wrongly activated EYE. To reproduce that control, replace the eye expression in main.js with `player.getHeadLocation()` in an isolated build. |
| fixed84, fixed25 | With the standing eye 1.62 above the feet, v=84 selected EYE and v=25 was ignored. Both old and new projections are in the log. |
| grid, gap | Each yaw 0, 37, 90, −135, 180. Click each u=31, 80, 129 at v=58 from lateral offsets −1.2, 0, 1.2 and front 2.8. Also click the two gutters at u=55, 104 from side 0.65 and front 2.7. Of 45 center attempts, 44 had the intended effect and one had no event record. All ten gutters did nothing. |
| repeat90 | Five repeats of the missing event case, yaw 90, side −1.2, front 2.8, u=80. All five gave Night Vision. The reason for the original missing event is unknown. |
| solid, lane | Repeat grid and gap with a requested 85 ms between right-button down and up. All 45 centers gave the intended effect and all ten gutters did nothing. No claim that an 85 ms hold is required. |
| back, side, held | At yaw 0, use side/front 0/−2.8, 2.8/0.4, and a stick at 0/2.8. The geometry rejected back and grazing rays. The stick was rejected before a grant. |
| wall, unwall | With yaw 0 and side/front 0/3, fill (−4,−60,−2) through (−1,−59,−2) with stone. A right-click still targeted the board because its hitbox extended in front. The separate block ray prevented a grant. Remove the stone and try again. |
| far, farC | At front 4.4 there was no event record in Survival. In Creative an event arrived and failed the distance test. |
| long, again | Hold FIN for about 1.45 seconds. One event was logged. Press FIN again using `keep`. It had 532 ticks left, then 528. |
| burst300, burst850 | Aim at EYE at side/front 0/2.8, click, pan to FIN and click again. Requested delays of 300 and 850 ms yielded 8 and 19 ticks between events. Only the latter granted both effects. |

![Head-only miss](../../../static/img/rendering/tideboard/raw84.png)
![Corrected lower edge](../../../static/img/rendering/tideboard/fixed84.png)
![Head-only false positive](../../../static/img/rendering/tideboard/raw25.png)
![Corrected upper gutter](../../../static/img/rendering/tideboard/fixed25.png)

The controls above use the before/after effect counters and the right-hand status icons. A previous action bar can linger briefly after clearing effects. In particular, the lower text in fixed25 is left over from fixed84.

![Occluded but still targeted](../../../static/img/rendering/tideboard/wall.png)
![Uncovered and active](../../../static/img/rendering/tideboard/unwall.png)

## Boundaries

- The panel is upright. Its front is 2/16 block out from the yaw-only entity and its rectangle spans 160×104 texels. The selected areas are 42×60 with a seven-texel gap. Yaw interpolation, rapid movement and exact edge rounding can affect the displayed alignment. The pack deliberately limits interaction to a four-block ray and an approach cosine of at least 0.25.
- The per-player ten-tick window restarts on every interaction with this entity type, including a miss. The display shows the most recent grant on that entity, independent of effect expiration. No per-player presentation, default camera detection, multiplayer synchronization or touchscreen behavior was tested.
- The ray check recovers the normal component for full blocks. Complex selection shapes, thin obstructions and overlapping entities need separate tests. The click determination is a UI example, not authorization for purchases or other privileged interactions.
- In early 1.26.70 fixtures, the entity failed to load with legacy `minecraft:pushable` and with an unsupported `push_mode` field inside `minecraft:pushable_by_entity`. The measured actor uses `minecraft:push_through` and no moving AI. No pushing or piston immunity is claimed.
