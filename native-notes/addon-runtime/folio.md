# Folio · Inventory layout selection across UI profiles

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. Addresses below are static virtual addresses for this image.

## Host selection and active layout

The previous sample tag defines the [Classic inventory root](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/inventory_screen.json#L2553), [Pocket root](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/inventory_screen_pocket.json#L1080) and [layout toggle](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L4016). The tested RP replaces just two template variables on the Pocket inventory root. The live screen retained the name `inventory_screen_pocket` while its children changed to Classic controls.

At `0x140ec5b8a` and `0x140ec5b9a` a pair of virtual calls uses offsets +0x4a8 and +0x70. A zero result at `0x140ec5baa` takes the branch containing `crafting.inventory_screen` at `0x140ec5dad`. The nonzero branch uses `crafting_pocket.inventory_screen_pocket` at `0x140ec5c28`. In the controller constructor, the same virtual offsets at `0x1466da430` and `0x1466da441` lead to a comparison with 1 at `0x1466da452`. The result goes to the byte at +0x1319. The correspondence with the Pocket profile is inferred from the paired access pattern, the two screen names and the live profile tests.

The bindings read a single dword at +0x1334 on the controller. Rows below identify the FNV-1a name value, table, callback at table +0x10 and comparison.

| Binding | Hash | Table | Callback | Compare |
| --- | --- | --- | --- | --- |
| `#is_survival_layout` | `0x69205210` | `0x150563ed0` | `0x14671caa0` | `0x14671caa4` compares with 1 |
| `#is_recipe_book_layout` | `0xb3453baa` | `0x150563ee8` | `0x14671cab0` | `0x14671cab4` compares with 2 |
| `#is_creative_layout` | `0x60bb37e5` | `0x150563f00` | `0x14671cac0` | `0x14671cac4` compares with 3 |

## Why the first view can differ from the saved choice

For the inventory case, `0x1466daa82` branches on +0x1319. With the byte set, `0x1466daa8b` through `0x1466daa9d` copy +0x60c and +0x610 from the player-side object into +0x1334 and +0x1338. The jump at `0x1466daaa3` takes the default-selection path at `0x1466dab17`, skipping the validity checks. With the byte clear and the inventory selector +0x131c equal to 0, `0x1466daae4` takes the same pair of fields and passes the current layout through the checks at `0x1466dab04`. Values 1, 2 and 3 can bypass default selection.

The fallback combines game state and +0x1318. At `0x1466dabc6` through `0x1466dabcf` it computes 3 XOR a low bit and writes 3 or 2. A later check at `0x1466dac80` can turn 3 into 2. In the tested Pocket profile with Classic controls, Creative opened on the catalog and Survival opened on the split view. Neither template variable controls that branch. This explains the initial view for this build. The stock Pocket tabs are separate controls.

## Selection and packet

The name `layout_toggle` hashes to `0x20f1970c` at `0x1466dd01d`. Table `0x150563d98` points to `0x14671b9f0`. The handler compares the event index at +4 against +0x1334, stores a changed index at `0x14671ba10` and, for the event flag at +8 equal to 1, calls `0x1466ea490` at `0x14671ba4d`.

1. The inventory path at `0x1466ea67d` through `0x1466ea6a8` passes two tab fields, a flag and the pair +0x1334/+0x1338 to `0x142e49940`. The alternate layout path at `0x1466ea6f7` swaps the pair.
2. At `0x142e49996` through `0x142e499da` the helper compares and updates +0x600, +0x604, +0x608, +0x60c and +0x610. It copies the same five fields into the packet object. Its table at `0x1505881a0` gives `0x146ae4ce0` returning 0x133 (307) and `0x146ae4cf3` referencing `SetPlayerInventoryOptionsPacket`.
3. The [live captures](../../trials/addon-runtime/results/folio.json) reported InventoryLayout 2 then 1 when selecting the split view then the bag. In the Pocket host with Classic children the next view still showed the catalog. Changing back to Classic exposed the saved bag, including after rejoining the local world. The packets show a client choice. Persistence in this test also has a separate close, rejoin and visible-screen check.

The trial does not establish how an external server persists these options or how a touchscreen behaves. No crafting-table or furnace screen was modified.
