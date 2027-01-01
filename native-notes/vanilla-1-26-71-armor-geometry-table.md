# Vanilla 1.26.71.1 Equipment & Armor Geometry Tables

Exact extracted geometry, UV, inflate, hierarchy, locator, and layer-visibility data from Minecraft Bedrock `1.26.71.1` vanilla resource packs. Every value below is read verbatim from `.brarchive` v1 archives in the shipped client resource packs (no invented coordinates).

> [!NOTE]
> In `1.26.71.1`, the client ships these geometry, animation, attachable, and render controller JSONs inside `__brarchive/*.brarchive`. The corresponding BDS `1.26.71.1` `vanilla*` resource packs omit those client-only archives (only `blocks.json`, `manifest.json`, `texts`, and a reduced `__brarchive` are present).

## 1. Effective Source Files (`1.26.71.1`)

| Domain | Effective Pack | Archive Entry | Format Version |
| :--- | :--- | :--- | :--- |
| Player armor geometry | `vanilla_1.19.80` (overrides `vanilla`) | `__brarchive/models/entity.brarchive::player_armor.json` | `1.8.0` |
| Humanoid armor & elytra geometry | `vanilla_1.19.80` (overrides `vanilla`) | `__brarchive/models.brarchive::mobs.json` | `1.8.0` |
| Humanoid zombie parent stub | `vanilla` | `__brarchive/models/entity.brarchive::zombie.v1.0.geo.json` | `1.8.0` |
| Armor offset animations | `vanilla` | `__brarchive/animations.brarchive::armor.animation.json` | `1.8.0` |
| Player cape offset animation | `vanilla_1.21.130` | `__brarchive/animations.brarchive::player.animation.json` | `1.8.0` |
| Armor & elytra attachables | `vanilla_1.26.10` | `__brarchive/attachables.brarchive::*.json` / `*.player.json` | `1.8.0` / `1.10.0` |
| Player client entity scripts | `vanilla_1.26.70` | `__brarchive/entity.brarchive::player.entity.json` | `1.26.0` |
| Player render controllers | `vanilla_1.26.70` | `__brarchive/render_controllers.brarchive::player.render_controllers.json` | `1.8.0` |
| `armor_offset.*` locator definitions | `persona` | `__brarchive/pieces/body/{smaller,small,medium,tall}_skeleton.brarchive::<name>.geometry.json` | legacy |

### Only Change Between `vanilla` and `vanilla_1.19.80`

Both `player_armor.json` (`geometry.player.armor2:geometry.player.armor.base`) and `mobs.json` (`geometry.humanoid.armor2:geometry.zombie`) differ from base `vanilla` in exactly one pair of fields:

| Geometry | Bone | `vanilla` `inflate` | `vanilla_1.19.80` (effective) `inflate` |
| :--- | :--- | :---: | :---: |
| `geometry.player.armor2` (leggings) | `rightLeg`, `leftLeg` | `0.5` | **`0.49`** |
| `geometry.humanoid.armor2` (leggings) | `rightLeg`, `leftLeg` | `0.5` | **`0.49`** |

None of the vanilla armor or elytra geometries define a bone `rotation` or Molang `binding` property.

---

## 2. `geometry.player.armor.*` (Effective Resolved Tables)

Inheritance chain in `vanilla_1.19.80` `player_armor.json` (`texturewidth: 64`, `textureheight: 32`, `visible_bounds_width: 2`, `visible_bounds_height: 2`, `visible_bounds_offset: [0, 1, 0]`):

- `geometry.player.armor.base` — defines all 9 bones and cubes
- `geometry.player.armor1:geometry.player.armor.base` — outer armor layer (`helmet`, `chestplate`, `boots`)
- `geometry.player.armor2:geometry.player.armor.base` — inner armor layer (`leggings`)
- Slot geometries apply `"reset": true` to unused bones:
  - `helmet`: resets `body`, `rightArm`, `leftArm`, `rightLeg`, `leftLeg` (keeps `waist`, `head`, `hat`, `rightItem`)
  - `chestplate`: resets `head`, `hat`, `rightLeg`, `leftLeg` (keeps `waist`, `body`, `rightArm`, `rightItem`, `leftArm`)
  - `leggings`: resets `head`, `hat`, `rightArm`, `leftArm` (keeps `waist`, `body`, `rightItem`, `rightLeg`, `leftLeg`)
  - `boots`: resets `head`, `hat`, `body`, `rightArm`, `leftArm` (keeps `waist`, `rightItem`, `rightLeg`, `leftLeg`)

### Base Bones (`geometry.player.armor.base`)

| Bone | `parent` | `pivot` | `origin` | `size` | `uv` | `mirror` | `neverRender` | Base `inflate` |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: | :---: |
| `waist` | *(none)* | `[0.0, 12.0, 0.0]` | *(no cube)* | — | — | — | `true` | — |
| `body` | `waist` | `[0.0, 24.0, 0.0]` | `[-4.0, 12.0, -2.0]` | `[8, 12, 4]` | `[16, 16]` | — | `false` | *(none)* |
| `head` | `body` | `[0.0, 24.0, 0.0]` | `[-4.0, 24.0, -4.0]` | `[8, 8, 8]` | `[0, 0]` | — | `false` | *(none)* |
| `hat` | `head` | `[0.0, 24.0, 0.0]` | `[-4.0, 24.0, -4.0]` | `[8, 8, 8]` | `[32, 0]` | — | `true` | `0.5` |
| `rightArm` | `body` | `[-5.0, 22.0, 0.0]` | `[-8.0, 12.0, -2.0]` | `[4, 12, 4]` | `[40, 16]` | — | `false` | *(none)* |
| `rightItem` | `rightArm` | `[-6, 15, 1]` | *(no cube)* | — | — | — | `true` | — |
| `leftArm` | `body` | `[5.0, 22.0, 0.0]` | `[4.0, 12.0, -2.0]` | `[4, 12, 4]` | `[40, 16]` | `true` | `false` | *(none)* |
| `rightLeg` | `body` | `[-1.9, 12.0, 0.0]` | `[-3.9, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 16]` | — | `false` | *(none)* |
| `leftLeg` | `body` | `[1.9, 12.0, 0.0]` | `[-0.1, 0.0, -2.0]` | `[4, 12, 4]` | `[0, 16]` | `true` | `false` | *(none)* |

### Effective Per-Slot `inflate` & Active Status (`geometry.player.armor.*`)

| Bone | `helmet` (`armor1`) | `chestplate` (`armor1`) | `leggings` (`armor2`) | `boots` (`armor1`) |
| :--- | :---: | :---: | :---: | :---: |
| `head` | **`1.0`** (active) | `reset` | `reset` | `reset` |
| `hat` | **`1.5`** (active, `neverRender: false`) | `reset` | `reset` | `reset` |
| `body` | `reset` | **`1.01`** (active) | **`0.5`** (active) | `reset` |
| `rightArm` | `reset` | **`1.0`** (active) | `reset` | `reset` |
| `leftArm` | `reset` | **`1.0`** (active) | `reset` | `reset` |
| `rightLeg` | `reset` | `reset` | **`0.49`** (active) | **`1.0`** (active) |
| `leftLeg` | `reset` | `reset` | **`0.49`** (active) | **`1.0`** (active) |

> [!TIP]
> Notice the subtle anti-Z-fighting offsets baked into vanilla:
> - `body` in `armor1` (chestplate) uses **`1.01`**, not `1.0`, so the torso chestplate sits `0.01` outside arms/legs.
> - `rightLeg` / `leftLeg` in `armor2` (leggings) use **`0.49`**, not `0.5`, in `vanilla_1.19.80+`, so leggings do not Z-fight with the `0.5` inner/outer overlap or other layers.
> - `hat` in `armor1` (helmet) overrides both `inflate` (`0.5` → **`1.5`**) and `neverRender` (`true` → **`false`**).

---

## 3. `geometry.humanoid.armor.*` & Exact Diffs vs `player.armor.*`

Inheritance chain in `vanilla_1.19.80` `mobs.json` + `vanilla` `zombie.v1.0.geo.json`:

- `geometry.humanoid` (`mobs.json`)
- `geometry.zombie:geometry.humanoid` (`zombie.v1.0.geo.json`: adds `texturewidth: 64`, `textureheight: 32`, `visible_bounds_width: 2`, `visible_bounds_height: 2`, `visible_bounds_offset: [0, 1, 0]`)
- `geometry.humanoid.armor1:geometry.zombie` (`helmet`, `chestplate`, `boots`)
- `geometry.humanoid.armor2:geometry.zombie` (`leggings`)
- Slot geometries apply the **exact same** `"reset": true` bone lists as `geometry.player.armor.*`.

### Cube, Pivot, UV, Mirror, and `inflate` Values

Every shared rendered bone (`body`, `head`, `hat`, `rightArm`, `leftArm`, `rightLeg`, `leftLeg`, plus `waist` and `rightItem`) has **identical** `pivot`, `origin`, `size`, `uv`, `mirror`, `neverRender`, and per-slot `inflate` values to `geometry.player.armor.*`.

### Exact Differences: `geometry.humanoid.armor.*` vs `geometry.player.armor.*`

| Aspect | `geometry.player.armor.*` | `geometry.humanoid.armor.*` |
| :--- | :--- | :--- |
| `body.parent` | **`"waist"`** | *(none)* |
| `head.parent` | **`"body"`** | *(none)* |
| `hat.parent` | **`"head"`** | *(none)* |
| `rightArm.parent` | **`"body"`** | *(none)* |
| `leftArm.parent` | **`"body"`** | *(none)* |
| `rightLeg.parent` | **`"body"`** | *(none)* |
| `leftLeg.parent` | **`"body"`** | *(none)* |
| `rightItem.parent` | `"rightArm"` | `"rightArm"` (same) |
| Extra empty bones | *(none)* | 11 extra bones with no cubes (table below) |
| Base `visible_bounds_*` | `2, 2, [0, 1, 0]` on `.base` | Inherited from `geometry.zombie` (`2, 2, [0, 1, 0]`) |
| Attachable `offset` animation | Runs `animation.armor.<slot>.offset` | *(none)* |
| Attachable render controller | `controller.render.armor.player` | `controller.render.armor.v2` |

### Extra Empty Bones Present Only in `geometry.humanoid` / `geometry.humanoid.armor.*`

| Bone | `parent` | `pivot` | `mirror` | `neverRender` |
| :--- | :--- | :--- | :---: | :---: |
| `helmet` | *(none)* | `[0.0, 24.0, 0.0]` | — | `true` |
| `rightArmArmor` | `rightArm` | `[-5.0, 22.0, 0.0]` | — | — |
| `leftArmArmor` | `leftArm` | `[5.0, 22.0, 0.0]` | `true` | — |
| `rightLegging` | `rightLeg` | `[-1.9, 12.0, 0.0]` | — | — |
| `leftLegging` | `leftLeg` | `[1.9, 12.0, 0.0]` | `true` | — |
| `rightBoot` | `rightLeg` | `[-1.9, 12.0, 0.0]` | — | — |
| `leftBoot` | `leftLeg` | `[1.9, 12.0, 0.0]` | `true` | — |
| `rightSock` | `rightLeg` | `[-1.9, 12.0, 0.0]` | — | — |
| `leftSock` | `leftLeg` | `[1.9, 12.0, 0.0]` | `true` | — |
| `bodyArmor` | `body` | `[0.0, 24.0, 0.0]` | — | — |
| `belt` | `body` | `[0.0, 24.0, 0.0]` | — | — |

---

## 4. `geometry.elytra`

Source: `vanilla_1.19.80` `__brarchive/models.brarchive::mobs.json` (`texturewidth: 64`, `textureheight: 32`). Identical to base `vanilla`.

| Bone | `parent` | `pivot` | `origin` | `size` | `uv` | `inflate` | `mirror` |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :---: |
| `body` | *(none)* | `[0.0, 24.0, 0.0]` | *(no cube)* | — | — | — | — |
| `left_wing` | `body` | `[0.0, 24.0, 0.0]` | `[-10.0, 0.0, 0.0]` | `[10, 20, 2]` | `[22, 0]` | *(none)* | — |
| `right_wing` | `body` | `[0.0, 24.0, 0.0]` | `[0.0, 0.0, 0.0]` | `[10, 20, 2]` | `[22, 0]` | *(none)* | `true` |

Attachable wiring (`vanilla_1.26.10` `__brarchive/attachables.brarchive::elytra.json`):
- `materials`: `default: "elytra"`, `enchanted: "elytra_glint"`
- `textures`: `default: "textures/models/armor/elytra"`, `enchanted: "textures/misc/enchanted_actor_glint"`
- `geometry`: `default: "geometry.elytra"`
- `scripts.parent_setup`: `"variable.chest_layer_visible = 0.0;"`
- `scripts.animate`: `["default_controller"]` (`controller.animation.elytra.default` driving `default`, `gliding`, `sneaking`, `sleeping`, `swimming`)
- `render_controllers`: `["controller.render.armor.player"]`

---

## 5. `armor_offset.*` Locators & Offset Animations

### Where `armor_offset.*` Is Referenced

In `vanilla` `__brarchive/animations.brarchive::armor.animation.json`:

| Animation | Target Bone | Molang `position` Expression |
| :--- | :--- | :--- |
| `animation.armor.helmet.offset` | `head` | `query.get_root_locator_offset('armor_offset.helmet', 0..2)` |
| `animation.armor.chestplate.offset` | `body` | `query.get_root_locator_offset('armor_offset.chestplate', 0..2)` |
| `animation.armor.chestplate.offset` | `leftArm` | `query.get_root_locator_offset('armor_offset.left_arm', 0..2)` |
| `animation.armor.chestplate.offset` | `rightArm` | `query.get_root_locator_offset('armor_offset.right_arm', 0..2)` |
| `animation.armor.leggings.offset` | `body` | `query.get_root_locator_offset('armor_offset.leggings', 0..2)` |
| `animation.armor.leggings.offset` | `leftLeg` | `query.get_root_locator_offset('armor_offset.left_leg', 0..2)` |
| `animation.armor.leggings.offset` | `rightLeg` | `query.get_root_locator_offset('armor_offset.right_leg', 0..2)` |
| `animation.armor.boots.offset` | `leftLeg` | `query.get_root_locator_offset('armor_offset.left_boot', 0..2)` |
| `animation.armor.boots.offset` | `rightLeg` | `query.get_root_locator_offset('armor_offset.right_boot', 0..2)` |

In `vanilla_1.21.130` `__brarchive/animations.brarchive::player.animation.json`:

| Animation | Target Bone | Molang `position` Expression |
| :--- | :--- | :--- |
| `animation.player.cape` | `cape` | `[0.0, "query.get_root_locator_offset('armor_offset.default_neck', 1)", 0.0]` |

### Exact `armor_offset.*` Locator Coordinates in Shipped Resource Packs

> [!IMPORTANT]
> Standard player geometry `geometry.humanoid.custom` (`vanilla` `mobs.json`) defines **zero** `armor_offset.*` locators (its only locator is `rightItem.locators.lead_hold: [-6, 15, 1]`). Therefore `query.get_root_locator_offset('armor_offset.<part>', axis)` evaluates to **`0.0`** on classic Steve/Alex skins. The only shipped `armor_offset.*` locator definitions live inside the 4 `persona` Character Creator body skeletons:

| Persona Skeleton File | Geometry Key | Bone | Bone `pivot` | Locator Name | Locator Coords |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `smaller_skeleton.geometry.json` | `geometry.smaller_body` | `body` | `[0, 20, 0]` | `armor_offset.default_neck` | `[0.0, 16.0, 0.0]` |
| `smaller_skeleton.geometry.json` | `geometry.smaller_left_leg` | `leftLeg` | `[1.9, 10, 0]` | `armor_offset.left_boot` | `[1.9, 12.0, 0.0]` |
| `smaller_skeleton.geometry.json` | `geometry.smaller_right_leg` | `rightLeg` | `[-1.9, 10, 0]` | `armor_offset.right_boot` | `[-1.9, 12.0, 0.0]` |
| `small_skeleton.geometry.json` | `geometry.small_body` | `body` | `[0.0, 22.0, 0.0]` | `armor_offset.default_neck` | `[0.0, 20.0, 0.0]` |
| `small_skeleton.geometry.json` | `geometry.small_left_leg` | `leftLeg` | `[1.9, 11.0, 0.0]` | `armor_offset.left_boot` | `[1.9, 12.0, 0.0]` |
| `small_skeleton.geometry.json` | `geometry.small_right_leg` | `rightLeg` | `[-1.9, 11.0, 0.0]` | `armor_offset.right_boot` | `[-1.9, 12.0, 0.0]` |
| `medium_skeleton.geometry.json` | `geometry.medium_body` | `body` | `[0.0, 24.0, 0.0]` | `armor_offset.default_neck` | `[0.0, 24.0, 0.0]` |
| `tall_skeleton.geometry.json` | `geometry.tall_body` | `body` | `[0.0, 25.0, 0.0]` | `armor_offset.default_neck` | `[0.0, 26.0, 0.0]` |

No vanilla or persona file defines `armor_offset.helmet`, `armor_offset.chestplate`, `armor_offset.leggings`, `armor_offset.left_arm`, `armor_offset.right_arm`, `armor_offset.left_leg`, or `armor_offset.right_leg` — they remain `0.0` unless defined by a custom skeleton geometry.

---

## 6. Summary Comparison Table (Custom 3D Armor Design Reference)

Use this table to size custom 3D armor pieces without clipping into player skin outer layers or Z-fighting with vanilla armor layers.

### Player Skin Outer Layers (`geometry.humanoid.custom`, `vanilla` `mobs.json`)

| Base Bone | Skin Cube `size` | Outer Layer Bone | Outer Layer `inflate` |
| :--- | :---: | :--- | :---: |
| `head` | `[8, 8, 8]` | `hat` | `0.5` |
| `body` | `[8, 12, 4]` | `jacket` | `0.25` |
| `rightArm` | `[4, 12, 4]` | `rightSleeve` | `0.25` |
| `leftArm` | `[4, 12, 4]` | `leftSleeve` | `0.25` |
| `rightLeg` | `[4, 12, 4]` | `rightPants` | `0.25` |
| `leftLeg` | `[4, 12, 4]` | `leftPants` | `0.25` |

### Armor Slot Summary & `parent_setup` Layer-Hide Variables

| Equipment Slot | Base Armor Geo | Active Bones & `inflate` | `parent_setup` Script (All Standard Materials) | Player Default in `player.entity.json` | Persona Bones Hidden (`player.render_controllers.json`) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Helmet** | `armor1` | `head: 1.0`, `hat: 1.5` | `variable.helmet_layer_visible = 0.0;` | `!query.has_head_gear` | `helmet` |
| **Chestplate** | `armor1` | `body: 1.01`, `rightArm: 1.0`, `leftArm: 1.0` | `variable.chest_layer_visible = 0.0;` | `1.0` | `bodyArmor`, `leftArmArmor`, `rightArmArmor`, `belt`* |
| **Leggings** | `armor2` | `body: 0.5`, `rightLeg: 0.49`, `leftLeg: 0.49` | `variable.leg_layer_visible = 0.0;` | `1.0` | `leftLegging`, `rightLegging`, `leftSock`*, `rightSock`*, `belt`* |
| **Boots** | `armor1` | `rightLeg: 1.0`, `leftLeg: 1.0` | `variable.boot_layer_visible = 0.0;` | `1.0` | `leftBoot`, `rightBoot`, `leftSock`*, `rightSock`* |
| **Elytra** | `geometry.elytra` | `left_wing`, `right_wing` (no inflate) | `variable.chest_layer_visible = 0.0;` | `1.0` | `bodyArmor`, `leftArmArmor`, `rightArmArmor`, `belt`* |

- `*` Composite visibility expressions in `controller.render.player.third_person`:
  - `leftSock` / `rightSock`: `variable.boot_layer_visible && variable.leg_layer_visible`
  - `belt`: `variable.chest_layer_visible && variable.leg_layer_visible`
- **Exception in `vanilla_1.26.10`**: `turtle_shell_helmet.json` (non-player attachable) has **no** `parent_setup` script, while `turtle_shell_helmet.player.json` properly sets `variable.helmet_layer_visible = 0.0;`.
- All 7 standard armor sets (`chainmail`, `copper`, `diamond`, `golden`, `iron`, `leather`, `netherite`) set their respective `parent_setup` variable on both non-player (`*.json`) and player (`*.player.json`) attachables.
