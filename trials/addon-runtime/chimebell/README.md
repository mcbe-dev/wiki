# Chime

[Reusing a two-second cooldown](../../../i18n/en/docusaurus-plugin-content-docs/current/content/entities.mdx#reusing-a-two-second-cooldown) · [Korean article](../../../docs/content/entities.mdx#reusing-a-two-second-cooldown) · [Tick traces](../results/chimebell-content.txt) · [Run and image data](../results/chimebell.json) · [Original regions](../../../static/img/content/chimebell) · [Native comparison](../../../native-notes/addon-runtime/chimebell.md)

## Try the two lamps

From the repository root with Node.js 22+ and the project dependencies installed, use a new output directory.

```sh
node trials/addon-runtime/chimebell/build.mjs bell chime-demo
node --test scripts/chimebell.test.mjs
```

Import `chime-demo/chime-bell.mcaddon`. Enable both packs on a local test world with commands on. This variant has no scripts, functions, world edits or replacement player. Only its own two summonable types are required. Face north, allow five blocks of clear space ahead and run each command once.

```mcfunction
/summon chime:bell ~-1.5 ~1 ~-5 0 0
/summon chime:watch ~1.5 ~1 ~-5 0 0
/event entity @e[family=chime] chime:use
```

Each lamp shows its synced `chime:busy` property. Orange minus means busy and green plus means ready. Repeat the last command while busy and again after release. A use of the left lamp starts a new two-second timer when ready. The right lamp clears on its own cycle, so it can become ready sooner. A `/tag @e[type=chime:bell,c=1] list` check shows tags on that lamp. Remove the examples with `/event entity @e[family=chime] chime:remove`. The two types stay until removed. Keep other packs using these identifiers out of this test world.

## Reproduce the instrumented comparison

Windows x64 release 1.26.71.1, flat local Creative, Peaceful, commands enabled, experiments and multiplayer off. Pack minimum 1.26.70, client entities 1.26.70, BP entities 1.26.70 unless stated below. Each variant was the sole BP/RP pair in a fresh world. The scripted variants use stable `@minecraft/server` 2.12.0. Two variants deliberately provoke JSON load errors. Run them only on separate disposable worlds, with the Content Log enabled.

```sh
node trials/addon-runtime/chimebell/build.mjs matrix chime-grid
node trials/addon-runtime/chimebell/build.mjs schema chime-formats
node trials/addon-runtime/chimebell/build.mjs legacy chime-legacy
node trials/addon-runtime/chimebell/build.mjs use chime-uses
```

For `matrix`, `schema` and `legacy` we used the following setup. The actor board is at Z 0.5, centred around X 0.5 and Y 94. For `use` and the script-free `bell` capture, replace the camera line with `/camera @s set minecraft:free pos 0.5 95.2 5.5 rot 0 180`.

```mcfunction
/gamerule sendcommandfeedback false
/gamerule dodaylightcycle false
/time set noon
/weather clear
/difficulty peaceful
/tp @s 0.5 82 0.5 0 0
/hud @s hide all
/camera @s set minecraft:free pos 0.5 94.7 11.5 rot 0 180
```

For scripted packs run `/scriptevent chime:run first` as the player. Wait for the display to settle and the `end` log entry after 170 game ticks. Use `/scriptevent chime:run again` to repeat with fresh actors. A run in progress ignores requests. Afterwards use `/scriptevent chime:run clear` and allow the log to flush when the game exits. For the script-free capture, summon `chime:bell` at `-1.0 94.0 0.5` and `chime:watch` at `2.0 94.0 0.5` with rotation `0 0`. Trigger both as above and then only `/event entity @e[type=chime:bell] chime:use` after release. Remove both. End the view with `/camera @s clear` and `/hud @s reset`.

## Read the board

Digits are the number of A or B expiry events after the 170-tick sampling interval. A zero is a loaded actor, and a gap means a failed spawn or unused position. The 24 `matrix` positions read left to right. A uses two seconds. B uses one second and loops. All timer entries on this board omit the event target. `start` adds A, `stop` removes A, `other` adds B and `clear` removes B. Unless stated otherwise, a grouped timer starts through a request at tick 5.

| Row | Six cases in display order | Final digits |
| --- | --- | --- |
| 1 | Unstarted self-add, start at spawn, base default, base true, base false, start at 55 | 0 4 4 4 1 2 |
| 2 | Default, true, false, then those three with re-add on A expiry | 4 4 1 4 4 4 |
| 3 | Re-add at 25 with false or true, stop at 25, stop at 25 and start at 29, remove/add in one event at 25, start again at 55 | 1 3 0 1 1 2 |
| 4 | Add B at 25, also remove B at 55, also start A again at 70, remove A instead at 55, replace a base timer then remove B, add A and B together at 5 | 7 1 3 1 1 8 |

Check event IDs in the log. A and B could both have expired at 46 in the replacement case, yet the recorded event was B. No A came back when B was removed. Even removing the older A at 55 stopped B. The two settings that both produce four expiries in row 2 have different spacing. A timer with no re-add fires at 46/86/126/166. A self-add fires at 46/87/128/169, even with looping disabled. A repeated `start` at 25 instead pushes the first expiry to 66.

For each of `schema` and `legacy` the first 22 positions are pairs for the listed entity file formats in order. The last two slots are unused. Each actor has one timer group only. The expiry re-adds that same group and queues `tag @s remove cooldown`. Its first activation comes from a separate `start` request at 5.

| BP format versions | `schema` number, min/max | `legacy` array, range_min/range_max |
| --- | --- | --- |
| 1.21.0, 1.21.80, 1.21.130, 1.26.0, 1.26.10, 1.26.20, 1.26.30, 1.26.40, 1.26.50 | 4, 0 | 4, 4 |
| 1.26.60 and 1.26.70 | missing, 4 | missing, missing |

The older nine formats with `{"min":2,"max":2}` gave missing-member errors and no observed expiry. In the two newer formats the other three representations prevented the entity from loading. These are file-format comparisons under one executable. A preliminary board with a second unused timer introduced extra diagnostics on old formats. We replaced it with these single-timer controls and excluded the preliminary run from the counts and log.

## Read the timing evidence

`chimebell-content.txt` contains the relevant nonempty Content Log lines in order. Paths before `behavior_packs/chime` were removed. Each `AW chime` line contains JSON. `begin.start` is `system.currentTick` at spawn. The remaining times are relative to that value. `requests` contains the tick and name passed to `triggerEvent`. `events` contains tick, event name and `hasTag` at the `dataDrivenEntityTrigger` callback. Seeing a use attempt in that callback does not establish that the filter allowed a new timer.

- `matrix`, `schema` and `legacy` start with `cooldown` present. The once-per-tick poll records its absence in `drops` and immediately adds it back. This instrumentation is only for repeated observation. In both runs, 65 + 44 + 72 drops matched the expiry ticks. The callback could see the original tag even though the poll observed removal at that same tick. Avoid assuming the order of every event, command and callback from these samples.
- `use` has no automatic retagging. `tags` and `lamp` record the first state and subsequent transitions for `hasTag` and `getProperty`. Both actors received requests at 5, 25, 55 and 100. The left lamp carried the tag for 6→46, 56→96 and 101→141. The right carried it for 6→40, 56→80 and 101→120. The busy property was first observed false one sample after each tag release. The requested event at tick 25 did not extend the interval. Same-tick concurrent uses, an idle period across a world reload, remote servers, inactive chunks and mobile clients were outside the test.
- `end` verifies the actor count, duration and any missed polls. All eight runs completed 170 samples without a gap. The 24 original PNG regions are unchanged. `node trials/addon-runtime/chimebell/measure.mjs` recomputes their SHA-256 digests, 3×5 digit masks and colour samples. Host times in `chimebell.json` locate screenshots only. A filename suffix such as `use-ready` identifies the capture request, and that image actually shows the left lamp still busy while the right is ready.
