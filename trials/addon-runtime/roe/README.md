# Tide pools

Compare [laying eggs underwater and on the surface](../../../i18n/en/docusaurus-plugin-content-docs/current/content/entities.mdx#laying-eggs-underwater-and-on-the-surface). The pack contains an original mob, geometry, texture and arena. From the repository root with Node.js 22+ and the project dependencies installed, build a stage into a new directory.

```sh
node trials/addon-runtime/roe/build.mjs swim tide-out
node --test scripts/roe.test.mjs
```

Each stage writes `tide-pools.mcaddon`, unpacked resource and behavior packs and world pack lists. Use one stage at a time. They share UUIDs. We tested the unpacked pairs in separate disposable flat Creative worlds with commands allowed, experiments off, mob griefing on and no other packs. The archive contains those files. BP entity format 1.26.70, Script API `@minecraft/server` 2.12.0, Windows retail 1.26.71.1.

## Run

Stand still with clear sky above you. This command builds nine permanent pools in the 19 × 19 area centered on the player, at heights 6 through 12 blocks above their feet. Use an empty test world. It checks for air first and refuses an occupied area. It moves the camera. No blocks are removed afterwards.

```mcfunction
/scriptevent roe:test start
```

Wait for the mobs to disappear after 240 observation ticks. Look for `AW roe` in the content log. Use `/camera @s clear` to return. The image goes left to right in each row starting at the top. Each named row in [the builder](build.mjs) defines the water depth, target, allowed material, result block, flag for laying from below and optional layout. A solid support keeps the sand in place. The script enables a component group by event. It does not simulate mating.

| Stage | What to inspect |
| --- | --- |
| `swim` | The mob starts in a second water source next to the sand in the first five cells. Compare `one_below` and `one_air` for the material and `two` and `two_below` for the flag. `rim` starts above water. |
| `basic` | Dry and wet sand, the mob on the rim, turtle eggs and gold. The first run without a solid support was discarded. |
| `match` | Actual air, water source and calcite rows against air, water and lava settings. Only the first row and center cell turned gold. No lava placed. |
| `pairs` | Only clay requested in the first two rows. Sand qualified too. In the last row the two target blocks both worked under water, while glass did not. |
| `surface` | Isolated water, clay and double-source controls over glass. The last two pools put frogspawn above water. |
| `guard` | [Scripted placement](nest.js) with no laying goal. The first, second and ninth sites passed. |

For one mob without the arena, use `swim`. Put two sources side by side, with sand directly below one and dark prismarine below the other. Summon `roe:skipper` in the water above the prismarine, then run `/event entity @e[type=roe:skipper,c=1] roe:one`. For the surface goal see `near` in the separate `surface` stage. The controlled measurements used the arena's equivalent spawn and event calls.

## Reading the data

[Results](../results/roe.json) record the center column from the floor upward. Tick zero is when the actor's group was requested. Each sample checks that column and the completion flag. A separate trigger listener timestamps `roe:laid`. The first change and the event can be visible before a property update. A negative result only covers 240 ticks. Egg counts and travel times may vary. The `basic` run predates the waterlogging check, so its egg cells have a null flag.

In the native stages `on_lay` runs `roe:laid`, which removes the group and sets `roe:done`. For a strict site rule in your own pack, invoke the `guard` helper once from a trusted breeding path, after its ready flag has taken effect. Pass a chosen integer block position near the mob. It checks the source, floor and mob before changing anything. The trial deliberately calls it at tick 12. It does not implement pathfinding or a hatch timer. [Native notes](../../../native-notes/addon-runtime/roe.md) explain why a material list by itself did not exclude dry sites.
