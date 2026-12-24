# Windows BDS 1.26.70.3 fill volume branch

SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`.

The `/fill` registration is at VA `0x1438FB6E3`, overload registration at `0x1438FC03C`, and execution function at `0x1438FFCA0`. The product of the three inclusive lengths is compared with `0x8001` at VA `0x1438FFE8B` (file offset `0x38FF28B`). The following `jl` passes volumes of 32768 or fewer at this branch. VA `0x1438FFF6E` references `commands.fill.tooManyBlocks`.

This is a static observation on 1.26.70.3. The runtime boundary trial was run on 1.26.65.1 and is recorded in commit `62a9425`.

Paired: `docs/content/functions-and-commands.mdx`; results `addons/re11-probes/results/windows-1-26-70-3.json`, `addons/re12-probes/results/bds-fill-limit-1-26-65-1.json`.
