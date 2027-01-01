# Veil

Two single-resource-pack variants change the position readout in the JSON UI HUD and chat header. Use one version at a time.

- **Veil.mcpack** removes the HUD coordinate row. The next row moves up as in [this crop with Days played](../../../static/img/rendering/veil/quiet.png).
- **VeilBadge.mcpack** replaces the number label with [a localized badge](../../../static/img/rendering/veil/badge.png). The existing parent still follows the position visibility condition.
- Both versions replace just the numeric child of the chat header's coordinate field. [The new label](../../../static/img/rendering/veil/chat.png) has no coordinate binding. The dropdown and copy and paste controls remain available. Their button actions were not tested.

**Display only.** The pack leaves the world rule, coordinate source and commands intact. Chat messages, command output, screenshots from other clients, the clipboard, other HUD overrides and removing the pack can still expose a location. Do not rely on this for server-side privacy.

## Build

Run these from the repository root after installing dependencies. Use fresh output directories.

```sh
node trials/addon-runtime/veil/build.mjs build/veil
node trials/addon-runtime/veil/build.mjs build/veil-badge --badge
node --test scripts/veil.test.mjs
```

The archive contains a resource manifest, two JSON UI files and three localization files. New builds generate new UUIDs. Each release archive's six files matched the extracted pack in its respective game world. These builds have no behavior pack, custom textures or scripts. Direct archive import has not been tested. The minimum engine version in the manifest is 1.26.70.

## Measurement

[Recorded geometry](../results/veil.json) · [Native paths](../../../native-notes/addon-runtime/veil.md) · [HUD stack](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L3491-L3547) · [Chat header](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/chat_screen.json#L899-L970)

Windows retail 1.26.71.1, keyboard and mouse, local flat worlds, no experiments, LAN or multiplayer. The tests enabled commands for world setup. Regular use of either pack requires no commands. The client measured 1930×1094 with a 480×266 GUI unless otherwise stated. Only cropped screens with masked readouts are saved. Controls that could show coordinates were measured by their rectangles, with no image or text retained.

1. Use fresh worlds A with no packs, B with Veil and C with Veil Badge. Set clear weather, day and Survival. Set `/gamerule sendcommandfeedback false`, `/gamerule showdaysplayed true` and `/gamerule showcoordinates true`. Use the three synthetic teleport commands in the record. Compare the visible `player_position` background and `number_of_days_played` row after each change. Turn coordinates off and on again.
2. At the long position, try both values of `gfx_ui_profile` (Classic 0, Pocket 1) and `gfx_hidepaperdoll` (enabled 0, hidden 1). Reload the UI after each profile change. In Pocket with the doll enabled, repeat the coordinate rule toggle. Restore Classic with the doll enabled. In C, also try [hide paperdoll](../../../static/img/rendering/veil/command-off.png) and reset using the [HUD command](https://learn.microsoft.com/en-us/minecraft/creator/commands/commands/hud?view=minecraft-bedrock-stable).
3. In C hold Sneak for the active image. Release it and wait at least 3.55 seconds for the second capture. [measure.mjs](measure.mjs) counts the shirt's teal pixels in a fixed rectangle above the badge. The on-screen figure disappeared in both profiles. The renderer control and the padding stayed in the visible tree.

| Windows profile | Setting off while sneaking | Sneaking | After release |
| --- | --- | --- | --- |
| Classic | [Off](../../../static/img/rendering/veil/classic-off.png) | [Visible](../../../static/img/rendering/veil/classic-active.png) | [Faded](../../../static/img/rendering/veil/classic-idle.png) |
| Pocket | [Off](../../../static/img/rendering/veil/pocket-off.png) | [Visible](../../../static/img/rendering/veil/pocket-active.png) | [Faded](../../../static/img/rendering/veil/pocket-idle.png) |

4. In A open chat with `copy_coordinate_ui` disabled and enabled. With copying enabled, also open it when `showcoordinates` is off. The `coordinates_text` control was present in both copying-enabled runs. Repeat with B and C. Check for `veil_chat`, the dropdown and buttons. In C, repeat with `showcoordinates` off. Leave the clipboard untouched.
5. For two long-string controls use the commands below. These create extracted lab files with a translation override for [`map.position`](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/texts/en_US.lang#L6274). They omit the user archive. D has the long prefix and no UI patch. E has the same prefix plus the badge UI. With the seven-digit fixture, D's background extended to width 1970. [E's badge](../../../static/img/rendering/veil/stress.png) stayed at width 410. The rule toggle also hid and restored E's badge.

```sh
node trials/addon-runtime/veil/build.mjs build/veil-stress --stress
node trials/addon-runtime/veil/build.mjs build/veil-stress-badge --stress-badge
```

6. Restart the client in Korean and reopen C. Compare [the HUD](../../../static/img/rendering/veil/badge-ko.png) and [the chat field](../../../static/img/rendering/veil/chat-ko.png). Check [GUI scale offset −1](../../../static/img/rendering/veil/small-ko.png) with a 640×355 GUI, then restore offset 0. In this disposable world, restart without the resource pack and repeat at the same short and long coordinates. The original coordinate and chat labels returned. Re-enabling the same pack restored the Korean badge and replaced the chat label again.

Mobile devices, touch or gamepad controls, remote servers, Education agents, other resource packs and other languages were not tested.
