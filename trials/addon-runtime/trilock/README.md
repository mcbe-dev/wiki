# Trilock

A stack-level inventory snapshot, a three-light icon and a separate HUD experiment. Tested on Windows Bedrock release 1.26.71.1 in local flat survival worlds with keyboard and mouse, cheats on, no experiments and no other active packs. The content uses stable `@minecraft/server` 2.12.0, item format 1.26.70, attachable 1.10.0, geometry 1.16.0 and render controller 1.8.0. The hand transform follows [Solwing](../solwing/README.md).

## Meter

Build from the wiki root with Node 22 or later. Use distinct empty output directories for the two builds.

```sh
node trials/addon-runtime/trilock/build.mjs OUT
```

Activate both parts of `Trilock.mcaddon`. This meter has no HUD files, diagnostic commands or player overrides. Its item definition limits the stack size to one. The ordinary and dyed variants use a single icon PNG. The model has a single material and texture.

1. Start with an empty inventory, give yourself two meters with `/give @s aw:trilock 2`, then `/give @s redstone 1` and `/give @s emerald 1`. Right-click air with the first meter to [record both](../../../static/img/rendering/trilock/demoTwo.png).
2. Use `/give @s lapis_lazuli 1`. The first reading [stays put](../../../static/img/rendering/trilock/demoUnchanged.png). Select the second meter. Use it to [record all three](../../../static/img/rendering/trilock/demoThree.png). Only the main inventory container is scanned. Nothing is consumed. This is a snapshot, so later changes appear on a meter only when you take a new reading.
3. Sneak and right-click the second meter eight times. Each manual step changes one bit and the eighth returns to the original combination. Select the first meter and restart the client. The [two readings](../../../static/img/rendering/trilock/demoReload.png) should differ. Never use these colors as authoritative state or as proof of a purchase. A stack's dye can be changed separately.

## Disposable HUD lab

```sh
node trials/addon-runtime/trilock/build.mjs LAB lab
node --test scripts/trilock.test.mjs
```

Install the generated behavior and resource pack folders and lists in a new test world. **The lab commands overwrite all nine hotbar positions and the offhand.** Use `/scriptevent trilock:read MESSAGE`. The result is a five-field array. See the [logs, paths and captured coordinates](../results/trilock.json).

- `row` places all combinations of RGB bytes 0 and 254. The ninth control has bytes 255,255,255. Offhand uses red and blue. Select each slot once then open the inventory. The first measurement used the same textures and poses without the HUD. It preceded a small adjustment to the lower brass frame to prevent overlapping faces. Screen samples check each indicator and both icon views.
- For the HUD run start again with `row`, select slot seven and send `potions`, `icons`, `reverse`, `icons`, `potions`, `values`, `row`. The icon commands recolor existing meters. The [payload round trip](../../../static/img/rendering/trilock/tp4.png) uses deliberately chosen RGB values and a plain stick. The control with white dye displays the positive integer 2147483647. The component path and binding arithmetic are documented in [the native note](../../../native-notes/addon-runtime/trilock.md).
- Before the icon run we used the observed `#item_id_aux` values of [the actual items](../../../static/img/rendering/trilock/tIds.png) and [the actual potions](../../../static/img/rendering/trilock/toPotions.png). To recalibrate, put the nine ordinary items from `items.list` into the nine starting slots of a new lab world in order, then repeat using `/give @s` and the entries from `potions.commands` in another world. The A column shows the numeric item value. Split a measured positive value into ID (integer division by 65536) and data (remainder). Check the build, server and pack order before reusing these numbers. The example uses only IDs in 0–1023 and data values in 0–63.
- For an icon the first byte is 7 and the lower sixteen bits hold `(data << 10) | id`. The real hotbar item remains the meter. Its displayed numeric item value stayed 55967744 on this installation. The custom HUD reads three bytes, checks for the marker, decodes the two fields and supplies a separate integer `#item_id_aux` to an inventory item renderer. A matching color on another item can also pass the check. The diagnostic has no authorization or identity role.
- The numeric expressions are in `hud()`. Use integer operands. Green calculated as `((#packed / 256) - ((#packed / 65536) * 256))` matched the trial. A preliminary `((#packed - ((#packed / 65536) * 65536)) / 256)` did not produce the expected readout. The cause of this difference is unconfirmed.

The tests compare all archive entries, exercise scan logic with a stub, check the signed and packed values and read the original screenshots. Repeated icons use the same sampled areas. The reversed icon comparison allows small changes from sampling at different screen rows. These measurements do not assert that every ID renders, that every color has been tested or that another renderer will accept the same input. The game ran from unpacked folders. Direct import, simultaneous UI packs, mobile, gamepad and remote clients were not tested.
