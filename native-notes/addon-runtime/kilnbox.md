# Kilnbox · Chest title, two gauges and the machine's state

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA CLI PE resource record `ev_65ee380ecf2598b6d80ffec80ac5cd108ab164d1ddac4ac879e98c8c812923eb`. Addresses are static VAs in hex. Used the PE exception directory, RIP-relative references and Capstone. The resource record identifies the build. It does not establish the game behavior.

[Reproduction](../../trials/addon-runtime/README.md#kilnbox) · [Generator](../../trials/addon-runtime/kilnbox/build.mjs) · [Samples](../../trials/addon-runtime/results/kilnbox.json)

## Selecting a panel by title

A reference to `$container_title` at `1508F9AB9` leads to `14169A47A` inside `14169A360`. At `14169A3C8` the routine references `__rawtext`, obtains a value through the virtual slot at +250 (call at `14169A3FD`), looks up the key `value` at `14169A412` and stores the temporary under the title key at `14169A484..14169A491`. The following virtual slot +258 and inversion at `14169A4AB` precede the distinct key `$localize_title` at `14169A4B9`.

This is screen data. A title match does not establish an entity type. In the unfiltered run, opening the [named entity](../../static/img/design/addon-runtime/kilnbox/ui.png) and an [ordinary chest](../../static/img/design/addon-runtime/kilnbox/plain.png) selected different panels. Another container with exactly this title could still match.

## Why the sword moved the bar

Rechecked [Brass Gauge](brass-gauge.md) against the same file. The registration near `141695E61` writes `9837D000` for the current amount. The callback at `150377910+10` is `1416C8C70`. The parallel total callback at `1503778F8+10` is `1416C8C10`. The current path reads signed damage at `1416C8D3B`, subtracts it from the maximum at `1416C8D43`, then converts the remaining amount to float at `1416C8D48`. These callbacks read the item in the chosen collection row.

The control at slot 7 showed [54 of 59](../../static/img/design/addon-runtime/kilnbox/foreign.png) for a wooden sword with damage 5 while the sand recipe was at step 7 of 10. After replacing the meter the display returned to [14 of 20](../../static/img/design/addon-runtime/kilnbox/return.png). The guide adds a maximum check before displaying the bar and number. In a separate world, [the same sword](../../static/img/design/addon-runtime/kilnbox/protect.png) yielded a placeholder. Another item of the same maximum could still spoof the display.

[Pixel check](../../trials/addon-runtime/kilnbox/pixels.py) on the original 960×531 captures. The sword produced 131 cyan pixels across the work bar in the control, zero in the guide. At 7/20 after rejoining we counted 50 pixels. The separate heat bar measured 81 at 17/30. These cuts depend on the measured scale and panel position.

## Production boundary

[step.js](../../trials/addon-runtime/kilnbox/step.js) reads only indices 0, 1 and 2. [main.js](../../trials/addon-runtime/kilnbox/main.js) stores the recipe key, progress and energy together on the actor. Only the two appropriate meter IDs receive damage writes. The output check precedes fuel use. A full output survived save and reload at 7/20 with one stick untouched. A command changed 64 to 63 and production completed with heat 17. This tests normal reload at a blocked step. Item and property writes are separate, with no rollback if the world closes or a write fails between them.

Sampling and drawing are asynchronous. For example, the guide sample `making` reports work 8 and heat 2, then the [capture](../../static/img/design/addon-runtime/kilnbox/making.png) shows 9 and 1. Do not combine these as a single frame or a measure of network delay.
