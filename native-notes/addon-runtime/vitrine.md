# Vitrine · Hurt cancellation and explosion block lists

Minecraft for Windows x64 release 1.26.71.1. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. Static virtual addresses, base `0x140000000`. Read-only disassembly and RIP, function-table and field tracing. [Lab](../../trials/addon-runtime/vitrine/README.md) · [Readouts](../../trials/addon-runtime/results/vitrine.json).

## Hurt-event fields

- The registration at `14CEB0130` loads the name `EntityHurtBeforeEvent` at `14CEB019E`. The `damage` and `cancel` names appear at `14CEB09C8` and `14CEB0DC3`. The accessors use separate table pairs. For damage, `14CEB0AE2` and `14CEB0B83` select `15073EC70` and `15073ECA0`. Their +8 entries are `14CF060C0` and `14CF06BC0`. One writes a float to +0x7C at `14CF0649C`, the other reads it at `14CF06D4D`.
- For cancellation, `14CEB0EDD` and `14CEB0F7E` select `15073ECD0` and `15073ED00`. The +8 entries point to `14CF06F00` and `14CF079F0`. The store at `14CF072DB` and loads at `14CF07BC1` and `14CF07C73` address one byte at +0x78. They require a dispatched event to operate on.
- As an independent check on the stand's reactions, the level event switch `145D5E0A4–145D5E0C3` subtracts 1000 and indexes a relative jump table at `15051CD68`. Indices 60 and 61 lead to `145D5F016` and `145D5E5CB`. Their sound names are `mob.armor_stand.break` and `mob.armor_stand.hit`. This is presentation code. It cannot establish a time limit between taps or prove which damage callback a server emits.
- In the game the control cow dispatched a cancellable 8-damage event. Removal of the four exhibits occurred with no corresponding before-hurt row. A single scripted damage call on the stand returned true and left its health at 6. We have not established a universal internal removal function shared by all four runtime IDs.

## Two operations on a pending explosion

The `ExplosionBeforeEvent` binding at `1456BBC30` registers `cancel` at `1456BC22C`. `1456BC346` selects table `150505980`, whose +8 slot points to `14579AA30`. `14579AE0B` stores a byte at +0x70. For the getter, `1456BC3E6` selects `1505059B0`, whose +8 slot points to `14579B590`. `14579B761` and `14579B813` read that byte.

`1456BC767` loads `setImpactedBlocks`. `1456BC991` uses table `1505059F0` with function `14579CE50` at +8. At `14579D0BF–14579D0C8` it resets a vector's end to its beginning. The input advances by 32 bytes and the output by 12. `14579D140–14579D152` copy a pair of 32-bit coordinates followed by a third coordinate and advance the destination. Emptying this list takes a different path from the cancel setter.

In matched tests the list changed from 11 blocks to zero with cancel false. The floor stayed intact and the painting was removed. Cancellation kept the 11 entries visible inside the before callback and the painting survived. The separate playable pack cancels only on a matching impacted coordinate near an armed panel. Neither the event accessors nor the three fixtures establish behavior for every explosion source, add-on order or remote server.
