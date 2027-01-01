# Slotmark · Creative result cells, inventory and HUD

Windows x64 release 1.26.71.1, preferred VA base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. The installed executable matches the existing REA PE record `ev_65ee380ecf2598b6d80ffec80ac5cd108ab164d1ddac4ac879e98c8c812923eb`. Followed .pdata, RIP references and table entries with Capstone on the read-only image. [Builder](../../trials/addon-runtime/slotmark.mjs) · [Procedure](../../trials/addon-runtime/README.md#slotmark) · [Capture data](../../trials/addon-runtime/results/slotmark.json)

## Three slot hosts

The installed vanilla `__brarchive/ui.brarchive` SHA-256 is `694ff02f1f0f52e6017db7ddb1d30d3b569f9ed5ed88c2ac3750597253be28df`. This copy has 182 directory entries, each 256 bytes starting at offset 16. The last two little-endian words give an offset relative to 46608 and a byte count. Parsed the three named JSON entries before comparing the visible controls.

- `ui_common.json` gives `common.container_item` its own controls and `$durability_bar_required` defaults to true. Both inventory and hotbar grid items derive from it. The stock durability renderer checks a separate visibility binding, [traced here](brass-gauge.md).
- `inventory_screen.json` defines `crafting.inventory_container_item@common.container_item` with another controls array. Its child `grid_item_for_recipe_book` uses `recipe_book` and disables durability. Patching only the base cell left zero diagnostic labels under the result grid in the one-sword search. Patching both yielded one result label and a pink badge at client (352,337). The nine hotbar labels appeared in both controls.
- `hud_screen.json` defines `hud.gui_hotbar_grid_item` separately, with 20×22 cells and `$hotbar_collection_name` defaulting to `hotbar_items` on the grid. No badge controls appeared in the closed-inventory guide or after introducing a new HUD file via live reload. A fresh world with the full RP showed six on the initial hotbar. File discovery and UI reload caching remain untraced.

## Aux and enchantment

The FNV-1a 32-bit hash of `#item_id_aux` is `0x193F282E`. Rechecked the [slot reader](hover.md) at `141695CB3` (table `150377898`, +10 hex → `1416C8980`), `141695CC8` (hash) and `141695CEA` (registration call). The reader passes the index at [r8] to `1416752C0`. A failed +28 predicate at `1416C89B5–1416C89BC` returns -1. The other path selects a 16-bit input at `1416C89D5–1416C8A02` and calls an item virtual method at +270 hex.

The returned value is preserved in ESI before `1416C8A21` points at `ench` and `1416C8A3B` calls `143C9F310`. With a matching lookup, `1416C8A58–1416C8A64` compares the returned type to 9, shifts equality by 15 and ORs the flag into the preserved number. It does not inspect the Sharpness level there. The regular slot path is consistent with a quotient of 637 instead of 636 on a Sharpness II diamond sword. The captured ItemRegistry packet gives 318 for this item. Other items may have different low bits.

There is another registration with this hash at `14146DF19`, paired with `88E65FAB`. Table `1503609F8` at +10 hex leads to `141501E60` and then `147E99230`. No dynamic trace assigns either particular registration to Creative search. The item match in that screen rests on the UI control tree and the screenshots.

## Threshold comparison and occlusion

Lab order on the same bag: failed-gold, division, threshold-even, threshold-odd, division-repeat. The guard for item 318 plus >20873215 missed the gold marker twice. Changing only the threshold to 20873214 showed it. Integer division by 32768 and comparison with 637 worked twice. Rounding 20873215 to binary32 gives 20873216, consistent with this discrepancy. The evaluator's exact coercion point was not established.

The log retains visible controls, excluding labels whose counts are stored separately. For each control, map the center of its 24×24 client rectangle to the capture, then count matching pixels in a 13×13 square with RGB tolerance 25 per channel. Of 208 rectangles, 207 had matches. In guide-bag, the tooltip for slot seven covered the ninth slot at (1216,761), leaving zero hits. Visibility in the tree cannot guarantee unobstructed pixels. Negative runtime IDs, arbitrary lore matches, Pocket UI and pack ordering remain outside this run.
