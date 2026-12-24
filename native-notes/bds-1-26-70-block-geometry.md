# Windows BDS 1.26.70.3 block geometry component

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`. Addresses are PE VAs unless marked as file offsets.

The BP component name `minecraft:geometry` appears at file offset `0xBB710CF`. Code at `0x144121CBC` references the pointer-and-length record at `0x14B999C68` with length 18. The call at `0x144121CC6` passes it to component handling at `0x144124D90`. A separate path checks whether the key is present at `0x1441236D0` and retrieves its value at `0x1441236E7`.

This trace establishes BP key recognition. RP cube parsing, fixture registration and rendering remain unmeasured. The authored comparison cube spans 24 units along X, extends 13 units beyond the positive cell face, overlaps the base cell, and stays within the cell on Y and Z. These are static geometry values. The official geometry guide describes a maximum span of 30 units, nominal bounds of -30 to +30, and overlap with the base cell. [Microsoft Learn](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_geometry)

Paired: `docs/content/blocks.mdx` (L56, L160, L260).
