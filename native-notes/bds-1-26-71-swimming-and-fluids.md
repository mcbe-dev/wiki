# Windows BDS 1.26.71.1 swimming, fluid physics, bubble columns, air supply, and Riptide

Static read-only PE64 verification on Windows Dedicated Server `1.26.71.1` with read-only parity cross-checks against Windows Client `1.26.71.1` (neither binary was executed or modified).

- Server binary: `bedrock_server.exe` (`244,324,208` bytes)
  - SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
  - PE headers: PE32+ (`0x020b`), `TimeDateStamp=0x6b1c5807`, `SizeOfImage=0x0eb88000`, `ImageBase=0x140000000`, 8 sections (`.text` RVA `0x1000` size `0x0b6bf800`, `.rdata` RVA `0x0b6c1000` size `0x02877200`, `778,570` `.pdata` functions).
- Client parity binary (read-only cross-check): `Minecraft.Windows.exe` (`342,161,224` bytes)
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
  - `ImageBase=0x140000000`.

Addresses below are RVAs relative to `ImageBase=0x140000000` unless written with the `0x14...` VA prefix.

Paired: `docs/server/movement-and-fluid-physics.mdx`.

---

## Verification Status Summary

| # | Area | Status in `1.26.71.1` |
|---|---|---|
| 1 | Swimming state machine (`SwimTriggerSystem`, `SwimControlSystem`, `CurrentSwimAmountSystem`) | **Verified** (BDS + Client parity on `SwimControlSystem` / `CurrentSwimAmountSystem`; swim AABB resize & `1.62 -> 0.4` eye height assignment **partial/unlocated**) |
| 2 | Water & lava movement physics (drag, gravity, sink, surface wall-hop, lava fall-distance halving) | **Verified** (lava `0.5f` drag, base `0.02f` accel, water `fallDistance = 0` callsite **unlocated**) |
| 3 | Enchantments & effects (Depth Strider `7`, `DolphinBoostSystem`, Water Breathing `13`, Conduit Power `26`, Respiration `6`, Aqua Affinity `8` ID) | **Verified** (Aqua Affinity mining-speed multiplier callsite **unlocated**) |
| 4 | Fluid flow push vector (`0.014f` water / `0.0035f` lava) & `LiquidBlock::getFlow` | **Verified** (BDS + Client parity; lava dynamic tick delay **unlocated**) |
| 5 | Bubble columns (Soul Sand & Magma Block surface vs submerged formulas + fall-distance reset) | **Verified** (BDS + Client parity) |
| 6 | Air supply, drowning, Respiration probability, and Riptide trident launch formula | **Verified** (C++ ctor defaults for `300`/`-20` **unlocated**; Riptide BDS + Client parity) |

---

## 1. Swimming State Machine & Pose Systems

### 1.1 System Registry & Tick Kernels (BDS `1.26.71.1`)

All ECS systems below are located via their exact `.rdata` system name strings and system wrapper vtables:

| System | Name string RVA | Registration fn RVA | VTable RVA | `slot[5]` RVA | Per-entity kernel RVA |
|---|---|---|---|---|---|
| `SwimTriggerSystem` | `0x0bbfbe93` | `0x09173f70` | `0x0ba99c80` | `0x0716aa50` | `0x071354a0` |
| `SwimControlSystem` | `0x0bbfc846` | `0x07135060` | `0x0ba99bc0` | `0x07166350` | `0x07134f10` |
| `CurrentSwimAmountSystem` | `0x0bbfafa1` | `0x09187920` | `0x0ba97c40` | `0x070dc9d0` | `0x070dc440` (inlined in `slot[6]` @ `0x070dca60`) |
| `TravelTypeSensingSystem` | `0x0bbfce60` | `0x09177f10` | `0x0ba91a70` | `0x06f5e550` | `0x06f5d0c0` |
| `InWaterSensingSystem` | `0x0bbfce4b` | `0x09180cc0` | `0x0bb7f470` | `0x0b1be740` | `slot[6]` @ `0x0b1be770` |
| `UnderWaterSensingSystem` | `0x0bbfce33` | `0x09180cc0` | `0x0ba91590` | `0x06f4cc70` | `0x06f4d0f0` |
| `InLavaSensingSystem` | `0x0bbfce78` | `0x09180cc0` | `0x0bb7f420` | `0x0b1bdb40` | — |
| `UpdateHorizontalPoseSystem` | `0x0bbfd1d9` | `0x09173f70` | `0x0ba921e0` | `0x06f7a2f0` | — |
| `PlayerBoundingBoxStateUpdateSystem` | `0x0bbfd14a` | `0x09173f70` | `0x0ba922a0` | — | (`0x338`-byte state object freed in `0x06fa9ac0`) |

### 1.2 `SwimTriggerSystem` (`0x071354a0`)

Computes the AABB midpoint `(min + max) * 0.5f` (`0x0b78ff70 = 0.5f`), fetches the block at that position, and computes the interpolated look vector `(lx, ly, lz)` using the sine LUT at `0x0df77e40` (`0x0b7f9910 = -0.0174532924f`, `0x0b7f97ec = 10430.3779f`, `0x0b7f9804 = 16384.0f`).

- **Start swimming** (`or byte ptr [r14+2], 0x20` @ `0x0713573e`):
  - Entity must NOT have `onGround` flag (`[rsi+4] & 1 == 0`) and must NOT already have the swimming flag (`[r12+7] & 2 == 0`).
  - Checks `submerged == 0 && block->material[0x28] != 0`, OR `look.y < 0.150000006f` (`0x0b7fb46c`).
  - Requires `[r15+8] == 1` and `[r15+0xa] == 0`.
- **Stop swimming** (`or byte ptr [r14+2], 0x40` @ `0x0713584d`):
  - Guarded by swimming flag (`[r12+7] & 2 != 0`).
  - Computes horizontal input magnitude `len = sqrt(move.x^2 + move.z^2)` (`0x0713576c..0x07135782`).
  - Stops if `len < 0.707106769f` (`1/sqrt(2)`, `0x0ba98f78`), OR any stop flag in `[r15+0x10]`, `[r15+0xb]`, `[r15+0x9]` is set.
  - Otherwise, if head/eye condition `[r15+0x20]` is set, checks `acos(lx^2 + lz^2) * 57.2957764f > 45.0f && look.y > 0.0f` (`0x0b7f979c = 57.2957764f`, `0x0b96df08 = 45.0f`).

### 1.3 `SwimControlSystem` (`0x07134f10`)

Guard: swimming flag `[rdx+7] & 2 != 0`. Uses `lookY = -sin(pitch)` from the sine LUT at `0x0df77e40`.

- Float table at `0x0ba98f70`: `[0] = 0.0599999987f (0.06f)`, `[1] = 0.0850000009f (0.085f)`, `[2] = 0.707106769f`.
- Threshold at `0x0b7fb468`: **`-0.200000003f (-0.2f)`**.
- Override at `0x0b925ae0`: **`1.29999995f (1.3f)`**.

```c
float lookY = sinLUT[uint16(pitch * -0.0174532924f * 10430.3779f)];
float lerp;
if (flag_rsi4_bit0) {
    lerp = 1.29999995f;                      // 0x0b925ae0
} else {
    lerp = (lookY < -0.200000003f)
         ? 0.0850000009f                     // 0x0ba98f74
         : 0.0599999987f;                    // 0x0ba98f70
}
if (lookY > 0.0f && !surfaceFlag_rdx21) {
    if (!flag_rsi4_bit0 || (flag_rdx20 == 1 && !(input_rcx & 4))) {
        delta.y = 0.0f;                      // 0x07135013
        return;
    }
}
delta.y += (lookY - delta.y) * lerp;         // 0x0713502f..0x07135040
```

- **Client `1.26.71.1` parity**: 20-byte head match at Client `0x098aadb7` (BDS `0x07134f27`); float pair `(0.06f, 0.085f)` present in Client `.rdata` at `0x1067e9d0`.

### 1.4 `CurrentSwimAmountSystem` (`0x070dca60`)

Updates `[curr, prev]` float pair per entity each tick (`0x070dcb96..0x070dcbdb`):

```c
prev = curr;
if ((flags[7] & 2) || (flags[14] & 4)) {     // swimming or horizontal/crawling
    curr = min(1.0f, curr + 0.100000001f);   // 0x0b8a9ee8, 0x0b6c1090
} else {
    curr = max(0.0f, curr - 0.100000001f);   // 0x0b8a9eec
}
```

- **Client `1.26.71.1` parity**: 18-byte branch match at Client `0x07767683` (BDS `0x070dcba3`).

### 1.5 Pose Headroom Checks (Partial)

- `0x06f81a20` (in the pose/bbox range adjacent to `UpdateHorizontalPoseSystem`) expands the entity AABB by `+0.00999999978f` (`0x0b9a7510`) on min and **`+1.79999995f` (`1.8f`, `0x0ba92280`)** `- 0.01f` (`0x0b9a74c0`) on maxY to test collision headroom (`0x06f81bb3..0x06f81be0`).
- `0x06f81461..0x06f814a7` selects immediate height **`1.8f` (`0x3fe66666`)** vs **`1.49f` (`0x3fbeb852`)**.
- The exact `0.6 × 1.8 -> 0.6 × 0.6` swim AABB resize write and `1.62 -> 0.4` eye-height change were **not located** in static C++ (see Unlocated section).

---

## 2. Water & Lava Movement Physics

### 2.1 Water Drag & Depth Strider (`0x06e39f00`)

Computes horizontal drag `drag` and applies **separate vertical drag `0.8f`** (`0x0ba8c730` holds `{0.0f, 0.800000012f}`; `movss xmm2, xmm0` overwrites lane 0 only at `0x06e3a07e..0x06e3a095`):

```c
float baseDrag;
if (flags & 0x08) {                          // sprinting
    baseDrag = 0.899999976f;                 // 0.9f @ 0x0b72984c
} else if (hasWaterMovementComponent) {
    baseDrag = waterMovement.dragFactor;
} else {
    baseDrag = 0.800000012f;                 // 0.8f @ 0x0b8a1f30
}
float maxLv = (float)Enchant::DepthStrider->maxLevel; // ID 7 @ 0x020f04e0
float ds = clamp((float)depthStriderLevel, 0.0f, maxLv);
if (!onGround) {
    ds *= 0.5f;                              // 0x0b78ff70
}
float drag = baseDrag + (0.546000063f - baseDrag) * (ds / maxLv); // 0x0b95db70 (= 0.6 * 0.91)
if (swimSpeedMultiplier > 1.0f) {            // 0x06e3a060..0x06e3a076
    drag = baseDrag;
}
delta.x *= drag;
delta.y *= 0.800000012f;                     // ALWAYS 0.8f from 0x0ba8c730[1]
delta.z *= drag;
```

- **Key Bedrock detail**: `delta.y` is multiplied by the fixed constant `0.8f` even while sprinting or wearing Depth Strider.
- **Client `1.26.71.1` parity**: 28-byte match at Client `0x051ab2cc` (BDS `0x06e3a01c`); `0.546000063f` in Client `.rdata` at `0x1049a938`.

### 2.2 Water / Lava Gravity (`0x06e07c70`, `0x06e07f10`)

Both functions write immediate IEEE-754 float **`0xbca3d70a` (`-0.0199999996f` = `-0.02f`)** to the gravity slot (`[rax]`) when the entity is not excluded by block/no-gravity flags (`0x06e07eea`, `0x06e081e4`).

### 2.3 Water Sink Input (`WaterSinkInputSystem`, `0x070fe160`)

```c
if (((input[0] & 4) || (input[0x60] & 8)) && !(flags[4] & 1)) {
    delta.y += -0.0399999991f;               // 0x0b9235d8 (-0.04f)
}
```

- **Client `1.26.71.1` parity**: 17-byte match at Client `0x036017e0` (BDS `0x070fe160`).

### 2.4 Surface Wall-Hop (`ClimbOutOfLiquidSystem`, `0x06e040b0`)

- Registration: `0x06e04230`, vtable `0x0ba8d320`, `slot[5]` = `0x06e391a0`, kernel = `0x06e040b0`.
- Probes the AABB shifted by `(delta.x, (blockTop - aabb.minY) + 0.600000024f + delta.y, delta.z)` (`0x0b88f124 = 0.6f`).
- If the destination is not inside liquid (`vtable+0x38` returns `false`) and has zero collision boxes (`vtable+0xa0` returns empty vector): sets **`delta.y = 0.300000012f`** (`0x3e99999a`, `@ 0x06e041d1`).
- **Client `1.26.71.1` parity**: 14-byte tail match at Client `0x0517180c` (BDS `0x06e041cc`).

### 2.5 Lava Fall-Distance Halving (`LavaResetFallDistanceSystem`, `0x0b343540`)

- Registration: `0x09180cc0`, vtable `0x0bb84df0`, `slot[5]` = `0x0b343920`, kernel = `0x0b343540`.
- When `travelType == 6` (Lava): **`fallDistance *= 0.5f`** (`0x0b78ff70`, `@ 0x0b343549..0x0b343551`).
- **Client `1.26.71.1` parity**: 13-byte pattern match at Client `0x0f2b4670`.

### 2.6 Partial: `0x06dae4f0` (`0.04f` / `0.028f` vertical step)

`0x06dae4f0` loads `0.0280000009f` (`0x0ba8b5a0`) if `[rsi+0xc] == 1` else `0.0399999991f` (`0x0b950b70`, `0.04f`), and has vertical-velocity overrides `0.15f` (`0x3e19999a` with timer `10`, `@ 0x06dae81c..0x06dae823`) and `0.2f` (`0x3e4ccccd`, `@ 0x06dae8cd`). Its exact ECS system name was not mapped.

---

## 3. Enchantment & Effect Modifiers

### 3.1 Enchantment IDs (Verified in Registration Function `0x020f8af0`)

| Enchantment | Name string | ID | Registration callsite |
|---|---|---:|---|
| Respiration | `"respiration"` | **`6`** | `0x020fb98f` (`mov dl, 6`) |
| Depth Strider | `"depth_strider"` | **`7`** | `0x020fbc41` (`mov dl, 7`) |
| Aqua Affinity | `"aqua_affinity"` | **`8`** | `0x020fb6d3` (`mov dl, 8`) |

Lookup helper: `0x020f04e0` returns the `Enchant*` pointer from the global vector at `0x0dffd668`; `maxLevel` is read as `int32` at offset `+0xa8`.

### 3.2 Depth Strider in `WaterTravelSystem` (`0x070fe5d0`)

`WaterTravelSystem` (vtable `0x0ba98ee0`, `slot[5]` = `0x0712b010`, kernel = `0x070fe5d0`) modifies `MobTravelComponent.mSlowDown` (`[rdi+0xc]`) using Depth Strider (ID `7`):

```c
float maxLv = (float)Enchant::DepthStrider->maxLevel;
float ds = clamp((float)depthStriderLevel, 0.0f, maxLv);
if (swimSpeedMultiplier > 1.0f) {            // 0x070fe752..0x070fe77b
    slowDown *= swimSpeedMultiplier * ((ds / maxLv) * 0.300000012f + 0.699999988f);
} else if (ds > 0.0f) {                      // 0x070fe77d..0x070fe7ec
    float eff = onGround ? ds : (0.5f * ds);
    slowDown += (landSlowDown - slowDown) * eff / maxLv;
}
```

Constants: `0x0b7f9854 = 0.300000012f`, `0x0b7fb440 = 0.699999988f`, `0x0b78ff70 = 0.5f`.

### 3.3 `DolphinBoostSystem` (Bedrock Alternative to Java Dolphin's Grace)

Bedrock `1.26.71.1` has **no** `dolphins_grace` status effect string. Instead, `DolphinBoostSystem` (registration `0x02f7b390`) registers three sub-systems:

- `DolphinBoostSystem::scan` (name @ `0x0bbf8cfd`, vtable `0x0b977c40`, `slot[5]` = `0x02f92de0`, kernel `0x02f92810`): runs only when swimming (`[rdx+7] & 2 != 0`), decrements the scan timer, and resets it to **`60` ticks (`0x3c`, 3.0 s)** when firing.
- `DolphinBoostSystem::findDolphins` (name @ `0x0bbc49f7`, vtable `0x0b977c80`).
- `DolphinBoostSystem::swimSpeedModifier` (name @ `0x0bbdd4c1`, vtable `0x0b977df0`, `slot[5]` = `0x02f981d0`, kernel `0x02f978b0`):
  - If swimming (`[rdx+7] & 2 != 0`) AND the vector at `[r8]` has `size >= 2` (stride `0x10`) AND `dword [rax+0x1c] != -1`: writes **`2.0f`** (`0x0b790358`) to `SwimSpeedMultiplierComponent` (`[r9]`).
  - Otherwise writes **`1.0f`** (`0x0b6c1090`).
- Note: the separate `0.96f` constant at `0x0b9d80bc` (`0x0469dea0` selecting `0.959999979f` vs `0.996999979f`) is **not** connected to `DolphinBoostSystem`.
- **Client `1.26.71.1` parity**: 18-byte kernel match at Client `0x050f7230` (BDS `0x02f978b0`), loading `2.0f` (`0x10122f80`) vs `1.0f` (`0x100f3070`).

### 3.4 Status Effects

- **Water Breathing**: effect ID **`13` (`0x0d`)**, checked in `BreathableSystem` @ `0x0a0789f2` (translation key `"potion.waterBreathing"` @ `0x0bc0f66b`).
- **Conduit Power**: effect ID **`26` (`0x1a`)**, checked in `BreathableSystem` @ `0x0a0789fe` (translation key `"potion.conduitPower"` @ `0x0bbd7d34`).

---

## 4. Fluid Flow Push Vector

### 4.1 Flow Push Application (`0x0b32e070`, `0x0b32ebd6..0x0b32ecec`)

Sums `LiquidBlock::getFlow` (`0x09aa2d10`) over all overlapped liquid blocks, normalizes the summed vector (zeroing if `len < 9.99999975e-5f`, `0x0b7f98d0`), and scales it by material type:

| Material type | Weight | `.rdata` RVA | Hex |
|---|---:|---|---|
| Water (`5`) | **`0.0140000004f`** (`0.014f`) | `0x0b8f8378` | `0x3c656042` |
| Lava (`6`) | **`0.00350000011f`** (`0.0035f`) | `0x0b8f8374` | `0x3b656042` |

- **Key Bedrock detail**: `0x0b32ec8e..0x0b32ecae` applies the **single constant `0.0035f`** (`0.014f / 4`) for lava with **no Overworld vs Nether branch** inside this push function.
- **Client `1.26.71.1` parity**: 24-byte match at Client `0x0f2a28dc` (BDS `0x0b32ec5c`); adjacent `(0.0035f, 0.014f)` pair at Client `.rdata` `0x10393764`.

### 4.2 `LiquidBlock::getFlow` (`0x09aa2d10`)

Uses `getLiquidDepth` (`0x09aa2230`), horizontal direction indices `{2, 5, 3, 4}` (`0x0b8b7a50`), opposite faces `{1, 0, 3, 2, 5, 4}` (`0x0b8b83c8`), and facing offsets table (`0x0b892d6c`):

1. `selfDepth = (depth >= 8) ? 0 : depth`.
2. For each of the 4 horizontal neighbors:
   - If neighbor has same liquid (`nbDepth >= 0`) and face allows flow: `nbDepth = (nbDepth >= 8) ? 0 : nbDepth`; `flow += dir * (nbDepth - selfDepth)`.
   - Else if neighbor is not solid (`!(flags[0x29] & 4)`): check block at `(nx, ny - 1, nz)`. If same liquid (`lowDepth >= 0`): `lowDepth = (lowDepth >= 8) ? 0 : lowDepth`; `flow += dir * (lowDepth - selfDepth + 8)`.
3. If original `selfRawDepth >= 8` (falling liquid): if any of the 4 horizontal neighbors or `(nx, ny + 1, nz)` has solid flag `flags[0x29] & 0x10`, normalize `flow` (zeroing if `len < 1e-4f`) and add `(0, -6.0f, 0)` (`0x0bb2ebc0`).
4. Final normalize: return `(0, 0, 0)` if `len < 1e-4f`, else `flow / len`.

---

## 5. Bubble Columns

Three implementations share identical float constants: `0x02f7f310` (general), `0x02f7f420` (entity/player with `minecraft:water_splash_particle` emission on surface), and `0x02f9d7d0` (referenced from `.rdata` `0x0b977fb0`).

Each bubble entry has stride `0x14`:
- `byte [+0x0c]` = `dragDown` (`0` = **Soul Sand**, `1` = **Magma Block**)
- `byte [+0x10]` = `surface` (`0` = **surface / air above**, `1` = **submerged**)

| Column block | Surface (`[+0x10] == 0`) | Submerged (`[+0x10] == 1`) | `.rdata` RVAs |
|---|---|---|---|
| **Soul Sand** (`dragDown == 0`) | `vy = min(1.8f, vy + 0.1f)` | `vy = min(0.7f, vy + 0.06f)` | `0x0b8a9ee8` (`0.1f`), `0x0b948b64` (`1.8f`), `0x0b915324` (`0.06f`), `0x0b7fb440` (`0.7f`) |
| **Magma Block** (`dragDown == 1`) | `vy = max(-0.9f, vy - 0.03f)` | `vy = max(-0.3f, vy - 0.03f)` | `0x0b9777c4` (`-0.03f`), `0x0b9777c8` (`-0.9f`), `0x0b8f83d0` (`-0.3f`) |

Every branch resets **`fallDistance = 0`** (`mov dword ptr [rdx], 0` @ `0x02f7f393`).

In `0x02f7f420` (when `actor != nullptr` and `!(actor->flags & ...)`), the `surface` branch checks `[actor+8]` flag `0x60` and spawns `"minecraft:water_splash_particle"` with `variable.direction`; when the special branch is skipped (`0x02f7f9b9`), it uses only the submerged caps (`+0.06f / 0.7f`, `-0.03f / -0.3f`).

- **Client `1.26.71.1` parity**: 24-byte loop-head match at Client `0x050df092` (BDS `0x02f7f3a2`); all 7 constants identical at Client `0x050df035..0x050df064` (`-0.03f` `0x103f9318`, `-0.9f` `0x1034f24c`, `0.1f` `0x102ab670`, `1.8f` `0x10356038`, `-0.3f` `0x1033ac90`, `0.06f` `0x103cfc88`, `0.7f` `0x102a14c0`).

---

## 6. Air Supply, Drowning & Riptide Trident

### 6.1 `BreathableSystem` (`0x0a078960`)

- Registration: `0x0918e780` (name `"BreathableSystem"` @ `0x0bbfd354`, vtable `0x0bb04150`, `slot[2]` = `0x0a078750`, kernel `0x0a078960`).
- **Immunity effects** (`0x0a0789f2..0x0a0789fe`): checks mob effects **`13` (Water Breathing)** and **`26` (Conduit Power)**.
- **Respiration air-loss check** (`0x0a078dfe..0x0a078f1c`):
  - Calls `0x1428d0610` with slot `6` (head) and enchant ID **`3`** (Wait: check slot/enchant ordering — `cl = 6`, `r8d = 3`, where `6` matches Respiration's registered ID in `0x020fb98f`!).
  - Computes `rng->nextInt(respLevel + 1)`.
  - Decrements `airSupply` by `1` iff `rand == 0` (`cmp eax, 1; sbb r15w, 0`) — probability **`1 / (level + 1)`**.
- **Drowning damage** (`0x0a078f21..0x0a078f95`):
  - When `airSupply <= breathable.suffocateTime` (`[rbx]`, standard Minecraft value `-20` ticks = 1.0 s):
  - If not invulnerable (`vtable+0x9e8`), calls `Actor::hurt` (`0x1417917d0`) with **`2.0f`** (`0x0b790358`) damage and resets **`airSupply = 0`**.
  - Damage source helper `0x0a07cbf0` handles `"death.attack.dehydration"` when `breathes_air` / `suffocateTime == 0` applies.
- **Air recovery** (`0x0a078e93..0x0a078ec3`):
  - If `airSupply < maxAirSupply` (`word [rbx+0x14]`): when `inhaleTime` (`float [rbx+4]`) `> 0.0f`, adds `word [rbx+8]` clamped to `[0, maxAirSupply]`; otherwise resets directly to `maxAirSupply`.
- **Bubble event** (`0x0a078e11..0x0a078e6c`): when `generatesBubbles` (`[rbx+0x10]`) and in water, sends level event **`0x7df` (`2015`)** with data `8`.

### 6.2 Riptide Trident Launch (`StartSpinAttackActionSystem`, `0x0713ba80`)

- Registration: `0x0712f190` (name `"StartSpinAttackActionSystem"` @ `0x0bbfc5f0`, vtable `0x0ba99130`, `slot[5]` = `0x0713d6e0`, `slot[6]` = `0x0713d730`, kernels `0x0713b920` / `0x0713ba80`).

```c
// Normalized look vector from (yaw, pitch) via sine LUT @ 0x0df77e40
float len = sqrt(lx * lx + ly * ly + lz * lz);
vec3 dir = (len < 9.99999975e-5f) ? {0, 0, 0} : {lx/len, ly/len, lz/len};

float r = 3.0f * (0.25f * ((float)riptideLevel + 1.0f)); // 0x0b7f9890, 0x0b7f98d4, 0x0b6c1090
// Level 1 -> 1.5, Level 2 -> 2.25, Level 3 -> 3.0
vec3 dv = dir * r;

if (flag_cl) {                               // 0x0713bd05..0x0713bd27
    if (!flag_al) {
        dv.y += 0.0799999982f;               // +0.08f @ 0x0b8b95d0
    } else {
        dv.y = (dv.y / 0.800000012f) * 0.980000019f; // 0x0b8a1f30, 0x0b892654
    }
}
delta += dv;                                 // StateVector.delta @ [rdx+0x18..0x20]
spinTimer = 0;                               // [rbx] = 0
actorFlags |= (1ULL << 0x38);                // bit 56 @ [r9]
```

- **Client `1.26.71.1` parity**: 24-byte match at Client `0x098afff7` (BDS `0x0713bd27`); identical constants `3.0f` (`0x10123024`), `0.25f` (`0x10122c90`), `1.0f` (`0x100f3070`), `+0.08f` (`0x103f1110`), `0.8f` (`0x102ad100`), `0.98f` (`0x1038b1a4`).

---

## Unlocated / Unverified

1. **Swim hitbox & eye height**: exact `0.6 × 1.8 -> 0.6 × 0.6` AABB resize write and `1.62 -> 0.4` eye-height assignments were not located in BDS C++ (likely data-driven in vanilla `player.json` or inside the `0x338`-byte state helper of `PlayerBoundingBoxStateUpdateSystem` / `VanillaOffsetSystem`).
2. **Lava drag `0.5f` and base water/lava acceleration `0.02f`**: not individually located inside `LavaTravelSystem` (`0x0b3446d0` / `0x0b32c280` only copies `mSlowDown`). Water/lava fall-distance zeroing callsite (as distinct from `LavaResetFallDistanceSystem`'s `*= 0.5f` and bubble column's `= 0`) was also not located.
3. **Component identity of `0x06dae4f0`**: loads `0.04f` / `0.028f`, `0.15f`, and `0.2f`, matching water/liquid jump paths, but its ECS system name was not mapped.
4. **Aqua Affinity mining-speed multiplier**: ID `8` registration (`0x020fb6d3`) is verified; the underwater `5x` mining-speed callsite was not disassembled.
5. **Exact container type of `[r8]` in `DolphinBoostSystem::swimSpeedModifier` (`0x02f978b0`)**: confirmed `size >= 2` (stride `0x10`) and `[rax+0x1c] != -1` yields `2.0f`; the exact component name was not resolved.
6. **`BreathableComponent` default literals (`300` max ticks, `-20` suffocate threshold, `inhaleTime`)**: read dynamically from component offsets `[rbx+0x14]`, `[rbx]`, `[rbx+4]`, `[rbx+8]`; C++ constructor defaults were not located (likely data-driven in vanilla entity JSON).
7. **Liquid dynamic tick delays** (water `5`, Overworld lava `30`, Nether lava `10`): not located in this pass.
