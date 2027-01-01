# Jamb · Reading the door pair

Windows x64 retail 1.26.71.1, executable SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`, preferred image base `140000000`. Addresses are hexadecimal static VAs for this image only. The names below describe observations from PE exception ranges, RIP-relative references and x64 disassembly. The labels are descriptive.

[Reproduction steps](../../trials/addon-runtime/README.md#jamb) · [Game records](../../trials/addon-runtime/results/jamb.json) · [Reader](../../trials/addon-runtime/jamb-pair.js)

## Four distinct states

| String | Name VA | Descriptor | Key store (VA, value) | Cardinality |
| --- | --- | --- | --- | --- |
| `upper_block_bit` | `15083AB77` | `153A6AAA0` | `144DF4756`, E | 2 |
| `open_bit` | `15083AB52` | `153A6AE48` | `144DF56F6`, 1E | 2 |
| `door_hinge_bit` | `15083ABC4` | `153A6AB70` | `144DF465C`, D | 2 |
| `minecraft:cardinal_direction` | `15089CD1E` | `153A6A900` | `144DF2C84`, 96 | 4 |

At `144DF463B`, `144DF4735` and `144DF56D5` the initialization code loads the three bit names and calls `14100F9A0`. Each descriptor has a key at +8 and a count at +10. Compare `144DF2C7D–8F` for the four-way direction. The door registration sequence at `1482668D4–148266913` passes the open, upper and hinge descriptors in turn to `144FCC580`, whose `+2F` reads the key. The observations below establish the order separately.

## Which half is read

- `148872B20` gets the block at the supplied position through the +10 virtual slot. `148872B5C` compares its +68 value with the expected definition. The lookup at `148872B68` uses the upper key. The vectors added at `148872BF1` and `148872D39` change Y by +1 and −1 respectively. Both paths compare the partner's definition and order the two outputs lower then upper at `148872C3D–40`. The demo also validates opposite half bits before reporting a pair.
- `148873230` calls that helper at `148873266`, requires both outputs, then uses the first output at `14887326B` with the open key at `14887328B`. `1488730E0` reads the direction key at `14887313E` through the first output. `1488729D0` instead uses the second output at `148872A1B` and the hinge key at `148872A2D`.
- `148872DA0` calls those direction, open and hinge readers in that order at `148872DC4`, `148872DD4` and `148872DE4`. The branch at `148872E18` selects an orientation. The open branches additionally use the hinge value. Six floats leave the routine in the box at `148872EB5–ED1`. Its thin extent uses `1504B7064` (float bits `3E3AE148`, about 0.1825) or `1504B7060` (`3F5147AE`, about 0.8175). A second path at `145FD0770` reads all four keys, calls the same pair reader and uses 0.8125 at `145FD0CA1`. A single constant there would have predicted a different edge.

The bench compared 25 perpendicular offsets on both axes and heights with both passable settings. It included the two possible edges and points either side. The axis experiment assigned the two directions and hinge values independently. Matching each observation to the paired bench maps gave 256/256 using lower direction and upper hinge, 192/256 using both from below and 64/256 for either choice of hinge with upper direction. Closed doors do not distinguish the hinges. The test measures horizontal block rays near the origin. It does not establish a universal collision tolerance, player clearance or a renderer call chain.

## Writing a pair

In `1488733F0` both halves must be present at `14887344C–465`. The current open value at `14887347C` is compared to an input. Equality exits. For the other branch, the stored value is inverted at `1488735B5`. Calls to `141A7F040` at `1488735CA` and `1488735F4` pass that same value with the open descriptor, once per half. The two results go to the same +108 virtual slot at `14887364F` and `14887369C` with separate lower and upper positions.

Another path in `148873E70` uses the open key at `148874214` and `14887437C`. Equal bits branch away at `14887445D–460`. On inequality the code passes one value and the same descriptor to `141A7F040` at `1488744A7`, then writes one position through +108 at `1488744D5`. These paths support paired updates and a consistency check. They do not by themselves identify which call was caused by a particular Script API invocation.

The separate writes experiment recorded the detached candidate before installation and both world blocks immediately and six ticks later. Lower-only open writes changed both halves, upper-only writes left both at their prior value. Direction and hinge edits stayed local to the chosen half. The redstone timing experiment is behavioral evidence only. No scheduler internals or universal delay are inferred. The [26.70 change log](https://feedback.minecraft.net/hc/en-us/articles/50315932701837-Minecraft-Bedrock-Edition-26-70-Changelog) describes a fix for the upper half. All runs here used newly placed doors. Migrated saves remain untested.
