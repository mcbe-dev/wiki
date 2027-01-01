# Windows BDS 1.26.71.1 knockback, projectiles, explosions, and combat mechanics

Static read-only PE64 verification on Windows Dedicated Server `1.26.71.1` (with read-only parity checks against Windows Client `1.26.71.1`). Neither binary was executed or modified.

- BDS binary: `bedrock_server.exe` (`244,324,208` bytes)
- BDS SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- BDS PE layout: PE32+ (`0x020b`), `ImageBase=0x140000000`, `.text` RVA `0x1000` (size `0x0b6bf800`), `.rdata` RVA `0x0b6c1000` (size `0x02877200`).
- Client binary (read-only cross-check): `Minecraft.Windows.exe` (`342,161,224` bytes)
- Client SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
- Client PE layout: PE32+, `ImageBase=0x140000000`, `.text` RVA `0x1000` (size `0x100f1600`), `.rdata` RVA `0x100f3000` (size `0x037f9a00`).
- Historical lead baseline (NOT used as `1.26.71.1` addresses): BDS `1.26.52.3` SHA-256 `19C88569AF2E4B7D984E999055A31CBCB0799DACF8BBBF7371EDA42F5772A443` (note: `Mob::knockback` vtable slot shifted from `0x440` in `1.26.52.3` to **`0x468`** in `1.26.71.1`).

Paired: `docs/server/knockback-and-combat.mdx`.

---

## Verification Status Summary

| # | Area | Status in `1.26.71.1` |
|---|---|---|
| 1 | `Mob::knockback`, `shouldReceiveKnockback`, `getScaledKnockbackForce`, `getExtraKnockbackDirection`, `getExtraKnockbackPower`, `selectKnockbackParameters`, default preset | **Verified** (BDS; helpers & preset also verified on Client) |
| 2 | `Knockback` enchant (`1.15f`/level) & sprint-attack bonus (`+1.0f`) in `Player::attack`, `Mob::doHurtTarget`, `getExtraKnockbackPower` | **Verified** (BDS) |
| 3 | `ImpactDamageSubcomponent` schema & `doOnHitEffect` (damage, Power, Impaling, Piercing, crit arrow, supplementary push) & `ShooterItemComponent::releaseUsing` (Punch `1.6f`/level) | **Verified** (BDS) |
| 4 | `Explosion::explode` distance ratio, exposure call, `impact`, damage formula, `knockback_scaling`, `getScaledKnockbackForce` | **Verified** (BDS; exposure raycast helper body uninspected) |
| 5 | `SetActorMotionPacket` vtable, Dual-mode `write()`, `Player::knockback` -> send path, generic broadcast | **Verified** (BDS & Client vtable/mode) |
| 6 | `Mob::_hurt` & `Player::_hurt` (`invulnerableTime=10`, `lastHurt` delta overwrite, same-tick projectile flag `+0x391`), `Player::attack` critical hit checks & `1.5f` multiplier | **Verified** (BDS) |
| 7 | `Snowball`/`Egg` defaults, `FishingHook` pull math, `WindCharge`/`WindBurst` preset & enchant, `ThrownTrident` melee/throw overrides, dedicated shield recoil, `attack_reach` raycast constants | **Unlocated / unverified** (see Section 7) |

---

## 1. Core Knockback & `KnockbackRules` (BDS `1.26.71.1`, Verified)

### Key Addresses & Locators

| Function (inferred name unless noted) | RVA range `[start..end)` | Size | Unwind RVA | Key locator |
|---|---:|---:|---|---|
| `Mob::knockback` | `0x28cecc0..0x28cf378` | 1,720 B | `0xc53cf60` | Calls `0x465c850` once (`0x28ced51`), `0x465caa0` twice (`0x28cefa4`, `0x28cefb8`); vtable slot `0x468` (e.g. `0xb7fb530 + 0x468`) |
| `Player::knockback` | `0x185ca00..0x185ca34` | 52 B | `0xbf48740` | Tail-calls `Mob::knockback` (`0x28cecc0`) then jumps to `0x29f8e40` (`SetActorMotionPacket` sender) |
| `shouldReceiveKnockback` | `0x465c850..0x465ca48` | 504 B | `0xca5f7ec` | Xref to `minecraft:knockback_resistance` global `0xe0328b0` (`0x465c91c`, `0x465c98a`) |
| `getScaledKnockbackForce` | `0x465caa0..0x465cbb3` | 275 B | `0xbf63810` | Xref to `0xe0328b0` (`0x465cb50`), computes `power * max(1.0f - resistance, 0.0f)` |
| `getExtraKnockbackDirection` | `0x465cbc0..0x465cd3d` | 381 B | `0xbf48b7c` | Checks attacker ECS `0xf95d258f`; position diff (`0.0001f` threshold) or sin-table yaw (`0xdf77e40`) |
| `getExtraKnockbackPower` | `0x465cd40..0x465cec6` | 390 B | `0xbf48748` | Enchant `0x0c` (`12`) * `1.15f` (`0xb8f6ff4`), skipping `minecraft:enchanted_book` (`0xe00b8c0`), + `1.0f` if flag `3` (sprint) |
| `selectKnockbackParameters` | `0x465ced0..0x465d707` | 2,103 B | `0xc58e924` | Packed imm `0x3ecccccd3ecccccd` at `0x465d442`; ECS `0x823739d8` (`ApplyKnockbackRulesComponent`) |
| Default preset initializer | `0x466da10..0x466da84` | — | — | Initializes global default preset `0xe089378` (`0x3ecccccd3ecccccd` at `0x466da3d`) |
| `Actor::push(Vec3)` | `0x6b14c20..0x6b14d00` | 224 B | `0xbf48748` | Called by legacy knockback (`0x28cef30`) and non-mob projectile push (`0x21b4016`) |
| `hurtEffects` | `0x28ce300..0x28cec45` | 2,373 B | `0xc53cecc` | Calls `selectKnockbackParameters` (`0x28ceafc`) and dispatches `vtable+0x468` (`0x28ceb65`) |

Global Attributes (identified via initialization strings):
- `minecraft:knockback_resistance`: BSS RVA `0xe0328b0` (VA `0x14e0328b0`), init in `0x2ae0d50` at `0x2ae1200` (string @ `0xbc34682`). Current value read at `AttributeInstance + 0x7c`.
- `minecraft:health`: BSS RVA `0xe032a68` (VA `0x14e032a68`), init in `0x2ae0d50` at `0x2ae10d6` (string @ `0xbc08b1e`).
- Item tag `minecraft:enchanted_book`: BSS RVA `0xe00b8c0`, init @ `0x242740f` (string @ `0xbc0426b`).
- Item tag `minecraft:mace`: BSS RVA `0xe008010`, init @ `0x2429373` (string @ `0xbc36a58`).

### `KnockbackParameters` Layout (28 bytes, passed at `[rbp+0x1c8]` / stack arg 5)

| Offset | Field | Observed usage in `0x28cecc0` |
|---|---|---|
| `0x00` | `power.x` (`float`) | Horizontal impulse |
| `0x04` | `power.y` (`float`) | Vertical impulse |
| `0x08` | `vertical_velocity_cap` (`float`) | Upper clamp on `new_vy` (`minss`) |
| `0x0C` | `slowdown_scale` (`float`) | Damping multiplier on existing `vx, vy, vz` (clamped to `[0.0f, 1.0f]`) |
| `0x10` | `scale_with_damage` (`bool`) | If `1`, scales `H` and `V` by `max(sqrt(damage), 1.0f)` |
| `0x11` | `slow_down_attacker` (`bool`) | If `1` and `source != nullptr`, multiplies attacker `vx, vz` by `0.6f` **before** target resistance check |
| `0x12` | `check_legacy_pre_nether_update_knockback` (`bool`) | Enables legacy pre-Nether branch (ECS `0xe0f57b82`) |
| `0x14` | `extra_knockback_power` (`float`) | Extra knockback (Knockback enchant + sprint) |
| `0x18` | `extra_knockback_approach` (`uint8`) | `0 = ReapplyDefault`, `1 = MultiplyReduced` |

### `Mob::knockback` (`0x28cecc0`) Normal-Path Pseudo-Code

All arithmetic is IEEE-754 `float32`. Verified RIP-relative constants: `0.6f` (`0xb88f124`), `0.1f` (`0xb8a9ee8`), `1.0f` (`0xb6c1090`), `0.0001f` (`0xb7f98d0`, exact `9.99999975e-05f`), `1.2f` (`0xb7f97f4`), `0.5f` (`0xb78ff70`), `0.4f` (`0xb8ab818`), `-128.0f` (`0xb950cd0`/`0xb950ce0`), `128.0f` (`0xb7ab100`).

```text
void Mob::knockback(Mob* this, Actor* source, float damage, float xd, float zd,
                    const KnockbackParameters& params) {
    // 1. Attacker slowdown runs BEFORE target knockback-eligibility check.
    if (source != nullptr && params.slow_down_attacker != 0) {
        source->motion.x *= 0.6f;
        source->motion.z *= 0.6f;
    }

    // 2. Normal branch: knockback_resistance < 1.0f (legacy branch compares RNG sample).
    if (!shouldReceiveKnockback(this)) return;

    // 3. Legacy pre-Nether branch (when params.check_legacy == 1 && legacy toggle on
    //    && entity has ECS component 0xe0f57b82):
    //    calls Actor::push(this, {-xd * H * 0.5f, V / H, -zd * H * 0.5f}); return;

    float H = params.power.x;
    float V = params.power.y;

    // 4. MultiplyReduced extra knockback (mode == 1)
    if (params.extra_knockback_approach == 1 && params.extra_knockback_power > 0.0f) {
        float m = 1.0f + 0.1f * params.extra_knockback_power;
        H *= m;
        V *= m;
    }

    // 5. Damage scaling
    if (params.scale_with_damage == 1) {
        float m = max(sqrt(damage), 1.0f);
        H *= m;
        V *= m;
    }

    // 6. Knockback resistance attenuation (normal branch)
    H = getScaledKnockbackForce(this, H); // H * max(1.0f - knockback_resistance, 0.0f)
    V = getScaledKnockbackForce(this, V);

    // 7. Direction normalization & zero-vector fallback (0x28cefdc..0x28cf065)
    float len = sqrt(xd * xd + zd * zd);
    float dirX, dirZ;
    if (len < 0.0001f) {         // ucomiss 0.0001f, len; seta cl (mask selects -0.0f)
        dirX = -0.0f;            // numerically 0.0f
        dirZ = -0.0f;
    } else {
        dirX = -xd / len;        // applied via subps(old * slowdown, (xd/len)*H)
        dirZ = -zd / len;
    }

    // 8. Existing velocity damping, impulse addition, and clamping
    float slowdown = clamp(params.slowdown_scale, 0.0f, 1.0f);
    motion.x = clamp(motion.x * slowdown + dirX * H, -128.0f, 128.0f);
    motion.y = min  (motion.y * slowdown + V * 1.2f, params.vertical_velocity_cap);
    motion.z = clamp(motion.z * slowdown + dirZ * H, -128.0f, 128.0f);

    // 9. Post-calculation health check (minecraft:health <= 0 -> 0x29f2920) & event 0x14 (20)

    // 10. ReapplyDefault extra knockback (mode == 0, 0x28cf1c1..0x28cf322)
    if (params.extra_knockback_approach == 0 && params.extra_knockback_power > 0.0f) {
        float ex = params.extra_knockback_power;
        Vec2 exDir = getExtraKnockbackDirection(Vec2{xd, zd}, source, this);
        KnockbackParameters exParams {
            .power = { 0.4f * ex, 0.1f * ex }, // 0xb950cf0 = {0.4f, 0.1f}
            .vertical_velocity_cap = 0.4f,     // 0xb925a20 = {0.4f, 0.5f}
            .slowdown_scale = 0.5f,
            .scale_with_damage = false,
            .slow_down_attacker = (source == nullptr) || !hasEcs(source, 0xf95d258f),
            .check_legacy_pre_nether_update_knockback = true,
            .extra_knockback_power = 0.0f,
            .extra_knockback_approach = 0,
        };
        this->vtable[0x468](source, 0.0f, exDir.x, exDir.y, exParams);
    }
}
```

Key observations:
- **Airborne behavior**: `Mob::knockback` itself does **not** branch on `onGround`; existing `motion.y` is damped by `slowdown_scale`, then `V * 1.2f` is added, then capped at `vertical_velocity_cap`.
- **Zero-vector fallback**: When `sqrt(xd^2 + zd^2) < 0.0001f`, horizontal impulse is zeroed (SSE mask sets `-0.0f`), while vertical knockback (`motion.y * slowdown + V * 1.2f`) still executes.
- **Default preset & fallback (`0x465ced0` / `0xe089378`)**: When `ApplyKnockbackRulesComponent` (`0x823739d8`) is absent, no preset matches, or `checkIfTargetIsImmersedInWater` (`+0x4c`) fails (`0x141784770`), `selectKnockbackParameters` returns: `H = 0.4f`, `V = 0.4f`, `vertical_velocity_cap = 0.4f`, `slowdown_scale = 0.5f`, `scale_with_damage = false`, `slow_down_attacker = false`, `check_legacy = false`, `extra = 0.0f`, `extra_approach = 0` (`ReapplyDefault`).
  - For a stationary target (`old = (0,0,0)`), `resistance = 0`, fallback gives `(±0.4f, min(0.4f * 1.2f, 0.4f) = 0.4f, 0)`.
- **Global preset initializer (`0x466da10`)** writes identical defaults into `0xe089378` (fields `+0x40..+0x56`, stride `0x58`).
- **`HitDirection` mode (`preset+0x55 == 1`, `0x465d154..0x465d702`)**: Uses a 65,536-entry `float32` sine table at BSS `0xdf77e40` with scale `10430.3779f` (`0xb7f97ec`) and cosine quarter-offset `16384.0f` (`0xb7f9804`), `cvttss2si` truncated and masked to 16 bits, angle scale `1.6f` (`0xb950b04`) / `-0.8f` (`0xb9d2914`), and zero-distance threshold `0.0001f` (`0xb7f98d0` / `0xb803dc0`). Preset mode `!= 1` (`RelativeHorizontal`) passes input `Vec2` and `(H, V)` through unchanged.
- **`getExtraKnockbackDirection` (`0x465cbc0`)**: If `source == nullptr`, returns input `(xd, zd)`. If `source` has ECS `0xf95d258f`, returns normalized `(source.x - target.x, source.z - target.z)` (or `(0, 0)` if `len < 0.0001f`). Otherwise uses `source` yaw (`[source+0x258]+4`) converted via `0.0174532924f` (`pi/180`) and sin table `0xdf77e40` to return `(sin(yaw), -cos(yaw))`.
- **Note on `hurtEffects` (`0x28ce300`)**: Before invoking `vtable+0x468`, computes `hurtDir = atan2(dz, dx) * 57.2957764f - victim.yaw` (`[rsi+0x3e8]`) and overwrites `params.extra_knockback_power` from `HurtParameters+0x14` (`[rdi+0x14]`).

### Knockback Enchantment & Sprint-Attack Bonus (Verified in 3 Callsites)

All three callsites use identical math:

| Callsite | RVA | Enchant `0x0c` (`Knockback`) | Sprint (actor flag `3`) |
|---|---|---|---|
| `Player::attack` | `0x1752ef3..0x1752f58` | `float(level) * 1.15f` (`0xb8f6ff4`, `0x3f933333`) | `+= 1.0f` (`0xb6c1090`) |
| `Mob::doHurtTarget` | `0x28d9a26..0x28d9a8b` | `float(level) * 1.15f` | `+= 1.0f` |
| `getExtraKnockbackPower` | `0x465cd40..0x465cebf` | `float(level) * 1.15f` | `+= 1.0f` (ECS `0xc67426f3` bit `3`) |

- Enchant `0x0c` is skipped if the main-hand item is empty or matches `minecraft:enchanted_book` (`0xe00b8c0`).
- With default `extra_knockback_approach == 0` (`ReapplyDefault`), the recursive call uses `H = 0.4f * extra`, `V = 0.1f * extra`, `cap = 0.4f`, `slowdown = 0.5f`:
  - Sprint only (`extra = 1.0f`): recursive `(H, V*1.2) = (0.4f, 0.12f)` on top of damped post-base velocity.
  - Knockback I only (`extra = 1.15f`): recursive `(H, V*1.2) = (0.46f, 0.138f)`.
  - Knockback II + sprint (`extra = 3.30f`): recursive `(H, V*1.2) = (1.32f, 0.396f)`.
- (Secondary non-melee example: `0x6bbc320` deals `rand(15)+7` damage and adds `getScaledKnockbackForce(target, 0.4f)` directly to `target->motion.y` — not via `Mob::knockback`.)

---

## 2. Projectiles & `ImpactDamageSubcomponent` (BDS `1.26.71.1`, Verified)

- `ImpactDamageSubcomponent` vtable: `0xb9e1860..0xb9e18b0` (`getName()` leaf `0x46c0100` -> `"impact_damage"` @ `0xbc2ecaa`; serializer/descriptor `0x21b2950`; **`doOnHitEffect` `0x21b3000..0x21b45e7`**, size `5,607` B).
- `ShooterItemComponent::releaseUsing` (`0x6fe5ee0`, around `0x6fe69ba..0x6fe6a37`):
  - Enchant `0x13` (`19`, Power): if `level > 0`, writes `ProjectileComponent+0x64 = level`.
  - Enchant `0x14` (`20`, Punch): if `level > 0`, writes `ProjectileComponent+0x1b4 = float(level) * 1.6f` (`0xb950b04`, `0x3fcccccd`). Zero enchant does **not** overwrite a pre-configured `K`.
  - Piercing (`[rbp+0x208] > 0`): sets `ProjectileComponent+0x1dd = 1`, `+0x1e0 = level`, `+0x1e4 = pierceCount`.
  - Enchant `0x15` (`21`, Flame) queried at `0x6fe6a32`.
- Verified `ImpactDamageSubcomponent` field offsets (from `0x21b2950`):
  - `+0x08..+0x0f`: `damage` (`FloatRange` min, max)
  - `+0x10`: `filter`, `+0x14`: `catchFire`, `+0x16`: `channeling`, `+0x17`: `knockback`
  - `+0x18`: `difficulty_randomization` (`0 = none`, `1 = additive`, `2 = multiplicative`)
  - `+0x19`: `ceil_pre_critical_damage`, `+0x1a`: `destroy_on_hit`, `+0x1b`: `set_last_hurt_requires_damage`
  - `+0x1c`: `destroy_on_hit_requires_damage`, `+0x1d`: `apply_knockback_to_blocking_targets`
  - `+0x20`: `max_critical_damage` (`int32`), `+0x24`: `min_critical_damage` (`int32`)
  - `+0x28`: `power_multiplier` (`float`), `+0x2c`: `scale_damage_with_difficulty`, `+0x30`: `death_message_override`
- `doOnHitEffect` (`0x21b3000`) damage formula:
  - `base = min + (max - min) * uniform(0, 1)`; `speed = length(proj.motion)`
  - Mode `0` (`none`): `base + speed * power_multiplier`
  - Mode `1` (`additive`): `base + difficulty * 0.11f + gaussian * 0.25f + speed * power_multiplier` (`0xb925b90`, `0xb7f98d4`)
  - Mode `2` (`multiplicative`): `base + speed * (power_multiplier + difficulty * 0.11f + gaussian * 0.25f)`
  - Power (`+0x64 > 0`): `damage *= 0.25f * level + 1.25f` (`0xb923610`)
  - Impaling (`+0x68 > 0` & aquatic check `0x1417849d0`): `damage += 2.5f * level` (`0xb7f97e4`)
  - Piercing (`+0x1e0 > 0` & `target->vtable+0x160()`): `damage *= float(level) / float(table[0x22]+0xa8)`; clears `+0x1e4 = 0`
  - `ceil_pre_critical_damage == 1`: `damage = ceil(damage)`
  - Critical projectile flag `0x0d` (`13`, via `0x146b11980`): `damage = clamp(damage + (0.5f * damage + 2.0f) * uniform(0, 1), min_critical_damage, max_critical_damage)` (`0xb78ff70`, `0xb790358`)
- Supplementary projectile knockback (`0x21b3e86..0x21b40b2`):
  - Gate: `hurtResult == 1`, `K = ProjectileComponent+0x1b4 > 0`, (`damageAccepted` or `apply_knockback_to_blocking_targets`), and `vx*vx + vz*vz > 0`.
  - If target has Mob flag (`[target+0x240] & 2`): calls `target->vtable[0x468]` (`Mob::knockback`) with `xd = -vx`, `zd = -vz`, `H = V = 0.4f * K`, `cap = 0.4f`, `slowdown = 0.5f`, `scale_with_damage = false`, `slow_down_attacker = false`, `check_legacy = false`, `extra = 0`, `extra_approach = 0`.
  - Else if target has ECS `0xe0f57b82`: calls `Actor::push(target, {vx * K * 0.6f / horizLen, 0.1f, vz * K * 0.6f / horizLen})` (`0xb88f124` = `0.6f`, imm `0x3dcccccd` = `0.1f`).
- Sets `[target + 0x391] = 1` at `0x21b4419` (same-tick projectile flag read by `Mob::_hurt` / `Player::_hurt`).

---

## 3. `Explosion::explode` Knockback & Falloff (BDS `1.26.71.1`, Verified)

- Function: `Explosion::explode` — RVA `0xd9ceb0..0xd9f76f` (`10,431` bytes, unwind `0xc0caea4`).
- `knockback_scaling` Cereal schema default: `1.0f` (`0x3f800000`, `0x214ef9a` in `0x214e080`, string @ `0xbc0f08f`).
- Per-entity falloff & push (`0xd9de10..0xd9defb`, `0xd9e607..0xd9e7ba`):

```text
dist = sqrt((target.x - exp.x)^2 + (target.aabb.minY - exp.y)^2 + (target.z - exp.z)^2);
if (target.entityType != 0x13f) { // 319
    dist = max(0.0f, dist - 0.5f * target.aabb.width); // [r14+0x18] * -0.5f
}
distRatio = dist / diameter; // xmm9
if (distRatio > 1.0f) skip;

exposure = getSeenPercent(region, explosion, target.aabb); // call 0x141ba78f0
impact   = (1.0f - distRatio) * exposure * explosion.knockback_scaling; // [rsi+0x80]

if (explosion.fixedDamageFlag == 0) { // [rsi+0x7c]
    damage = (((impact * impact + impact) * 0.5f) * 7.0f * diameter + 1.0f) * explosion.damageScale;
} else {
    damage = float(explosion.fixedDamage); // [rsi+0x78]
}
// Damage cause: 0x0a (BlockExplosion) or 0x0b (EntityExplosion) when source is Mob or type 0x41 (TNT)
// Passes (impact * 0.5f) into hurt path helper.

if (knockback_resistance >= 1.0f) {
    push = (0, 0, 0);
} else {
    scaled = getScaledKnockbackForce(target, impact); // impact * max(1.0f - kb_res, 0.0f)
    // dir = (targetPos - expPos) normalized; if len < 0.0001f -> (0, 0, 0)
    // Uses raw motion/pos Y for entityType 0x41 (TNT), else 0x141786270 for Y.
    push = dir * scaled;
}
```

- Verified constants: `-0.5f` (`0xb7f97fc`), `0.5f` (`0xb78ff70`), `1.0f` (`0xb6c1090`), `7.0f` (`0xb88f180`), `0.0001f` (`0xb7f98d0`).
- Zero push (`push == (0,0,0)`) skips the motion application block (`0xd9e7bd..0xd9e7da`).

---

## 4. `SetActorMotionPacket` & Send Paths (BDS `1.26.71.1`, Verified)

- Packet vtable: RVA `0xb9cd0a0` (`getName()` leaf `0x4458f10` -> `"SetActorMotionPacket"` @ `0xbbb6420`, length `0x14` = 20).
- `getMaxSize()` (`slot[3]`): `0xc3a7a0` (`10 MiB` = `0xa00000`).
- `write()` (`slot[5]` = `0x4458f30..0x4459051`): **Dual mode** — serialization mode `3/4/5` dispatches to Cereal (`0x44f6730`); otherwise BinaryStream writes:
  - `+0x30`: `"Actor Runtime ID"` (`uint64`)
  - `+0x38`: `X` (`float`)
  - `+0x3c`: `Y` (`float`)
  - `+0x40`: `Z` (`float`)
  - `+0x48`: `"Input tick"` (`uint64`)
- `_read()` (`slot[6]`): `0x4459500`.
- Send paths constructing vtable `0xb9cd0a0`:
  - `0x29f8e40` (called by `Player::knockback` `0x185ca00` and 9 other sites): calls `0x445bbc0` to populate motion fields from actor, resolves player network sender via `0x1784c10`, sends via `sender->vtable+0x28`.
  - `0x6b13810` (generic broadcast at `0x6b13b84`): populates via `0x445bbc0` and sends via `0x1784c10`.
  - Packet factory / clone / pool helpers: `0x12f8d80`, `0x29f9100`, `0x44f7ad0`, `0x44f7cf0`, `0x44f8190`, `0x44f8d10`.

---

## 5. Combat Mechanics: Invulnerability, `lastHurt`, Critical Hits (BDS `1.26.71.1`, Verified)

### Invulnerability Ticks & Higher-Damage Delta Overwrite

Verified in `Mob::_hurt` (`0x28cd8a0..0x28ce294`, size `2,548` B), `Mob::hurt` (`0x2867470..0x2867680`, `vtable+0x448`), `hurtEffects` (`0x28ce300`), and `Player::_hurt` (`0x2ac6840..0x2ac77d4`, size `3,988` B):

- `hurtEffects` (`0x28ce3b8..0x28ce3c9`):
  - Sets `invulnerableTime` (`[mob + 0x1c4]`) = **`10` (`0xa`, `0.5 s` at 20 TPS)**.
  - Sets `hurtTime` (`[mob + 0x460] -> [+0x0]`) = **`10` (`0xa`)**.
  - Updates `lastHurt` (`[mob + 0x37c]`): if `invulnerableTime > 0`, adds `dmg` to existing `lastHurt`; else stores `dmg` (stores `0.0f` when `[HurtParameters+2] == 0`).
- `Mob::_hurt` (`0x28cdf9a..0x28ce095`):
  - When `invulnerableTime > 0` (`[rdi+0x1c4] > 0`) and `source.cause != 0` and `source.cause != 0x0d` (`13`):
    - Rejects hit if `incoming_damage <= lastHurt` (`[rdi+0x37c]`).
    - Otherwise computes delta `diff = incoming_damage - lastHurt` (`xmm8 = lastHurt - incoming_damage`).
    - Applies delta only if `diff > 1e-5f` (`0xb950cc0` = `-9.99999975e-06f`), **OR** if `invulnerableTime == 10 && [target+0x391] != 0` (same-tick projectile flag set by `ImpactDamageSubcomponent::doOnHitEffect` at `0x21b4419`).
- `Player::_hurt` (`0x2ac6c5e..0x2ac6cba`) enforces the same `invulnerableTime == 10 && [player+0x391] != 0` check and dispatches through the same damage-response / blocking helper (`0x212f5d0` -> `0x212f410`).
- Shield / DamageSensor block check (`0x212f5d0` -> `0x212f410`): matches entries of stride `0x98` via `ActorFilterGroup` (`0x2934960`), skips sound `0x26c` (`620`), and returns block flag (`[rdi+0x94]`). `Mob::_hurt` handles return code `3` (`0x28cdce6`) as a blocked/special branch.

### Critical Hits & Mace Thresholds (`Player::attack`, `0x1752930`)

`Player::attack` (`0x1752930..0x17536b0`, size `3,456` B, called by `GameMode::attack` `0x2b1e6d0` and `0x7009360`) checks ALL of the following before applying a critical hit (`0x1752af2..0x1752c9e`):

1. `damage > 0.0f`
2. `canCrit` parameter (`[r13 + 5] == 1`)
3. `fallDistance > 0.0f` (`call 0x141797860`)
4. Does NOT have ECS component `0xc29078a0` (ground flag)
5. `!0x1417b9d40(attacker)` (climbable / liquid exclusion helper)
6. Does NOT have ECS component `0x78e89f39`
7. Does NOT have mob effect **`0x0f` (`15`, Blindness)** (`call 0x1417b41a0(attacker, 0xf)`)
8. `0x141781190(attacker) == nullptr` (vehicle / riding check)
9. Target has Mob flag (`[target + 0x240] & 2`)

When all pass (`0x175354e..0x1753687`):
- Emits critical particle/event (`0x239`, or item override via `vtable+0x1f0`) through `0x14161cde0`.
- Multiplies **`damage *= 1.5f`** (`0xb7f9858`, `0x3fc00000` at `0x175367c`).
- Triggers `vtable+0x6a0(player, target, 0x37)` (`0x37` = 55) on hit success (`0x175314e`).

Additional verified thresholds in `Player::attack`:
- **Mace (`0xe008010`) smash**: checks `fallDistance >= 1.5f` (`0xb7f9858`) in ECS `0xce6b34f6` (`0x1752e24`) to switch damage event to `0x22` (`34`).
- `damage >= 18.0f` (`0xb8bc850`): emits event `0x1e` (`30`, `0x1752e43`).
- `damage >= 100.0f` (`0xb7f22c0`) with `minecraft:mace`: emits event `0x70` (`112`, `0x1752e5b`).

---

## 6. Windows Client `1.26.71.1` Parity Cross-Check (Read-Only, Verified)

| Component | BDS `1.26.71.1` RVA | Client `1.26.71.1` RVA | Parity |
|---|---|---|---|
| `shouldReceiveKnockback` | `0x465c850` (504 B) | `0x7d55c80` (504 B) | Same size (adjacent to default preset dtor `0x7d55c70`) |
| `getScaledKnockbackForce` | `0x465caa0` (275 B) | `0x7d55ed0` (275 B) | **Identical**: `max(1.0f - [attr+0x7c], 0.0f)`, global `0x13a35498` |
| `selectKnockbackParameters` | `0x465ced0` (2,103 B) | `0x7d56300` | **Identical fallback** (`0x7d56872..0x7d568ae`): `H=0.4f, V=0.4f, cap=0.4f, slowdown=0.5f, flags=0` |
| Default preset global & init | `0xe089378` (init `0x466da10`) | `0x13aeb2b8` (init `0x7d648af`) | **Identical** values (`0.4f, 0.4f, 0.4f, 0, 0.5f, 0, 0, 0`) |
| `hurtEffects` -> `Mob::knockback` | `0x28ceafc` -> `vtable+0x468` | `0x37a5dac` -> `vtable+0x468` | **Identical** `hurtDir = atan2(dz,dx)*57.2957764f - yaw` (`+0x3e8`), `extra` from `[rdi+0x14]` |
| `SetActorMotionPacket` vtable | `0xb9cd0a0` | `0x103a21f0` | Same Dual mode (`3/4/5` Cereal vs BinaryStream), `"Actor Runtime ID"` |
| `SetActorMotionPacket::write()` / `_read()` | `0x4458f30` / `0x4459500` | `0x1f4a370` / `0x1f4a940` | Same field order & Dual dispatch |
| `SetActorMotionPacket::getName()` | `0x4458f10` | `0x1f4a350` | Same string `"SetActorMotionPacket"` (len `0x14`) |

---

## 7. Unlocated / Unverified in `1.26.71.1`

- **Standalone `Snowball` / `Egg` knockback defaults**: Factory entry `"snowball"` (`0x294ad8e`) and `ImpactDamageSubcomponent` were verified, but vanilla entity-JSON damage/knockback overrides for `snowball`/`egg` were not read in `1.26.71.1`.
- **`FishingHook` reel/pull-in velocity**: Factory entry `"fishing_hook"` (`0x294a8ba`) was located, but the hook retraction/pull impulse function body was not disassembled.
- **`WindCharge` / `WindBurst` impulse & enchant**: Strings `"wind_charge_projectile"` (`0x294ab62`), `"breeze_wind_charge_projectile"` (`0x294ab97`), and `"wind_burst"` particle/sound mapper `0x2150380` (ID `0xe1e`) were located, and `Explosion::explode` has a special check for entity type `0x13f` (`319`), but the Wind Charge explosion parameters (radius, vertical lift, knockback scaling) and Wind Burst enchantment `doPostAttack` callsite were not disassembled.
- **`ThrownTrident` melee/throw overrides**: Factory entry `"thrown_trident"` (`0x294ae0c`) and Impaling `2.5f * level` inside `ImpactDamageSubcomponent::doOnHitEffect` were verified; trident-specific melee/loyalty/throw overrides were not disassembled (Riptide is tracked separately in `bds-1-26-71-swimming-and-fluids.md`).
- **Dedicated shield recoil / disable-shield duration**: `DamageSensorComponent` block dispatcher (`0x212f5d0` -> `0x212f410`) and `apply_knockback_to_blocking_targets` (`+0x1d`) were verified, but no dedicated shield attacker-recoil velocity constant or axe-disable tick count was located.
- **`attack_reach` / hitbox expansion raycast constants**: Cereal schema bindings for `"attack_reach"` (`0x776fb81`, `0x87548b1`) were located, but the actor-pick raycast (e.g. `0.1f` AABB inflate, `3.0`/`5.0`/`6.0` reach limits) was not disassembled in `1.26.71.1`.
- **`Explosion` exposure raycast body**: `0x1ba78f0` (called at `0xd9deaa`) was not individually disassembled.
- **Exact C++ symbol names for ECS component hashes**: `0xe0f57b82`, `0xf95d258f`, `0x823739d8`, `0xc29078a0`, `0x78e89f39`, `0xce6b34f6`, `0x94488499`, `0x710a62c4`, `0xaf9a1d7d`, `0x4125a80c`, `0x98e40c0e`, `0x84225779`, `0xebb59495` are stripped in BDS; behavioral roles above are inferred from usage.
- **Client `Mob::knockback` body**: Confirmed via caller `hurtEffects` (`0x37a5dac` -> `vtable+0x468`) and identical helpers; the client `Mob::knockback` body itself was not individually dumped.
