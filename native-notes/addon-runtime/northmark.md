# Northmark · placing a live point on two axes

Windows Bedrock 1.26.71.1 release x64, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Preferred virtual addresses from a local read-only PE inspection. [Reproduction](../../trials/addon-runtime/northmark/README.md) · [measured top-left corners](../../trials/addon-runtime/results/northmark.json).

## Data source

The hotbar path in [Trilock](trilock.md#the-hotbar-binding) stores a signed integer under `#item_custom_color` at `14679095B`–`14679097B`. The channel multipliers are 65536, 256, 1 and 16777216. The special all-white path changes the fourth channel. Northmark removes that channel before splitting RGB.

In a temporary diagnostic HUD, the same stack had `#item_id_aux` 55967744 both at the mark and after moving. The signed color changed from −14671675 (32,32,197) to −13359163 (52,39,197). The tool's name and type were not recovered by printing `#item_name`, `#item_identifier` and `#hover_text` in that slot. The full ItemStack dynamic property is read by script. It is never bound to a JSON UI property bag.

## Absolute size targets

1. Compute 32-bit FNV-1a over the ASCII binding keys, including the initial hash character. The comparisons for `#size_binding_x_absolute` (F8A28F2A) and `#size_binding_y_absolute` (8FEB27EF) occur at `145EC67CB` and `145EC630F`. The immediates each occurred once in this image. Follow the equality branches to `145EC6A38` and `145EC6DB4`.
2. Both branches zero XMM1 and call `145ECA5C0`. This helper checks for a null tag with `140002410`, then tests the tag at +8 with `140003670` (mask 0x2E for tags below 6). A failed test returns the fallback. The accepted branch jumps to `140002120`, which has single-precision conversions from 64-bit integer and double inputs. Being able to send a large command integer does not confer arbitrary integer precision on layout.
3. X keeps the other size component via +0xC8 at `145EC6A56`, passes the new value in XMM2 to `140DF4000` and compares the size records at `145EC6A85` with `140DF40E0`. The changed path calls `145ECB230` at `145EC6A99`.
4. Y copies the existing size through `140DD8490` at `145EC6DDD`. It passes the existing first component and new second component to `140DF4000` at `145EC6DFE`. The comparison at `145EC6E0F` and apply call at `145EC6E22` use the same functions as X.

## What was measured

The pack sets an empty panel's width before the marker inside a horizontal stack and another empty panel's height before that row in a vertical stack. The pixel measurements show the marker following both dimensions. The disassembly identifies two size sinks. It does not establish how every stack panel recomputes child positions. No support for writing a native array or a 64-bit renderer identifier from a view binding follows from this test.

A camera-facing location and a map position are different quantities. The grid is north-up, uses whole X and Z blocks and omits Y. A tag only encodes a display state. A different item that returns the same color produces the same display. The BP verifies the type before writing the actual target.
