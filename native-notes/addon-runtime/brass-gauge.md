# Brass Gauge · Reading remaining durability in a chest label

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. All addresses below are static virtual addresses for this image.

## Three collection callbacks

The [sample item UI](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L3643) supplies names. The [small chest](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/chest_screen.json#L51) provides the host. These are references from the previous sample tag. For the measured executable, follow each registration through its table entry at +0x10.

| Binding | Name hash load | Table → callback | Registration call → target |
| --- | --- | --- | --- |
| `#item_durability_visible` | `0x141695db5` · `0xbc41605c` | `0x1503778e0` → `0x1416c8ba0` | `0x141695dd7` → `0x14643b610` |
| `#item_durability_total_amount` | `0x141695e0b` · `0x31390c9d` | `0x1503778f8` → `0x1416c8c10` | `0x141695e2d` → `0x14643c270` |
| `#item_durability_current_amount` | `0x141695e61` · `0x9837d000` | `0x150377910` → `0x1416c8c70` | `0x141695e83` → `0x14643c270` |

- **Total.** At `0x1416c8c19` the callback reads the collection index from `[r8]` and uses `0x1416752c0` for the slot. The missing item path returns zero. A virtual call through +0x118 at `0x1416c8c56` is followed by `cwde` and a conversion to scalar single precision at `0x1416c8c60`. The return value is a float even when the source is a whole number.
- **Remaining.** The parallel path takes the row at `0x1416c8c8c` and the maximum at `0x1416c8cd3`. It references the `Damage` key at `0x1504074d0` from `0x1416c8cf4`. A present damage field is read with `movsx edi, word ptr [rax+8]` at `0x1416c8d3b`, with zero as the fallback. At `0x1416c8d43`, `sub ebx, edi` subtracts the damage. At `0x1416c8d48`, `cvtsi2ss xmm0, ebx` converts the difference. This is consistent with the [Script API readback](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/itemdurabilitycomponent?view=minecraft-bedrock-stable) and extends the [Sun Kiln trace](sun-kiln.md).
- **Vanilla bar.** After retrieving the slot at `0x1416c8bac`, the visibility callback calls `0x143278c90` at `0x1416c8bcb`. That helper calls a virtual predicate at +0x70 from `0x143278ccb`, references `Unbreakable` (`0x150406418`) at `0x143278cfc` and rejects a set flag at `0x143278d20–0x143278d3a`. It then looks up `Damage` at `0x143278d57` through `0x143c9f310` and `0x143c9f610`. The signed comparison against zero at `0x143278d9e` and `setg al` at `0x143278da3` require positive damage. The fallback at `0x143278da8` is false. The caller has additional checks involving `0x7fff` at `0x1416c8bea` and `0x1416c8bfb`. Treat bar visibility and the numeric values as separate inputs.

## What the client trial adds

Float conversion, expression parsing and string concatenation are distinct. [The probe](../../trials/addon-runtime/brass-gauge.mjs) passed a single slot's two floats to a direct text binding and to two sets of comparisons. Direct concatenation left the prefix and separator. An early expression `(previous + (weight * (value > (previous + weightMinusOne))))` gave [1 / 1](../../static/img/design/addon-runtime/brass-gauge-pilot-iron.jpg) on a sword with 150 remaining out of 250. The pilot also had binding parser errors. A separate write to a stackable control failed. Neither pilot error establishes how the expression parser works. The working stages use `(previous + weight * (value > previous + weightMinusOne))` with integer weights and a single inner comparison.

For integral input from 0 to 32767, descending powers of two from 16384 through 1 recover the input exactly. At each stage the accumulated integer is the largest multiple of that weight that fits. Only the comparison consumes the float. The final string starts with `'§r'`. The [test](../../scripts/brass-gauge.test.mjs) checks the arithmetic across that range, while the [client measurements](../../trials/addon-runtime/results/brass-gauge.json) cover specific samples. Neither the proof nor the test predicts fractional, negative or out-of-range values.

[The new comparison](../../static/img/design/addon-runtime/brass-gauge-contrast-worn.jpg) shows `150 / 250`, the empty raw numbers, integer 128 from the first comparison, and two true comparisons for the same sword. Changing that sword to unbreakable left the value at 150 while the vanilla bar disappeared. The boundary series changes the remaining amount across 50 distinct integers. The companion [reader](../../trials/addon-runtime/brass-gauge-read.py) checks saved frames against the four manually labelled references. It never changes the captures.

## Preserving the original slots

The sample [Pocket container](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/pocket_containers.json#L149) inherits from a general panel. Inserting into its inherited control list [left the number but removed the two grids](../../static/img/design/addon-runtime/brass-gauge-pocket-alias.jpg). This matches the [MOD-04 case](../../docs/json-ui/modifying-vanilla.mdx). A direct insertion into [the header list](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/pocket_containers.json#L36) kept both sides visible. A small-chest screen variable limits the insertion. The shared header and Classic panel default to disabled, with explicit opt-outs on barrel and shulker screens.

The final RP has no script. On Windows, the active collection panel in Classic measured 368 × 192 client pixels. The Pocket panel measured 432 × 80 at the top center. The UI tree search included hidden controls. Both selected slots gave the same numbers before and after changing profile. In both profiles the other five screens had no added control. This is a profile comparison on the same platform. Neither touch input nor arbitrary title width was exercised.
