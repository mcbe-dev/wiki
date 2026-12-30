# Client 1.26.71.1 — Attachables, `ItemInHandRenderer`, and Hand Transform Math

Target binary: `Minecraft.Windows.exe` `1.26.71.1` (x64, ImageBase `0x140000000`, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`).
All RVAs below are relative to ImageBase `0x140000000`. `{code}` marks instructions/constants directly verified in the binary; `{inferred}` / `{recommendation}` mark derived guidance for creators and AI agents.

---

## 1. Key Function & Data Map

| Symbol / Role | RVA Range | Notes |
|---|---|---|
| `ItemInHandRenderer` 1P render (`renderItemInHand` / hands) | `0x05CD9710..0x05CDE6BD` | `{code}` Size `0x4FAD`. Contains 1P right/left item base offsets, swing math, map/empty-hand branch, `DisplayContext=1` lookup, and `fishing_rod` flip. |
| `ItemInHandRenderer.cpp` string anchor | `0x10885A45` | `{code}` Referenced at `0x05CD845E`, `0x05CD8B0E`, `0x05CD8B73`, `0x05CD8E2B`, `0x05CD8E8C`. |
| `ItemInHandRenderer::_tessellateTextureItem` anchor | `0x10BC6D6D` | `{code}` Referenced at `0x05CD846C`. |
| `ModelPart::translateToMatrix(Matrix&, float scale)` | `0x02FD01C0..0x02FD04F0` | `{code}` Applies `translate(pos * scale)` then quaternion rotation `q_z(rz) * q_y(ry) * q_x(rx)`. |
| `MatrixStack` axis-angle rotate helper | `0x00EFBDD0` | `{code}` Signature `(out_mat4, src_mat4, float angle_rad, const Vec3* axis)`. Right-multiplies `src_mat4`. |
| `mat4_mul` helper | `0x00BC3500` | `{code}` Signature `(out_mat4, lhs_mat4, rhs_mat4)`. |
| `ItemDisplayTransforms::getDefault(DisplayContext)` | `0x07AEF290..0x07AEF535` | `{code}` Lazily initializes a 10-entry `mat4[10]` table at `0x13AE5BE0` using `0x07AEF580`. |
| `ItemDisplayTransforms::_buildDefault(mat4&, int)` | `0x07AEF580..0x07AEF7E7` | `{code}` Switch jump table at `0x105E3D60` for `DisplayContext` indices `1..9`. |
| `ItemDisplayContext` string-to-enum table | `0x105E34B0..0x105E3580` | `{code}` Maps JSON transform names (`gui`, `firstperson_righthand`, etc.) to `0..8`. |
| 3P `rightitem` bone lookup & fallback | `0x05EF0F1F..0x05EF1137` | `{code}` Searches bone vector (stride `0xF0`) for `HashedString("rightitem")` at `0x13926AB8`. |
| 3P `leftitem` bone lookup | `0x05EF2E1D..0x05EF2F60` | `{code}` Searches bone vector (stride `0xF0`) for `HashedString("leftitem")` at `0x13926AF0`. |
| `query.item_slot_to_bone_name` handler | `0x0199FE20..0x0199FF22` | `{code}` Registered at `0x01959651`, vtable `0x10389CE0` slot `[2]`. |
| Equipment slot string registration | `0x07BB9592..0x07BB969E` | `{code}` Registers all 7 `slot.weapon.*` / `slot.armor.*` strings. |
| `rightitem` / `leftitem` static `HashedString` globals | `0x13926AB8` / `0x13926AF0` | `{code}` `.data` structs holding FNV-1 64-bit hash + string pointer (`0x108B4E09` / `0x108B4E13`). |
| `minecraft:fishing_rod` static `HashedString` | `0x13A17890` | `{code}` Initialized at `0x0356761A` (`"minecraft:fishing_rod"` at `0x109150FD`). |

---

## 2. Matrix Convention, Transform Order & Euler Order

### 2.1 Column-Major Matrix Stack Layout `{code}`
In `ItemInHandRenderer` (`0x05CD9710`) and `ModelPart::translateToMatrix` (`0x02FD01C0`), a 4×4 matrix is stored as 4 contiguous `vec4` columns:
- `[mat + 0x00]` = column 0 (basis `X`)
- `[mat + 0x10]` = column 1 (basis `Y`)
- `[mat + 0x20]` = column 2 (basis `Z`)
- `[mat + 0x30]` = column 3 (translation `T`)

Inlined stack operations are **right-multiplied** (`M = M * op`):
- **`translate(x, y, z)`**: `col3 += col0 * x + col1 * y + col2 * z` (e.g., `0x05CDB707..0x05CDB734`, `0x02FD0210..0x02FD0254`).
- **`scale(sx, sy, sz)`**: `col0 *= sx; col1 *= sy; col2 *= sz` (e.g., `0x05CDBF7F..0x05CDBFA1`, `0x05CDDEF9..0x05CDDF20`).
- **`rotate(angle_rad, axis)`**: `M = M * R(axis, angle_rad)` via `0x00EFBDD0`.

Unit conversion between Bedrock model pixels and world/block units uses the exact constant `0.0625f` (`1.0f / 16.0f`, e.g., `0x10487330`, `0x1029DB08`, `0x105230B0`) `{code}`.

### 2.2 Exact Euler Rotation Order in `ModelPart::translateToMatrix` (`0x02FD01C0`) `{code}`
At `0x02FD0258..0x02FD0374`, `ModelPart` stores Euler angles in radians at:
- `rx = [part + 0x50]`
- `ry = [part + 0x54]`
- `rz = [part + 0x58]`

After translating by `pos * scale` (`[part+0x38..+0x40] * 0.0625f`), if `rx² + ry² + rz² > 1.42109e-14f` (`0x103F59C0`), it computes half-angle cosines/sines:
- `cx = cos(rx/2), sx = sin(rx/2)`
- `cy = cos(ry/2), sy = sin(ry/2)`
- `cz = cos(rz/2), sz = sin(rz/2)`

And constructs the exact quaternion:
```text
qw = cz * cy * cx + sz * sy * sx
qx = cz * cy * sx - sz * sy * cx
qy = cz * cx * sy + sz * cy * sx
qz = sz * cy * cx - cz * sy * sx
```
That identity is identically equal to:
```text
q = q_z(rz) * q_y(ry) * q_x(rx)
R = R_z(rz) * R_y(ry) * R_x(rx)
```
In column-vector form, `v' = R_z(rz) * (R_y(ry) * (R_x(rx) * v))` — **intrinsic Z→Y→X (extrinsic X→Y→Z)**: X rotates first (innermost/local), then Y, then Z (outermost) `{code}`.

### 2.3 Left-Hand / Off-Hand Mirror Math `{code}`
Comparing the right-hand 1P item branch (`0x05CDD90A..0x05CDDDAB`) against the left-hand 1P branch (`0x05CDB4AA`, `0x05CDC175..0x05CDC437`):

| Transform Component | Right Hand (`main_hand`) | Left Hand (`off_hand`) | Sign Rule |
|---|---|---|---|
| Base 1P offset (`translate`) | `(+0.56, -0.52, -0.72)` (`0x05CDD987`) | `(-0.56, -0.52, -0.72)` (`0x05CDB4AA`, `0x05CDB734`) | **`X` negated** |
| Swing offset `X` coeff | `-0.4 * sin(...)` (`0x05CDD91B`) | `+0.4 * sin(...)` (`0x05CDC18E`) | **`X` negated** |
| Swing offset `Y` coeff | `+0.2 * sin(...)` (`0x05CDD913`) | `+0.2 * sin(...)` (`0x05CDC186`) | unchanged |
| Swing offset `Z` coeff | `-0.2 * sin(...)` (`0x05CDD90A`) | `-0.2 * sin(...)` (`0x05CDC175`) | unchanged |
| Swing `rotateY` coeff | `sin(...) * -20°` (check branch) | `sin(...) * +20°` (`0x05CDC1D2`) | **`ry` negated** |
| Swing `rotateZ` coeff | `sin(...) * -20°` (`0x05CDDC3B`) | `sin(...) * +20°` (`0x05CDC2EB`) | **`rz` negated** |
| Swing `rotateX` coeff | `sin(...) * -80°` (`0x05CDDD6D`) | `sin(...) * -80°` (`0x05CDC403`) | **`rx` unchanged** |

Summary rule: mirroring a right-hand transform to the left hand flips **`tx`, `ry`, and `rz`**, while keeping **`ty`, `tz`, and `rx`** unchanged `{inferred}` (consistent with reflecting across the YZ plane `x -> -x`).

---

## 3. 1st-Person Camera-Space vs 3rd-Person Bone-Space `{code}` + `{inferred}`

### 3.1 1st-Person Item Transform Stack (`0x05CD9710`) `{code}`
In 1st person, `ItemInHandRenderer` builds the matrix in **camera space** (NOT attached to the player skeleton's world-space arm bone):
1. Swing translation: `translate(side * -0.4 * f1, +0.2 * f2, -0.2 * f3)` where `side = +1` (right) or `-1` (left) (`0x05CDD90A..0x05CDD94D`, `0x05CDC175..0x05CDC1CA`).
2. Base 1P offset: `translate(side * +0.56, -0.52, -0.72)` (`0x05CDD987`, `0x05CDB4AA`).
3. Equip / arm-height offset: `translate(0, -0.6 * (1.0 - equipHeight), 0)` (`0x05CDD9B4..0x05CDD9F4`).
4. Base yaw (right hand): `rotateY(+45°)` (`0.78539819 rad`, `0x05CDDA30`).
5. Swing rotations:
   - `rotateY(side * -20° * sin(...))` (`0x05CDC1D2` / `0x05CDDB52`)
   - `rotateZ(side * -20° * sin(...))` (`0x05CDDC3B` / `0x05CDC2EB`)
   - `rotateX(-80° * sin(...))` (`0x05CDDD6D` / `0x05CDC403`)
6. Uniform 1P item scale: `scale(0.4, 0.4, 0.4)` (`0x05CDDEF9`).
7. Apply `ItemDisplayTransforms::getDefault(1)` (`firstperson_righthand`, `0x05CDDFAC..0x05CDDFDB`).
8. Special case: if item matches `minecraft:fishing_rod` (`0x13A17890`), apply `rotateY(180°)` (`3.1415927 rad`, `0x05CDE2DD..0x05CDE33C`).

Also present inside `0x05CD9710` (1P empty-hand / held-map arm branch, `0x05CDB845..0x05CDBFE9`) `{code}`:
- `translate(-0.6875, -0.125, -1.53125)` (`-11/16, -2/16, -24.5/16`) (`0x05CDB872`)
- `rotateY(-10°)` (`-0.17453292 rad`, `0x05CDB8AD`)
- `rotateX(+70°)` (`1.2217305 rad`, `0x05CDB9C6`)
- `rotateZ(+80°)` (`1.3962634 rad`, `0x05CDBADB`)
- `rotateX(+90°)` (`1.5707964 rad`, `0x05CDBC00`)
- `rotateZ(-80°)` (`-1.3962634 rad`, `0x05CDBD49`)
- `rotateY(-20°)` (`-0.34906584 rad`, `0x05CDBE63`)
- `translate(-0.3125, +0.25, -0.03125)` (`-5/16, +4/16, -0.5/16`) (`0x05CDBF77`)
- `scale(0.0625, 0.0625, 0.0625)` (`1/16`, `0x05CDBF7F`)

Molang variables populated/read in `0x05CD9710` (`0x05CD9BA9..0x05CDE532`) `{code}`:
- `variable.player_x_rotation`
- `variable.is_using_vr`
- `variable.is_vertical_splitscreen`
- `variable.is_horizontal_splitscreen`
- `variable.short_arm_offset_right`, `variable.short_arm_offset_left` (paired with `rightarm`/`leftarm` bone lookup at `0x05CD9E86`/`0x05CD9F16`)
- `variable.player_arm_height`, `context.player_offhand_arm_height`
- `variable.is_first_person`

### 3.2 3rd-Person Bone-Space Transform (`0x05EF0F1F` / `0x05EF2E1D`) `{code}`
In 3rd person, item rendering attaches directly to the actor skeleton's `rightitem` (`0x13926AB8`) or `leftitem` (`0x13926AF0`) bone orientation (array stride `0xF0`, world matrix at `bone + 0x40..0x7F`):
1. Copy the bone's 4×4 matrix.
2. Multiply only the translation column (`col3`) by `(0.0625, 0.0625, 0.0625, 1.0)` (`0x105230B0`) to convert pixel coordinates into block units (`0x05EF0FA7`, `0x05EF2E9D`).
3. Right-multiply onto the current `MatrixStack` top (`call 0x00BC3500`, `0x05EF0FC1`, `0x05EF2EBE`).
4. If the actor lacks a `rightitem` bone (`0x05EF10AC..0x05EF1137`), it falls back to `ModelPart::translateToMatrix` (`0x02FD01C0`) with `scale = 0.0625`, or if no model part exists, applies the hardcoded fallback offset:
   - `translate(-0.125, +0.4375, 0.0)` (`-2/16, +7/16, 0` block units = `(-2, +7, 0)` px) (`0x05EF1120..0x05EF1137`).

### 3.3 Why Attachables Float or Clip When 1P & 3P Share a Single Transform `{inferred}`
- **3P attachable** coordinates are authored relative to the **`rightitem` / `leftitem` bone pivot** on the humanoid skeleton (in pixels, scaled by `1/16`).
- **1P rendering** already shifts the item into camera space (`translate(±0.56, -0.52, -0.72) * rotateY(+45°) * scale(0.4)`) and applies first-person-specific animation controllers gated by `c.is_first_person`.
- Reusing a single 3P animation in 1P (or omitting the `c.is_first_person` branch) leaves the geometry far off-screen, floating in front of the camera, or clipping directly through the near plane. Always author separate `first_person` and `third_person` animations in attachables `{recommendation}`.

---

## 4. Hardcoded `ItemDisplayContext` Default Transforms (`0x07AEF290` / `0x07AEF580`) `{code}`

Enum string table at `0x105E34B0..0x105E3580` mapped directly to the switch targets in `0x07AEF580` (jump table `0x105E3D60`) and inline overrides in `0x07AEF290`:

| Enum | JSON Name | Default Matrix Ops | Exact Float Constants |
|---:|---|---|---|
| `0` | `gui` | `Identity` | — |
| `1` | `firstperson_righthand` | `rotateY(-45°)` | `-0.78539819 rad` (`0x1034F248`) |
| `2` | `firstperson_lefthand` | `Identity` (caller mirrors) | — |
| `3` | `thirdperson_righthand` | `rotateX(+90°) * rotateZ(+180°)` | `+1.5707964 rad`, `+3.1415927 rad` |
| `4` | `thirdperson_lefthand` | `translate(+0.125, 0, 0) * rotateX(+90°) * rotateZ(+180°)` | `tx = +0.125f` (`+2 px`, `0x3E000000`) |
| `5` | `ground` | `0x07AEF580`: `translate(0, -0.1875, 0)`; `0x07AEF290` inline: `translate(0, 0, -0.1875)` | `-0.1875f` (`-3 px`, `0xBE400000`) |
| `6` | `fixed` | `rotateY(+180°) * scale(0.5, 0.5, 0.5)` | `3.1415927 rad`, `0.5f` (`0x10122E10`) |
| `7` | `head` | `rotateX(+180°) * rotateY(+180°) * scale(0.625, 0.625, 0.625)` | `3.1415927 rad`, `0.625f` (`5/8`, `0x1051A3F0`) |
| `8` | `embedded` | `Identity` | — |
| `9` | *(slot 9 in table)* | `rotateY(+180°) * scale(0.5, 0.5, 0.5)` | `3.1415927 rad`, `0.5f` |

---

## 5. `query.item_slot_to_bone_name` & Equipment Slot Strings `{code}`

### 5.1 Exact `HashedString` Hash Algorithm
Bedrock's `HashedString` uses **64-bit FNV-1** (multiply *then* XOR):
- Offset basis: `0xCBF29CE484222325`
- Prime: `0x00000100000001B3`

Verified hashes matching disassembly immediates in `0x0199FE20` and `0x05CD9E7C`/`0x05CD9F0C`:
- `"main_hand"` = `0xEF6FF81E3179CD3E`
- `"off_hand"` = `0x5D4C22812BA3AF8C`
- `"rightitem"` = `0x35397D324D54C8C4`
- `"leftitem"` = `0x1CF3FDCBB0AB92F7`
- `"rightarm"` = `0x1156C640DA03ACC9`
- `"leftarm"` = `0x85B2751DE4A68588`

### 5.2 Exact Mapping Table in `query.item_slot_to_bone_name` (`0x0199FE20`)
The entire handler performs **exactly two comparisons**:

| Input Slot String | Input Hash (FNV-1) | Returned Bone Name | Returned Hash (FNV-1) |
|---|---|---|---|
| `"main_hand"` | `0xEF6FF81E3179CD3E` | `"rightitem"` | `0x35397D324D54C8C4` |
| `"off_hand"` | `0x5D4C22812BA3AF8C` | `"leftitem"` | `0x1CF3FDCBB0AB92F7` |
| *(any other string: `"head"`, `"torso"`, `"body"`, `"legs"`, `"feet"`, custom)* | *(unchanged)* | *(input passed through unchanged)* | *(unchanged)* |

If the item has no owning actor (`[ctx + 0x38] == 0`), it logs an error (`0x10B7619D`) and returns an empty string (`0`). If the argument is not a string, it logs `0x10BAAB01` (`"Error: argument passed into query.item_slot_to_bone_name is not a 'string'."`).

### 5.3 Registered Equipment Slot Identifiers (`0x07BB9592..0x07BB969E`)
All 7 equipment slot strings registered in the same table initializer:
1. `"slot.weapon.mainhand"` (`0x109183B9`)
2. `"slot.weapon.offhand"` (`0x1091840F`)
3. `"slot.armor.head"` (`0x1093204D`)
4. `"slot.armor.chest"` (`0x1082A882`)
5. `"slot.armor.legs"` (`0x1085C2D8`)
6. `"slot.armor.feet"` (`0x10841437`)
7. `"slot.armor.body"` (`0x10815AE4`)

Note: `"main_hand"`, `"off_hand"`, `"head"`, `"torso"`, `"legs"`, `"feet"`, and `"body"` are the lowercase `context.item_slot` values passed into `query.item_slot_to_bone_name(...)` — keep bone names lowercase (`rightitem`, `leftitem`) when binding attachables `{recommendation}`.

---

## 6. Bonus: Default Entity Hitbox Constants in `.rdata` `{code}`

In the `.rdata` pool at `0x104604E0..0x10460588`:

| RVA | Float Pair `(width, height)` | Usage |
|---|---|---|
| `0x10460580` | `(0.6, 1.8)` | Standing default AABB (loaded at `0x037B6A18`, `0x037B6B28`). |
| `0x104604F0` | `(0.6, 0.6)` | Swimming / crawling / gliding size pair in the same pool. |
| `0x10460508` | `(0.2, 0.2)` | Sleeping size pair in the same pool. |

*(Exact per-pose `collision_box` and `eye_height` overrides for standing/sneaking/swimming/crawling/gliding/sleeping are authoritatively defined in vanilla `player.json` and cross-checked in `vanilla-1-26-71-attachables-reference-table.md`.)*

---

## 7. Verification Scope & Open Items

- **Verified `{code}`**: `ItemInHandRenderer` 1P transform stack (`0x05CD9710`), `ModelPart::translateToMatrix` exact Z→Y→X Euler order (`0x02FD01C0`), `ItemDisplayContext` 10-entry default transform table (`0x07AEF290` / `0x07AEF580`), 3P `rightitem`/`leftitem` bone lookup & `(-0.125, +0.4375, 0)` fallback (`0x05EF0F1F` / `0x05EF2E1D`), `fishing_rod` 180° Y flip (`0x05CDE2DD`), `query.item_slot_to_bone_name` exact FNV-1 mapping (`0x0199FE20`), and all 7 equipment slot strings (`0x07BB9592`).
- **Not traced in C++ here**: Individual per-item use/charge animations for `bow`, `crossbow`, `shield`, `trident`, `spyglass`, `brush`, `goat_horn`, and `mace` (their item identifiers are registered at `0x0356614F..0x0356A8E6`; their attachable/animation transforms are primarily data-driven in vanilla resource packs and covered by `vanilla-1-26-71-attachables-reference-table.md`).
