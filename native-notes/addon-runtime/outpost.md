# Outpost · Matching three values after sidebar reordering

Windows release 1.26.71.1, x64. Static preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. The addresses below are for this file. The analysis covers the client's ordinary sidebar data flow. The [pack](../../trials/addon-runtime/outpost/) uses only stable Script API calls and JSON UI.

## How the HUD constructs a row

Start with [the two vanilla lists](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/scoreboards.json) and the [binding registrations](harbor-light.md). The registrations name two collections. To check that the same index joins them, follow both the writer and the readers.

1. At `0x14689c88a` the routine starting at `0x14689b9b0` selects the `sidebar` string at `0x1504fd2d0`. It checks a slot lookup at `0x14689c898` and passes the same string to `0x1454115d0` at `0x14689c8fb`. The temporary span at `rbp+0x98` becomes the third argument. The second argument is the destination at `r14+0xd70`. The call at `0x14689c920` enters `0x14689de20`.
2. The latter compares counts derived from a 24-byte source stride and an 80-byte destination stride at `0x14689de4e–0x14689de91`. When the source shrinks, `0x14689deb3–0x14689dec1` releases tail rows in 80-byte steps and replaces the end pointer.
3. In the update loop, `0x14689e0a1` computes `3*i` and `0x14689e0a5` loads the participant pointer at `input + 24*i + 8`. The score load at `0x14689e2ae` reads a 32-bit value at `input + 24*i + 0x10` using that same index. At `0x14689e0d0–0x14689e0d4` the destination offset is `(i + 4*i) << 4`. The first string address is formed at `0x14689e21d`. The second at `0x14689e55c–0x14689e560` adds `0x28` to the same row.
4. The size callback at `0x146941fd0` uses `+0xd78` minus `+0xd70` with the same 80-byte stride. The name and score callbacks reject negative indices at `0x14694289b` and `0x146942aaf`, and indices at or beyond the end at `0x1469428ba` and `0x146942ace`. The fallback paths at `0x1469428e3` and `0x146942af8` set string length to zero. In range, `0x1469428be` and `0x146942ad2` calculate the same row displacement. Length and capacity are at `+0x10/+0x18` for names and `+0x38/+0x40` for scores.

## What a resource pack can use

A display index refers to a pair within the current list. The add-on matches names again after every update. It requires the expected title, a count of three and all three distinct keys before replacing the stock list. Subtraction by zero converts each score string before arithmetic. Checking the names separately keeps a valid zero distinct from a missing row.

The [observations](../../trials/addon-runtime/results/outpost.json) cover all six assignments of three distinct scores, ties, empty bars, a fourth row and a second objective with identical visible labels. This trace does not establish a tie-break order, transition atomicity or an exclusive right to render a matching title. Script checks of the world creation flag, objective ID and fake participants protect the operations separately.
