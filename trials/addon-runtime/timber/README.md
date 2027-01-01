# Rosewood generator

Run from this repository with Node.js 22.2 or newer and `npm ci --omit=dev`. This generator uses Node's zlib CRC32 and the repository's `fflate` dependency. It draws the six 16×16 textures from scratch.

```sh
node trials/addon-runtime/timber/build.mjs trials/addon-runtime/timber/wood.json ./rosewood-pack
```

Use a **new** output directory. It contains `grove_rosewood.mcaddon` and the same files in unpacked behavior and resource packs. Activate both packs, then try `/give @s grove:rosewood_log 4`. Use a vanilla axe on a log or wood block to strip it. The demo uses one point of durability in Survival unless the tool is unbreakable. It skips the Unbreaking enchantment roll.

Copy [wood.json](wood.json) and change the custom `namespace:species`, both names and the two five-color palettes (dark to light). The ID determines the pack UUIDs. Change it for a new species. For an update to the same pack, change the version in [build.mjs](build.mjs) before distributing it. Keep the atlas prefix unique across packs.

- One log or wood, with or without bark, yields four planks.
- A 2×2 square of logs yields three wood blocks. Use four stripped logs for stripped wood.
- A 2×2 square of planks yields four mosaic blocks.

[Tests](../../../scripts/timber.test.mjs) compare the archive to the unpacked packs. [Measurements](../results/timber.json) used Windows release 1.26.71.1, Korean UI, experiments off and a local world. The separate [lab](../README.md#timber) includes commands that clear inventory and rebuild terrain. Never install that variant into a working world.
