# Region HUD trial

From the repository root run `node trials/addon-runtime/region/build.mjs OUT inherit`. Use separate output directories for inherit, axis and relay. In a disposable local flat creative world enable only the generated resource and behavior packs. All modes share UUIDs. The live run changed only ui/region.json and reloaded JSON UI between modes. Relay also builds Region.mcaddon.

Reserve empty Overworld (0,280,0) through (4,284,4) inclusive. Stay near the origin. The stage modifies real blocks. Use a single player and clear before leaving. The in-memory type check cannot distinguish identical replacement blocks or recover ownership across restarts.

## Inherit and axis

```mcfunction
fill 3 -60 3 5 -60 5 gold_block
fill 4 -59 4 4 -57 4 redstone_block
fill 8 -60 3 10 -58 5 diamond_block
```

Compare both shape and label in reading order in inherit.png. A has a gold base with a red pillar. B is a diamond cube. The blank ordinary parent has only the renderer axes. In axis, set title times to 0 600 0 and send titles 3, 8 and 3. At 8, compare axis8.png with the two direct references. Only the whole-array selector switches among the six probes.

## Relay

```mcfunction
title @s clear
scriptevent region:show 3 -60 3
scriptevent region:show 8 -60 3
fill -13 -60 7 -9 -60 11 emerald_block
fill -11 -59 9 -11 -56 9 lapis_block
scriptevent region:show -13 -60 7
setblock -11 -56 9 gold_block
scriptevent region:show -13 -60 7
scriptevent region:show -13 -60 7
scriptevent region:show 30000 65 31000
scriptevent region:show 0 280 0
scriptevent region:show clear
```

Read ../results/region.json alongside static/img/rendering/region/{b,c,edit,clear}.png. Redstone blocks are outside the palette, so only the nine gold blocks appear in the first snapshot. The distant request raised the generic failure message. No specific exception was recorded. Only the source changes, never the corner arrays. No mobile or multiplayer measurement.
