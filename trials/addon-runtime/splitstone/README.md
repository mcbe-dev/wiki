# Splitstone

Recover a different item with Silk Touch on a custom decorative tile. Ordinary mining uses a pickaxe loot pool. Silk Touch mining uses the before event, checks the target and hand again in `system.run`, removes the tile, applies wear and spawns a single jewel when tile drops are on. [Source](./main.js) · [Windows observations](../results/splitstone.json) · [Native notes](../../../native-notes/addon-runtime/splitstone.md)

## Play the release

From the repository root after dependency installation, use a new output directory.

```sh
node trials/addon-runtime/splitstone/build.mjs out/splitstone
node --test scripts/splitstone.test.mjs
```

Import `out/splitstone/Splitstone.mcaddon` and enable Splitstone BP with its RP. Use Survival. No experiments or commands are required by the release. The played setup used Windows 1.26.71.1, manifest minimum and block format 1.26.70, and stable `@minecraft/server` 2.12.0. The SHA-256 of the played archive was `c4f145ffcd9005b1665436e305e7f28f1373b8de52b077b1ec7b0d9a27742e4c`. The seven BP files and nine RP files matched the installed world copies byte for byte. Import through the file association was not tested.

1. [Craft one tile](../../../static/img/design/addon-runtime/splitstone/ssCraft.png) with one stone, one gold nugget and one amethyst shard in any order.
2. [Place it and aim at the center](../../../static/img/design/addon-runtime/splitstone/ssGemAim.png). Mine with a Silk Touch pickaxe. [One loose jewel](../../../static/img/design/addon-runtime/splitstone/ssGemFloor.png) appears. [Walk over it](../../../static/img/design/addon-runtime/splitstone/ssGemHeld.png).
3. [Combine the recovered jewel with another stone](../../../static/img/design/addon-runtime/splitstone/ssRestoreAgain.png). Place the ingredients directly in the 2×2 grid if the first recipe masks the second in the book. The manual recipe produced a placeable tile twice.
4. Place the restored tile. A regular pickaxe gives [one ordinary shard](../../../static/img/design/addon-runtime/splitstone/ssShardFloor.png). [Pick it up](../../../static/img/design/addon-runtime/splitstone/ssShardHeld.png). Fortune III has the same reward in this release. Other Silk Touch tools are refused, while a plain axe can destroy the tile with no reward.

The release was played in a fresh Survival flat world with commands enabled for setup, test equipment and positioning. Crafting, placement, mining and pickup were actual player actions. The first hold at pitch 23° continued into the ground. The jewel, dirt and grass block appeared in that interval. We kept these data in `release.firstHold23` and excluded that run from the isolated comparison. Aiming at 17° from four blocks away produced one jewel at `[10.5,-59.375,4.5]`. At the same spot the restored tile gave one amethyst shard with a plain pickaxe. `release.registry` is a subset of that session's item registry and the rows are inbound item spawns. Numeric IDs are local to that registry.

## Reproduce the controls

Use **two fresh, isolated flat Survival worlds with cheats**, separate from the release. Only the diagnostics accept the following commands. They set time, game rules, difficulty, position, the first hotbar slot and one block. Start with an empty inventory and no items nearby. Each output directory must be new. Activate only that directory's pair of packs in its own world. A fresh database can also be prepared with the existing [Survival helper](../keyring/survival.mjs) and a closed, disposable flat template.

```sh
node trials/addon-runtime/splitstone/build.mjs out/splitstone-survey survey
node trials/addon-runtime/splitstone/build.mjs out/splitstone-lab lab
```

Check the world name, active BP and RP and the initial `SS_SURVEY` or `SS_LAB` marker before changing anything. The marker alone is insufficient to distinguish worlds with copied packs.

1. Use `/scriptevent splitstone:lab init` once. Verify `Survival`. The flat floor must be at Y −61. The player is at `[0.5,-60,0.5]` and looks down 17°.
2. In the survey world, run `/scriptevent splitstone:lab set test silk`. Confirm the `set` log names `splitstone:test`, a diamond pickaxe and Silk Touch I. Hold attack until the block at `[0,-60,4]` breaks, then release. Sample from a distance with `/scriptevent splitstone:lab floor`. Do not collect prematurely.
3. When the target is air, run `/scriptevent splitstone:lab collect`. It moves the player to the cell, waits 18 ticks and reports the remaining floor stacks and inventory delta. A `*` marks a named control stack. No nearby stacks are deleted. If any remain, collect them before the next test.
4. Repeat steps 2 and 3 for the following combinations. Keep cancellation-only cases last or run `stop` immediately before `swap`. A remaining block does not get a collection row.

| Survey target | Tools | Setting |
| --- | --- | --- |
| `basic` | `normal`, `silk` | No loot component or mining tag |
| `plain`, `empty` | `normal`, `silk` | Empty table without and with the pickaxe tag respectively |
| `fixed` | `normal`, `silk` | One quartz |
| `test` | `normal`, `silk`, `fortune`, `axe`, `silkaxe`, `worn`, `last` | Pickaxe, Silk Touch and Fortune pools independently grant a shard, emerald and gold nugget |
| `air`, `late` | `silk` | Inspect the cell in `onBreak` and clear if occupied, or spawn a jewel in the player after event |
| `stop`, `swap` | `silk` | Cancel alone, then cancel and replace without charging wear |

For the instrumented release world use `inlay` as the target, with `normal`, `silk`, `fortune`, `axe`, `silkpair` and `last`. The pair adds a named copy of the tile on the ground. The last-use options `worn` and `last` set damage to 1561, plain and Silk Touch respectively. Run `/scriptevent splitstone:lab drops off`, repeat `set inlay silk` and the floor and collection checks, then restore `/scriptevent splitstone:lab drops on`. Finish with `set inlay silkaxe`. The tile remains, so skip collection.

The [build script](./build.mjs) generates all definitions. The [recorder](./lab.js) records inventory gain separately from items still on the ground. The survey uses the same recorder without release logic. The general pack contains only `scripts/main.js` and the pack assets. Do not enable the diagnostic variants together.

## Scope

Each of the 27 rows records one held input. Duplicate before callbacks in a single hold are possible. No `afterEvents.playerBreakBlock` callback appeared for a cancelled replacement. The example does not reproduce native mining statistics, XP, or integrations that depend on that callback. Combine with protection rules in the same decision before scheduling a replacement. It checks the slot, tool type, enchantment, damage and target type, but cannot identify an identical replacement made during the delay. The tests exercise Unbreaking thresholds with a deterministic mock. Long-run wear was not sampled. Mobile, remote players, BDS, Adventure and other packs were not measured.
