# BDS `1.26.71.1` Physics, Combat, Fluid & Server-Auth Gap Closure

Follow-up static verification closing remaining gaps across:
- `bds-1-26-71-knockback-and-combat.md`
- `bds-1-26-71-movement-and-elytra.md`
- `bds-1-26-71-swimming-and-fluids.md`
- `bds-1-26-71-server-auth-movement.md`

Target sources (all read-only; nothing was executed or modified):
- Windows BDS `1.26.71.1` binary: `bedrock_server.exe` (`244,324,208` bytes, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`, `ImageBase=0x140000000`). All addresses below are **RVAs** unless prefixed `0x140...`.
- Shipped BDS `1.26.71.1` behavior-pack archives: `behavior_packs/vanilla*/__brarchive/entities.brarchive` (latest effective override pack cited for every entity file below).
- Evidence tags: static PE64 disassembly and vanilla shipped JSON findings are tagged `{code}`.

---

## Closure Status Summary

| Category | Target | Status |
|---|---|---|
| Combat / KB | `Snowball` / `Egg` damage, knockback & physics | **Closed** (vanilla JSON + `ProjectileComponent` schema defaults) `{code}` |
| Combat / KB | `WindCharge` / `BreezeWindCharge` explode & `wind_burst_on_hit` | **Closed** (vanilla JSON + `WindBurstOnHitSubcomponent` vtable/loop); `WindBurst` enchant `doPostAttack` **unlocated** `{code}` |
| Combat / KB | `ThrownTrident` throw/impact overrides | **Closed** (vanilla JSON); melee/loyalty C++ overrides **unlocated** `{code}` |
| Combat / KB | `FishingHook` JSON, tick drag (`0.92f`/`0.5f`) & `pullInEntity` formula | **Closed** (`0x28b0e40..0x28b106e`: double-`sqrt` lift, direct motion set + `SetActorMotionPacket`) `{code}` |
| Combat / KB | Shield raise activation delay (`5` ticks) | **Partial** (`Player::isBlocking` `>= 5` ticks closed; attacker recoil & axe-disable ticks **unlocated**) `{code}` |
| Combat / KB | `attack_reach` binding xrefs | **Partial** (3 xrefs located; actor-pick raycast `0.1f` inflate **unlocated**) `{code}` |
| Combat / KB | `Explosion::getSeenPercent` (`0x1ba78f0`) | **Closed** (exact 3D grid sampling + `region->clip`) `{code}` |
| Movement / Fall | `LevitateSystem` (`0x6e56390`) lerp formula | **Closed** (`vy = vy * 0.8f + (amp + 1) * 0.01f`) `{code}` |
| Movement / Fall | `ProjectileComponent` defaults + Arrow/Throwable/Potion JSON | **Closed** (`gravity=0.05f`, `inertia=0.99f`, `liquid_inertia=0.6f`, `power=1.3f` + per-entity JSON) `{code}` |
| Movement / Fall | Sneak (`0.3f` + `0.15f * SwiftSneak`) & Item-use (`0.35f`) | **Closed** (note Bedrock item-use default is **`0.35f`**, not Java `0.2f`) `{code}` |
| Movement / Fall | Safe fall distance (`3.0f`) & `onFallOn` landing blocks | **Closed** (`calculateFallDamage` `-3.0f`; `hay_block` `0.2f`, `honey_block` `0.5f`, `bed` `0.5f`, `slime` `0`, `pointed_dripstone` `+2.0f`/`2.0f`, block `0x77` `0`) `{code}` |
| Movement / Fall | Elytra `20`-tick flight timer (`ElytraFlightTimeTicksComponent`) | **Partial** (`(tick - start) % 20 == 0` game-event site closed; chest durability decrement & stall descent min **unlocated**) `{code}` |
| Swim / Fluids | Swim AABB `0.6x0.6` & eye height `0.4` | **Partial** (confirmed absent from ALL `vanilla*` `player.json` versions; runtime write **unlocated**) `{code}` |
| Swim / Fluids | Lava drag `0.5f`, base accel `0.02f`, water `fallDistance=0` | **Unlocated** (not isolated in this pass) |
| Swim / Fluids | Aqua Affinity (`8`) `5x` underwater mining speed | **Unlocated** (absent from `0x28d0610`, `0x20f0fa0`, `0x20f3150`, and `0x20f4080` `id=8` scans) |
| Swim / Fluids | `BreathableComponent` defaults (`player.json`) | **Partial** (`total_supply: 15`, `suffocate_time: -1`, `inhale_time: 3.75`, `generates_bubbles: false` closed; C++ ctor defaults **unlocated**) `{code}` |
| Swim / Fluids | Liquid dynamic tick delays (`5` / `30` / `10`) & drop-off | **Closed** (Overworld lava `30`, Nether lava `10`, water `5`; lava drop-off `2 - isUltraWarm`) `{code}` |
| Server-Auth | `ReplayStatePolicy +0x20..+0x33` copy mapping & defaults | **Closed** (`PlayerMovementSettingsComponent +0x04..+0x17` -> `ReplayStatePolicy +0x20..+0x33`) `{code}` |
| Server-Auth | `enable_server_auth_block_breaking` (`0x21`) resolved default | **Closed** (`true` / `1` in `0xa6faa6` -> `0xa775a7`) `{code}` |
| Server-Auth | Downstream consumers of `+0x248`/`+0x268`/`+0x270`/`+0x279`/`+0x27a`/`+0x284`/`+0x288..+0x28c` | **Unlocated** (not traced in this pass) |

---

## 1. Combat, Projectiles & Knockback Gaps

### 1.1 `ProjectileComponent` C++ Schema Defaults (`0x21aab20..0x21ab22e`) `{code}`

| Field | Struct offset | Default literal | `.rdata` RVA | IEEE-754 hex |
|---|---|---|---|---|
| `power` | `+0x0c` | **`1.3f`** (`1.29999995f`) | `0xb925ae0` | `0x3fa66666` |
| `gravity` | `+0x14` | **`0.05f`** (`0.0500000007f`) | `0xb7fb470` | `0x3d4ccccd` |
| `angle_offset` | `+0x18` | `0.0f` | — | `0x00000000` |
| `uncertainty_base` | `+0x20` | `0.0f` | — | `0x00000000` |
| `uncertainty_multiplier` | `+0x24` | `0.0f` | — | `0x00000000` |
| `splash_range` | `+0x30` | **`4.0f`** | `0xb7eebb0` | `0x40800000` |
| `inertia` | `+0x38` | **`0.99f`** (`0.99000001f`) | `0xb925ae4` | `0x3f7d70a4` |
| `liquid_inertia` | `+0x3c` | **`0.6f`** (`0.600000024f`) | `0xb88f124` | `0x3f19999a` |
| `reflect_immunity` | `+0x214` | `0.0f` | — | `0x00000000` |

Other verified string keys & defaults in the same parser: `catch_fire=false` (`+0x34`), `spread_fire=true` (`+0x35`), `potion_effect=-1` (`+0x2c`), `homing=false` (`+0x1ee`), `hit_water=false` (`+0x1f0`), `multiple_targets=false` (`+0x1f1`), `should_bounce="no"` (`+0x1ef=0`; also accepts `"if_invulnerable"` -> `1` and `"if_no_damage_dealt"`).

### 1.2 Shipped Vanilla Projectile JSON Parameters (`entities.brarchive`) `{code}`

All values read from the **latest effective** override pack in BDS `1.26.71.1`. Omitted `inertia` / `liquid_inertia` inherit `0.99f` / `0.6f` from `0x21ab1d8..0x21ab22e` above.

| Entity | Latest pack path | `gravity` | `power` | `inertia` / `liquid_inertia` | `impact_damage` & special knockback / physics |
|---|---|---:|---:|---|---|
| `snowball` | `vanilla_1.26.70/entities/snowball.json` | `0.03` | `1.5` | *(default `0.99` / `0.6`)* | `damage: {min:3, max:3}`, `filter: "blaze"`, `knockback: true`, `apply_knockback_to_blocking_targets: true`, `offset: [0,-0.1,0]`, `anchor: "eye_height"`, `death_message_override: "death.attack.thrown"`. |
| `egg` | `vanilla_1.26.70/entities/egg.json` | `0.03` | `1.5` | *(default `0.99` / `0.6`)* | `damage: {min:0, max:0}`, `knockback: true`, `apply_knockback_to_blocking_targets: true`, `destroy_on_hit: true`. **`minecraft:apply_knockback_rules`**: `vertical_power: 0.1`, `vertical_velocity_cap: 0.1`. |
| `wind_charge_projectile` | `vanilla_1.26.50/entities/wind_charge_projectile.json` | `0.0` | `1.5` | `1.0` / `1.0` | `damage: {min:1, max:1}`, `max_critical_damage: 1`, `knockback: true`, `apply_knockback_to_blocking_targets: true`, `wind_burst_on_hit: {}`, `reflect_immunity: 0.5`, `reflect_on_hurt: true`, `uncertainty_base: 1.0`. **`minecraft:explode`**: `power: 1.2`, **`knockback_scaling: 1.22`**, `damage_scaling: 0`, **`negates_fall_damage: true`**, `breaks_blocks: false`, `toggles_blocks: true`, `allow_underwater: true`, `particle_effect: "wind_burst"`. |
| `breeze_wind_charge_projectile` | `vanilla_1.26.70/entities/breeze_wind_charge_projectile.json` | `0.0` | `0.7` | `1.0` / `1.0` | `damage: {min:1, max:1}`, `knockback: true`, `apply_knockback_to_blocking_targets: true`, `wind_burst_on_hit: {}`, `reflect_on_hurt: true`, `uncertainty_base: 5.0`, `uncertainty_multiplier: 4.0`. **`minecraft:explode`**: `power: 3.0`, **`knockback_scaling: 0.6`**, `damage_scaling: 0`, **`negates_fall_damage: false`**, `breaks_blocks: false`, `toggles_blocks: true`, `allow_underwater: true`, `particle_effect: "breeze_wind_burst"`. |
| `thrown_trident` | `vanilla_1.26.70/entities/thrown_trident.json` | `0.1` | `4` | *(default `0.99`)* / **`0.99`** | `damage: {min:8, max:8}`, `knockback: true`, `apply_knockback_to_blocking_targets: true`, `destroy_on_hit: false`, `multiple_targets: false`, `should_bounce: "if_no_damage_dealt"`, `stop_on_hurt: true`, `uncertainty_base: 1`, `offset: [0,-0.1,0]`, `anchor: "eye_height"`. |
| `fishing_hook` | `vanilla_1.26.50/entities/fishing_hook.json` | *(default `0.05`)* | *(default `1.3`)* | *(default `0.99` / `0.6`)* | Collision box `0.15x0.15`; `on_hit: {stick_in_ground: {}}`; `isolated_physics: false`. |
| `arrow` (base) | `vanilla_1.26.70/entities/arrow.json` | `0.05` | `1.1` | *(default `0.99` / `0.6`)* | `damage: {min:0, max:0}`, `power_multiplier: 2.0`, `ceil_pre_critical_damage: true`, `knockback: true`, `apply_knockback_to_blocking_targets: true`, `destroy_on_hit: true`, `should_bounce: "if_no_damage_dealt"`, `uncertainty_base: 16`, `uncertainty_multiplier: 4`, `offset: [0,-0.1,0]`. Component groups override `power`: `player_arrow=3.0` (`uncertainty_base=1, mult=0`), `player_crossbow_arrow=3.15` (`uncertainty_base=1, mult=0`), `mob_arrow=1.6` (`difficulty_randomization: "multiplicative"`), `mob_crossbow_arrow=1.6`. |
| `splash_potion` | `vanilla_1.26.70/entities/splash_potion.json` | `0.05` | `0.5` | *(default `0.99` / `0.6`)* | `angle_offset: -20.0`, `on_hit: {douse_fire, remove_on_hit, thrown_potion_effect}`. |
| `lingering_potion` | `vanilla_1.26.70/entities/lingering_potion.json` | `0.05` | `0.5` | *(default `0.99` / `0.6`)* | `angle_offset: -20.0`, `on_hit: {douse_fire, remove_on_hit, spawn_aoe_cloud: {duration:30, radius:3.0, radius_on_use:-0.5, reapplication_delay:40}}`. |
| `xp_bottle` | `vanilla_1.26.70/entities/xp_bottle.json` | `0.05` | `0.5` | *(default `0.99` / `0.6`)* | `angle_offset: -20.0`, `on_hit: {grant_xp: {minXP:3, maxXP:11}, remove_on_hit}`. |
| `ender_pearl` | `vanilla_1.26.50/entities/ender_pearl.json` | `0.025` | `1.5` | `1` / `1` | `angle_offset: 0.0`, `on_hit: {spawn_chance: {first_spawn_chance:0.05, first_spawn_count:1, spawn_definition:"minecraft:endermite"}, remove_on_hit, teleport_owner}`. |
| `llama_spit` | `vanilla_1.26.70/entities/llama_spit.json` | `0.06` | `1.5` | `1` / *(default `0.6`)* | `damage: {min:1, max:1}`, `knockback: false`, `apply_knockback_to_blocking_targets: true`, `reflect_on_hurt: true`, `uncertainty_base: 10`, `uncertainty_multiplier: 4`. |
| `fireworks_rocket` | `vanilla_1.26.50/entities/fireworks_rocket.json` | — | — | — | Collision box `0.25x0.25`, no `minecraft:projectile` component. |

### 1.3 `WindBurstOnHitSubcomponent` & `ExplodeComponent` `{code}`

- `WindBurstOnHitSubcomponent` (`getName()` leaf `0x46c1b80` -> `"wind_burst_on_hit"` @ `0xbbb27c6`; serializer vtable `0xb9e1ea0`; runtime vtable `0xb9e1ed0`):
  - `slot[2]` (`0x21bbb10..0x21bbc70`): serializes `size` (`float` @ `+0xc`), `snap_to_block` (`bool` @ `+0x10`), and `shape` (`byte` @ `+0x8`: `1` = `"sphere"`, else `"cube"`).
  - `slot[3]` (`0x21bbd30..0x21bc47b`): `doOnHitEffect` — iterates blocks inside the sphere/cube centered at hit position (snapping to block center `+0.5f` when `snap_to_block == 1`) matching air/toggleable blocks (`0xe017fb8` / `0xe016d40`) and dispatches block toggle/interaction (`vtable` call at `0x21bc284` with `r9d = 3`).
- `ExplodeComponent::negates_fall_damage` schema binding: `0x214f124` (string @ `0xbc2ed30`, field offset `+0x28` in serializer descriptor).
- Particle effect mapper (`0x2150380..0x215044f`): `"explosion"` -> `0x7e9`, `"wind_burst"` -> `0xe1e`, `"breeze_wind_burst"` -> `0xe1a`.
- `WindBurst` identifier string `"WindBurst"` @ `0xbba501d` (referenced at `0x86634af`); no `"wind_burst"` entry exists inside the enchantment registry function `0x20f8af0`.

### 1.4 `Explosion::getSeenPercent` (`0x1ba78f0..0x1ba7c76`) `{code}`

Unwind `0xc31e880`, called from `Explosion::explode` at `0xd9deaa`.

```text
float Explosion::getSeenPercent(BlockSource& region, const Vec3& expPos, const AABB& targetBox) {
    // 1. Inside-AABB fast path (0x1ba7964..0x1ba79b4)
    if (expPos.x >= box.min.x && expPos.x <= box.max.x &&
        expPos.y >= box.min.y && expPos.y <= box.max.y &&
        expPos.z >= box.min.z && expPos.z <= box.max.z) {
        return 1.0f;
    }

    // 2. Grid step sizes (0x1ba79be..0x1ba7a00)
    float stepX = 1.0f / ((box.max.x - box.min.x) * 2.0f + 1.0f);
    float stepY = 1.0f / ((box.max.y - box.min.y) * 2.0f + 1.0f);
    float stepZ = 1.0f / ((box.max.z - box.min.z) * 2.0f + 1.0f);
    if (stepX < 0.0f || stepY < 0.0f || stepZ < 0.0f) return 0.0f;

    // 3. Centering offsets (0x1ba7a01..0x1ba7ab5)
    float xOffset = (1.0f - floor(1.0f / stepX) * stepX) * 0.5f;
    float zOffset = (1.0f - floor(1.0f / stepZ) * stepZ) * 0.5f;

    // 4. 3D sample loop (0x1ba7ad0..0x1ba7bf2)
    int visible = 0, total = 0;
    for (float tz = 0.0f; tz <= 1.0f; tz += stepZ) {
        for (float ty = 0.0f; ty <= 1.0f; ty += stepY) {
            for (float tx = 0.0f; tx <= 1.0f; tx += stepX) {
                Vec3 sample = {
                    lerp(box.min.x, box.max.x, tx) + xOffset,
                    lerp(box.min.y, box.max.y, ty),
                    lerp(box.min.z, box.max.z, tz) + zOffset,
                };
                // region.vtable[+0x1a0] clip: maxDist=200 (0xc8), solidOnly=1 ([rsp+0x28]=1),
                // ignoreLiquid=0 ([rsp+0x20]=0), shape=0xdfe4710
                HitResult hit = region.clip(sample, expPos, /*maxDist=*/200, /*solidOnly=*/true, ...);
                if ((hit.type & ~1) == 2) ++visible;  // Miss / non-blocking hit type (2 or 3)
                ++total;
            }
        }
    }
    return float(visible) / float(total);
}
```

### 1.5 `FishingHook` Tick, `pullInEntity` (`0x28b0e40`) & `minecraft:shield` Raise Delay `{code}`

- **`FishingHookFlagComponent`**: hash `0xdeb3f423` (registered @ `0x28eeb94`, string `"FishingHookFlagComponent]"` @ `0xbc7da32`). Tick loop at `0x3066af2..0x3066b6d` dispatches `0x28b2e90`. At entry (`0x28b2ef0..0x28b3028`), selects damping factor **`0.5f`** (`0xb78ff70`) when grounded (`0xc29078a0`) or component `0xd5ee0bd8` is present, else **`0.92f`** (`0xb950b64`).
- **`FishingHook::pullInEntity` (`0x28b0e40..0x28b106e`)**: exact instruction-verified formula:
  ```c
  Vec3 ownerPos = getPos(owner);                     // 0x1786430
  float dx = (ownerPos.x - target.x) * 0.1f;         // 0xb8a9ee8 = 0.1f
  float dy = ((ownerPos.y + 1.0f) - target.y) * 0.1f;// 0xb6c1090 = 1.0f
  float dz = (ownerPos.z - target.z) * 0.1f;
  if (isRiding(target)) stopRiding(target);          // 0x1781190 -> 0x178f040
  float scaledLen = sqrtf(dx*dx + dy*dy + dz*dz);    // 0x28b0ff6 sqrtss
  float lift = sqrtf(scaledLen) * 0.08f;             // 0x28b0ffa sqrtss (double sqrt!), 0xb8b95d0 = 0.08f
  target.motion.x = dx;                              // direct store (NOT +=)
  target.motion.y = dy + lift;
  target.motion.z = dz;
  // If owner != nullptr && !flag(vtable+0x9e8): sends SetActorMotionPacket via 0x29f8e40
  ```
- **Shield (`minecraft:shield`)**: item BSS global `0xe00b888` (initialized @ `0x242a210`, string @ `0xbc3b1d0`).
  - `Player::isBlocking` (`0x17476f0..0x17477b5`, virtual method in `.rdata` vtables `0xb8f7210`, `0xb8fdff0`, `0xb8fe820`): checks actor flag `0x48` (`72`, `0x146b11980`), verifies `minecraft:shield` in the active hand (`0x1415bf9a0`), calls `0x16eeb50` (item-use ticks elapsed), and enforces **`cmp eax, 5; setge al`** (**`5`-tick / `0.25 s` raise activation delay**).
  - `0x174352b..0x1743582` records the shield's active `itemUseDuration` (`vtable+0x28`) into `[rdi+8]`.
  - No `cmp ..., 0x64` / `mov ..., 0x64` (`100`-tick axe disable constant) was found inside `Player::attack` (`0x1752930..0x17536b0`), `Mob::_hurt` (`0x28cd8a0..0x28ce294`), `Player::_hurt` (`0x2ac6840..0x2ac77d4`), or shield helpers `0x20ecae0`/`0x20ed730`.
- **`attack_reach` string xrefs**: `0xbc0b6fd` (`"attack_reach"`) has 3 `.text` xrefs: `0x2933c11`, `0x776fb81`, `0x87548b1`.
- *(Disambiguation: packed `{0.6f, 0.6f}` @ `0xb950d20` used at `0x28d96a1` is a `KnockbackParameters` pair `{H=0.6f, V=0.6f}` passed to `Mob::knockback` `vtable+0x468`, not a swim bounding box.)*

---

## 2. Movement, Fall Damage & Elytra Gaps

### 2.1 `LevitateSystem` (`0x6e56390..0x6e56481`) `{code}`

- Registered as `"LevitateSystem"` (`0xbbfd094`, registration `0x6e0b580`, vtable `0xba8daf0`, `slot[5]` `0x6e56b50`, dispatcher `0x6e562a0`, per-entity kernel **`0x6e56390`**).
- Effect pointer BSS `0xdffe748` (Levitation ID **`0x18` / `24`**, registered @ `0x220cd04`, `"potion.levitation"` @ `0xbbf0f6a`).
- Verified instructions (`0x6e563df..0x6e56408`):
  ```c
  float vy = delta.y * 0.8f;                        // 0xb8a1f30 = 0.800000012f (0x3f4ccccd)
  vy += float(amplifier + 1) * 0.01f;               // 0xb8ab824 = 0.00999999978f (0x3c23d70a)
  delta.y = vy;
  ```
- **Exact algebraic equivalence**: `vy * 0.8f + (amp + 1) * 0.01f === vy + (0.05f * (amp + 1) - vy) * 0.2f` (since `1.0 - 0.2 = 0.8` and `0.05 * 0.2 = 0.01`).

### 2.2 Sneak & Item-Use Movement Multipliers `{code}`

- **`SneakingSystem`** (`0xbbfcf44`, reg `0x91759ea`, vtable `0xba64890`, `slot[5]` `0x69c77d0`, kernel **`0x69c6e90..0x69c6f3a`**):
  ```c
  float mult = 0.3f;                                // 0xb7f9854 = 0.300000012f
  if (hasSwiftSneak && ((flags[0] & 2) || (flags[14] & 4))) {
      mult = swiftSneakLevel * 0.15f + 0.3f;        // 0xb7fb46c = 0.150000006f
  }
  outMult = min(mult, 1.0f);                        // 0xb6c1090 = 1.0f
  ```
- **`ItemUseSlowdownSystem`** (`0xbbfc21f`, reg `0xb32969f`, helper **`0xb329460..0xb3295e5`**):
  - Default multiplier when using an item without an override component: **`0.35f`** (`0xb927fa0`, `0x3eb33333`) — **not** Java Edition's `0.2f`.
  - If the active item exposes the slowdown modifier component (`vtable+0xc0`, key `0xdf59d88`): uses `[rax+0x48]` when `byte [rax+0x4c] != 0`, else **`1.0f`** (no slowdown).

### 2.3 Safe Fall Distance (`3.0f`) & `onFallOn` Landing Blocks `{code}`

- **`calculateFallDamage`** (`Mob` vtable `+0x2d0` = **`0x28cfa10..0x28cfdad`**, called twice by `causeFallDamage` `0x1790580` at `0x1790936` and `0x1790a51`):
  ```c
  float jumpBoost = hasEffect(8 /* JUMP_BOOST */) ? float(amp + 1) : 0.0f;
  float raw = (fallDistance + (-3.0f) - jumpBoost) * fallbackScale;  // 0xb8f7078 = -3.0f (0xc0400000)
  float dmg = ceil(raw * multiplier);                                // call 0x14b6c04c0
  ```
  - Note: `0x28cfa4e` checks effect ID `8` (`JUMP_BOOST`), subtracting `amplifier + 1` blocks of safe fall distance on top of the base **`3.0f`**.

- **Landing block `onFallOn` handlers** (registered via `0x24b76e0`, calling base `0x1fd4170` or `0x328a260` -> `causeFallDamage` `0x1790580`):

| Block | Identification evidence | Event handler RVA | Effect on `fallDistance` / damage |
|---|---|---|---|
| `minecraft:hay_block` | Block ID **`0xaa` (`170`)**, vtable `0xb9e32e0` (`0x9411edf..0x9411f06`) | `0x46ef460` | `fallDistance *= 0.2f` (`0xb7f97e8`), calls base `0x1fd4170` |
| `minecraft:honey_block` | Block ID **`0x1db` (`475`)**, vtable `0xb9e3b40` (`0x945c2a7..0x945c2e9`) | `0x46ef490` | Calls `0x328a260` with `fallDistance * 0.5f` (`0xb78ff70`), `mult = 1.0f`, cause `5` (`Fall`) |
| `minecraft:bed` | Height `0.5625f` (`9/16`), vtable `0xba68750` (`0x69d602f..0x69d6094`) | `0x69d6100` | `fallDistance *= 0.5f` (`0xb78ff70`), calls base `0x1fd4170` (sibling `0x69d6160` handles sleep/block event) |
| `minecraft:slime` | Block ID **`0xa5` (`165`)**, vtable `0xba0efb0` (`0x94103c4..0x94103e9`) | `0x4673790` | `fallDistance = 0`, calls base `0x1fd4170` |
| `minecraft:pointed_dripstone` (stalagmite) | Handler `0x516d750` -> `0x516d988` (reg `0x516c9db`) | `0x516d750` | When pointing up: `fallDistance += 2.0f` (`0xb790358`), calls `0x328a260` with `mult = 2.0f`, cause **`0x1d` (`29`, `Stalagmite`)** |
| Block ID `0x77` (`119`) | Ctor `0x93fc21f..0x93fc292`, vtable `0xbb18d60`, sound ID `0xd16`, name BSS `0xe018b50` | `0x996fab0` | `fallDistance = 0`, calls base `0x1fd4170` |
| Generic scalar block | `0x24b767e` | `0x24b7a50` | `fallDistance *= [block + 0x384]`, calls base `0x1fd4170` |

- **`BlockLegacy` vtable `slot[126]` (`+0x3f0`) bounce/restitution leaf comparison** `{code}`:
  - `SlimeBlock` (`0xba0efb0`): `0x982de0` -> **`1.0f`** (`0xb6c1090`)
  - `BedBlock` (`0xba68750`): `0x69d8b90` -> **`0.75f`** (`0xb7f9830`)
  - `HayBlock` (`0xb9e32e0`): `0x90bf90` -> **`0.0f`** (`xorps xmm0, xmm0`)
  - `HoneyBlock` (`0xb9e3b40`): `0x46efb00` -> **`-1.0f`** (`0xb700270`)
  - `SlimeBlock` & `HoneyBlock` also share `slot[118]` (`+0x3b0` = `0x46ef950`, reading ECS `0xc67426f3` & `0x1b5d5238`).

### 2.4 `ElytraFlightTimeTicksComponent` `20`-Tick Interval `{code}`

- Component hash: **`0xd5fcbe52`** (`"ElytraFlightTimeTicksComponent]"` @ `0xbc714c8`, registered @ `0x2a030d4`, initialized to `0` at `0x29f83e8`).
- `0x6fa7870..0x6fa79b5`: checks exact divisibility by **`20` ticks (`1.0 s` at 20 TPS)** using multiplicative inverse:
  ```c
  // (currentTick - flightStartTick) % 20 == 0
  // 0x6fa788f: imul rcx, rax, 0xcccccccccccccccd; ror rcx, 1; cmp rcx, 0x1999999999999999; ja skip
  ```
  When satisfied (and `byte [actor+0x299] == 0`), invokes game-event/world helper `0x1816740` with event global `0xdfdbdc8`.

---

## 3. Swimming, Fluids & Breathable Gaps

### 3.1 `player.json` Standing Box & `BreathableComponent` (`vanilla_1.26.70`) `{code}`

From `vanilla_1.26.70/entities/player.json` (`entities.brarchive`):
- `minecraft:collision_box`: `{"height": 1.8, "width": 0.6}` — verified across **all 13** `player.json` versions (`vanilla` through `vanilla_1.26.70`) with **zero** swim `0.6x0.6` or eye-height `0.4` overrides (`"swim"` appears only in `minecraft:exhaustion_values` as `0.01`).
- `minecraft:breathable`:
  ```json
  {
    "generates_bubbles": false,
    "inhale_time": 3.75,
    "suffocate_time": -1,
    "total_supply": 15
  }
  ```
  - `total_supply: 15` seconds (`15 * 20 = 300` ticks), `suffocate_time: -1` seconds (`-1 * 20 = -20` ticks), `inhale_time: 3.75` seconds, `generates_bubbles: false`.

### 3.2 Liquid Dynamic Tick Delays & Flow Drop-Off (`0x9aa02e0..0x9aa0410`) `{code}`

Inside `LiquidBlock` dynamic flow update (`0x9aa0371..0x9aa0403`, adjacent to `getLiquidDepth` `0x9aa2230`):
- **Lava horizontal depth drop-off** (`0x9aa0371..0x9aa03a1`):
  ```c
  int dropOff = (material == 6 /* Lava */)
      ? (2 - dimension->isUltraWarm())   // [rax + 0x1a8]: Overworld=2, Nether=1
      : 1;                               // Water=1
  ```
- **Dynamic tick delay** (`0x9aa03c5..0x9aa0403`):
  ```c
  int delay;
  if (material == 5 /* Water */) {
      delay = ...;                       // see note below (r13d = 5)
  } else if (material == 6 /* Lava */) {
      delay = dimension->isUltraWarm()   // byte [rax + 0x1a8]
          ? 10                           // 0x0a (Nether)
          : 30;                          // 0x1e (Overworld)
  } else {
      delay = 0;
  }
  ```
  *(Note: at `0x9aa03c5`, `r13d = al = 5` directly for Water material `5`; for Lava material `6`, `0x9aa03ef..0x9aa03fa` explicitly selects `0x1e` (`30`) vs `0x0a` (`10`) based on `byte [rax + 0x1a8]`.)*

### 3.3 Swim Pose Headroom & `VanillaOffsetSystem` `{code}`

- `0x6f81461..0x6f814a7`: only float literals in `0x6f812a0..0x6f81912` matching standard heights are `0x3fe66666` (`1.8f`) and `0x3fbeb852` (`1.49f`). No `0.6f` / `0.4f` / `1.62f` literals appear in that function.
- `VanillaOffsetSystem::ClientSide` (`0xbc333ce`) / `VanillaOffsetSystem::ServerSide` (`0xbc333ee`) register at `0x9176503..0x9176530` via factory `0x70fa3f0`.

---

## 4. Server-Auth Movement Gaps

### 4.1 `enable_server_auth_block_breaking` (`0x21`) Resolved Default `{code}`

- Registration callsite in `0xa6f9b0..0xa6fac2`:
  - `0xa6fa9e`: `mov dword ptr [rsp + 0x30], 0x21` (toggle ID **`0x21`**)
  - `0xa6faa6`: `mov byte ptr [rsp + 0x28], 1` (default value **`true` / `1`**)
  - Calls toggle registration helper `0xa76d00`.
- Inside `0xa76d00` (after 8 pushes `0x40` + `sub rsp, 0x188` + `lea rbp, [rsp+0x80]`, caller's `[rsp+0x28]` is at `rbp + 0x150 + 0x28 = rbp + 0x178`):
  - `0xa77596`: `movzx ecx, byte ptr [rbp + 0x178]` -> `cl = 1`
  - `0xa775a7`: `mov byte ptr [rsi + 0x10], cl` (resolved current value = **`true`**)
  - `0xa775aa`: `mov byte ptr [rsi + 0x11], cl` (default value = **`true`**)
- Getter `0x16f0870` (called by `PropertiesSettings` ctor `0x7ec2a8` and `0xdbad24`) looks up toggle `0x21`, follows parent chain `[rax+0x238]`, and returns `byte [rcx+0x10]`. Therefore the resolved ctor default of `PropertiesSettings+0x280` (`serverAuthBlockBreaking`) is **`true` (`1`)** (absent any parent override).

### 4.2 Exact Mapping: `PropertiesSettings` -> `PlayerMovementSettingsComponent` -> `ReplayStatePolicy` `{code}`

`PlayerMovementSettingsComponent` (ECS hash **`0xb212ef87`**, string `"PlayerMovementSettingsComponent]"` @ `0xbc71576`, `0x40`-byte allocation initialized from `0xb7f21e0` at `0xdbaeb4..0xdbaeec`) matches the exact binary layout of `PropertiesSettings+0x248..+0x277`.

At `0x1eb4163..0x1eb418f`, the caller takes `rdx = [PlayerMovementSettingsComponent] + 4` (i.e. `+0x04..+0x17`, `0x14` bytes) and passes it straight to `ReplayStatePolicy` ctor `0x26cfd80` (`0x26cfdc1..0x26cfdcb`) and allocator `0xb346ac0` (`0xb346b25..0xb346b2f`), which copy those exact `0x14` bytes into `ReplayStatePolicy+0x20..+0x33`:

| `PropertiesSettings` offset | `PlayerMovementSettingsComponent` offset | `ReplayStatePolicy` offset | Type | Default literal | Role in `ReplayStatePolicy` (`0x26d7de0`) / allocator (`0xb346ac0`) |
|---|---|---|---|---|---|
| `+0x248` | `+0x00` | *(not copied)* | `float` | `0.85f` (`0x3f59999a`) | `playerMovementActionDirectionThreshold` |
| `+0x24c` | `+0x04` | **`+0x20`** | `float` | **`0.5f`** (`0x3f000000`) | `playerRewindPosThreshold` (hard mismatch / rotation threshold) |
| `+0x250` | `+0x08` | **`+0x24`** | `float` | **`2.5e-05f`** (`0x37d1b717`) | `playerRewindPosAcceptance` (`(v/100)^2`; `distSq < +0x24` -> return `1` accept) |
| `+0x254` | `+0x0c` | **`+0x28`** | `float` | **`0.005f`** (`0x3ba3d70a`) | `playerRewindPosPersuasion` (`v/100`; max per-tick lerp step) |
| `+0x258` | `+0x10` | **`+0x2c`** | `uint8` | **`0x02`** | Enabled / mode gate (`byte [rcx+0x2c] == 0` -> return `0`) |
| `+0x259` | `+0x11` | **`+0x2d`** | `uint8` | **`5`** (`0x05`) | `playerRewindMinCorrectionDelayTicks` (`<= 5` skips -> min spacing `6` ticks) |
| `+0x25a` | `+0x12` | **`+0x2e`** | `uint8` | **`10`** (`0x0a`) | Max consecutive persuades before hard correction (`2`) |
| `+0x25c` | `+0x14` | **`+0x30`** | `uint16` | **`40`** (`0x28`) | `playerRewindHistorySizeTicks` (clamped to `[1, 1000]` in `0xb346b32..0xb346b4a`) |

---

## 5. Remaining Unlocated / Unverified Items

- **`WindBurst` enchantment `doPostAttack` callsite**: no `"wind_burst"` entry was found in `0x20f8af0` (only particle `"wind_burst"` @ `0x21503d0` and `"WindBurst"` @ `0x86634af`).
- **`ThrownTrident` melee / loyalty / throw overrides**: vanilla throw JSON was verified; C++ melee/loyalty overrides were not disassembled.
- **Shield attacker recoil & axe disable ticks**: `5`-tick raise delay in `Player::isBlocking` (`0x17477a5`) was verified (virtual slot in vtables `0xb8f7210`, `0xb8fdff0`, `0xb8fe820`); no `100`-tick (`0x64`) disable timer or attacker recoil velocity constant was located.
- **`attack_reach` raycast / `0.1f` AABB inflate constants**: string xrefs `0x2933c11`, `0x776fb81`, `0x87548b1` were located, not disassembled.
- **Elytra durability decrement callsite & minimum stall descent speed**: the `20`-tick interval (`0x6fa788f..0x6fa78ad`) firing game event `0x1816740` was verified; chest-slot item damage (`1` durability) and minimum stall descent speed were not located.
- **Swim AABB `0.6x0.6` & eye-height `0.4` write**: confirmed absent from all 13 `vanilla*` `player.json` versions and from `0x6f812a0..0x6f81912`; exact runtime write site remains unlocated.
- **Lava drag `0.5f`, water/lava base accel `0.02f`, water `fallDistance = 0` callsite**: not isolated in `0x6e07f10..0x6e08220` or `0xb32c280`.
- **Aqua Affinity (`8`) `5x` underwater mining-speed callsite**: zero `id=8` hits in `0x28d0610` (6 callers), `0x20f0fa0` (33 callers), `0x20f3150` (66 callers), or `0x20f4080` (`getTotalEnchantmentLevel`, 12 callers — the 4 hits matching `0x8` near `0x20f4080` pass `cl = 1` [Fire Protection] into `0x20f4080` and `edx = 8` into `0x6f7d4a0`).
- **`BreathableComponent` C++ ctor defaults**: vanilla `player.json` values (`15` / `-1` / `3.75` / `false`) were verified; C++ ctor defaults were not disassembled.
- **Block ID `0x77` (`119`) name**: verified `fallDistance = 0` handler `0x996fab0` (sound `0xd16`, name BSS `0xe018b50`); exact string literal initializer for `0xe018b50` was not located.
- **Downstream consumers of `PropertiesSettings` offsets** `+0x248`, `+0x268`, `+0x270`, `+0x279`, `+0x27a`, `+0x284`, `+0x288`, `+0x289`, `+0x28c`: not traced in this pass (`0x7ebf30` ctor has callers `0x7e0372` and `0x8065c1`).
- **Runtime verification**: static analysis only; neither `bedrock_server.exe` nor any shipped pack was executed.
