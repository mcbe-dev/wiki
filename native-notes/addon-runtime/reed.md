# Reed · Number keys, hover and actual slot transfers

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. Addresses below are static virtual addresses for this image.

[Generator](../../trials/addon-runtime/reed.mjs) · [Packet windows and observations](../../trials/addon-runtime/results/reed.json)

## Two edges in the installed interface

The installed vanilla UI archive for this release has SHA-256 `694ff02f1f0f52e6017db7ddb1d30d3b569f9ed5ed88c2ac3750597253be28df`. These positions are zero-based observations in that archive. Select a row by a distinctive key when patching the array.

- In `inventory_screen.json`, the namespace is `crafting`. The `inventory_screen_base` definition extends `common.inventory_screen_common` but declares its own `button_mappings` array. Entry 22 maps the incoming `button.slot4` to `button.slot_4` globally. Entries 19–27 cover 1 through 9. The corresponding [published snapshot](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/inventory_screen.json#L2505-L2510) is a separate version.
- The inventory panel and the hotbar in `crafting.player_inventory` both select `crafting.inventory_container_slot_button` via `$button_ref`. Entry 13 of this button's array maps to `button.container_slot_hovered` on `pressed` without a source ID. See the [slot definition](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/inventory_screen.json#L181-L186).
- The small chest screen extends `common.inventory_screen_common`. Entry 19 there is the [same key mapping](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L6620-L6626). Editing the crafting definitions in our test left that chest route intact.

## Static route on this image

The code and UI use two distinct spellings. At `0x141481e19` and `0x141481e44`, the literal `button.slot4` sits between the corresponding 3 and 5 entries. For the destination, `0x141694e75` clears R12D and `0x141694e93` loads the format `button.slot_{}`. The loop checks against 9 at `0x141694ec5`, stores the current zero-based index at `0x141694ee1`, then increments at `0x141694ef6` for the formatted identifier. Its FNV-1a seed and multiplier occur at `0x141694f6b` and `0x141694f87`, with registration at `0x14169503f`.

The captured index travels with table `0x150377568`. Its +0x10 entry points to `0x1416c6510`. The callback writes byte `0x1c` (28) at `0x1416c652b`, looks up that collection, and passes the index from the capture's +8 field at `0x1416c654b` to `0x1420528c0`. It dispatches the result via slot +0x200 at `0x1416c655e–0x1416c656b`. The incoming key 4 with the ordinary mapping thus targets hotbar index 3. Forcing that same input to `button.slot_5` produced destination 28:4.

The other side of the transfer comes from the active slot.

1. The FNV-1a value for `button.container_slot_hovered` is `0xdf3a9a95`. Three registrations at `0x141694de0`, `0x141694e0e` and `0x141694e43` select callbacks `0x1416c6000`, `0x1416c6150` and `0x1416c62a0`. All three reference `#collection_index` and obtain a string via virtual slot +0x220. The first two dispatch through +0x1e0 and +0x1e8.
2. On the shared implementation exemplified by the table at `0x15035c560`, +0x1e0 is `0x14169e1a0`. A path at `0x14169e240–0x14169e29d` stores the string at +0x1098 and index at +0x10b8. The third callback compares the same fields and on a match empties the string and sets the index to -1 at `0x1416c638e–0x1416c639d`.
3. Slot +0x200 is `0x14169e7c0` in this example. A zero string length at +0x10a8 exits through `0x14169e807–0x14169e80f`. Further gates follow. The two branches at `0x14169e8b3–0x14169e8fb` use the remembered index at +0x10b8 and destination index at +0x20, then dispatch through +0x1b0. Multiple tables share these handlers. A static table example does not identify the live vtable of a specific screen.

The static path explains why a visible tooltip alone cannot establish a live slot record. The diagnostic worlds also distinguish a missing transfer from a rejected request. The original pack was unavailable. These are controlled reproductions of plausible causes.

## Controlled runs

The article concerns a normal Survival inventory opened with E. Older InvUI records include global mappings over a server form or a separate entity container. Here the selected hotbar index stayed at zero in the marked diagnostic readings. We followed item identities and slot requests separately.

- `plain` had no UI overrides. Key 4 over the apple at player index 22 issued request -3 (outgoing packet 16207, incoming reply 16212). The successful reply put network ID 1 at 29:22 and ID 3 at 28:3. Key 4 again reversed that. The separate chest trial used 7:13 and 28:3. Key 5 over the apple used 28:4.
- `blind` removed just the global source for 4. Both attempts at 4 had no request. Key 5 and the separate chest's 4 worked. `quiet` removed just the hover row. Both 4 and 5 failed with the original tooltip and green highlight intact. Mouse pickup and return worked through cursor 59:0. Another 4 still failed. The chest test still worked.
- `front` and `later` each added the **same** duplicate with source `button.slot4` and destination `button.slot_5`. The prepended row produced one request to 28:4. The appended row produced one to 28:3. This measures the order in one mapping array on this screen.
- `paper` was an unpositioned bare panel. The visible comparison uses a tinted panel over the inventory, rectangle (908,186) 704×663 on layer 106. The same apple cell was at (1224,601) 72×72 on layer 9. The passive `shine` panel allowed both keys and mouse pickup. The `glass` button with focus disabled and a pressed select mapping blocked all three. The screen pictures have matching background tint but only the passive panel allows the apple highlight and tooltip.
- `layer` deliberately puts a global mapping on an ordinary panel. The content log reports an unknown `button_mappings` property, and the ordinary 4 response remains. This invalid example is isolated from the distributed RP. With the same full-size rectangle, `speak` uses an input panel with the mapping. `empty` uses an input panel with no mapping at all. Both blocked the two keys and the mouse action. That negative result alone cannot establish which global mapping won.
- `small` moved the input panel to the upper left, 16×16 at (908,186), keeping its competing global mapping. Actual mouse pickup and return worked. Pressing 4 and then returning it with 4 both used 28:4. Pressing 5 and returning it with 5 used that same destination. This separates a global mapping from hit testing.
- `under` restored the full rectangle and changed the input panel's declared layer from 100 to 0, giving effective layer 6 instead of 106. Mouse pickup and return also worked, while 4 still reached 28:4. The visual layer is insufficient to predict which global mapping runs.

The `fixed` diagnostic world and the `stand` RP-only world use the same RP files. The patch restores a single ordinary key 4 row and one hover row. The script-free trial exercised all nine hotbar slots with actual items and reversed each swap. Stacking the same repair RP and the diagnostic key-removal RP produced different results depending on their order in the world resource pack list. Both keys worked in `ahead` (repair first). Only 5 worked in `below` (removal first). The examples do not cover custom cell replacements, every stacking rule or packs which deliberately remove inventory interaction.

The diagnostics never repair failed moves with script. They check the actual inventory between actions, then remove only the marked fixture in its initial state. The three worlds without a BP used vanilla items. Those specific slots were cleared only after the transfers were reversed. Measurement covers this build's local Windows Classic UI with ordinary keyboard bindings and mouse input. Mobile, controllers, key remapping and remote servers remain untested.
