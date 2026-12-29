# Ember Label

Generate an original icon and a gold track description for Lava Chicken. Run in this repository with Node.js 22.2+ after `npm ci --omit=dev`.

```sh
node trials/addon-runtime/disc-label/build.mjs release ./ember
node --test scripts/disc-label.test.mjs
```

Choose a new folder. The output `ember-label.mcpack` is a standalone resource pack. It contains six files, no BP, no scripts, no sounds and no vanilla art. Enable it in a test world and compare `/give @s minecraft:music_disc_lava_chicken`, `/give @s minecraft:music_disc_13` and `/give @s minecraft:music_disc_cat`. Look at the icons and hover over each disc.

- The item atlas uses `record_lava_chicken`. It points to the generated `textures/items/press_ember.png`, omitting the extension in the atlas.
- In `texts/ko_KR.lang` and `texts/en_US.lang`, change only `item.record_lava_chicken.desc` to edit this track. The first line uses `item.record.name`, which other discs share.
- In a script, compare `stack.typeId` to `minecraft:music_disc_lava_chicken`. If given a legacy ID, resolve it with `ItemTypes.get`, check the result and pass the type object to `new ItemStack`.

All other stages in [build.mjs](build.mjs) generate **lab packs for disposable worlds**. Their instrumentation changes the player's mode and inventory, time and mob spawning. Some stages intentionally load unsupported definitions. See [trial procedure](../README.md#disc-label), [results](../results/disc-label.json) and [native notes](../../../native-notes/addon-runtime/disc-label.md).

We verified the unpacked release files in a local world on Windows 1.26.71.1 with Korean UI. Direct archive import, English display and playback were not tested.
