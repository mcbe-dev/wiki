# Vanilla `1.26.71.1` Attachables, Skeleton Pivots & Item Animations Reference

> Source: Official Minecraft Bedrock `1.26.71.1` client resource packs (`vanilla_base`, `vanilla`, `vanilla_1.14` .. `vanilla_1.26.71`; 59 `vanilla*` packs scanned, deduplicated to latest effective entry). Client binary: `Minecraft.Windows.exe` (SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`). Supplemental off-hand parity definitions are extracted from `offhand_parity` and explicitly tagged `{vanilla/offhand_parity}`. All coordinates, pivots, rotations, positions, scales, and Molang expressions are verbatim extracted JSON values — nothing invented.
>
> **`.brarchive` v1 note**: All `1.26.71.1` resource packs store assets inside `__brarchive/*.brarchive` (`magic=0x267052a0b125277d`, `u32 count`, `u32 version==1`, followed by `count` fixed 256-byte entries: `u8 nameLen <= 246`, `char name[247]`, `u32 relOffset`, `u32 size`, payload starting at `16 + count * 256`).
>
> **Key `1.26.71.1` finding**: Vanilla `vanilla*` packs contain **86 attachable JSON files** (armor + `.player` variants, elytra, 16 happy ghast harnesses, 7 spears, shield, spyglass, mace stub, turtle helmet, wolf armor). Classic `bow.json`, `crossbow.entity.json`, and `trident.entity.json` attachable JSONs live in `offhand_parity/attachables/`, whereas their `.geo.json` and `.animation.json` files live directly in `vanilla*` packs.

---

## 1. Vanilla Player / Humanoid Skeleton Bone Pivots & Hierarchy

### 1.1 Steve / Standard (`geometry.humanoid.custom`) — `{vanilla}` (`vanilla_1.21.90/models/entity/humanoid.custom.geo.json`)

Bounds: `visible_bounds_width = 1`, `visible_bounds_height = 2`, `visible_bounds_offset = [0, 1, 0]` (`16 px = 1 block`).

| Bone | Parent | `pivot` | `rot` | `mirror` | Cube `origin` | Cube `size` | `uv` | `inflate` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `root` | — | `[0.0, 0.0, 0.0]` | — | — | — | — | — | — |
| `waist` | `root` | `[0.0, 12.0, 0.0]` | — | — | — | — | — | — |
| `body` | `waist` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 12.0, -2.0]` | `[8, 12, 4]` | `[16, 16]` | — |
| `head` | `body` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 24.0, -4.0]` | `[8, 8, 8]` | `[0, 0]` | — |
| `hat` | `head` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 24.0, -4.0]` | `[8, 8, 8]` | `[32, 0]` | `0.5` |
| `cape` | `body` | `[0.0, 24, 3.0]` | — | — | — | — | — | — |
| `jacket` | `body` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 12.0, -2.0]` | `[8, 12, 4]` | `[16, 32]` | `0.25` |
| `rightArm` | `body` | `[-5.0, 22.0, 0.0]` | — | — | `[-8.0, 12.0, -2.0]` | `[4, 12, 4]` | `[40, 16]` | — |
| `rightSleeve` | `rightArm` | `[-5.0, 22.0, 0.0]` | — | — | `[-8.0, 12.0, -2.0]` | `[4, 12, 4]` | `[40, 32]` | `0.25` |
| `rightItem` | `rightArm` | `[-6, 15, 1]` | — | — | — | — | — | — |
| `leftArm` | `body` | `[5.0, 22.0, 0.0]` | — | — | `[4.0, 12.0, -2.0]` | `[4, 12, 4]` | `[32, 48]` | — |
| `leftSleeve` | `leftArm` | `[5.0, 22.0, 0.0]` | — | — | `[4.0, 12.0, -2.0]` | `[4, 12, 4]` | `[48, 48]` | `0.25` |
| `leftItem` | `leftArm` | `[6.0, 15.0, 1.0]` | — | — | — | — | — | — |
| `rightLeg` | `root` | `[-1.9, 12.0, 0.0]` | — | — | `[-3.9, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 16]` | — |
| `rightPants` | `rightLeg` | `[-1.9, 12.0, 0.0]` | — | — | `[-3.9, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 32]` | `0.25` |
| `leftLeg` | `root` | `[1.9, 12.0, 0.0]` | — | — | `[-0.1, 0.0, -2.0]` | `[4, 12, 4]` | `[16, 48]` | — |
| `leftPants` | `leftLeg` | `[1.9, 12.0, 0.0]` | — | — | `[-0.1, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 48]` | `0.25` |

### 1.2 Alex / Slim (`geometry.humanoid.customSlim`) — `{vanilla}` (`vanilla/models/mobs.json`)

Bounds: `visible_bounds_width = 1`, `visible_bounds_height = 2`, `visible_bounds_offset = [0, 1, 0]`. Full bone table (deltas from Steve highlighted in **bold**):

| Bone | Parent | `pivot` | `rot` | `mirror` | Cube `origin` | Cube `size` | `uv` | `inflate` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `root` | — | `[0.0, 0.0, 0.0]` | — | — | — | — | — | — |
| `waist` | `root` | `[0.0, 12.0, 0.0]` | — | — | — | — | — | — |
| `body` | `waist` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 12.0, -2.0]` | `[8, 12, 4]` | `[16, 16]` | — |
| `head` | `body` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 24.0, -4.0]` | `[8, 8, 8]` | `[0, 0]` | — |
| `hat` | `head` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 24.0, -4.0]` | `[8, 8, 8]` | `[32, 0]` | `0.5` |
| `cape` | `body` | **`[0.0, 24, -3.0]`** | — | — | — | — | — | — |
| `jacket` | `body` | `[0.0, 24.0, 0.0]` | — | — | `[-4.0, 12.0, -2.0]` | `[8, 12, 4]` | `[16, 32]` | `0.25` |
| `rightArm` | `body` | **`[-5.0, 21.5, 0.0]`** | — | — | **`[-7.0, 11.5, -2.0]`** | **`[3, 12, 4]`** | `[40, 16]` | — |
| `rightSleeve` | `rightArm` | **`[-5.0, 21.5, 0.0]`** | — | — | **`[-7.0, 11.5, -2.0]`** | **`[3, 12, 4]`** | `[40, 32]` | `0.25` |
| `rightItem` | `rightArm` | **`[-6, 14.5, 1]`** | — | — | — | — | — | — |
| `leftArm` | `body` | **`[5.0, 21.5, 0.0]`** | — | — | **`[4.0, 11.5, -2.0]`** | **`[3, 12, 4]`** | `[32, 48]` | — |
| `leftSleeve` | `leftArm` | **`[5.0, 21.5, 0.0]`** | — | — | **`[4.0, 11.5, -2.0]`** | **`[3, 12, 4]`** | `[48, 48]` | `0.25` |
| `leftItem` | `leftArm` | **`[6, 14.5, 1]`** | — | — | — | — | — | — |
| `rightLeg` | `root` | `[-1.9, 12.0, 0.0]` | — | — | `[-3.9, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 16]` | — |
| `rightPants` | `rightLeg` | `[-1.9, 12.0, 0.0]` | — | — | `[-3.9, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 32]` | `0.25` |
| `leftLeg` | `root` | `[1.9, 12.0, 0.0]` | — | **`True`** | `[-0.1, 0.0, -2.0]` | `[4, 12, 4]` | `[16, 48]` | — |
| `leftPants` | `leftLeg` | `[1.9, 12.0, 0.0]` | — | — | `[-0.1, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 48]` | `0.25` |

### 1.3 Player Collision Box / Hitbox & Eye Height (`behavior_packs/vanilla*/entities/player.json`)

Cross-checked across all 13 `behavior_packs/vanilla*` packs containing `entities/player.json` (`vanilla`, `vanilla_1.16` .. `vanilla_1.26.70`) in both Client and BDS data:

| State | `collision_box` (blocks) | `eye_height` | Where Defined in `1.26.71.1` |
| --- | --- | --- | --- |
| **Standing (default)** | `width: 0.6`, `height: 1.8` (`9.6 × 28.8 px`) | *not in JSON* | `{vanilla}` `behavior_packs/vanilla_1.26.70/entities/player.json` (`minecraft:collision_box`) |
| **Sneaking / Swimming / Crawling / Gliding / Sleeping** | *not in JSON* | *not in JSON* | **Hardcoded in C++** (`Player` / `Actor` pose update — see companion native-RE note `client-1-26-71-attachables-and-hand-transforms.md` for RVAs & floats) |

> Notice the visual-vs-hitbox mismatch: the Steve/Alex model top of head is `y = 32.0 px` (`2.0` blocks; `hat` outer layer `32.5 px`), while the standing `minecraft:collision_box` height is `1.8` blocks (`28.8 px`).

### 1.4 Exact Palm / Grip Coordinate Math (Steve vs Alex, Model Pixels, Feet = `(0, 0, 0)`)

> All values below are in Bedrock geometry pixel units (`1 block = 16 px`, `Y` up, `-Z` forward toward viewer face in rest pose, `X` negative = player's right arm).

| Quantity | **Steve** (`custom`, 4px arm) | **Alex** (`customSlim`, 3px arm) |
| --- | --- | --- |
| `rightArm` X span (`origin.x` .. `+size.x`) | `[-8.0, -4.0]` (center **`-6.0`**) | `[-7.0, -4.0]` (center **`-5.5`**) |
| `rightArm` Y span (`origin.y` .. `+size.y`) | `[12.0, 24.0]` (**bottom = `12.0`**) | `[11.5, 23.5]` (**bottom = `11.5`**) |
| `rightArm` Z span (`origin.z` .. `+size.z`) | `[-2.0, +2.0]` (center **`0.0`**) | `[-2.0, +2.0]` (center **`0.0`**) |
| `rightItem` anchor pivot | **`[-6.0, 15.0, 1.0]`** | **`[-6.0, 14.5, 1.0]`** |
| **Grip offset above arm bottom face** (`rightItem.y - rightArm.origin.y`) | `15.0 - 12.0 =` **`+3.0 px`** | `14.5 - 11.5 =` **`+3.0 px`** |
| **Grip offset from arm Z center** (`rightItem.z - 0.0`) | **`+1.0 px`** (`3.0 px` behind `-Z` front face `-2.0`, `1.0 px` inside `+Z` back face `+2.0`) | **`+1.0 px`** (identical Z offset) |
| **Grip offset from arm X center** (`rightItem.x - armCenter.x`) | `-6.0 - (-6.0) =` **`0.0 px`** (centered) | `-6.0 - (-5.5) =` **`-0.5 px`** (shifted `0.5 px` toward outer edge) |
| `leftArm` X span / center | `[+4.0, +8.0]` (center **`+6.0`**) | `[+4.0, +7.0]` (center **`+5.5`**) |
| `leftItem` anchor pivot | **`[+6.0, 15.0, 1.0]`** | **`[+6.0, 14.5, 1.0]`** |
| **Left grip X offset from arm center** | **`0.0 px`** (centered) | **`+0.5 px`** (shifted `0.5 px` toward outer edge) |
| **Bottom of hand (palm center) in model space** | R: `[-6.0, 12.0, 0.0]` / L: `[+6.0, 12.0, 0.0]` | R: `[-5.5, 11.5, 0.0]` / L: `[+5.5, 11.5, 0.0]` |
| **Delta from `rightItem` pivot → arm bottom-center** | **`[0.0, -3.0, -1.0]`** | **`[+0.5, -3.0, -1.0]`** |
| **Delta from `leftItem` pivot → arm bottom-center** | **`[0.0, -3.0, -1.0]`** | **`[-0.5, -3.0, -1.0]`** |

> **Practical placement rule**: When authoring a custom weapon geometry bound to `q.item_slot_to_bone_name(c.item_slot)` in Steve's rest pose, placing the handle grip center at **`[-6.0, 15.0, 1.0]`** aligns directly with the vanilla `rightItem` pivot (`+3 px` above the bottom of the fist, `z = +1.0`). To seat an object flush on the bottom face of the fist instead, shift by `[0, -3, -1]` relative to `rightItem` (Steve) or `[+0.5, -3, -1]` (Alex).

---

## 2. Vanilla Item / Weapon Attachable Geometries — `{vanilla}`

| Geometry ID(s) | Source File | Tex | Root Bone | `pivot` | `binding` | Cubes (`origin` / `size` / `inflate`) |
| --- | --- | --- | --- | --- | --- | --- |
| `geometry.bow_standby`, `bow_pulling_0..2` | `vanilla/models/entity/bow.geo.json` | `16x16` | `rightitem` | — | — | 0 cubes (uses `texture_meshes` / item sprite) |
| `geometry.crossbow_standby`, `crossbow_pulling_0..2`, `crossbow_arrow`, `crossbow_rocket` | `vanilla/models/entity/crossbow.geo.json` | `16x16` | `rightitem` | — | `q.item_slot_to_bone_name(c.item_slot)` | 0 cubes (sprite mesh) |
| `geometry.shield` | `vanilla/models/entity/shield.geo.json` | `64x64` | `shield` | `[1.0, 15.5, 3.0]` | `q.item_slot_to_bone_name(c.item_slot)` | Handle: `[0.0, 25.0, 0.0]` / `[2.0, 6.0, 6.0]`<br>Plate: `[-5.0, 17.0, -1.0]` / `[12.0, 22.0, 1.0]` |
| `geometry.spear` | `vanilla_1.21.130/models/entity/spear.geo.json` | `32x32` | `spear` | — | `q.item_slot_to_bone_name(c.item_slot)` | 0 cubes (sprite mesh) |
| `geometry.spyglass` | `vanilla_1.17.0/models/entity/spyglass.geo.json` | `16x16` | `spyglass` | `[0, 0, 0]` | `q.item_slot_to_bone_name(q.main_hand_item_use_duration > 0.0f ? 'head' : 'main_hand')` | Outer: `[-11.1, -0.1, -0.1]` / `[6.2, 2.2, 2.2]`<br>Inner: `[-5, 0, 0]` / `[5, 2, 2]` |
| `geometry.trident` | `vanilla/models/entity/trident.geo.json` | `32x32` | `pole` | `[0.0, 24.0, 0.0]` | `q.item_slot_to_bone_name(c.item_slot)` | Shaft: `[-0.5, -3.0, -0.5]` / `[1.0, 31.0, 1.0]` (`inflate=0.01`)<br>Base: `[-1.5, 22.0, -0.5]` / `[3.0, 2.0, 1.0]`<br>L-prong: `[-2.5, 23.0, -0.5]` / `[1.0, 4.0, 1.0]`<br>R-prong: `[1.5, 23.0, -0.5]` / `[1.0, 4.0, 1.0]` |

---

## 3. Complete Vanilla `1.26.71.1` Attachables Inventory

### 3.1 `vanilla*` Packs — 86 Files `{vanilla}`

#### A. Weapons, Tools & Special Items

| File | Pack | `identifier` | `fmt` | `geometry` | `render_controllers` | `animations` | `scripts.animate` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mace.json` | `vanilla_1.21.0` | `minecraft:mace` | `1.10.0` | `null` | `null` | `null` | `null` *(stub attachable; C++ item render)* |
| `shield.entity.json` | `vanilla_1.20.0` | `minecraft:shield` | `1.10.0` | `default: geometry.shield` | `controller.render.shield` | `wield: controller.animation.shield.wield`, `wield_main_hand_first_person`, `wield_off_hand_first_person`, `wield_first_person_block`, `wield_main_hand_first_person_block`, `wield_off_hand_first_person_block`, `wield_third_person` | `['wield']` *(see §4.3 for `initialize`/`pre_animation` vars)* |
| `spyglass.json` | `vanilla_1.17.0` | `minecraft:spyglass` | `1.10.0` | `default: geometry.spyglass` | `controller.render.item_default` | `holding: animation.spyglass.holding`, `scoping: animation.spyglass.scoping` | `[{'holding': 'q.main_hand_item_use_duration <= 0.0f'}, {'scoping': 'q.main_hand_item_use_duration > 0.0f && !c.is_first_person'}]` |
| `copper_spear.entity.json` | `vanilla_1.21.130` | `minecraft:copper_spear` | `1.10.0` | `default: geometry.spear` | `controller.render.item_default` | `held_first_person`, `held_third_person`, `held_controller`, `hit`, `hit_controller` | `['held_controller', 'hit_controller']` |
| `diamond_spear.entity.json` | `vanilla_1.21.130` | `minecraft:diamond_spear` | `1.10.0` | `default: geometry.spear` | `controller.render.item_default` | same as `copper_spear` | `['held_controller', 'hit_controller']` |
| `golden_spear.entity.json` | `vanilla_1.21.130` | `minecraft:golden_spear` | `1.10.0` | `default: geometry.spear` | `controller.render.item_default` | same as `copper_spear` | `['held_controller', 'hit_controller']` |
| `iron_spear.entity.json` | `vanilla_1.21.130` | `minecraft:iron_spear` | `1.10.0` | `default: geometry.spear` | `controller.render.item_default` | same as `copper_spear` | `['held_controller', 'hit_controller']` |
| `netherite_spear.entity.json` | `vanilla_1.21.130` | `minecraft:netherite_spear` | `1.10.0` | `default: geometry.spear` | `controller.render.item_default` | same as `copper_spear` | `['held_controller', 'hit_controller']` |
| `stone_spear.entity.json` | `vanilla_1.21.130` | `minecraft:stone_spear` | `1.10.0` | `default: geometry.spear` | `controller.render.item_default` | same as `copper_spear` | `['held_controller', 'hit_controller']` |
| `wooden_spear.entity.json` | `vanilla_1.21.130` | `minecraft:wooden_spear` | `1.10.0` | `default: geometry.spear` | `controller.render.item_default` | same as `copper_spear` | `['held_controller', 'hit_controller']` |

#### B. Back / Entity Equipment Attachables

| File(s) | Pack | Count | `identifier` pattern | `fmt` | `geometry` | `render_controllers` | `animations` / `scripts` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `elytra.json` | `vanilla_1.26.10` | 1 | `minecraft:elytra` | `1.10.0` | `default: geometry.elytra` | `controller.render.armor.player` | `default_controller`, `default`, `gliding`, `sneaking`, `sleeping`, `swimming`; `parent_setup`: `variable.chest_layer_visible = 0.0;`, `animate: ['default_controller']` |
| `wolf_armor.json` | `vanilla_1.21.10` | 1 | `minecraft:wolf_armor` | `1.10.0` | `default: geometry.wolf.armor` | `controller.render.wolf_armor` | None (`pre_animation` computes `variable.is_dyed`, `variable.damage`, `variable.cracks_index`) |
| `harness_<color>.entity.json` | `vanilla_1.21.90` | 16 | `minecraft:<color>_harness` | `1.10.0` | `default: geometry.harness` | `controller.render.harness` | None *(all 16 dye colors: `black`, `blue`, `brown`, `cyan`, `gray`, `green`, `light_blue`, `light_gray`, `lime`, `magenta`, `orange`, `pink`, `purple`, `red`, `white`, `yellow`)* |

#### C. Humanoid & Player Armor Attachables — 58 Files (`vanilla_1.26.10`)

Each material set exists in both **mob** (`<mat>_<slot>.json`, `fmt=1.8.0`) and **player** (`<mat>_<slot>.player.json`, `fmt=1.10.0`) variants:

- **Full 4-slot materials (7 × 8 = 56 files)**: `chainmail`, `copper`, `diamond`, `golden`, `iron`, `leather`, `netherite` × (`helmet`, `chestplate`, `leggings`, `boots`) × (mob + `.player`).
- **Turtle shell helmet (2 files)**: `turtle_shell_helmet.json` (`minecraft:turtle_helmet`) + `turtle_shell_helmet.player.json` (`minecraft:turtle_helmet.player`).

Common templates:

- **Mob variant (`fmt=1.8.0`)**:
  - `geometry`: `{'default': 'geometry.humanoid.armor.<slot>', 'baby': 'geometry.humanoid.baby.armor.<slot>'}`
  - `render_controllers`: `['controller.render.armor.v2']`
  - `scripts.parent_setup`: `variable.<layer>_layer_visible = 0.0;` (omitted on `turtle_shell_helmet.json`!)
  - `scripts.pre_animation`: `['variable.use_baby_geo = query.is_baby && c.owning_entity->v.use_dedicated_baby_armor;']` (note: `iron_*.json` simplifies this to `['variable.use_baby_geo = query.is_baby;']`)
- **Player variant (`fmt=1.10.0`)**:
  - `item`: `{'minecraft:<mat>_<slot>': "query.owner_identifier == 'minecraft:player'"}`
  - `geometry`: `{'default': 'geometry.player.armor.<slot>'}`
  - `render_controllers`: `['controller.render.armor.player']`
  - `animations`: `{'offset': 'animation.armor.<slot>.offset'}`
  - `scripts`: `{'parent_setup': 'variable.<layer>_layer_visible = 0.0;', 'animate': ['offset']}`
  - `<layer>` mapping: `helmet` → `helmet_layer_visible`, `chestplate` → `chest_layer_visible`, `leggings` → `leg_layer_visible`, `boots` → `boot_layer_visible`.

### 3.2 `offhand_parity` Attachables — 5 Files `{vanilla/offhand_parity}`

| File | `identifier` | `fmt` | `geometry` | `render_controllers` | `animations` | `scripts.animate` |
| --- | --- | --- | --- | --- | --- | --- |
| `bow.json` | `minecraft:bow` | `1.10.0` | `default: bow_standby`, `bow_pulling_0..2` | `controller.render.bow` | `wield: animation.bow.wield`, `wield_first_person_pull: animation.bow.wield_first_person_pull` | `['wield', {'wield_first_person_pull': 'query.item_remaining_use_duration(c.item_slot) > 0.0f && c.is_first_person'}]` |
| `crossbow.entity.json` | `minecraft:crossbow` | `1.10.0` | `default: crossbow_standby`, `crossbow_pulling_0..2`, `crossbow_arrow`, `crossbow_rocket` | `controller.render.crossbow` | `wield: animation.crossbow.wield`, `wield_first_person_pull: animation.crossbow.wield_first_person_pull` | `['wield', {'wield_first_person_pull': 'query.item_remaining_use_duration(c.item_slot) > 0.0f && c.is_first_person'}]` |
| `shield.entity.json` | `minecraft:shield` | `1.10.0` | `default: geometry.shield` | `controller.render.shield` | same 7 shield anims as vanilla | `['wield']` *(swaps mainhand-priority blocking logic in `pre_animation`)* |
| `spyglass.json` | `minecraft:spyglass` | `1.10.0` | `default: geometry.spyglass` | `controller.render.item_default` | `holding`, `scoping` | `[{'holding': 'q.item_remaining_use_duration(c.item_slot) <= 0.0f'}, {'scoping': 'q.item_remaining_use_duration(c.item_slot) > 0.0f && !c.is_first_person'}]` |
| `trident.entity.json` | `minecraft:trident` | `1.10` | `default: geometry.trident` | `controller.render.item_default` | `wield: controller.animation.trident.wield`, `wield_first_person`, `wield_first_person_raise`, `wield_first_person_raise_shake`, `wield_first_person_riptide`, `wield_third_person`, `wield_third_person_raise` | `['wield']` |

> **Pre-animation `variable.charge_amount` formula** (`offhand_parity`):
> - Main-hand: `math.clamp((query.main_hand_item_max_duration - (query.main_hand_item_use_duration - query.frame_alpha + 1.0)) / 10.0, 0.0, 1.0f)`
> - Off-hand bow: `query.item_remaining_use_duration('off_hand') > 0.0f ? math.clamp(((1.0 - query.item_remaining_use_duration('off_hand', 1.0)) * 72000.0 + query.frame_alpha - 1.0) / 10.0, 0.0, 1.0f) : 0.0f`

---

## 4. Exact Vanilla Weapon / Item Animation Transforms

### 4.1 Bow — `{vanilla}` (`vanilla_1.18.10/animations/bow.animation.json`)

| Animation | Bone | State | `position` | `rotation` | `scale` |
| --- | --- | --- | --- | --- | --- |
| `animation.bow.wield` | `rightitem` | **1P** | `[-5.5, -3.0, -3.0]` | `[38.0, -120.0, -63.0]` | — |
| `animation.bow.wield` | `rightitem` | **3P** | `[0.5, -2.5, 1.0]` | `[0.0, 0.0, 0.0]` | — |
| `animation.bow.wield_first_person_pull` | `rightitem` | **1P Pull** | `[-1.5, 2.5 + (v.charge_amount >= 1.0 ? math.sin(q.life_time * 1000.0 * 1.3) * 0.1 - math.sin(q.life_time * 45.0) * 0.5 : 0.0), -4.8]` | `[-53.0, 8.0, 35.0]` | — |

`{vanilla/offhand_parity}` mirror (`c.item_slot == 'off_hand'`):
- `wield` 1P: `pos=[5.5, 24.0 + -3.0, -3.0]`, `rot=[38.0, 120.0, 63.0]`, `scale=[-1.0, 1.0, 1.0]` (3P: `pos=[-3.5, 24.0 + -2.5, 1.0]`).
- `wield_first_person_pull`: `pos=[1.5, 2.5 + shake, -4.8]`, `rot=[-53.0, -8.0, -35.0]`.

### 4.2 Crossbow — `{vanilla}` (`vanilla/animations/crossbow.animation.json`)

| Animation | Bone | State | `position` | `rotation` | `scale` |
| --- | --- | --- | --- | --- | --- |
| `animation.crossbow.wield` | `rightitem` | **1P** | `[13.0, 7.0, 2.0]` | `[-9.0, 60.0, -47.0]` | — |
| `animation.crossbow.wield` | `rightitem` | **3P** | `[0.5, -0.5, -1.5]` | `[0.0, -3.0, 3.25]` | — |
| `animation.crossbow.wield_first_person_pull` | `rightitem` | **1P Charge** | `[0.0, 0.0 + (v.charge_amount >= 1.0 ? math.sin(q.life_time * 1000.0 * 1.3) * 0.1 - math.sin(q.life_time * 45.0) * 0.25 : 0.0), 0.0]` | — | — |

`{vanilla/offhand_parity}` mirror (`c.item_slot == 'off_hand'`):
- `wield` 1P: `pos=[-13.0, 7.0, 2.0]`, `rot=[-9.0, -60.0, 47.0]`, `scale=[1.0, 1.0, 1.0]`.

### 4.3 Shield — `{vanilla}` (`vanilla_1.20.0/animations/shield.animation.json` + `shield.entity.json`)

**Initialized variables** (`shield.entity.json`):
- Main-hand 1P: `pos = [5.3, 26.0, 0.4]`, `rot = [91.0, 65.0, -43.0]`
- Off-hand 1P: `pos = [-13.5, -5.8, 5.1]`, `pos_z_with_bow = -25.0`, `rot = [1.0, 176.0, -2.5]`

| Animation | Bone | State | `position` | `rotation` | `scale` |
| --- | --- | --- | --- | --- | --- |
| `animation.shield.wield_main_hand_first_person` | `shield` | **1P Main** | `[5.3, 26.0, 0.4]` | `[91.0, 65.0, -43.0]` | — |
| `animation.shield.wield_main_hand_first_person_blocking` | `shield` | **1P Main Block** (`hold_on_last_frame`) | `t=0`: `[3.3, 26.0, 0.4]`<br>`t=0.1`: `[3.3, 24.0, -1.6]` | `[91.0, 53.0, -43.0]` | — |
| `animation.shield.wield_off_hand_first_person` | `shield` | **1P Off** | `[-13.5, -5.8, v.is_using_bow ? -25.0 : 5.1]` | `[1.0, 176.0, -2.5]` | — |
| `animation.shield.wield_off_hand_first_person_blocking` | `shield` | **1P Off Block** (`hold_on_last_frame`) | `t=0`: `[-13.0, -5.8, v.is_using_bow ? -25.0 : 5.1]`<br>`t=0.1`: `[-13.0, -2.6, v.is_using_bow ? -25.0 : 6.6]` | `[1.0, 176.0, 7.5]` | — |
| `animation.shield.wield_third_person` | `shield` | **3P Main** | `[-0.4, 9.0, 9.3]` | `[-90.0, 0.0, 90.0]` | `[1.0, -1.0, -1.0]` |
| `animation.shield.wield_third_person` | `shield` | **3P Off** | `[-1.6, 9.0, 9.3]` | `[-90.0, 0.0, 90.0]` | `[-1.0, -1.0, 1.0]` |

### 4.4 Trident — `{vanilla}` (`vanilla_1.16.220/animations/trident.animation.json`)

| Animation | Bone | State | `position` | `rotation` |
| --- | --- | --- | --- | --- |
| `animation.trident.wield_first_person` | `pole` | **1P Idle** | `[-7.0, -3.0, -2.0]` | `[152.0, -9.0, 25.0]` |
| `animation.trident.wield_first_person_raise` | `pole` | **1P Charge** | `x`: `6.0 + (c<=0.25 ? lerp(0,-6.5,c*4) : -6.5) + (c>0.25 ? lerp(0,-4.0,(c-0.25)*1.33) : 0)`<br>`y`: `-3.0 + (c<=0.25 ? lerp(0,-3.0,c*4) : -3.0) + (c>0.25 ? lerp(0,3.0,(c-0.25)*1.33) : 0)`<br>`z`: `8.0 + (c<=0.25 ? lerp(0,-16.5,c*4) : -16.5)` | `[30.0, -20.0, -65.0]` |
| `animation.trident.wield_first_person_raise_shake` | `pole` | **1P Full Charge** | `[0.0, v.charge_amount >= 1.0 ? math.sin(q.life_time * 1000.0 * 1.3) * 0.1 - math.sin(q.life_time * 45.0) * 0.5 : 0.0, 0.0]` | `[0.0, 0.0, 0.0]` |
| `animation.trident.wield_first_person_riptide` | `pole` | **1P Riptide** (`override: true`) | `[-2.0, -7.0, -10.0]` | `[180.0, 60.0, -36.0]` |
| `animation.trident.wield_third_person` | `pole` | **3P Idle** | `[1.5, -2.5, -10.5]` | `[97.0, -1.5, -49.0]` |
| `animation.trident.wield_third_person_raise` | `pole` | **3P Throw/Aim** | `[-0.7, 0, 17.5]` | `[-7, 180.0, -40.0]` |

`{vanilla/offhand_parity}` mirrors `pos.x`, `rot.y`, `rot.z` (and sets `scale.x = -1.0` on `wield_first_person` and `wield_third_person`).

### 4.5 Spyglass — `{vanilla}` (`vanilla_1.17.0/animations/spyglass.animation.json`)

| Animation | Bone | State | `position` | `rotation` |
| --- | --- | --- | --- | --- |
| `animation.spyglass.holding` | `spyglass` | **1P Hold** | `[2.0, 25.0, -1.0]` | `[58.0, -48.0, -44.0]` |
| `animation.spyglass.holding` | `spyglass` | **3P Hold** | `[1.0, 22.0, 0.0]` | `[0.0, -90.0, 0.0]` |
| `animation.spyglass.scoping` | `spyglass` | **3P Scope** | `[-1.0, 27.0, -3.0]` | `[0.0, -90.0, 0.0]` |

`{vanilla/offhand_parity}` mirrors `pos.x`, `rot.y`, `rot.z` and adds `scale.x = -1.0` on `holding`.

### 4.6 Spear (`1.21.130+` Melee Spear) — `{vanilla}` (`vanilla_1.21.130/animations/spear.animation.json`)

| Animation | Bone | State | `position` | `rotation` |
| --- | --- | --- | --- | --- |
| `animation.spear.held_first_person` | `spear` | **1P** | `[0.0, 24.0, -27.0]` | `[0.0, 0.0, "-20.0 + c.owning_entity->v.fp_melee_spear_use_attachable_rotation_z + c.owning_entity->v.fp_melee_spear_attack_attachable_rotation_z"]` |
| `animation.spear.held_third_person` | `spear` | **3P** | `[0.0, 24.0, "-27.0 + c.owning_entity->v.tp_melee_spear_attack_attachable_position_z"]` | `[0.0, 0.0, "-c.owning_entity->v.tp_melee_spear_use_attachable_rotation_z"]` |
| `animation.spear.hit` | `spear` | **Hit** (`len=0.5`) | `0.0`: `[0,0,0]` → `0.05`: `[0,0,1.5]` → `0.1`: `[0,0,7.5]` → `0.2`: `[0,0,6.0]` → `0.5`: `[0,0,0]` | — |

### 4.7 Elytra & Armor Offsets — `{vanilla}` (`vanilla/animations/elytra.animation.json`, `armor.animation.json`)

- **Elytra** (`body.scale = 1.067` in all 5 states; wing `scale = [1, 1, 2]`):
  - `default`: `left_wing` `pos=[4.5, 4, -2]`, `rot=[15, 0, -13]` | `right_wing` `pos=[-4.5, 4, -2]`, `rot=[15, 0, 13]`
  - `gliding`: `left_wing` `pos=[2, 2, -2]`, `rot=[lerp(15,20,ratio), 0, lerp(-15,-90,ratio)]` | `right_wing` mirrored `x`/`z`
  - `sleeping`: `left_wing` `pos=[5, 4, -2]`, `rot=[0, 0, -15]` | `right_wing` mirrored `x`/`z`
  - `sneaking`: `left_wing` `pos=[2, 3, -2]`, `rot=[20, -15, -45]` | `right_wing` mirrored `x`/`y`/`z`
  - `swimming`: `left_wing` `pos=[5, 2, -2]`, `rot=[q.swim_amount * 15, 0, -15]` | `right_wing` mirrored `x`/`z`
- **Armor `.offset` animations** (`player` attachables only): bind each bone (`head`, `body`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`) to `query.get_root_locator_offset('armor_offset.<part>', axis)`.

---

## 5. Exact Vanilla Player & Humanoid Bone Animations (`1P` & `3P`)

### 5.1 `player_firstperson.animation.json` — `{vanilla}` (`vanilla_1.26.70`)

| Animation | Bone | `position` | `rotation` | `scale` |
| --- | --- | --- | --- | --- |
| `base_pose` | `body` | — | `[q.target_x_rotation, q.target_y_rotation, 0.0]` | — |
| `base_pose` | `head` | — | `[q.target_x_rotation, q.target_y_rotation + 180, 0.0]` | — |
| `base_pose` | `leftitem` | `[0.0, q.get_default_bone_pivot('leftarm',1) - q.get_default_bone_pivot('leftitem',1) - 7.0, -q.get_default_bone_pivot('leftitem',2)]` | — | — |
| `empty_hand` | `rightarm` | `[13.5, -10.0, 12.0]` | `[95.0 + v.is_using_vr * 7.5, -45.0 + v.is_using_vr * 7.5, 115.0 + v.is_using_vr * -2.5]` | — |
| `empty_hand` | `rightitem` | `[0.0, q.get_default_bone_pivot('rightarm',1) - q.get_default_bone_pivot('rightitem',1) - 7.0, -q.get_default_bone_pivot('rightitem',2)]` | — | — |
| `breathing_bob` | `rightitem` | `[0.0, v.bob_animation * math.sin(q.life_time * 45.0) * 0.5, 0.0]` | — | — |
| `crossbow_equipped` | `leftarm` | `[1.5 - v.item_use_normalized * 3.5, -3.8 + v.short_arm_offset_left, 8.25 - (1 - v.item_use_normalized)]` | `[165.0, -60.0, 45.0]` | `[0.4, 0.4, 0.4]` |
| `crossbow_equipped` | `rightitem` | `[0.0, 2.0, 2.5 - q.item_remaining_use_duration('main_hand', 1.0) * 1.5]` | `[-20.0, -15.0, -30.0]` | `[1.0, 1.15 - q.item_remaining_use_duration('main_hand', 1.0) * 0.15, 1.0]` |
| `crossbow_hold` | `rightitem` | `[q.get_equipped_item_name('off_hand') == 'shield' ? -4.0 : 0.0, 0.0, 0.0]` | — | — |
| `melee_spear_hold` | `rightitem` | `[-1.5, 2.0, 3.5]` | `[45.0, 55.0, -12.5]` | — |
| `melee_spear_use` | `rightitem` | `[-1.5 + v.fp_melee_spear_use_item_position_x, 2.0 + v.fp_melee_spear_use_item_position_y, 3.5 + v.fp_melee_spear_use_item_position_z]` | `[45.0, 55.0 + v.fp_melee_spear_use_item_rotation_y, -12.5 + v.fp_melee_spear_use_item_rotation_z]` | — |
| `melee_spear_attack` | `rightitem` | `[-1.5 + v.fp_melee_spear_attack_item_position_x, 2.0 + v.fp_melee_spear_attack_item_position_y, 3.5 + v.fp_melee_spear_attack_item_position_z]` | `[45.0, 55.0 + v.fp_melee_spear_attack_item_rotation_y, -12.5 + v.fp_melee_spear_attack_item_rotation_z]` | — |
| `shield_block` | `leftarm` / `rightarm` | `leftarm.y = -10.0 * (1.0 - c.player_offhand_arm_height)`<br>`rightarm.y = q.get_equipped_item_name('off_hand') != 'shield' ? -10.0 * (1.0 - v.player_arm_height) : 0.0` | — | — |
| `swap_item` | `leftarm` / `rightarm` | `leftarm.y = (map \|\| shield) ? 0.0 : -10.0 * (1.0 - c.player_offhand_arm_height)`<br>`rightarm.y = -10.0 * (1.0 - v.player_arm_height)` | — | — |
| `map_hold` | `leftarm` | `[-16.25 + v.is_vertical_splitscreen * 7.0, -10.75 - v.map_angle * 8.0 + ..., 9.0 - v.map_angle * 8.0 + v.short_arm_offset_left]` | `[40.0, -20.0, -155.0]` | `[1.15, 1.15, 1.15]` |
| `map_hold` | `rightarm` | `[12.5 + v.is_vertical_splitscreen * 1.75, -7.5 - v.map_angle * 8.0 + ..., 5.25 - v.map_angle * 8.0 + v.short_arm_offset_right]` | `[77.5, 7.5, 160.0]` | — |
| `map_hold_main_hand` | `rightarm` | `[14.5 - v.is_vertical_splitscreen * 0.75, -8.25 + ..., 11.5 + ...]` | `[195.0, 182.5, -5.0]` | `[0.75, 0.75, 0.75]` |
| `map_hold_off_hand` | `leftarm` | `[-14.5 + ..., -8.25 + v.short_arm_offset_left, 11.5 + ...]` | `[195.0, 182.5, 2.5]` | `[0.75, 0.75, 0.75]` |

### 5.2 Key `humanoid.animation.json` & `player.animation.json` Hold / Use Poses — `{vanilla}` (`vanilla_1.21.130`)

| Animation | Bone | `position` | `rotation` | `scale` |
| --- | --- | --- | --- | --- |
| `animation.humanoid.holding` / `player.holding` | `leftarm` / `rightarm` | — | `[v.is_holding_<side> ? (-this * 0.5 - 18.0) : 0.0, 0.0, 0.0]` | — |
| `animation.player.holding_heavy_core` | `rightItem` | `[-1.0, 0.0, -2.0]` | — | `0.7` |
| `animation.humanoid.holding_brush` | `rightitem` | `[-7, -1, -1]` | `[20, -30, -10]` | `1.5` |
| `animation.humanoid.brushing` | `rightarm` | — | `[clamp(q.target_x_rotation, -43, 14) - 50, clamp(q.target_y_rotation, -37, 43), 5.0]` | — |
| `animation.humanoid.brushing` | `rightitem` | `0.0`: `[0,0,0]` → `0.1`: `[1.5,0,-3]` → `0.2`: `[0,0,0]` → `0.3`: `[1.5,0,3]` → `0.4`: `[0,0,0]` | `0.0`: `[0,0,0]` → `0.1`: `[0,-30,0]` → `0.2`: `[0,0,0]` → `0.3`: `[0,30,0]` → `0.4`: `[0,0,0]` | — |
| `animation.humanoid.tooting_goat_horn` | `rightarm` | — | `[clamp(q.target_x_rotation, -43, 14) - 75, clamp(q.target_y_rotation, -37, 43) - 30, 5.0]` | — |
| `animation.humanoid.tooting_goat_horn` | `rightitem` | `[4, 0, 1]` | `[15, 0, 100]` | — |
| `animation.humanoid.holding_spyglass` | `rightarm` | — | `[clamp(q.target_x_rotation - 105 - (v.is_sneaking ? 15 : 0), -170, 180), clamp(q.target_y_rotation - 15, -60, 90), 5.0]` | — |
| `animation.humanoid.brandish_spear` | `rightarm` | — | `[this * -0.5 - 143.5 - 22.5 * v.charge_amount, -this, -(cos(q.life_time * 103.2) * 2.865 + 2.865)]` | — |
| `animation.player.bow_equipped` | `leftarm` | — | `[-90.0 + q.target_x_rotation - q.is_sneaking * 15.0 - this, 27.5 + q.target_y_rotation, 0.0]` | — |
| `animation.player.bow_equipped` | `rightarm` / `rightitem` | — | `rightarm`: `[-90.0 + q.target_x_rotation - q.is_sneaking * 15.0 - this, -5.0 + q.target_y_rotation, 0.0]`<br>`rightitem`: `[0.0, -10.0, 0.0]` | — |
| `animation.player.crossbow_equipped` | `leftarm` | `[0.0, 0.0, 0.5]` | `[-this - 65.0 - (1.0 - v.item_use_normalized) * 5.0, -this + (1.0 - v.item_use_normalized) * 30.0, -this + 20.0 + (1.0 - v.item_use_normalized) * 10.0]` | — |
| `animation.player.crossbow_equipped` | `rightarm` | — | `[-60.0 - this, -45.0 - this, -2.5 - this]` | — |
| `animation.player.crossbow_hold` | `leftarm` | — | `[q.is_swimming ? 0.0 : -93.0 + q.target_x_rotation - q.is_sneaking * 27.0 - this, q.is_swimming ? 0.0 : 42.0 + clamp(q.target_y_rotation, -45.0, 5.0) - this, q.is_sneaking * -15.0]` | — |
| `animation.player.crossbow_hold` | `rightarm` | — | `[q.is_swimming ? 0.0 : -93.0 + q.target_x_rotation - q.is_sneaking * 27.0 - this, q.is_swimming ? 0.0 : clamp(q.target_y_rotation, -60.0, 45.0) - this, 0.0]` | — |
| `animation.player.shield_block_main_hand` | `rightarm` / `rightitem` | `rightitem`: `[-1.0, -3.0, 0.0]` | `rightarm`: `[-20.0, -30.0, -25.0]`<br>`rightitem`: `[0.0, -60.0, -45.0]` | — |
| `animation.player.shield_block_off_hand` | `leftarm` / `leftitem` | `leftitem`: `[1.0 + q.item_is_charged * 1.5, -3.0 + q.item_is_charged, 0.0]` | `leftarm`: `[-20.0, 20.0, 20.0]`<br>`leftitem`: `[q.item_is_charged * 30.0, 70.0 - q.item_is_charged * 60.0, 65.0 - q.item_is_charged * 15.0]` | — |
| `animation.humanoid.melee_spear_hold` | `rightarm` / `rightitem` | `rightitem`: `[0.0, -1.5, -1.5]` | `rightarm`: `[v.tp_melee_spear_base_arm_rotation_x + q.target_x_rotation - q.is_sneaking * 27.0 - this, clamp(q.target_y_rotation, -60.0, 45.0) - this, 0.0]` | — |
| `animation.humanoid.use_item_progress` | `rightarm` | — | `[v.use_item_startup_progress * -60.0 + v.use_item_interval_progress * 11.25, v.use_item_startup_progress * -22.5 + v.use_item_interval_progress * 11.25, v.use_item_startup_progress * -5.625 + v.use_item_interval_progress * 11.25]` | — |

---

## 6. Key Animation Controllers — `{vanilla}`

- **`controller.animation.shield.wield`** (`vanilla_1.16.220`):
  - `first_person`: `wield_main_hand_first_person` (`c.item_slot == 'main_hand'`), `wield_off_hand_first_person` (`c.item_slot != 'main_hand'`), `wield_main_hand_first_person_block` (`q.blocking && q.get_equipped_item_name('off_hand') != 'shield' && q.get_equipped_item_name == 'shield' && c.item_slot == 'main_hand'`), `wield_off_hand_first_person_block` (`q.blocking && q.get_equipped_item_name('off_hand') == 'shield' && c.item_slot != 'main_hand'`). Transition to `third_person` on `!c.is_first_person`.
  - `third_person`: `wield_third_person`. Transition to `first_person` on `c.is_first_person`.
- **`controller.animation.trident.wield`** (`vanilla_1.16.220`):
  - `first_person`: `wield_first_person`, `wield_first_person_raise` (`q.main_hand_item_use_duration > 0.0f`), `wield_first_person_raise_shake` (`q.main_hand_item_use_duration > 0.0f`), `wield_first_person_riptide` (`q.can_damage_nearby_mobs > 0.0`).
  - `third_person`: `wield_third_person`, `wield_third_person_raise` (`q.main_hand_item_use_duration > 0.0f || q.has_target`).
- **`controller.animation.spear.held`** (`vanilla_1.21.130`):
  - `first_person` (`held_first_person`) ↔ `third_person` (`held_third_person`) on `!c.is_first_person` / `c.is_first_person`.

---

## 7. AI Copy-Paste Quick-Reference Table

> Ready-to-use vanilla baseline transforms for custom attachables (`format_version: "1.10.0"`). Every vector below comes directly from §§1–5 above; custom item geometry origin/pivot offsets will shift `position` linearly.

| Category | Bone `binding` | Geo `pivot` | 1P `position` | 1P `rotation` | 3P `position` | 3P `rotation` | `scale` |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **Generic Hand Item / Sword / Axe / Pickaxe** | `q.item_slot_to_bone_name(c.item_slot)` | `[-6, 15, 1]` *(right)* / `[6, 15, 1]` *(left)* | `[0, 0, 0]` *(use `player.first_person.empty_hand` pivot delta if offsetting from arm)* | `[0, 0, 0]` | `[0, 0, 0]` *(player arm auto-tilts `-this*0.5-18`)* | `[0, 0, 0]` | `1.0` |
| **Heavy / Blocky Held Item** (`heavy_core` ref) | `q.item_slot_to_bone_name(c.item_slot)` | `[-6, 15, 1]` | `[-1.0, 0.0, -2.0]` *(3P ref)* | `[0, 0, 0]` | `[-1.0, 0.0, -2.0]` | `[0, 0, 0]` | `0.7` |
| **Brush / Wand** (`holding_brush` ref) | `q.item_slot_to_bone_name(c.item_slot)` | `[-6, 15, 1]` | `[-7, -1, -1]` *(3P ref)* | `[20, -30, -10]` | `[-7, -1, -1]` | `[20, -30, -10]` | `1.5` |
| **Shield (Main Hand)** | `q.item_slot_to_bone_name(c.item_slot)` | `[1.0, 15.5, 3.0]` | `[5.3, 26.0, 0.4]` *(block: `[3.3, 24.0, -1.6]`)* | `[91.0, 65.0, -43.0]` *(block: `y=53.0`)* | `[-0.4, 9.0, 9.3]` | `[-90.0, 0.0, 90.0]` | 3P: `[1, -1, -1]` |
| **Shield (Off Hand)** | `q.item_slot_to_bone_name(c.item_slot)` | `[1.0, 15.5, 3.0]` | `[-13.5, -5.8, 5.1]` *(block: `[-13.0, -2.6, 6.6]`)* | `[1.0, 176.0, -2.5]` *(block: `z=7.5`)* | `[-1.6, 9.0, 9.3]` | `[-90.0, 0.0, 90.0]` | 3P: `[-1, -1, 1]` |
| **Bow** | `q.item_slot_to_bone_name(c.item_slot)` | `[-6, 15, 1]` | `[-5.5, -3.0, -3.0]` *(pull: `[-1.5, 2.5, -4.8]`)* | `[38.0, -120.0, -63.0]` *(pull: `[-53.0, 8.0, 35.0]`)* | `[0.5, -2.5, 1.0]` | `[0.0, 0.0, 0.0]` | `1.0` |
| **Crossbow** | `q.item_slot_to_bone_name(c.item_slot)` | `[-6, 15, 1]` | `[13.0, 7.0, 2.0]` | `[-9.0, 60.0, -47.0]` | `[0.5, -0.5, -1.5]` | `[0.0, -3.0, 3.25]` | `1.0` |
| **Trident** | `q.item_slot_to_bone_name(c.item_slot)` | `[0.0, 24.0, 0.0]` | `[-7.0, -3.0, -2.0]` *(riptide: `[-2.0, -7.0, -10.0]`)* | `[152.0, -9.0, 25.0]` *(riptide: `[180.0, 60.0, -36.0]`)* | `[1.5, -2.5, -10.5]` *(raise: `[-0.7, 0, 17.5]`)* | `[97.0, -1.5, -49.0]` *(raise: `[-7, 180.0, -40.0]`)* | `1.0` |
| **Melee Spear (`1.21.130+`)** | `q.item_slot_to_bone_name(c.item_slot)` | `[-6, 15, 1]` | `[0.0, 24.0, -27.0]` | `[0.0, 0.0, -20.0]` | `[0.0, 24.0, -27.0]` | `[0.0, 0.0, 0.0]` | `1.0` |
| **Spyglass** | `q.item_slot_to_bone_name(q.main_hand_item_use_duration > 0.0f ? 'head' : 'main_hand')` | `[0, 0, 0]` | `[2.0, 25.0, -1.0]` | `[58.0, -48.0, -44.0]` | `[1.0, 22.0, 0.0]` *(scope: `[-1.0, 27.0, -3.0]`)* | `[0.0, -90.0, 0.0]` | `1.0` |
| **Helmet / Hat** | `head` | `[0.0, 24.0, 0.0]` | *(hidden in 1P)* | — | `armor_offset.helmet` | `[0, 0, 0]` | `1.0` *(base `inflate=0.5`)* |
| **Back / Cape / Elytra** | `body` (or `cape`) | `[0.0, 24.0, 3.0]` | *(hidden in 1P)* | — | `L:[4.5, 4, -2]`, `R:[-4.5, 4, -2]` | `L:[15, 0, -13]`, `R:[15, 0, 13]` | `body: 1.067`, wings: `[1, 1, 2]` |
