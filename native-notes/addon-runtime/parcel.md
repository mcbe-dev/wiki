# Parcel · Classic player inventory · Windows x64 1.26.71.1

## Scope and method

The question is which input the slot uses and whether an ordinary click can be routed to the same target as quick move. The client executable is the release build. The REA PE resource inspection and SHA-256 identify this sample only.

- Image base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`.
- REA PE evidence `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. Locations below are static preferred VAs. Follow literal references and verify hash candidates in instruction context. No executable content or game assets are included.
- Compare the mapping in [Mojang's inventory screen](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/inventory_screen.json#L118) and [stock grid geometry](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L5850) with the release measurements. The sample tag and executable version have separate numbering.

## Route

| Input or target | Local evidence |
| --- | --- |
| `button.menu_select` | String `0x150842508` read at `0x1413f029d`, call at `0x1413f02be` to `0x1413f9d40`. |
| `button.menu_auto_place` | String `0x1509131be` read at `0x1413f043f`, call at `0x1413f0468` to the same routine. A second reference is at `0x141482ee3`. |
| `button.container_auto_place` | FNV-1a 32-bit `0x7932d52a`. In the routine at `0x141691980`, the site at `0x141692ad8` loads that value before a registration call at `0x141692b0a` to `0x1463f70d0` with `edx=1`, `r8d=0xb`. The table at `0x150378270` leads via `+0x10` to `0x1416ce660`. This function checks a zero field at `0x1416ce676` and compares the key at `0x1416ce680`. |
| Other targets | `button.container_auto_place_one` is `0xf528b51d` near `0x141692b1e`. `button.container_take_all_place_all` and `button.container_take_half_place_one` hash to `0xf58de832` and `0x5786b755`. |
| Collections | Literal `inventory_items` at `0x150855f5e` and `hotbar_items` at `0x1508561f8`. The one-dimensional indices come from the UI and runtime tests. |

The auto-place key appears again at `0x141693fa9` before a call to `0x14642ef20` at `0x141693fbd`. Further calls to `0x14642f990` at `0x141694027`, `0x1416940ad` and `0x1416940fb` have different pairs of `r8b` and `r9d` values, respectively `(1,3)`, `(0,1)` and `(0,3)`. The tables at `0x1503773a0`, `0x1503773b8`, `0x1503773d0` and `0x1503773e8` have `+0x10` entries `0x1416c4e60`, `0x1416c4fc0`, `0x1416c5300` and `0x1416c54e0`. The first three reach `0x1463f9170`. The last reaches `0x14161a2f0` and `0x1463f9330`. These sites support separate dispatch paths. Assigning physical keys, interpreting each flag or inferring item movement from those constants alone would require more evidence.

## Input control

The test client's two keyboard profiles both listed sneak as decimal 16. The configured action held across a click and an explicit generic VK_SHIFT (0x10) each moved the seven shards directly to the hotbar. With the relay's string alias `shift`, explicit left (0xa0) or right (0xa1), the same trial picked up the stack. Repeating the alias and generic code with identical timing gave different requests again. In the installed relay revision 3633b1a the alias expands to VK_LSHIFT. Record this as a constraint on simulated input, without generalizing to a physical keyboard. Gamepad Y with the occupied hotbar cell focused reversed the move.

## Slot and cursor controls

The [probe](../../trials/addon-runtime/parcel-probe.js) reads the player inventory and cursor independently of the UI. In [the record](../../trials/addon-runtime/results/parcel.json) the preliminary UI tested `#inventory_selected_item = 0`. The toggle face changed, but `bag-a` still sent the item to [59,0]. A temporary label instead read −1 on an empty cursor and 41877504 with four shards held. Using −1 as the empty case showed 27 inventory buttons and nine hotbar buttons. They disappeared when the cursor held two bricks, and both bricks survived an OFF/ON cycle. The marks returned when the stack went back into its cell. The first simulated right click in the pilot produced no request. In the fresh instrumented world one switch press also left the UI OFF, so we checked the face and marks before each main trial.

With the final UI and the probe, request −11 moved seven directly to [28,0] and −13 reversed it. A later click on 12 sticks generated two request IDs (−15 and −17) in one packet, three joining 61 and nine entering an empty slot. Under the [standalone resource pack](../../trials/addon-runtime/parcel.mjs), −35 and −37 repeated the direct transfers with response status 0. Script slot 9 corresponds to upper collection index 0 in this screen. The observed container numbers are capture labels, never constants for the pack.

The switch only adds clickable surfaces when enabled and the cursor is empty. It does not synthesize a held key. Other screens have their own input and slot rules. In particular the vanilla Creative hotbar even binds a different auto action. The trial therefore gates its panel with `#is_creative_mode`. It did not measure touch, remote inventory policies or other packs that move the grids.
