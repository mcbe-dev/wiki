# Twin

Use one `/titleraw` action bar message to show two scores as numbers and as independent meters. `Twin.mcpack` is one resource pack for the JSON UI HUD. The world needs cheats to run the example commands. It needs no behavior pack, scripts, experiments or sidebar.

## Build

Run from the repository root with dependencies installed. Use a fresh output directory.

```sh
node trials/addon-runtime/twin/build.mjs build/twin
node --test scripts/twin.test.mjs
```

Import `build/twin/Twin.mcpack` and activate it in a test world. Each build generates new manifest UUIDs. The output directory also contains the unpacked RP and world pack lists for the [local trial world builder](../world.mjs).

## Send both scores

Run these [scoreboard commands](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/scoreboard?view=minecraft-bedrock-stable) as a player. Create the two objectives once. The third and fourth lines set sample values. The last block sends one [raw action bar message](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/titleraw?view=minecraft-bedrock-stable).

```mcfunction
/scoreboard objectives add tw_a dummy
/scoreboard objectives add tw_b dummy
/scoreboard players set @s tw_a 17
/scoreboard players set @s tw_b 83
```

```mcfunction
/titleraw @s actionbar {"rawtext":[{"text":"TW:"},{"score":{"name":"*","objective":"tw_a"}},{"text":"|"},{"score":{"name":"*","objective":"tw_b"}}]}
```

A and B accept decimal integers from 0 through 100. Set both scores before the next send. Each [raw message score](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/rawmessagejson?view=minecraft-bedrock-stable#score) used the literal `*` in the measured local single-player world. No multiplayer selector behavior is inferred.

- Reserve `TW:` at the start of the message. The vanilla control still handles other messages. To try a literal pair use `/title @s actionbar TW:44|6`.
- To show a short notice at the same time use the alternative below. Sending plain text separately replaces both meters. The note fades over three seconds, or disappears on the next action bar update. Omit repeated copies of the exact current header from the caption.

```mcfunction
/titleraw @s actionbar {"rawtext":[{"text":"TW:"},{"score":{"name":"*","objective":"tw_a"}},{"text":"|"},{"score":{"name":"*","objective":"tw_b"}},{"text":"~Ready"}]}
```

- To dismiss both meters, send `/title @s actionbar TW:off`. The tested `/title @s clear` and `/title @s reset` left the displayed pair intact. F1 hid the pair and restored it. Resend after reloading the UI or entering the world.
- Assign one sender to the channel. Decide the final values and optional notice before sending. Sending another pair before the fade completes can also cut off a notice.

## How it reads two variable-length fields

The [factory](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L3437-L3445) supplies `$actionbar_text`. The extra listener writes that original value to `#tw_wire`. Subtracting `TW:` from `TW:92|6` produces a string that the expression evaluator reads as 92. Rebuild the header `TW:92|` and remove that from `#tw_wire` to get 6. Both operations start from the same original wire text. See [the first three bindings](../../../src/examples/TwinParse.mdx), the [complete builder](build.mjs) and [the native notes](../../../native-notes/addon-runtime/twin.md).

The decoder checks the reconstructed header and both ranges. An optional nonempty `~` tail must reconstruct the entire message. Subtraction removes every occurrence, so a repeated full header in the caption failed that check. A reset color code keeps a numeric caption in text form. In the Pocket run `3~5 Ready!` kept its inner tilde. Use short controlled strings. Arbitrary player-provided text, color codes and long or multiline captions were outside the trial.

The stock text is hidden only for this prefix. The custom frame omits the normal action bar fade. The optional caption has a separate animation that destroys only `twin_announcement`. There is no scoreboard polling. A new action bar replaces the frame.

## Measurements and crops

Windows release 1.26.71.1, local Creative, English UI, one RP, no experiments, multiplayer off. The test used a 1930×1094 client and a 480×266 GUI. Classic was the default. Pocket was a Windows profile. The [record](../results/twin.json) separates score changes, sends, invalid inputs and UI lifecycle checks. A separate development world tested a renamed factory template, which still lost the card on an ordinary message, and an early `ignored` check directly on the factory frame, which also suppressed the valid pair. The release used child-level checks and was retested in a fresh world.

| Action | Client observation |
| --- | --- |
| Send 17 and 83, then set B to 6 and A to 92 | [Initial pair](../../../static/img/rendering/twin/pair.png) and [unchanged before resend](../../../static/img/rendering/twin/before-resend.png) |
| Send after both changes | [92 and 6](../../../static/img/rendering/twin/after-resend.png) |
| Set A to 0 and send early, then set B to 100 and resend | [Intermediate 0 and 6](../../../static/img/rendering/twin/halfway.png), [final 0 and 100](../../../static/img/rendering/twin/boundary.png) |
| Vary one or both ends | [100 and 1](../../../static/img/rendering/twin/one.png), [22 and 22](../../../static/img/rendering/twin/equal.png), [0 and 0](../../../static/img/rendering/twin/zero.png), [100 and 100](../../../static/img/rendering/twin/full.png) |
| Send 9 and 74 with a short notice | [Classic with Korean text](../../../static/img/rendering/twin/caption-ko.png), [Pocket with English text](../../../static/img/rendering/twin/caption-en.png) |
| Wait after the Classic capture | [Notice absent at least 4.6 s later](../../../static/img/rendering/twin/after-caption.png), [meters present at least 16.6 s later](../../../static/img/rendering/twin/still-visible.png) |
| Send `Look TW:7|99`, or send `TW:7|101` | [Ordinary message only](../../../static/img/rendering/twin/ordinary.png), [out-of-range input hid both rows](../../../static/img/rendering/twin/invalid.png) |
| Reopen the saved test world and resend without changing scores | [Before the send](../../../static/img/rendering/twin/rejoin.png), [after the send](../../../static/img/rendering/twin/restored.png) |

[The crop reader](measure.mjs) uses original unscaled screenshots. The HUD tree reported a 402×21 px box for each 100-unit meter. The sampled rows of 17 and 83 contained 68 and 333 exact-color pixels, while 100 gave 401. Each exact-color count in this run equaled the rounded proportional width or fell one pixel short. A partly blended edge does not match the fill color. The reader checks the frame independently so that a zero pair remains distinct from a missing card. The caption count is a brightness test on the lower text area. Labels were read visually. Times are gaps between capture requests, measured from the end of the earlier capture to the start of the next one. They do not measure exact game tick timing.

```sh
node trials/addon-runtime/twin/measure.mjs static/img/rendering/twin/pair.png static/img/rendering/twin/caption-ko.png
```

No measurements on mobile hardware, touch input, remote multiplayer, other HUD packs, simultaneous sends in one game tick or sustained high-frequency traffic.
