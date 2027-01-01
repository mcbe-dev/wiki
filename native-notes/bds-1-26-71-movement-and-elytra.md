# BDS `1.26.71.1` Movement, Friction, Fall Damage, Elytra & Firework Physics (Static Analysis)

Static read-only PE64 verification on Windows Dedicated Server `1.26.71.1` with targeted parity cross-checks on Windows Client `1.26.71.1` (neither binary was executed or modified).

- **BDS binary**: `bedrock_server.exe` (`244,324,208` bytes)
  - SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
  - ImageBase: `0x140000000` (all addresses below are **RVAs** unless prefixed `0x140...`)
- **Client parity binary**: `Minecraft.Windows.exe` (`342,161,224` bytes)
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
- **Method**: Static PE/Capstone disassembly and targeted RIP-relative xref / byte-signature matching. Note that BDS `1.26.71.1` has almost no MSVC RTTI (`/GR-`, only 865 `.?AV` hits mostly in WebRTC), so ECS systems were located via registered system-name strings, `entt::internal::pretty_function()` strings, vtable `slot[5]` lambdas, and exact IEEE-754 float/double constant clustering.
- **Paired wiki page**: `docs/server/movement-and-fluid-physics.mdx`
- **Verification note**: All items below are static code findings (`{code}`) unless explicitly marked as unlocated/unverified.

---

## Verification Status Summary

| # | Area | Status in `1.26.71.1` |
|---|---|---|
| 1 | Gravity (`-0.08f`, Slow Falling `-0.01f` + fall-distance reset, `0.98f` drag) & non-mob `FallingBlock` / `ItemActor` / `ExperienceOrb` | **Verified** (`Arrow`, `Throwable`, `ThrownPotion`, `Levitation` lerp unlocated) |
| 2 | Jump (`0.42f` / `0.2f`, Jump Boost `+0.1f`, `0.6f` block mult, sprint-jump `0.2f`, `jumpDelay = 10`, auto-step `0.5625f`/`1.0625f`) | **Verified** |
| 3 | Friction (`0.6f`, ice/packed/frosted `0.98f`, blue ice `0.989f`, slime/honey `0.8f`, soul sand `×1.225f`), drag (`0.91f`), accel cube (`0.546f/drag`), sprint (`0.3f`, op `2`), air control (`0.026f`/`0.02f`) | **Verified** (sneak `0.3f` / use-item `0.2f` input scaling not traced) |
| 4 | Fall damage (`CheckFallDamageSystem`, Slow Falling reset, EPF `1 - min(epf,20)*0.04f`, `HoneyBlock` `0.5f` call) | **Partial** (exact `3.0f` safe distance & hay/bed/slime/dripstone `onFallOn` multipliers unlocated) |
| 5 | Elytra gliding (`0x9ec7ae0`), `GlideInputSystem`, Firework boost (`1.5f`/`0.5f`/`0.1f`), Firework duration (`10 + 10*Flight + rand(6) + rand(7)`) | **Verified** (elytra durability DPS rate unlocated) |

---

## 1. Gravity, Vertical Drag, and Non-Mob Entities

### Mob / Player Gravity System (`0x6e08220`)
- Checks entity flags (`[rdx+8]` and bit `0x2000000000000` of `[rdx]`).
- If `vy < 0.0f` (`ucomiss 0, [r9+0x1c]`) and `MobEffect::SLOW_FALLING` (BSS `0xdffe760`, registered @ `0x243163a..0x2431663`) is present:
  - Gravity = **`-0.01f`** (`0xb8f99c4`, `0xbc23d70a`).
  - Sets `hasSlowFalling = 1` at `[component + 4]` (`0x6e08339`).
- Otherwise:
  - Gravity = **`-0.08f`** (`0xb955b70`, `0xbda3d70a`).
  - Sets `hasSlowFalling = 0` at `[component + 4]`.
- **Slow Falling fall-distance reset**: `Actor::checkFallDamage` (`0x178fc70`, at `0x178fda2..0x178fdaa`) tests `byte [r12 + r15*8 + 4]`. When nonzero, it writes `0.0f` to `fallDistance` (`[r12 + r15*8]`) and returns immediately.

### Generic Actor Vertical Drag & Fallback Gravity
- **`0x348a476..0x348a49d`**: when `!hasNoGravity` (`vtable+0x9e8`) and effect ID **`0x18` (`24`, Levitation)** is absent (`call 0x1417b41a0(this, 0x18)`):
  ```c
  vy = (vy + -0.08f) * 0.98f;  // 0xb955b70 (-0.08f), 0xb892654 (0.98f)
  ```
- **`0x6db0640..0x6db067f`**: shared damping leaf: `vx *= 0.98f; vy *= 0.98f; vz *= 0.98f; *speed *= 0.9f;` (`0xb9d8060`, `0xb892654`, `0xb72984c`).
- **`0x70fe160..0x70fe185`** (fluid sink/descend step): `vy += -0.04f` (`0xb9235d8`).

### Non-Mob Entities (Verified)

| Entity / Path | Function RVA | Gravity / tick | Drag (air / ground) | Notes |
|---|---|---|---|---|
| `FallingBlock` | `0x4695410` (from `FallingBlockNormalTickSystem` `0x2f87ef0`) | **`-0.04f`** (`0x4695624`) | **`0.98f`** all 3 axes (`0x4695640..0x469565a`) | Calls `Actor::move` (`0x14177fbd0`) between gravity and drag. |
| `ItemActor` | `0x4699d30` (`pickupDelay`/`age` fields `+0x484`/`+0x488`, `0xffff` never-despawn) | **`-0.04f`** (`0x469a67d`) | Air **`0.98f`** (`0x469a75f`); Ground **`blockFriction * 0.98f`**, default **`0.588000059f`** (`0.6f * 0.98f`, `0x469a86b..0x469a8a4`, `0xb9d8050`) | Water buoyancy (`0x4699eeb..0x4699f35`): `vy = (vy + 0.0005f) + (0.06f - (vy + 0.0005f)) * 0.01f`; `vx *= 0.99f; vz *= 0.99f`. |
| `ExperienceOrb` *(inferred by 6000-tick despawn `0x176f` & orb logic @ `0x469212c`)* | `0x46919c0` | **`-0.04f`** (`0x4691d86`) | Air **`0.98f`** (`0x4691f70`); Ground **`blockFriction * 0.98f`**, default **`0.588000059f`** (`0x469208d`, `0x469241d`) | Block push-out sets `vy = 0.2f` (`0x4691e0c`); ground bounce multiplies by **`-0.5f`** (`0x46920ca`). |
| Likely `PrimedTnt` *(inferred)* | `0x46a1250` | **`-0.04f`** (`0x46a1344`) | **`0.98f`** all 3 axes (`0x46a1361..0x46a1379`) | Skips gravity when on ground and `!hasNoGravity`. |
| Unidentified water-drag actor | `0x469dea0`, `0x469eb70` | — | **`0.96f`** (`0xb9d80bc`) or **`0.997f`** (`0xb9d80b8`) | Branch toggled by `0x1417916f0`. |

*(Note: exact `normalTick` physics for `Arrow`, `Throwable` [snowball/egg/ender pearl], `ThrownPotion`, and the `Levitation` `0.05 * (amp+1)` lerp were not located in this pass; see Section 6.)*

---

## 2. Jump Physics, `jumpDelay`, and Auto-Step Height

### `MobJumpSystem` Core Impulse (`0x6dac860`, `0x6dacc70`, `0x6dae2e0`)
In `0x6dac860` (player / full mob jump with sprint boost):
1. **Block modifier check** (`0x6dac906..0x6dac9a8`):
   - Inspects block at `(floor(x), floor(y), floor(z))` (and `y - 1` if needed).
   - If flag bit **`0x40000000`** is set at `[block + 0x140]` (or `[block + 0x143] & 0x40` for block below), jump multiplier = **`0.6f`** (`0xb88f124`); else **`1.0f`**. *(Which specific blocks set bit `0x40000000` was not fully enumerated from the flag table.)*
2. **Base vertical impulse** (`0x6dac9b8..0x6dac9f2`):
   - If fluid/special flag `bpl != 0`: **`0.2f`** (`0xb7f97e8`).
   - Otherwise: **`0.42f`** (`0xb925a30`, `0x3ed70a3d`), overridable via `JumpControl` virtual `slot +0x28` (`0x6dac9ec`).
3. **Jump Boost effect** (`0xdffe6c8`, `0x6dac9f2..0x6daca4d`):
   ```c
   if (hasEffect(JUMP_BOOST))
       jumpVy += (amplifier + 1) * 0.1f;   // 0xb8a9ee8
   vy = max(vy, (base + jumpVy) * blockJumpMult);
   ```
4. **Sprint-jump horizontal boost** (`0x6daca6b..0x6dacad1`, when `byte [rbx] & 8`):
   ```c
   float yawRad = yaw * 0.0174532924f;              // 0xb7f9798
   uint16_t idx = (uint16_t)(yawRad * 10430.3779f); // 65536 / (2*pi), LUT @ 0xdf77e40
   vx -= sinLUT[idx] * 0.2f;                        // 0xb7f97e8
   vz += cosLUT[(uint16_t)(idx + 16384)] * 0.2f;
   ```
- **`0x6dacc70`**: alternate jump path applying the same `0.42f + (amp + 1) * 0.1f` and `0.6f` block multiplier (with `JumpControl` scalar read from `[rbx + 0xc] * 0.1f`).
- **`0x6dae2e0`**: simplified jump path with `0.2f` vs `0.42f` (or `vtable+0x28`) + `(amp + 1) * 0.1f`.

### `MobJumpSystem` Lambda (`0x6dae4f0`, registered @ `0x91792e5`, vtable `0xba8bb70`)
- **`jumpDelay`**: **`10` ticks (`0xa`)** stored at `[rsi + 0x10]` (`0x6dae823`) on the branch setting `vy = 0.15f` (`0x3e19999a` @ `0x6dae81c`).
- **Powder snow / climbable / fluid jump** (`0x6dae831..0x6dae8cd`): checks block flag bits `0x40000`/`0x80000` and **`minecraft:powder_snow`** (BSS `0xe022c28` @ `0x6dae8b6`), setting `vy = 0.2f` (`0x3e4ccccd`).
- Fluid jump vertical step constants (`0x6dae5d4..0x6dae5e8`): **`0.028f`** (`0xba8b5a0`) vs **`0.04f`** (`0xb950b70`).
- *(Disambiguation: `"jump_delay"` string xrefs at `0x218ab20` and `0x29c1310` belong to `minecraft:movement.skip` [`regular_skip_data` / `fast_skip_data`, defaults `30` / `20` ticks], not player jump delay.)*

### Auto-Step Height (`VariableMaxAutoStepSystem`)
- **`ServerVariableMaxAutoStepSystem`** (`0x7112d60`, vtable `0xba988b0`) and **`ClientVariableMaxAutoStepSystem`** (`0x710f940`, vtable `0xba98840`) share constant table **`0xba98898`**:
  - **`[0.5625f, 1.0625f, 0.5625f]`** (`9/16`, `17/16`, `9/16` — hex `0x3f100000`, `0x3f880000`, `0x3f100000`).
  - `ClientVariableMaxAutoStepSystem` tests block flag **`0x40000000`** (`0x710faac`) and selects between the offsets (`+0`, `+4`, `+8`), rather than using a flat `0.6f` literal.

---

## 3. Horizontal Friction, Drag, Acceleration, and Speed Multipliers

### Block Friction Values (`BlockLegacy::mFriction` @ `+0x178`, `Block::mFriction` @ `+0xb0`)

Every literal `mov [reg + 0x178], <float>` assignment in `.text` for standard friction values:

| Block | ID / BSS Global | Constructor Store RVA | `mFriction` | IEEE-754 hex |
|---|---|---|---|---|
| Default (`BlockLegacy` ctor) | — | `0x1fcd507` (fn `0x1fcd3a0`) | **`0.6f`** | `0x3f19999a` |
| `minecraft:ice` | — | `0x46f1a38` (fn `0x46f19a0`) | **`0.98f`** | `0x3f7ae148` |
| `minecraft:packed_ice` | — | `0x95a21b3` (fn `0x93bbcd0`) | **`0.98f`** | `0x3f7ae148` |
| `minecraft:frosted_ice` | — | `0x9ab5967` (fn `0x9ab5910`) | **`0.98f`** | `0x3f7ae148` |
| `minecraft:blue_ice` | `0x10a` (`266`) / `0xe022970` | `0x93f5238` (fn `0x93bbcd0`) | **`0.989f`** | `0x3f7d2f1b` |
| `minecraft:slime` | `0xa5` (`165`) / vtable `0xba0efb0` | `0x94103c4` (fn `0x93bbcd0`) | **`0.8f`** | `0x3f4ccccd` |
| `minecraft:honey_block` | `0x1db` (`475`) / vtable `0xb9e3b40` | `0x945c2c4` (fn `0x93bbcd0`) | **`0.8f`** | `0x3f4ccccd` |

- Both `slime` and `honey_block` also write `0.8f` to `[rcx + 0x16c]` (`0x94103ce`, `0x945c2ce`).
- Custom block JSON component `block_friction` (`0x69fb820`, schema bounds at `0x69fb8ba..0x69fb8c2`) enforces range **`[0.0f, 0.9f]`** (`0x00000000..0x3f666666`).
- **Soul sand multiplier** (`0x9eadb59..0x9eadc28`): block hash **`0x93e2bb1cb7f99fc6`** (`"minecraft:soul_sand"`, registered @ `0x24ce4a5`) multiplies friction by **`1.225f`** (`0xbb43390`).

### Drag System (`0x6e43630`, `0x6e06cc0`)
- **Air branch** (`0x6e43704..0x6e43736`): multiplies `vx` and `vz` by **`0.91f`** (`0xba8c6e0` / `0xb915328`).
- **Ground / modified branch** (`0x6e4373b..0x6e43848`):
  - Uses `blockFriction * modifier` (default `0.6f * 0.91f = 0.546000063f`).
  - When air drag modifier is active, uses `1.0f - max(0.0f, (1.0f - 0.91f) * airDragMod)` (literal **`0.0899999738f`** @ `0xba8c744`).
- **Zero-snap threshold**: any axis with `|v| <= FLT_EPSILON` (**`1.1920929e-07f`**, `0xb7f98b0` / `0xb7f98c0`) is snapped to `0.0f`.

### Acceleration Coefficient Formula (`0x9eada60`, at `0x9eadc39..0x9eadc89`)
BDS does **not** store a precomputed `0.21600002f` or `0.16277136f` literal (0 hits in `.rdata`/`.text`). Instead, it divides `0.546f` (`0.6f * 0.91f`, IEEE-754 `0x3f0bc6a9` = `0.546000063f` @ `0xb95db70`) by the computed drag and cubes it:
```c
float drag = friction * 0.91f;                // 0xb915328
if (drag == 0.0f || isAirDefault)             // BSS 0xe044e40
    drag = 0.546000063f;                      // 0xb95db70
float factor = 0.546000063f / drag;           // == 0.6f / friction
float accel  = baseSpeed * (factor * factor * factor);
```

### Speed Multipliers & Air Control
- **Sprint boost** (`0x2ae2642..0x2ae2707`):
  - Attribute modifier UUID: `"D208FC00-42AA-4AAD-9276-D5446530DE43"` (`0xbe145d8`), name `"Sprinting speed boost"` (`0xbba5213`).
  - Amount **`0.3f`** (`0x3e99999a`), operation **`2`** (`MultiplyTotal`, i.e., **`×1.3`**).
  - *(Note: a separate `"Sprinting speed boost"` site at `0x28d3f42..0x28d3f56` computes `0.03f * (1.0f + 0.35f * level)` with op `2`; exact entity/caller name was not verified.)*
- **Air control** (`0x22396c0..0x22396e1`, table `0xb927f98 = {0.026f, 0.02f}`):
  - Sprinting (`byte [rax + rdx*8] & 8`): **`0.026f`** (`0x3cd4fdf3`).
  - Normal: **`0.02f`** (`0x3ca3d70a`).
- **Depth Strider / water drag** (`0x6e39f00`): enchantment ID `7` (`0x1420f04e0`), base **`0.8f`** (`0xb8a1f30`) or **`0.9f`** (`0xb72984c` when sprinting bit `8` is set), linearly interpolated toward **`0.546000063f`** (`0xb95db70`).
- **Sneak edge-clamping** (`SneakMovementSystem` lambda `0x69bfdf0`, vtable `0xba64700`): uses `0.5f`, `1.01f` (`0xb950b68`), and `0.025f` (`0xba60fb0`) bounding-box offsets.

---

## 4. Fall Damage & Landing Blocks

- **Registered ECS systems**:
  - `CheckFallDamageSystem`: registered @ `0x9171cf5` (vtable `0xbb48a40`, `slot[5]` `0xa0ae0c0`, lambda `0xa07c530` -> `Actor::checkFallDamage` `0x178fc70`).
  - `ValidateFallDamageSystem`: registered @ `0x9171db7` (vtable `0xba98790`, `slot[5]` `0x710ce30`, lambda `0x70f9ce0` -> `0x70f97c0`).
  - `LadderResetFallDamageSystem`: registered @ `0x9183a16` (vtable `0xbb84cf0`, `slot[5]` `0xb33e6a0`).
- **`Actor::checkFallDamage` (`0x178fc70`)**:
  - Checks `hasSlowFalling` flag `[r12 + r15*8 + 4]`; if set, clears `fallDistance = 0.0f` and returns (`0x178fda2..0x178fdaa`).
  - Checks actor type `0x42` (`0x17900cc`) and `fallDistance > 0.0f` (`0x17900e9`).
- **EPF / Feather Falling / Protection reduction** (`0x20f3839..0x20f385a`; `"feather_falling"` registered @ `0x20fabf4`):
  ```c
  int capped = (epf < 20) ? epf : 20;   // cmp r12d, 0x14; mov eax, 0x14; cmovl eax, r12d
  float mult = 1.0f + capped * -0.04f;  // 0xb9235d8 (-0.04f), max 80% reduction
  ```
- **Landing block handlers & BSS globals** (from `0x24c2ce0..0x24d1000`):
  - `minecraft:honey_block` (`0xe00d018`): event handler `0x46ef490` calls `0x328a260` with `fallDistance * 0.5f` (`0x46ef576`, `0xb78ff70`). `BlockLegacy` vtable `slot[126]` (`0x46efb00`) returns **`-1.0f`**.
  - `minecraft:slime` (`0xe012b98`): event handler `0x4673790`. `BlockLegacy` vtable `slot[126]` (`0x982de0`) returns **`1.0f`**.
  - `minecraft:hay_block` (`0xe0220b0`), `minecraft:bed` (`0xe0186c8`), `minecraft:web` (`0xe0229a8`), `minecraft:powder_snow` (`0xe022c28`), `minecraft:pointed_dripstone` (`0xe00fba8`, death message `"death.attack.stalagmite"` @ `0xbc1757a`, xref `0xa10e4a`).

---

## 5. Elytra Gliding & FireworkRocket Boost

### `GlideMoveSystem` (`0x9ec7ae0`) — Verified Instruction-by-Instruction
Inputs: `rdi` = rotation (`pitch`, `yaw`, `oldPitch`, `oldYaw` in deg), `rbx` = `StateVector` (`vx` @ `+0x18`, `vy` @ `+0x1c`, `vz` @ `+0x20`), `rsi` = `MobEffectsComponent`, `r14`/`r15d` = boost-component registry/entity.

```c
// 1. Fall distance reset during slow descent (0x9ec7b30..0x9ec7b46)
if (vy > -0.5f)
    fallDistance = 1.0f;

// 2. Wrapped yaw/pitch look vector via 65536-entry LUT @ 0xdf77e40 (0x9ec7b4c..0x9ec7c77)
//    rad2idx = 10430.3779f (0xb7f97ec), cos offset = +16384 (0xb7f9804)
//    look = (-cos(pitch) * sin(w), sin(-pitch), -cos(pitch) * cos(w)), w = wrapped yaw
//    With w = -yaw - pi {inferred}: (-cos(pitch) * sin(yaw), sin(-pitch), cos(pitch) * cos(yaw))
float pitchRad   = pitch * 0.0174532924f;              // 0xb7f9798
float horizDir   = sqrtf(look.x * look.x + look.z * look.z);
float horizSpeed = sqrtf(vx * vx + vz * vz);
float lookLen    = sqrtf(look.x * look.x + look.y * look.y + look.z * look.z);
float cosPitch   = cosLUT(pitchRad);
float cosPitchSq = cosPitch * cosPitch * fminf(1.0f, lookLen / 0.4f);  // 0xb8ab818

// 3. Gravity with Slow Falling check (0x9ec7d07..0x9ec7d84)
float g = hasSlowFalling ? -0.01f : -0.08f;            // 0xbb433a8 {-0.01f, -0.08f}
vy -= g * (0.75f * cosPitchSq - 1.0f);                 // == vy += g * (1.0f - 0.75f * cosPitchSq)

// 4. Lift / downward-to-forward transfer (0x9ec7d89..0x9ec7ddb)
if (horizDir > 0.0f && vy < 0.0f) {
    float lift = vy * -0.1f * cosPitchSq;              // 0xb8a9eec (-0.1f)
    vy += lift;
    vx += look.x * lift / horizDir;
    vz += look.z * lift / horizDir;
}

// 5. Upward pitch speed-to-altitude transfer (pitch < 0 = looking up) (0x9ec7de0..0x9ec7e41)
if (pitchRad < 0.0f) {
    float d = horizSpeed * sinLUT(pitchRad) * -0.04f;  // 0xb9235d8 (-0.04f)
    vy += d * 3.2f;                                    // 0xbb433b0 (3.2f)
    vx -= look.x * d / horizDir;
    vz -= look.z * d / horizDir;
}

// 6. Steering alignment (0x9ec7e46..0x9ec7e78)
if (horizDir > 0.0f) {
    vx += (look.x / horizDir * horizSpeed - vx) * 0.1f; // 0xb8b7450 (0.1f)
    vz += (look.z / horizDir * horizSpeed - vz) * 0.1f;
}

// 7. FireworkRocket boost (0x9ec7e7d..0x9ec7f7e, when boosted component present)
vx += look.x * 0.1f + (look.x * 1.5f - vx) * 0.5f;     // 1.5f @ 0xb7f9858, 0.1f @ 0xb8a9ee8/0xb927fd0
vy += look.y * 0.1f + (look.y * 1.5f - vy) * 0.5f;     // 0.5f @ 0xb78ff70/0xb8f6f70
vz += look.z * 0.1f + (look.z * 1.5f - vz) * 0.5f;

// 8. Final glide drag (0x9ec7f82..0x9ec7f95)
vx *= 0.99f;                                           // packed {0.99f, 0.98f} @ 0xbb433c0
vy *= 0.98f;
vz *= 0.99f;                                           // 0xb925ae4 (0.99f)
```

### `GlideInputSystem` (`0x9eabdc0`, vtable `0xbb438d0`)
- Checks state flag (`[r8+4] & 1`), jump input (`[rdx+0x60] & 0x10`), and `([rcx+4] >> 2) & 1`.
- Once counter `[r9]` reaches **`>= 11` (`0xb`)** ticks, adds **`0.1f`** to `vy` (`0xb8b95c0 = {0.0f, 0.1f}`).

### `FireworksRocketActor` Duration Formula (`0x4697d60`)
Reads NBT `Fireworks.Flight` (`byte`, `0xb99a028` / `0xb99a048`) and stores lifetime to `[this + 0x3ec]`:
```c
int base = hasFlightTag ? (10 + 10 * flightPower) : 10; // lea eax,[rax+rax*4]; lea ebx,[rax*2+0xa]
mLifeTime = base + random.nextInt(6) + random.nextInt(7); // 0x4697e00 (6), 0x4697e1d (7)
```
- **Missing `Flight` tag**: `10..21` ticks (`0.50..1.05 s`)
- **Flight Power `1`**: `20..31` ticks (`1.00..1.55 s`)
- **Flight Power `2`**: `30..41` ticks (`1.50..2.05 s`)
- **Flight Power `3`**: `40..51` ticks (`2.00..2.55 s`)

---

## Client `1.26.71.1` Parity Cross-Check

Exact byte-sequence and packed-constant matches verified read-only in `Minecraft.Windows.exe`:

| Feature | BDS `1.26.71.1` RVA | Client `1.26.71.1` RVA | Match |
|---|---|---|---|
| `blue_ice` `mFriction = 0.989f` | `0x93f5231` | `0x827e451` | 17 B exact |
| `BlockLegacy` ctor `mFriction = 0.6f` | `0x1fcd4fe` | `0x4fc78fe` | 19 B exact |
| `ice` / `packed_ice` / `frosted_ice` `0.98f` | `0x46f1a38`, `0x95a21b3`, `0x9ab5967` | `0x95c0a08`, `0x842b333`, `0x7b8f2d7` | 18 B exact each |
| `slime` / `honey_block` `0.8f` stores | `0x94103c4`, `0x945c2c4` | `0x82995e4`, `0x82e54e4` | 20 B exact each |
| `FireworksRocketActor` `Flight*10+10` | `0x4697de8` | `0x51f5fd8` | 14 B exact |
| EPF `1 - min(epf,20) * 0.04f` | `0x20f3839` | `0x8854ed9` | 17 B exact |
| Sprint boost `0.3f`, op `2` | `0x2ae26f9` | `0x42dad89` | 17 B exact |
| Friction cube `0.546f / d^3` | `0x9eadc6e` | `0xc312cee` | 27 B masked |
| `MobJump` sprint+boost | `0x6daca4d` | `0xc33c5cd` | 30 B exact |
| `MobJump` `jumpDelay = 10` (`0xa`) | `0x6dae817` | `0xc33e397` | 24 B exact |
| Gravity `-0.01f` vs `-0.08f` | `0x6e0830b` | `0x517594b` | 13 B masked |
| `GlideMoveSystem` prologue | `0x9ec7ae0` | `0xc32e9d0` | 24 B exact |
| `GlideInputSystem` tick `>= 11` (`0xb`) | `0x9eabdd2` | `0xc310c72` | 22 B exact |
| Packed `{0.5625f, 1.0625f}` | `0xba98898` | `0x104528c8`, `0x104eab70` | 8 B exact |
| Packed `{0.99f, 0.98f}` | `0xbb433c0` | `0x107144f0` | 8 B exact |
| Packed `{-0.01f, -0.08f}` | `0xbb433a8` | `0x107144d8` | 8 B exact |

*(The masked probes for `VariableMaxAutoStepSystem`, `Glide fallDistance=1.0f`, `AirSpeedSystem`, and `DragSystem` had register/layout differences in Client and were not individually re-disassembled.)*

---

## Unlocated / Unverified Items

- **Levitation vertical velocity formula** (`0.05 * (amp + 1)` lerp): only the effect ID `0x18` (`24`) skip check in `0x348a479` and `"potion.levitation"` xref `0x220ccea` were verified.
- **Non-mob projectile gravity/drag** (`Arrow`, `Throwable`/snowball/egg/ender pearl, `ThrownPotion`): exact `normalTick` functions were not isolated in this pass.
- **Sneak (`0.3f`) and use-item (`0.2f`) input speed multipliers**: exact ECS input-scaling sites were not traced (only `SneakMovementSystem` edge-clamping `0x69bfdf0` was read).
- **Exact safe fall distance (`3.0f`) and landing block damage/bounce overrides**: `CheckFallDamageSystem` / `ValidateFallDamageSystem` / `Actor::checkFallDamage` and BSS globals for `hay_block`, `bed`, `slime`, `honey_block`, `web`, `powder_snow`, and `pointed_dripstone` were located, and `HoneyBlock` `0x46ef576` passes `fallDistance * 0.5f` to `0x328a260`, but the exact `3.0f` subtraction, `hay_block` `0.2f`, `bed` `0.5f` / `-0.66f` bounce, `slime` bounce negation, `cobweb`/`powder_snow` slow multipliers, and `stalagmite` `2.0f` multiplier were not disassembled.
- **Elytra durability loss rate** (damage-per-second tick interval) and **minimum stall descent speed**: not located in this pass.
- **Runtime verification**: all values above are static binary findings (`{code}`); no live BDS or Client process was executed.
