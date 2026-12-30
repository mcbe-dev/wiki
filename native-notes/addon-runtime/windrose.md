# Windrose · Selecting a hand and placing a model

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. Addresses below are static virtual addresses for this image.

[Generator](../../trials/addon-runtime/windrose.mjs) · [Slot observer](../../trials/addon-runtime/windrose.js) · [Captures, logs and packet windows](../../trials/addon-runtime/results/windrose.json)

## Three independent checks

The BP sets the [allow_off_hand component](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/itemreference/examples/itemcomponents/minecraft_allow_off_hand?view=minecraft-bedrock-stable). Its name at `0x1509184ed` is referenced separately from the MoLang query. At `0x14b34ee77` the fallback constructs a 24-byte name, passes it with ID `0x6e3a07b0` to `0x14b412700`, and the subsequent path at `0x14b34ef01` uses the key `value`. This establishes a separate component path. It does not establish the result of an inventory action. The observed cursor and equipment transactions below test that.

The RP geometry uses [item_slot_to_bone_name](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/molangreference/examples/molangconcepts/queryfunctions/query_item_slot_to_bone_name?view=minecraft-bedrock-stable). The registration sequence at `0x141959635–0x1419596a1` pairs the query string at `0x1508f42ca` with table `0x150389ce0`. Its +0x10 entry points at `0x14199fe20`. That handler checks for an owner, an argument and a string. An error branch records a diagnostic and writes a zero string tag. The ordinary path starts with the tag supplied by the caller.

| Input | 64-bit slot tag | Output | 64-bit bone tag |
| --- | --- | --- | --- |
| `main_hand` | `ef6ff81e3179cd3e` | `rightitem` | `35397d324d54c8c4` |
| `off_hand` | `5d4c22812ba3af8c` | `leftitem` | `1cf3fdcbb0ab92f7` |

The constants at `0x14199feab–0x14199ff10` select one of those outputs. For other string tags the path shown reaches `0x14199ff1a` with the input unchanged. The pairs at `0x153926ab8` and `0x153926af0` independently associate each result with the corresponding ASCII bone name. The nearby slot table `0x1503f7180` contains the main and off-hand tags at +0x28 and +0x30. The context setup at `0x142fe8096` passes `context.item_slot` and tag `0x6b05f8725b5f9c5c` to `0x14195f6b0`. The test recalculates all five names with FNV-1, multiplying before XOR.

The handler returns a name. No pose, reflection or camera transform is supplied by those two hand branches. The attached child bones and the view-specific animation in this [attachable](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/attachablereference/examples/attachabledefinitions/attachabledefinition?view=minecraft-bedrock-stable) are the third check. The positions below are model units and depend on this mesh and pivot.

## How the pose was found

The original report names the slot query. The attachments were unavailable for pixel comparison. Our fixture uses its own asymmetric signal baton with a pink and a mint end. The custom BP item, its RP attachable and the geometry keep their own version numbers. Neither BP nor RP supplies a player definition or an override of a shipped animation.

The earlier [slot probe](../../addons/re12-probes/fixtures/client-attachable-controls/generate.py) already established the hand query with a player fixture. This run uses ordinary inventory operations, an unmodified player and no parity experiment. In this install `gfx_hidehand:0` and `gfx_ui_profile:0` were read from the instance's options. The installed `vanilla_1.26.70/__brarchive/animations.brarchive` (SHA-256 `8733bc9997850e0a2951bff9eb6c9633c2f40ca1e3a99ca0bc366e5d68637c97`) contains a first-person base pose for `leftitem` relative to the left arm and item pivots. This motivated a view-specific check. The archive alone cannot tell which transform was active in a given screenshot.

Earlier alignment passes used a shared pose, then lifted the offhand by 12 units. The offhand was still missing in first person. A diagnostic lattice showed that part of the space local to the left-hand attachment was in view. The reproducible `aw:rose_grid` test places 175 small markers directly in `grip` without a pose animation. Its X and Z centers span -16 through 16 and its Y centers span -8 through 40, in steps of eight. Positive Z markers extend along X, negative ones along Y. The mint band is Y=32. The [observed rows](../../static/img/design/addon-runtime/windrose-grid-first.jpg) provided a starting range. An intermediate pose at (-16, 14, 16) with zero rotation exposed both colors but occupied more screen area than the main hand.

The final model has a socket at (0, 0, 0), a grip pivot at (0, 12, 0) and a wing pivot at (0, 21, 0). Idle positions and rotations in the generator are listed below. They are specific to the pictured mesh.

| Branch | Position | XYZ rotation in degrees |
| --- | --- | --- |
| Third person, either hand | 0, 9, 0 | 44, 0, 0 |
| First person, main | 0, 10, 0 | 180, 0, 0 |
| First person, offhand | -21.5, 14.5, 21.5 | -55, -40, 32 |

## Final comparison

The lab fills eight empty hotbar slots with one named item each. A number in the raw `main` or `off` field is the fixture number, -1 denotes empty. The ninth slot stays empty for offhand-only readings. All marked moves were done with the mouse in the E inventory. Each transfer goes through the cursor (59:0). The hotbar is collection 28. The offhand in these packets is 34:1. These are protocol pairs. Script API uses a separate slot convention.

- Fixture 1 moved to the offhand while fixture 0 remained selected. The outgoing requests at 15437 and 15545 were accepted. Both were `aw:windrose`. The marker colors occur on both halves of the first-person and front images. Selecting slot 8 left the offhand markers on screen left in first person and screen right in front view. Returning fixture 1 while slot 8 remained selected left both views clear.
- `rose_lock` (false) and `rose_auto` (omitted component) remained on the cursor during the attempted drops. This happened on the original attempts and in fresh pickup and return cycles. No offhand request was seen in those bounded windows. One return click on slot 4 also had no request. The item remained on the cursor. A further offhand attempt and successful return were recorded. These misses are retained. A missing request in isolation cannot prove the client rejected an item.
- `rose_pin` changes only the binding to a literal right-hand name. With an empty main hand and fixture 2 equipped offhand, the [front view](../../static/img/design/addon-runtime/windrose-pinned-front.jpg) shows the baton on the avatar's right. In first person neither marker cleared the mask threshold. `rose_free` has no binding. It showed up across the avatar's face in this pose.
- `rose_same` deliberately uses the main-hand pose in first person for both slots. The offhand item remained equipped as fixture 5. Both colors on screen left disappeared. The front image still showed both batons. Reusing the main-hand transform can therefore mask a successful equipment transfer.
- With `rose_turn`, only the offhand wing receives an extra half turn around Y. In front view the right half changed from pink at x=321 and mint at x=415 to mint at x=318 and pink at x=413. The other half kept the same order. Both faces of the wing turn together.

## Command control and standalone world

The first lab allowed script construction of all marked items. It omitted the menu category. When the marks had been removed, `/give @s aw:rose_grid 1` and `/give @s aw:windrose 2` each returned a syntax error. The attempted pickup of the missing grid therefore had no request. In another fresh world we changed **one file** in the lab tree, adding `description.menu_category.category = "items"` to the grid. The Windrose command still failed. The grid command now succeeded and its model rendered in the offhand. The regression test compares all generated lab files against the original run, including the one known delta.

The separate scriptless BP uses the items category for Windrose itself. In a fresh world with only these two packs, the command gave two copies in different hotbar slots. The inventory sent requests at 33709 and 33869 and the client received accepted responses at 33714 and 33876. The second stack reached collection 34 slot 1. The two marker pairs stayed visible at pitch +24°, pitch -24° and yaw 90°. We closed the world and reopened it with both still equipped. The initial front shot after reentry shows a turned torso. The single forward step in `upright-front` aligns the player with the camera. The return move through the cursor succeeded. We restored command feedback, returned to first person and cleared the two test items from the empty test world.

The [color reader](../../trials/addon-runtime/windrose-read.py) operates on original JPEG regions. It excludes HUD icons and reports the count and centroid above a fixed threshold for each color and half. Screen left means the avatar's right in a front view. A turned torso or overlapping arms can put both models on one side of the frame. The empty-hand, single-hand and aligned front controls are necessary to interpret those counts. Only the local Windows setup was measured. Offhand item actions, other skins and rigs, a phone and a remote observer were outside the test.
