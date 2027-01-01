# Windows BDS `1.26.71.1` Combat Multi-Cause Causal Chains

Focused static PE64 causal-chain audit closing multi-cause interactions across i-frames, `minecraft:knockback_resistance`, the complete damage-mitigation pipeline, sprint reset / enchant stacking / vertical cap, shield blocking (incl. axe disable & attacker recoil), and post-knockback travel in Windows BDS `1.26.71.1`.

- Target binary (read-only): `bedrock_server.exe` (`244,324,208` bytes, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`, PE32+, `ImageBase=0x140000000`).
- All addresses below are **RVAs** relative to `0x140000000` unless written with `0x14...`.
- Evidence tag: all claims are static disassembly findings (`{code}`). No binary was executed or modified.
- Baselines superseded/refined: `bds-1-26-71-knockback-and-combat.md`, `bds-1-26-71-physics-combat-gaps.md`.

> **Important baseline correction**: RVA `0x2ac6840` (previously labeled `Player::_hurt`) is actually **`HealthAttributeDelegate::change`** (vtable `0xb95ff30`, paired with `HealthAttributeDelegate::calculateChange` at `0x2ac82f0` / `0xb95ff38`). The real **`Player::_hurt`** is **`0x1750d30`** (`vtable+0x448` in `Player` vtable `0xb8f70b0` -> `0xb8f74f8`, and `ServerPlayer` vtables `0xb8fde90` / `0xb8fe6c0` -> `0xb8fe2d8` / `0xb8feb08`).

---

## Executive Closure Matrix

| # | Causal Chain | Status | Key BDS `1.26.71.1` RVAs |
|---|---|---|---|
| 1 | i-frames (`hurtTime` / `invulnerableTime = 10`) & higher-damage replacement | **Closed** `{code}` | `0x28cd8a0`, `0x28ce300`, `0x2ac6840`, `0x2ac82f0` |
| 2 | `minecraft:knockback_resistance` full scope (H/V, sprint, Knockback enchant, recoil) | **Closed** `{code}` | `0x28cecc0`, `0x465c850`, `0x465caa0`, `0x28d95b0` |
| 3 | Full Damage -> Armor/Toughness/Breach -> EPF -> Resistance -> DamageSensor -> i-frame delta -> Absorption -> Totem -> 0-dmg KB gate | **Closed** `{code}` | `0x2ac82f0`, `0x28d4420`, `0x20f3960`, `0x28d43d0`, `0x20f3570`, `0x2ac6840`, `0x28cbd10`, `0x1750d30` |
| 4 | Sprint reset, Knockback enchant stacking & vertical cap (`0.4f`) | **Closed** `{code}` | `0x1752930`, `0x28d98c0`, `0x28cecc0`, `0x465cd40` |
| 5 | Shield blocking full chain (raise delay `5`t, angle, causes, recoil `0.6f`, axe disable **`100`t**, Piercing bypass, durability `floor(dmg)+1`) | **Closed** `{code}` | `0x17476f0`, `0x1747800`, `0x1747920`, `0x1750d30`, `0x28d95b0`, `0x17b9b90`, `0xb95a8f0`, `0x193f300`, `0x2a20c10` |
| 6 | Post-knockback travel (`SetActorMotionPacket`, `onGround`/air drag, water drag, `stuckInBlock` multipliers) | **Closed** `{code}` | `0x185ca00`, `0x29f8e40`, `0x6e43630`, `0x6e39f00`, `0xa074490`, `0x2f7e590`, `0x2f7e6c0`, `0xb1c8870` |

---

## 1. Invulnerability Frames (`hurtTime` / `invulnerableTime = 10`) & Higher-Damage Replacement `{code}`

### End-to-End Call Chain

```text
Caller (Player::attack 0x1752930 / Mob::doHurtTarget 0x28d98c0 / ImpactDamageSubcomponent 0x21b3000)
  -> target->vtable[+0x448]  (Player::_hurt 0x1750d30 OR Mob::hurt 0x2867470)
       -> Mob::_hurt (0x28cd8a0)
            -> DamageSensorComponent::recordDamage (0x212f5d0 -> 0x212f410)
            -> i-frame gate (0x28cdf9a..0x28ce095)
            -> item-block check (0x6b1e360 -> 0x6b1e620)
            -> AttributeInstance::addBuff on minecraft:health (0x2ac3720)
                 -> HealthAttributeDelegate::calculateChange (0x2ac82f0)
                 -> HealthAttributeDelegate::change (0x2ac6840)
                      -> target->vtable[+0x488] (hurtEffects 0x28ce300)
                           -> selectKnockbackParameters (0x465ced0)
                           -> target->vtable[+0x468] (Mob::knockback 0x28cecc0 / Player::knockback 0x185ca00)
```

### Exact Proof: Higher-Damage Hit During `hurtTime > 0` **DOES Re-Apply `Mob::knockback`**

1. **`Mob::_hurt` i-frame gate (`0x28cdf9a..0x28ce095`)**:
   - Guarded by `invulnerableTime > 0` (`[mob + 0x1c4] > 0`) and `source.cause != 0` and `source.cause != 0xd` (`13`).
   - Compares `incoming` (`xmm6`) against `lastHurt` (`[mob + 0x37c]`):
     - If `incoming <= lastHurt`: jumps to `0x28ce097` (rejects hit; returns `{2, 0, 0, 1}` when `r14b == 0`).
     - If `incoming > lastHurt`: computes `delta = incoming - lastHurt` (`xmm8 = lastHurt - incoming`, then `xmm6 = -xmm8`).
     - Requires `delta > 1e-5f` (`ucomiss xmm8, -9.99999975e-06f` at `0x28ce083`), **OR** `invulnerableTime == 10 && [mob + 0x391] != 0` (same-tick projectile flag written by `ImpactDamageSubcomponent::doOnHitEffect` at `0x21b4419`).
2. **Pre-health item-block check (`0x28ce032` -> `0x6b1e360`)**:
   - Shuffles the 5 equipment/hand slots `{0,1,2,3,4}` and checks item component `0xdf5fe20` via `0x6b1e620`.
   - Even if `0x6b1e360` returns `true` (blocking HP loss), `0x28ce03b..0x28ce072` **still** calls `vtable[+0x488]` (`hurtEffects`) with `delta` and `HurtParameters = {+0=1, +1=0, +2=1}`.
3. **`HealthAttributeDelegate::calculateChange` (`0x2ac84c1..0x2ac84ff`)**:
   - Repeats the `invulnerableTime > 0 && cause != 0 && cause != 0xd` check on post-mitigation `dmg` (negative float):
     - If `-lastHurt <= dmg` (`|dmg| <= lastHurt`): returns `0.0f`.
     - Else: returns `min(dmg + lastHurt, 0.0f)` (exact delta `-(|dmg| - lastHurt)`).
4. **`HealthAttributeDelegate::change` (`0x2ac7392..0x2ac73e6`)**:
   - Calls `target->vtable[+0x488]` (`hurtEffects` `0x28ce300`) with `remaining_hp_damage` (`[rbp+0x37c]`) and the caller's `HurtParameters` (default `0xb9604c8 = {+0=1, +1=0, +2=1}`).
5. **`hurtEffects` (`0x28ce35a..0x28ceb65`)**:
   - **Accumulates `lastHurt`** (`0x28ce35a..0x28ce377`): if `HurtParameters+2 != 0` and `invulnerableTime > 0`, sets `lastHurt = lastHurt + delta` (so `lastHurt` becomes the new higher `incoming` damage). If `HurtParameters+2 == 0`, writes `0.0f`.
   - **Resets both timers** (`0x28ce3b8..0x28ce3c9`): `invulnerableTime = 10` (`[mob + 0x1c4]`) and `hurtTime = 10` (`[[mob + 0x460]]`).
   - **Re-applies knockback** (`0x28ce6b7..0x28ceb65`): when `HurtParameters+0 == 1` (true for `Player::attack`, `Mob::doHurtTarget`, `ImpactDamageSubcomponent` with `knockback: true`, and `0xb9604c8`), calls `selectKnockbackParameters` (`0x28ceafc`) and dispatches **`target->vtable[+0x468]` (`Mob::knockback` `0x28cecc0`)** with `damage = delta`.
   - **Exception — `Mob::_hurt` return code `3` (`0x28cdce6..0x28cdd63`)**: calls `hurtEffects` with `HurtParameters = {+0=1, +1=0, +2=0}` (does knockback, resets timers, sets `lastHurt = 0.0f`, skips HP subtraction).
   - **Exception — `Mob::vtable+0x90` (`0x17a9c20`, checked at `0x28ce3d2..0x28ce3e4`)**: when true (checks actor flag byte `+6` bit `0x04` and component vector), skips knockback and jumps directly to `0x28ce615`.

**Bottom line**: A higher-damage hit during `hurtTime > 0` does **NOT** apply delta damage only — it resets `invulnerableTime` and `hurtTime` back to `10`, updates `lastHurt` to the higher total, subtracts `newDmg - lastDmg` from HP (after mitigation), **and re-invokes `Mob::knockback` with `damage = delta`** (which matters when `params.scale_with_damage == 1`).

*(Note on `0x2ac6c5e..0x2ac6cba` inside `HealthAttributeDelegate::change`: enforces the same `invulnerableTime == 10 && [target+0x391] != 0` same-tick projectile bypass with `-1e-5f` epsilon `0xb88f184`.)*

---

## 2. `minecraft:knockback_resistance` Full Scope (`0x28cecc0`, `0x465c850`, `0x465caa0`) `{code}`

Attribute global: `minecraft:knockback_resistance` BSS `0xe0328b0` (current value read at `AttributeInstance + 0x7c`).

### Exact Execution Order in `Mob::knockback` (`0x28cecc0`)

```text
1. Attacker slowdown (0x28ced1b..0x28ced49) — BEFORE target resistance check:
     if (source != nullptr && params.slow_down_attacker != 0) {
         source->motion.x *= 0.6f;   // 0xb88f124
         source->motion.z *= 0.6f;
     }

2. Eligibility gate (0x28ced4e..0x28ced58):
     if (!shouldReceiveKnockback(this)) return;  // 0x465c850: normal branch = (kb_res < 1.0f)

3. Legacy pre-Nether branch (0x28ced67..0x28cef35) — only if params.check_legacy == 1 && ECS 0xe0f57b82:
     Actor::push(this, {-xd * H * 0.5f, V / H, -zd * H * 0.5f}); return;

4. MultiplyReduced extra KB (mode == 1, 0x28cef3f..0x28cef68):
     if (params.extra_knockback_power > 0.0f) {
         float m = 1.0f + 0.1f * params.extra_knockback_power;
         H *= m;  V *= m;
     }

5. Damage scaling (0x28cef6c..0x28cef99):
     if (params.scale_with_damage == 1) {
         float m = max(sqrt(damage), 1.0f);
         H *= m;  V *= m;
     }

6. Knockback resistance scaling (0x28cef9d..0x28cefbc) — BOTH AXES:
     H = getScaledKnockbackForce(this, H);  // H * max(1.0f - kb_res, 0.0f)
     V = getScaledKnockbackForce(this, V);  // V * max(1.0f - kb_res, 0.0f)

7. Apply damped velocity, impulse, and clamps (0x28cefec..0x28cf0ec):
     float s = clamp(params.slowdown_scale, 0.0f, 1.0f);
     motion.x = clamp(motion.x * s + dirX * H, -128.0f, 128.0f);
     motion.y = min  (motion.y * s + V * 1.2f, params.vertical_velocity_cap);
     motion.z = clamp(motion.z * s + dirZ * H, -128.0f, 128.0f);
     // dirX = dirZ = -0.0f if sqrt(xd^2 + zd^2) < 0.0001f (vertical still applies!)

8. ReapplyDefault extra KB (mode == 0, 0x28cf1c1..0x28cf322):
     if (params.extra_knockback_power > 0.0f) {
         float ex = params.extra_knockback_power;
         Vec2 exDir = getExtraKnockbackDirection({xd, zd}, source, this); // 0x465cbc0
         KnockbackParameters exParams = {
             .power = { 0.4f * ex, 0.1f * ex }, // 0xb950cf0
             .vertical_velocity_cap = 0.4f,     // 0xb925a20
             .slowdown_scale = 0.5f,
             .scale_with_damage = false,
             .slow_down_attacker = (source == nullptr) || !hasEcs(source, 0xf95d258f),
             .check_legacy = true,
             .extra_knockback_power = 0.0f,
             .extra_approach = 0,
         };
         this->vtable[+0x468](source, 0.0f, exDir.x, exDir.y, exParams); // RECURSIVE!
     }
```

### Key Proofs

- **Horizontal AND vertical**: `getScaledKnockbackForce` (`0x465caa0`) is called **twice** — at `0x28cefa4` for **`H`** and at `0x28cefb8` for **`V`**. Unlike Java's horizontal-only `knockback_resistance`, BDS `1.26.71.1` scales **both horizontal and vertical** knockback by `max(1.0f - kb_res, 0.0f)`.
  - Caveat: the `V * 1.2f` multiplier and `vertical_velocity_cap` (`0.4f`) run **after** resistance scaling. For default `V = 0.4f`, `0.4f * (1 - r) * 1.2f` is still capped at `0.4f` whenever `r <= 1/6 ≈ 0.1667` (i.e., **1–1.6 pieces of Netherite do NOT reduce stationary vertical knockback below `0.4f`**, whereas 2+ pieces do!).
- **Sprint & Knockback enchant bonus**: **YES, scaled by resistance in BOTH modes**:
  - `MultiplyReduced` (`mode == 1`): multiplied into `(H, V)` at step 4 **before** `getScaledKnockbackForce` at step 6.
  - `ReapplyDefault` (`mode == 0`, default melee): recursive call at step 8 re-enters `Mob::knockback` (`vtable+0x468`), passing through `shouldReceiveKnockback` and `getScaledKnockbackForce` on `{0.4f * ex, 0.1f * ex}` as well.
  - At `kb_res >= 1.0f`: `shouldReceiveKnockback` returns `false` on step 2, canceling both base **and** extra knockback — **but step 1 (`source->motion.x/z *= 0.6f`) still executes!**
- **Shield attacker recoil (`0x28d95b0`)**: also invokes `attacker->vtable[+0x468]`, so the attacker's own `knockback_resistance` scales their shield recoil too.
- **Explosions (`Explosion::explode` `0xd9ceb0`)**: checks `kb_res >= 1.0f` and calls `getScaledKnockbackForce(target, impact)` on the full 3D push vector (horizontal + vertical).

---

## 3. Complete Damage Mitigation Pipeline & 0-Damage Knockback Gate `{code}`

All values inside `HealthAttributeDelegate::calculateChange` (`0x2ac82f0`) are **negative** floats representing HP delta (`dmg < 0` is damage).

### Exact Evaluation Order (`0x2ac82f0` -> `0x2ac6840` -> `0x28ce300`)

| Step | Stage | Function / RVA | Exact Formula / Gate |
|---:|---|---|---|
| 1 | Base / attack damage | `0x28cd310` (called by `Player::attack` `0x1752aa7` / `Mob::doHurtTarget` `0x28d9988`) | Base + `minecraft:attack_damage` (`0xe032a18`) + weapon/enchant (`0x20f3cc0`) + Strength `5` (`dmg = dmg * 1.3f + 1.0f` per level) + Weakness `0x12` (`dmg = dmg * 0.8f - 0.5f` per level, stop if `<= 0`). Crit `1.5f` applied in `Player::attack` at `0x175367c`. |
| 2 | Difficulty & Shield Block | `Player::_hurt` `0x1750d30` | Shield block runs at `0x1750db5..0x175184a` (see Section 5). Difficulty scaling at `0x175198a..0x1751a0d` (Peaceful `0`, Easy `>2 -> dmg*0.5+1`, Hard `dmg*1.5`). |
| 3 | **Armor + Toughness + Helmet + Breach** | `Mob::getDamageAfterArmorAbsorb` `0x28d4420` (called at `0x2ac8403`) | Guarded by `source->vtable[+0x38]()` (`0xa10200`, bypass bitmask **`0x8821f291`** = causes `{0,4,7,9,12,13,14,15,16,21,27,31}` plus `isFallOrStalagmite()`). Helmet (`slot 0`) + `vtable[+0x40]()` (`0xa10240`, mask `0x100a0000` = causes `{17,19,28}`): **`dmg *= 0.75f`**. Then `armor = vtable[+0x4d8]()` (`0x28d4900`), `toughness = 0x28d45a0()`, `def = armor + dmg / (2.0f + toughness * 0.25f)` (`dmg < 0`). `red = (def > 20.0f) ? 0.8f : max(def, armor * 0.2f) / 25.0f`. Calls `0x20f3960` (checks attacker enchant **`0x28` = Breach**, `vtable[+0x18]`). Finally **`dmg *= (1.0f - red)`**. |
| 4 | **Protection EPF** | `Mob::getDamageAfterMagicAbsorb` `0x28d43d0` (`vtable+0x530`, called at `0x2ac841c`) -> `0x20f3570` | Guarded by `source->vtable[+0x30]()` (`0xa101f0`, bypass only when `cause == 0x1f` / `31`). Loops armor slots, sums `enchant->vtable[+0x10](level, source)`, stops loop once **`epf >= 26` (`0x1a`)**, caps at **`20` (`0x14`)**: **`dmg *= 1.0f + min(epf, 20) * -0.04f`** (max 80% reduction). |
| 5 | **Resistance (`0xb` / `11`)** | `0x2ac8425..0x2ac847b` | Guarded by `source->vtable[+0x28]()` (`0xa101d0`, allowed mask `0xcffe` for `<17`, or `>=17`; bypasses causes **`{0, 12, 13, 16}`**). If `amp > 3` (Resistance V+): **`dmg = 0.0f`**. Else: **`dmg *= 1.0f + (amp + 1) * -0.2f`** (I=`0.8×`, II=`0.6×`, III=`0.4×`, IV=`0.2×`, V+=`0.0×`). |
| 6 | **`DamageSensorComponent` modifier** | `0x2ac84af..0x2ac84be` -> `0x28d46c0` -> `0x212eed0` | Unless bypassed by toggle `0xe0325f0`/`0xe0325d8`, computes `min(0, dmg - entry+0x48) * entry+0x44`, capped at `<= -1.0f`. |
| 7 | **i-frame `lastHurt` delta** | `0x2ac84c1..0x2ac84ff` | If `invulnerableTime > 0 && cause != 0 && cause != 0xd`: if `-lastHurt <= dmg` return `0.0f`; else `dmg = min(dmg + lastHurt, 0.0f)`. |
| 8 | **Low-health rounding** | `0x2ac8544..0x2ac858a` | If `dmg < -1.0f` and `health > -dmg` (unless toggle `0xe0325d0`/`0xe0325b8`), rounds toward zero/adjusts to integer float. |
| 9 | **`DamageSensor` post-delta modifier** | `HealthAttributeDelegate::change` `0x2ac6f3b..0x2ac6f75` | Calls `0x28d46c0` again on the delta damage (feature flag `0xe0325f0`/`0xe0325d8`). |
| 10 | **Absorption (`minecraft:absorption`)** | `HealthAttributeDelegate::change` `0x2ac6f7d..0x2ac7137` (`0xe032968`) | If `dmg > 0 && cause != 0xd`: `absorbed = max(0.0f, min(absAttr, dmg))`, removes `absorbed` from `minecraft:absorption` via `0x2ac3720`, sets `remaining = -(dmg - absorbed)`. |
| 11 | **Totem of Undying** | `0x2ac713f..0x2ac71bb` -> `0x28cbd10` | If `remainingHealth <= 0.0f` and cause not `0xc`/`0xd`: sets health to `1.0f`, applies Regeneration (`0x0a`, `900`t) & Absorption (`0x16`, `100`t). |
| 12 | **`hurtEffects` & `Mob::knockback`** | `0x2ac7392..0x2ac73e6` -> `0x28ce300` -> `vtable+0x468` | Updates `lastHurt`, resets `invulnerableTime = 10` & `hurtTime = 10`, invokes `Mob::knockback`. |
| 13 | **`Mob::hurtArmor`** | `0x2ac7673` -> `0x28d5250` | Damages worn armor slots by `int(unmitigatedDmg * 4.0f + unmitigatedDmg * 2.0f * ...)` (`vtable+0x4e0` `0x28d55d0`). |

*(Note: `MobEffect::onHurt` hooks iterate at `0x1793670` after `Mob::hurt` succeeds in `Player::attack` `0x1753009` and `Mob::doHurtTarget` `0x28d9b23`.)*

### Exact Proof: 0-Damage Knockback & `hurtTime` Gate

Three separate gates control whether post-mitigation `damage == 0.0f` still triggers `hurtTime = 10` and `Mob::knockback`:

1. **`Player::_hurt` (`0x1751a3e..0x1751a4e`)**:
   - Returns `{0, 0, 0, 1}` (skipping `Mob::_hurt` completely) **only when `dmg == 0.0f && HurtParameters+0 == 0`**.
   - `Player::attack` (`0x1752eaf`), `Mob::doHurtTarget` (`0x28d99ed`), and `ImpactDamageSubcomponent` (`knockback: true`) pass **`HurtParameters+0 = 1`**, so `0`-damage hits **enter** `Mob::_hurt`.
2. **`HealthAttributeDelegate::change` (`0x2ac7392..0x2ac73e6`)**:
   - After **Absorption** reduces `remaining_hp_damage` to **`0.0f`** (or **Resistance V** sets `dmg = 0.0f`), it **still invokes `hurtEffects` (`vtable+0x488`)** with `dmg = 0.0f`!
3. **`hurtEffects` (`0x28ce33a..0x28ce354`) -> `ActorDamageSource::vtable[+0x48]` (`0xa10260`)**:
   - `if (dmg <= 0.0f && source->vtable[+0x48]()) return;`
   - `0xa10260` returns `true` **ONLY for `cause == 5` (`Fall`) OR `cause == 0x1d` (`29`, `Stalagmite`)**!
   - Therefore, for **all other causes** — including **Absorption full-absorb**, **Resistance V (`0.0f`)**, and **0-damage `Snowball`/`Egg` (`ImpactDamageSubcomponent`)** — **`hurtTime = 10`, `invulnerableTime = 10`, and `Mob::knockback` STILL fire** (subject to `apply_knockback_to_blocking_targets` `+0x1d` for projectiles at `0x21b3e86..0x21b3eb3`, and `set_last_hurt_requires_damage` `+0x1b` at `0x21b3d05` which only gates updating `lastHurtByMob` `[target+0x358]`).

---

## 4. Sprint Reset, Knockback Enchant Stacking & Vertical Cap (`0.4f`) `{code}`

### Sprint Reset on Hit (BDS `1.26.71.1` vs Java)

- Exhaustive call scans of `0x146b11a80` (`setActorFlag`) across:
  - `Player::attack` (`0x1752930..0x17536b0`)
  - `Mob::hurtEffects` (`0x28ce300..0x28cec45`)
  - `Mob::knockback` (`0x28cecc0..0x28cf378`)
  - `Mob::doHurtTarget` (`0x28d98c0..0x28d9c00`)
  - `GameMode::attack` (`0x2b1e6d0..0x2b1e8f0`)
  - All `Player` methods (`0x1740000..0x1860000`)
  found **ZERO** calls clearing actor flag `3` (`SPRINTING`).
- Instead, the only attacker-velocity penalty on hit is inside `Mob::knockback` (`0x28ced1b..0x28ced49`):
  - If `source != nullptr && params.slow_down_attacker != 0`, multiplies **`source->motion.x *= 0.6f; source->motion.z *= 0.6f;`**.
  - This runs **before** target `shouldReceiveKnockback`, **and** also runs inside the recursive `ReapplyDefault` call (`0x28cf1de..0x28cf290`) when `!hasEcs(source, 0xf95d258f)` — meaning a sprint or Knockback-enchant attack can slow the attacker by **`0.6f`** on the recursive call even if `baseParams.slow_down_attacker == 0`!
- In `Player::attack` (`0x1752f35`), sprinting (`hasFlag(3)`) is read **before** `Mob::hurt` / `Mob::knockback`, adding `+1.0f` to `extra_knockback_power`.

### Knockback Enchant + Sprint Stacking Order

All three sites (`Player::attack` `0x1752ef3..0x1752f58`, `Mob::doHurtTarget` `0x28d9a26..0x28d9a8b`, `getExtraKnockbackPower` `0x465cd40..0x465cebf`):
```c
extra = (isNotEmpty && !isEnchantedBook) ? float(knockbackLevel) * 1.15f : 0.0f;
if (hasActorFlag(attacker, 3 /* SPRINTING */)) extra += 1.0f;
```
- **Default `ReapplyDefault` (`mode == 0`)**:
  1. Base pass applies `motion.x/z = clamp(motion.x/z * 0.5f + dir * 0.4f * (1-r), ±128)` and `motion.y = min(motion.y * 0.5f + 0.4f * (1-r) * 1.2f, 0.4f)`.
  2. Recursive pass applies `motion.x/z = clamp(motion.x/z * 0.5f + exDir * (0.4f * extra) * (1-r), ±128)` and `motion.y = min(motion.y * 0.5f + (0.1f * extra) * (1-r) * 1.2f, 0.4f)`.
  - Notice that base velocity gets **damped by `0.5f` a second time** before adding the recursive impulse!
  - Example (`r = 0`, stationary target, same direction):
    - Sprint only (`extra = 1.0f`): base `0.40` -> recursive `0.40 * 0.5 + 0.40 = 0.60` horiz; `vy = min(0.40 * 0.5 + 0.12, 0.40) = 0.32`.
    - KB II + Sprint (`extra = 3.30f`): base `0.40` -> recursive `0.40 * 0.5 + 1.32 = 1.52` horiz; `vy = min(0.40 * 0.5 + 0.396, 0.40) = 0.40`.
- **`MultiplyReduced` (`mode == 1`)**: `H` and `V` are multiplied by `1.0f + 0.1f * extra` **before** `getScaledKnockbackForce(this, ...)` and no recursive pass runs.

### Airborne `motion.y` Behavior (`0x28cf021..0x28cf0d7`)

`Mob::knockback` does **not** branch on `onGround`:
```c
new_vy = min(old_vy * clamp(slowdown_scale, 0.0f, 1.0f) + V * (1.0f - r) * 1.2f, vertical_velocity_cap);
```
- When target is **falling (`old_vy < 0`)**: negative `old_vy * 0.5f` partially cancels `V * 1.2f` (so a fast-falling target gets **less** upward pop!). For example, at `old_vy = -0.5f`, `V = 0.4f`, `r = 0`: `new_vy = min(-0.25 + 0.48, 0.4) = 0.23f`.
- When target is **rising (`old_vy > 0`)**: positive `old_vy * 0.5f` adds to `V * 1.2f`, then **`minss`** clamps **`new_vy` down to `vertical_velocity_cap` (`0.4f`)** — meaning hitting a target with `old_vy = +0.8f` (e.g., Wind Charge / Mace bounce) **clamps their upward velocity DOWN to `0.4f`**!

---

## 5. Shield Blocking Full Causal Chain `{code}`

`minecraft:shield` item BSS: `0xe00b888` (ctor in `ItemRegistry::registerItems` `0x22d8b23..0x22d8d2e`, **vtable `0xb95a8f0`**, durability **`336`** (`0x150` @ `0x22d8b76`), max use duration **`72,000`** ticks (`0x11940` @ `0x22d8b80`)).

### Complete Step-by-Step Chain (`Player::_hurt` `0x1750d30`)

1. **Raise delay (`Player::isBlocking`, `0x17476f0..0x17477b5`)**:
   - Checks actor flag `0x48` (`72`), active shield hand via `0x1747800` (`0` = mainhand, `1` = offhand, `2` = none), and item-use elapsed ticks (`0x16eeb50`) **`>= 5` (`0.25 s`)**.
2. **Blockable damage cause & facing cone (`Player::canBlockDamageSource`, `0x1747920..0x1747acd`, `vtable+0x168`)**:
   - Requires `Player::isBlocking() == true`.
   - `source.cause <= 0x17` and bit set in **`0x840c0c`** (`causes = {2, 3, 10, 11, 18, 23}`: EntityAttack, Projectile, BlockExplosion, EntityExplosion, etc.), OR `cause == 1 && customId == 0x236c`.
   - For `cause == 0xb` (`11`, EntityExplosion), uses `getEntity()` instead of `getDamagingEntity()`.
   - Computes 2D horizontal dot product `(attacker.xz - player.xz) · player.lookVec.xz` (`0x1786af0`); requires **`dot > 0.0f`** (attacker within the forward **180° hemisphere**).
3. **Attacker recoil (`Mob::blockedByShield`, `0x28d95b0`, `vtable+0x98`, called at `Player::_hurt` `0x1750f0b`)**:
   - If `source.cause == 2` (`EntityAttack`):
     - Calls **`attacker->vtable[+0x468]` (`knockback`)** with `source = attacker`, `damage = 0.0f`, `xd = victim.x - attacker.x`, `zd = victim.z - attacker.z`, and `KnockbackParameters` from **`0xb950d20`**:
       - **`power.x = 0.6f`** (`0x3f19999a`)
       - **`power.y = 0.6f`** (`0x3f19999a`)
       - **`vertical_velocity_cap = 0.4f`** (`0x3ecccccd`)
       - **`slowdown_scale = 0.5f`** (`0x3f000000`)
       - `scale_with_damage = 0`, `slow_down_attacker = 0`, `check_legacy = 0`, `extra = 0`, `extra_approach = 0`.
     - For a stationary attacker with `kb_res = 0`, recoil is `0.6f` horizontal and `min(0.6f * 1.2f, 0.4f) = 0.4f` vertical.
4. **Axe shield-disable (`100` ticks = `5.0 s`) (`Player::_hurt` `0x1750f12..0x175100c`)**:
   - Calls **`attacker->vtable[+0xa0]()` (`0x17b9b90`)**: reads attacker's main-hand item (`vtable+0x268`) and iterates its item tags (stride `0x38`, `[item+0x208]..[item+0x210]`) for **`minecraft:is_axe` (`0xdfd92d8`, FNV-1a `0xcb1d9dcfc8fa19cd`, registered @ `0x16eba90`)**.
   - If `source.cause == 2` (`EntityAttack`) **AND** attacker holds `minecraft:is_axe`:
     - Emits sound/event `5` (`0x1750f86`).
     - Calls **`Player::startItemCooldown(shield, true)`** (`0x1747ad0` -> `0x1762800`), which reads from **`ShieldItem` vtable `0xb95a8f0`**:
       - `getCooldownCategory()` (`+0x330` = **`0x2a20c10`**): returns BSS `0xe031818` initialized at `0x2a2b3ce` to **`"shield"` (`0xbc3b1da`)**.
       - `getCooldownTime()` (`+0x338` = **`0x193f300`**): **`mov eax, 0x64; ret` (`100` ticks = `5.0 s` at 20 TPS)**.
5. **Shield durability & animation (`0x175100d..0x17511ce`)**:
   - Sets actor flag **`0x4a` (`74`)**.
   - Damages shield durability by **`int(floorf(damage) + 1.0f)`** (`0x14b6c0650` = `MSVCP140!floorf`, `0x1751196..0x17511b4`); if broken, sets actor flag **`0x4b` (`75`)**.
   - *(Note: `0x175101e..0x1751191` skips durability loss when item component `0x68b75d48` indicates unbreakable/bypass.)*
6. **Piercing bypass & knockback cancellation (`0x17516cb..0x175184a`)**:
   - If `source.cause == 3` (`Projectile`) and the projectile has `ProjectileComponent` (`0x94488499`) with **`Piercing` (`+0x1e0`) `> 0`**: sets `r15b = 0` (**pierces shield** and proceeds into normal hurt + knockback!).
   - Otherwise (`r15b == 1`): **`Player::_hurt` returns `{0, 0, 0, 1}`**, completely skipping `Mob::_hurt`, `hurtEffects`, `hurtTime`, and base melee/explosion knockback!
   - **Projectile exception**: `ImpactDamageSubcomponent::doOnHitEffect` (`0x21b3e86..0x21b3eb3`) **still** applies supplementary projectile knockback (`Punch` / `ProjectileComponent+0x1b4 > 0`) when `apply_knockback_to_blocking_targets` (`+0x1d`) is `1` (true for vanilla `snowball`, `egg`, `wind_charge_projectile`, `breeze_wind_charge_projectile`, `thrown_trident`, `arrow`, `llama_spit`).

*(Additional note: `Player::attack` at `0x1753454..0x175349c` also invokes `Player::startItemCooldown(weapon, true)` (`0x1747ad0`) whenever the attacking item reports `vtable[+0x340]() == 1`.)*

---

## 6. Post-Knockback Travel Causal Chain `{code}`

Once `Mob::knockback` (`0x28cecc0`) writes `StateVector.delta` (`[actor+0x248] + 0x18..0x20`), observed knockback distance is shaped by four downstream stages:

1. **Client sync (`SetActorMotionPacket`)**:
   - In `ServerPlayer` vtables `0xb8fde90` / `0xb8fe6c0`, slot `+0x468` points to **`Player::knockback` (`0x185ca00..0x185ca34`)**, which calls `Mob::knockback` (`0x28cecc0`) and tail-jumps to **`0x29f8e40`** (constructs & sends `SetActorMotionPacket`, vtable `0xb9cd0a0`, carrying `motion` + `inputTick`).
   - Subsequent client movement ticks arrive via `PlayerAuthInputPacket` and are reconciled by `ReplayStatePolicy` (`0x26d7de0`).
2. **Ground vs airborne horizontal drag (`DragSystem`, `0x6e43630`)**:
   - **Airborne**: `vx *= 0.91f; vz *= 0.91f;` (`0xba8c6e0` / `0xb915328`).
   - **On ground**: `vx *= blockFriction * 0.91f; vz *= blockFriction * 0.91f;` (default `0.6f * 0.91f = 0.546000063f`; ice/packed/frosted `0.98f * 0.91f = 0.8918f`; blue ice `0.989f * 0.91f = 0.89999f`; slime/honey `0.8f * 0.91f = 0.728f`).
   - Axes with `|v| <= FLT_EPSILON` (`1.1920929e-07f`) snap to `0.0f`.
   - Because `Mob::knockback` sets `vy = 0.4f`, a grounded target immediately leaves the ground on tick 1 and experiences **airborne `0.91f` drag** until landing — drastically increasing knockback distance compared to a purely grounded slide (`0.546f`).
3. **Water / Depth Strider drag (`0x6e39f00`)**:
   - Horizontal drag lerps from `0.8f` (or `0.9f` sprinting) toward `0.546000063f` by `effDepthStrider / maxLv` (`0.5×` while airborne); **vertical drag is always `0.8f`**.
   - Note: `WaterTravelSystem` (`0x70fe5d0`) and flow push (`0x0b32e070`, `0.014f` water / `0.0035f` lava) also add/scale velocity each tick.
4. **`stuckInBlock` (`BlockMovementSlowdownMultiplierSystem::applySlowdownOnMove`, `0xa074490`)**:
   - Registered at `0x9170fcd` (vtable `0xbb48030`, `slot[5]` `0xa0887c0`).
   - When the stored `Vec3` multiplier is non-zero, **multiplies the move delta `(dx, dy, dz)` component-wise** by `(mx, my, mz)` and then **zeros BOTH the entity's velocity (`[r8+0x18..0x20] = 0`) AND the multiplier (`[rcx+0..8] = 0`)** so knockback impulse is killed after a single tick inside the block!
   - Verified per-block slowdown vectors in BDS `1.26.71.1`:
     - **`minecraft:web` (cobweb)**: **`(0.25f, 0.05f, 0.25f)`** (`0xb97784c`, writer `0x2f7e6c0` at `0x2f7e7ba`).
     - **`minecraft:powder_snow`**: **`(0.9f, 1.5f, 0.9f)`** (`0xb977840`, writer `0x2f7e590` at `0x2f7e68a`).
     - **`minecraft:sweet_berry_bush`**: **`(0.8f, 0.75f, 0.8f)`** (`0xbb7f120` `{0.8f, 0.75f}` + `0xb8a1f30` `0.8f`, kernel `0xb1c8870` at `0xb1c8a0c..0xb1c8a34`, taking component-wise `min` when stacked).
