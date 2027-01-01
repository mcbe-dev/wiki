# Hand Lens

Two original BP/RP examples for [checking held items](../../../i18n/en/docusaurus-plugin-content-docs/current/content/items.mdx#checking-components-on-held-items). Use Node.js 22+ and the project's dependencies at the repository root. Each generator call needs a new directory.

```sh
node trials/addon-runtime/hand-lens/build.mjs gate lamp-out
node trials/addon-runtime/hand-lens/build.mjs demo board-out
node --test scripts/hand-lens.test.mjs
```

Use separate flat Creative test worlds with commands allowed and experiments off. These examples were measured with the unpacked pairs on Windows retail 1.26.71.1. The archives package the same files. Neither modifies a vanilla player definition.

## Script-free lamp

Use `lamp-out/hand-lens-lamp.mcaddon`. In an open area, face the lamp, select one of the two items and interact without attacking.

```mcfunction
/summon latch:lamp ~ ~ ~3 0 0
/give @s latch:mark
/give @s latch:blade
```

The yellow marker has a tag and the purple blade has `minecraft:damage` 7. The lamp starts with an amber bar. Its interaction filter checks `other` and changes a property on `self`. A green check indicates a match. A red X indicates the opposite branch. Use `/event entity @e[type=latch:lamp,c=1] latch:reset` between trials. Swap the two items between hands to reproduce [main hand](../../../static/img/content/hand-lens/mainhand.png) and [offhand](../../../static/img/content/hand-lens/offhand.png).

The test used first person and a right click for each case. A vanilla iron sword, an empty main hand and the yellow marker all produced an X. Use an explicit ID or tag list to classify weapons.

## Equipment board

Use `board-out/hand-lens.mcaddon` with `@minecraft/server` 2.12.0. Stand somewhere with open space 10 blocks toward +Z and 9 blocks above the ground. The show command creates 13 temporary actors, including two headers, and positions the camera. Clear them before leaving the world.

```mcfunction
/scriptevent lens:board show
/scriptevent lens:board clear
/give @s lens:field
/scriptevent lens:board read
```

Select the item before the last command. The read command reports both player equipment slots and logs component details. It does not replace your equipment. The board equips its own cards with `replaceitem`, verifies each requested item with `hasitem`, and triggers a single BP event on each fresh card. Each BP flag starts false and latches true for a match. Spawn a new board for a new check.

- MOLANG checks the main-hand tag, the exact main-hand ID and the offhand tag.
- FILTER checks `minecraft:durability`, `minecraft:damage` and registered `lens:imprint` with `subject: self`.
- SCRIPT checks for those objects with `getComponent` on a fresh stack of the same main-hand type. The custom actor had no script equipment wrapper. The read command checks actual players' stacks independently.

The [results](../results/hand-lens.json) give each row's main and offhand IDs. Use the same pairs for the read command in a fresh test world. The 11 recorded pairs include empty hands. To reproduce the board crop, use a 1920×1034 client, hide the HUD, use a black backdrop and floor, and capture (420,91) at 1080×846. `python -B trials/addon-runtime/hand-lens/measure.py` uses Pillow to read all 99 lamps in the saved PNG. It prints the nine bits per row in display order. Use `/hud @s reset` after recording.

## Diagnostic builds

Use `older` or `invalid` as the stage instead of `demo` in a separate test directory. Neither diagnostic build produces an add-on archive. The older stage changes the BP entity format from 1.21.130 to 1.21.120 while the manifest minimum stays at 1.26.70. The invalid stage intentionally adds four unresolved queries to the RP initializer. Check the content log after leaving. [Loader and filter notes](../../../native-notes/addon-runtime/hand-lens.md)
