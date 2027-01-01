# BDS `1.26.71.1` Multi-Cause Physics, Fluid, Fall-Damage & Mining Causal Chains

Static read-only PE64 verification on Windows Dedicated Server `1.26.71.1` (`bedrock_server.exe`, `244,324,208` bytes, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`, `ImageBase=0x140000000`). All addresses below are **RVAs** unless prefixed `0x140...`. No binary was executed or modified.

Paired baseline notes:
- `bds-1-26-71-movement-and-elytra.md`
- `bds-1-26-71-swimming-and-fluids.md`
- `bds-1-26-71-physics-combat-gaps.md`
- `bds-1-26-71-causal-chains-combat.md`

Verification tag: all claims are static disassembly or shipped vanilla behavior-pack JSON findings (`{code}`) unless explicitly marked unlocated.

---

## Closure Summary & Baseline Corrections

| # | Causal Chain | Status | Key Closure / Baseline Correction |
|---|---|---|---|
| 1 | Per-tick ECS movement execution order | **Closed** `{code}` | Complete nested registration chain `0x9187920 -> 0x9180cc0 -> 0x9177f10 -> 0x9173f70` + `0x9170ec0` + `0x6e02da0..0x6e06720`. |
| 2 | Block slipperiness, `stuckInBlock` & speed stacking | **Closed** `{code}` | Verified `Weaving` (`33`) cobweb override `(0.5f, 0.25f, 0.5f)` (`0xa074430`), `SweetBerryBush` `(0.8f, 0.75f, 0.8f)` min-clamp (`0xb1c8870`), `Soul Speed` **`0.03f * (1 + 0.35f * lvl)` with `op=0 (Addition), operand=2 (Current)`** (`0x28d3f42`, **corrects** baseline `op=2` label). |
| 3 | Complete fall-damage reset & reduction chain | **Closed** `{code}` | Located **water `fallDistance = 0`** (`InWaterSensingSystem` `0xb1aeabc`), `BMSM::adjustFallDistance` (`0xa074480`), `ScaffoldingActionSystem` (`0x694d8ab`), `PlayerFlying` (`0x6e3f56d`), `VehicleResetFallDistanceSystem` (`0xa0ad147`), `PostImpulseFallDamagePrevention` (`0x2f5abd0`), `Resistance` (`11`, `0x2ac8429`), and `GlidingCollisionDamageCalculateSystem` (`0x9eac210`). |
| 4 | Lava drag, flow-push order, underwater mining & Aqua Affinity, drowning | **Closed** `{code}` | Located **`0.5f` lava drag (all 3 axes)** (`0x6e3ba70`), proved **`LiquidPhysicsSystem` (`0.014f`/`0.0035f`) runs BEFORE `0x9177f10` (travel/drag/gravity/friction)**, closed **`0.2f x 0.2f = 0.04x` mining speed (`0x29f7d70`) + Aqua Affinity (`8`) bypass (`0x174a29d -> 0x20f0e00`)**, closed **`minecraft:turtle_helmet` (`0x1759b39`)**, and confirmed `Respiration` (`6`) parameter order in `0x28d0610`. |

---

## 1. Exact Per-Tick ECS Movement System Execution Order

BDS `1.26.71.1` builds the player/mob tick pipeline via nested registration functions (`0x9187920` calls `0x9180cc0`, which calls `0x9177f10`, which calls `0x9173f70` and `0x9170ec0`, plus the physics sub-registrars `0x6e02da0..0x6e06720`). System wrappers are submitted via helpers `0x693a8b0` (`0x69487e0`), `0x7130f20` (`0x713fc00`), and `0x9180690`.

```mermaid
flowchart TD
  A["0x9187920 Outer Tick Setup\nValidChunkFilter -> ResetTemp -> CurrentSwimAmount -> NormalTickFilter"] --> B["0x9180cc0 Post-Sense & Liquid Phase\nFlagPlayersForCollision -> UpdateWaterStateReq -> LiquidPhysicsSystem (0.014f/0.0035f)\n-> LiquidBlocksFetch -> InLava/InWater(fd=0)/UnderWater -> LavaResetFall(x0.5)\n-> SoulSpeedAttr -> LadderResetFall"]
  B --> C["0x9177f10 AI, Input, Travel & Physics"]
  C --> C1["0x9173f70 Input & Triggers\nTickServerPlayersInput -> SwimTrigger -> Fly/StopGlide/ScaffoldingIntent\n-> SneakingSystem -> Sprint/Fly/GlideInput/ScaffoldingAction(fd=0)/JumpInput\n-> UpdateHorizontalPose -> VanillaOffset -> TickServerPlayerResetFall"]
  C1 --> C2["AI & Jump\nUpdateAI -> JumpEnd -> MobTravelFilter/Intent -> MobJump -> JumpFromGround\n-> MobSuffocation -> QueueBreathOutOfWaterSound"]
  C2 --> C3["TravelTypeSensing (0x917b3b7)\nGroundTravel -> WaterTravel -> LavaTravel -> WaterAccel(0x7126a60)\n-> GlideMove(0x9ec7ae0) -> LavaAccel(0xb33fee0) -> DefaultMove"]
  C3 --> C4["TravelMoveRequest (0x917b57e) -> 0x9170ec0 Move & Fall\nBMSM::applySlowdownOnMove -> MoveCollision -> SneakMovement -> ActorMove\n-> AutoStep -> FinalizeMove -> WalkDistance -> CheckFallDamage -> ValidateFallDamage"]
  C4 --> C5["Post-Move Physics (0x917b60c..0x917b68b)\nAutoClimb -> WaterDrag/LavaDrag(0.5f) -> Levitate -> Gravity\n-> PostGravVertDrag (Flying fd=0) -> MobMovementFriction -> ClimbOutOfLiquid -> WingFlap"]
  C5 --> C6["Post-Physics Fall & Glide Damage\nPostImpulseFallDamagePrevention -> GlidingCollisionDamageCalculate -> Hurt\n-> GlidingGameEvent -> PushActors -> PlayerResetMovementSpeed"]
  C --> D["0x9180cc0 Tail\nHardcodedAnim -> FrostWalk -> ActorPostNormalTick -> BounceEventing -> ResetPositionMode -> PushActors"]
  D --> E["0x9187920 Tail\nFoodExhaustion -> EntityInside -> BMSM::createCleanup -> InsideGenericBlock\n-> TickServerPlayerMovementFinal -> VehicleResetFallDistance"]
```

### Key Registration Order Anchors (BDS `1.26.71.1`)

| Phase Function | Key Systems (in exact call order) | Callsite RVAs |
|---|---|---|
| Outer tick `0x9187920` | `InitialTickFilterSystem::ValidChunkFilter`, `MovementTickResetTemporaryComponentsSystem`, `CurrentSwimAmountSystem`, `NormalTickFilterSystem`, **`call 0x9180cc0`**, `FoodExhaustionSystem`, `EntityInsideSystem`, `BMSM::createCleanupSystem`, `InsideGenericBlockSystem`, `SetEntityInsideSystem::cleanupSystem`, `TickServerPlayerMovementFinalSystem`, `VehicleResetFallDistanceSystem` | `0x9187c6e`, `0x9187f8e`, `0x9187fd0`, `0x9189242..0x91892cf`, `0x9189312`, `0x918a242`, `0x918a377`, `0x918a625`, `0x918ac22`, `0x918ad00`, `0x918aedf`, `0x918b69f` |
| Liquid & sensing `0x9180cc0` | `FlagPlayersForCollisionSystem`, `UpdateWaterStateRequestSystem`, **`LiquidPhysicsSystem` (`0xb32dec0`)**, `LiquidBlocksFetch`, `InLavaSensingSystem`, **`InWaterSensingSystem` (`0xb1ae7f0`)**, `UnderWaterSensingSystem`, `LiquidSplashRequestSystem`, **`LavaResetFallDistanceSystem` (`0xb343540`)**, `LiquidSplashSystem`, `SoulSpeedAttributeSystem`, **`LadderResetFallDamageSystem`**, **`call 0x9177f10`**, `FrostWalkSystem::tickSystem`, `ActorPostNormalTick`, `BounceEventingSystem`, `ResetPositionModeSystem`, `PushActorsSystem` | `0x9181314`, `0x9182345`, `0x91823f7`, `0x9182467`, `0x91824e7`, `0x9182582`, `0x91825fc`, `0x918268c`, `0x9182718`, `0x91827b1`, `0x91837b8`, `0x9183a13`, `0x9183b11`, `0x9183bbe`, `0x9183f49`, `0x9184133`, `0x91841c4`, `0x91846df` |
| Input `0x9173f70` | `TickServerPlayersInput`, `TickServerMoveInputHandler`, `SwimTriggerSystem`, `FlyTriggerIntentSystem`, `StopGlidingIntentSystem`, **`ScaffoldingIntentSystem`**, **`SneakingSystem`**, `ActionSprintTriggerSystem`, `FlyTriggerActionSystem`, `GlideInputSystem`, **`ScaffoldingActionSystem`**, `JumpInputSystem`, `SneakTriggerActionSystem`, `UpdateHorizontalPoseSystem`, `VanillaOffsetSystem`, `TickServerPlayerResetFallDistanceSystem` | `0x9173ffe..0x91766ec` (invoked from `0x91785b8`) |
| AI/Travel `0x9177f10` | `UpdateAISystem`, `PostAIUpdateSystem`, `JumpEndSystem`, `MobTravelFilterSystem`, `MobTravelIntentSystem`, `MobJumpSystem`, `JumpFromGroundSystem`, `TravelTypeSensingSystem` (`0x9eadcb0`, `0x70fe950`, `0xb32c2a0`, `0x70fdd80`, `0x9eabe20`, `0xb32be30`, `0x70c1340`), `TravelMoveRequestSystem`, **`call 0x9170ec0`**, `AutoClimbSystem` (`0x6e02da0`), Liquid drag (`0x6e04860`), `LevitateSystem` (`0x6e0b580`), Gravity (`0x6e08350`), Post-gravity vertical drag (`0x6e05360`), `MobMovementFriction` (`0x6e06e40`), `ClimbOutOfLiquidSystem` (`0x6e04230`), `0x9eab310`, `WingFlapVerticalDrag` (`0x6e06720`), `PostImpulseFallDamagePrevention`, `GlidingCollisionDamageCalculateSystem`, `GlidingGameEventSystem`, `PushActorsSystem`, `PlayerResetMovementSpeedSystem` | `0x91786c0..0x917cf2c` |
| Move/Fall `0x9170ec0` | `BMSM::applySlowdownOnMove`, `CopyCollisionShapesRewindSystem`, `MoveCollisionSystem`, `CollisionShapesCopySystem`, `SneakMovementSystem`, `ActorMoveSystem`, `AutoStepFilterSystem`, `FinalizeMoveSystem`, `WalkDistanceSystem`, **`CheckFallDamageSystem`**, **`ValidateFallDamageSystem`**, `PlayerPostMoveSystem` | `0x9170fca..0x917233c` |

Note on `MoveCollisionSystem` / `CheckFallDamageSystem` timing: `CheckFallDamageSystem` executes **inside `0x9170ec0`**, strictly **after** `ActorMoveSystem`, `FinalizeMoveSystem`, and `WalkDistanceSystem`, and strictly **before** post-move liquid drag (`0x6e04860`), gravity (`0x6e08350`), and `MobMovementFriction` (`0x6e06e40`). Thus the velocity used to accumulate `fallDistance` during tick `N` reflects the previous tick's drag/gravity + current tick's travel acceleration + `LiquidPhysicsSystem` flow push.

---

## 2. Block Slipperiness, `stuckInBlock` & Speed Multipliers

### 2.1 Block Slipperiness & Drag Formula

`BlockLegacy::mFriction` (`+0x178`) values verified in constructors:

| Block | Store RVA | `mFriction` | IEEE-754 hex | Effective Ground Drag (`mFriction * 0.91f`) |
|---|---|---:|---|---:|
| Default (`BlockLegacy` ctor) | `0x1fcd507` | **`0.6f`** | `0x3f19999a` | `0.546000063f` |
| `minecraft:ice` | `0x46f1a38` | **`0.98f`** | `0x3f7ae148` | `0.891800046f` |
| `minecraft:packed_ice` | `0x95a21b3` | **`0.98f`** | `0x3f7ae148` | `0.891800046f` |
| `minecraft:frosted_ice` | `0x9ab5967` | **`0.98f`** | `0x3f7ae148` | `0.891800046f` |
| `minecraft:blue_ice` | `0x93f5238` | **`0.989f`** | `0x3f7d2f1b` | `0.900000036f` |
| `minecraft:slime` | `0x94103c4` | **`0.8f`** | `0x3f4ccccd` | `0.728000045f` |
| `minecraft:honey_block` | `0x945c2c4` | **`0.8f`** | `0x3f4ccccd` | `0.728000045f` |

- **Soul Sand multiplier** (`0x9eadb59..0x9eadc28`): block hash `0x93e2bb1cb7f99fc6` multiplies friction by **`1.225f`** (`0xbb43390`).
- **Acceleration cube** (`0x9eadc39..0x9eadc89`): `drag = friction * 0.91f` (`0xb915328`); `factor = 0.546000063f / drag` (`0xb95db70`); `accel = baseSpeed * factor^3`.
- **Drag systems registered by `0x6e06e40`**:
  - `MobMovementFriction::Ground` (`0x6e06efd` -> `0x6e43630`): air `0.91f`, ground `friction * modifier`, zero-snap `|v| <= FLT_EPSILON` (`1.1920929e-07f`).
  - `MobMovementFriction::Air` (`0x6e0715c` -> `0x6e45590` -> `0x6e06cc0`): `0.91f` (`0x3f68f5c3`).
  - `MobMovementFriction::PlayerFlying` (`0x6e073cd` -> `0x6e45590` -> `0x6e06cc0`).
  - `MobMovementFriction::LavaWalk` (`0x6e0763a` -> `0x6e47710`): active when `NavigationComponent` byte 0 has sign bit set (`0x6e47710..0x6e47713`); uses `0.91f` when grounded/flag set, else `friction * 0.6f` (`0xb88f124` @ `0x6e47824`) or `0.4f` complement (`0xba8c740` = `0.399999976f` @ `0x6e4785c`).
- **Post-gravity vertical drag** (`0x6e05360`):
  - Ground/Air (`0x6e3c7c0`): selects `0.91f` (flag `[rdx+0x10] & 1`) or `0.98f` (`[rdx+6] & 2`), scaled by air-drag modifier `[r8+0x40]`.
  - Player Flying (`0x6e3f530`): vertical drag complement `0.4f` (`0xba8c740`), **resets `fallDistance = 0`** (`0x6e3f56d`).
  - Lava (`0x6e40770`): same `0.91f` / `0.98f` selector when `NavigationComponent` sign bit is set.
  - `WingFlapVerticalDragComponent` (`0x6e424f0`, via `0x6e06720`): when `vy < 0.0f`, applies `0.4f` complement (`0xba8c740`, effective `0.6f` drag).

### 2.2 `stuckInBlock` Multipliers (`BlockMovementSlowdownMultiplierSystem`)

All multipliers write into `BlockMovementSlowdownMultiplierComponent` (`0xbc73833`), consumed by `BMSM::applySlowdownOnMove` (`0x9170fca` -> `0xa074490`) which zeroes velocity & resets the multiplier each tick, and cleaned up by `BMSM::createCleanupSystem` (`0x918a625`).

| Block / Override | Kernel RVA | Multiplier `(x, y, z)` | Notes |
|---|---|---|---|
| `minecraft:web` (cobweb) | `0x2f7e6c0` (BSS `0xe0229a8`) | **`(0.25f, 0.05f, 0.25f)`** | From `0xb97784c` (confirmed in `bds-1-26-71-causal-chains-combat.md`). |
| `Weaving` effect (`33` / `0x21`) | `0xa074430` (`BMSM::resistantMob`) | **`(0.5f, 0.25f, 0.5f)`** | Checks `MobEffects` vector size `>= 0x22`, index `0x21 * 0xa8 = 0x15a8`, BSS `0xdffe7d0`; writes `{0.5f, 0.25f}` (`0xb9272b0`) and `0.5f` (`0xb9272b8`). |
| `minecraft:powder_snow` | `0x2f7e590` (BSS `0xe022c28`) | **`(0.9f, 1.5f, 0.9f)`** | From `0xb977840` (confirmed in `bds-1-26-71-causal-chains-combat.md`). |
| `minecraft:sweet_berry_bush` | `0xb1c8870` (BSS `0xe0192d0`) | **`(0.8f, 0.75f, 0.8f)`** | `0xb1c8a0c..0xb1c8a34`: sets directly if current `|mult| < FLT_EPSILON`, else takes component-wise **`min`** (`0xbb7f120` = `{0.8f, 0.75f}`, `0xb8a1f30` = `0.8f`) so stronger slowdowns (e.g. cobweb) win. |
| `BMSM::immuneWitherBoss` | `0xa0741f0` | **`(0, 0, 0)`** (cleared) | Clears slowdown multiplier component for Wither Boss. |
| `BMSM::immunePlayer` | `0xa074380` | **`(0, 0, 0)`** (cleared) | Clears slowdown when player flags `[r8+4] & 5 == 5` (creative/flying/etc.). |

- **`minecraft:honey_block` slide & jump**:
  - Slide event system `InsideHoneyBlockSystem::fireEventsSystem` (`0xb1c3b90` -> `0x46ef640`): triggers when `pos.y <= blockY + 0.9375f` (`0xb7f9828`), `vy < 0.0f`, and `|blockCenter - actorCenter| > width * 0.5f + 0.43125f` (`0xb9777c0`).
  - Jump block modifier (`0x6dac906..0x6dac9a8`): `0.6f` multiplier (`0xb88f124`) when block flag bit `0x40000000` is set.
  - Landing fall handler (`0x46ef490`): `fallDistance * 0.5f` (`0xb78ff70`) passed to `0x328a260` with `mult = 1.0f`, cause `5` (`Fall`).

### 2.3 Speed, Slowness, Soul Speed, Sneak, Swift Sneak & Sprint Stacking Order

1. **Attribute layer (`minecraft:movement` base `0.1f`, evaluated before `TravelTypeSensingSystem`)**:
   - **Sprint boost** (`0x2ae2642..0x2ae2707`): modifier UUID `D208FC00-42AA-4AAD-9276-D5446530DE43`, amount **`0.3f`** (`0x3e99999a`), **`op = 2` (`MultiplyTotal`, i.e., `x1.3`)**.
   - **Speed (`1`, `0xe0329a8`/`0xe0329b8`, `"potion.moveSpeed"` @ `0x220ad15`)** and **Slowness (`2`, `0xe032a00`, `"potion.moveSlowdown"` @ `0x220ae02`)**: registered via `0x220ff90` as attribute modifiers on `minecraft:movement`.
   - **Soul Speed** (`0x28d3d00`, specifically **`0x28d3f42..0x28d3fbf`**; level helper `0x38bba80` reading component hash `0x6da32dd7`):
     - Removes old modifier from `0xe0329b8` (`minecraft:movement`), then when `soulSpeedLevel > 0` on soul block adds:
       ```c
       float amount = 0.03f * (1.0f + 0.35f * (float)level); // == 0.03f + 0.0105f * level
       // 0xb950d10 = 0.0299999993f, 0xb927fa0 = 0.349999994f, 0xb6c1090 = 1.0f
       // AttributeModifier ctor 0x2ac5cc0: amount=xmm3, op=[rsp+0x20]=0 (Addition!), operand=[rsp+0x28]=2 (Current!)
       ```
     - **Correction to `bds-1-26-71-movement-and-elytra.md`**: the earlier note described the Soul Speed modifier as "op `2`". Disassembling `AttributeModifier` ctor `0x2ac5cc0` proves `[rsp+0x20] = 0` is `operation = 0 (Addition)` and `[rsp+0x28] = 2` is `operand = 2 (Current)`.
2. **Input scaling layer (`0x9173f70` before `TravelTypeSensingSystem`)**:
   - **Sneak + Swift Sneak** (`SneakingSystem`, `0x69c6e90..0x69c6f2b`):
     ```c
     float mult = 0.3f;                                      // 0xb7f9854
     if (hasSwiftSneak && ((flags[0] & 2) || (flags[14] & 4)))
         mult = swiftSneakLevel * 0.15f + 0.3f;              // 0xb7fb46c = 0.15f
     outMult = min(mult, 1.0f);                              // 0xb6c1090
     ```
   - **Item use slowdown** (`ItemUseSlowdownSystem`, `0xb329460`): default **`0.35f`** (`0xb927fa0`), not Java `0.2f` (overridable by item component `0xdf59d88`).
3. **Travel & Move layer**:
   - `TravelTypeSensingSystem` (`0x70fe5d0` / `0xb32c280`) -> `MobTravelComponent.mSlowDown` (with Depth Strider `7` and `DolphinBoostSystem` `2.0f`).
   - Relative acceleration (`0x70c0dc0` / `0x7126a60` / `0xb33fee0`) applies `mSlowDown` using `factor^3` on ground (`0x9eadc39`).
   - `BMSM::applySlowdownOnMove` (`0x9170fca`) scales movement delta by `stuckInBlock` multipliers (`web` / `powder_snow` / `sweet_berry_bush`).

---

## 3. Complete Fall-Damage Reset & Reduction Causal Chain

### 3.1 Every Factor Modifying `fallDistance` Before/At `CheckFallDamageSystem`

| Factor | RVA (BDS `1.26.71.1`) | Effect on `fallDistance` / `vy` | Tick Phase |
|---|---|---|---|
| **Water** (`material == 5`) | **`0xb1aeabc`** (`InWaterSensingSystem` `0xb1ae7f0`) | **`fallDistance = 0.0f`** (skipped if boat/passenger/vehicle guard `r9` matches) | `0x9180cc0` (pre-`0x9177f10`) |
| **Lava** (`travelType == 6`) | `0xb343540` (`LavaResetFallDistanceSystem`) | **`fallDistance *= 0.5f`** (`0xb78ff70`) | `0x9180cc0` (pre-`0x9177f10`) |
| **Climbables & Powder Snow** (travel) | `0xb3401ae` (`LavaTravel2` `0xb33fee0`) | **`fallDistance = 0.0f`**, clamp `vy >= -0.2f` (`0xbe4ccccd`); if sneaking & `0x2231660`, `vy = 0.0f` | `0x917b3b7` (`TravelTypeSensing`) |
| **Scaffolding** (intent `>= 6` ticks) | `0x6950d60` (intent), `0x694d8ab` (action) | **`fallDistance = 0.0f`**, sets **`vy = -0.15f`** (`0xbe19999a`) | `0x9173f70` (`Input`) |
| **Cobweb / Powder Snow / Sweet Berry Bush** | `0xa074480` (`BMSM::adjustFallDistance`) | `if (slowdownApplied == 1)` **`fallDistance = 0.0f`** | `BMSM` phase |
| **Bubble Column** (Soul Sand & Magma) | `0x2f7f393` (`0x2f7f310` / `0x2f7f420`) | **`fallDistance = 0.0f`** on every branch | `InsideBubbleColumnSystem` |
| **Ladder / Climbable** | `0x9183a13` (`LadderResetFallDamageSystem` `0xb33e6a0`) | Resets `fallDistance` when climbing | `0x9180cc0` (pre-`0x9177f10`) |
| **Elytra slow descent** | `0x9ec7b30` (`GlideMoveSystem` `0x9ec7ae0`) | `if (vy > -0.5f)` **`fallDistance = 1.0f`** | `0x917b3b7` (`TravelTypeSensing`) |
| **Slow Falling (`28`)** | `0x178fda2..0x178fdaa` (`Actor::checkFallDamage` `0x178fc70`) | Sets **`fallDistance = 0.0f`** and returns immediately (gravity `-0.01f` in `0x6e0830b`) | `0x9170ec0` (`CheckFallDamage`) |
| **Player Flying** | `0x6e3f56d` (`0x6e3f530`) | **`fallDistance = 0.0f`** | `0x917b640` (post-gravity) |
| **Vehicle** | `0xa0ad147` (`VehicleResetFallDistanceSystem` `0xa0ad140`) | `if (byte [r8+3] == 1)` **`fallDistance = 0.0f`** | `0x9187920` (outer tail) |
| **Wind Charge `negates_fall_damage`** | `0x2f5abd0` (`PostImpulseFallDamagePrevention`) | Tracks `CurrentlyImmuneToFallDamageComponent`; checks `deltaY >= 7.0f` (`0xb88f180` @ `0x2f5ad11`) to set flag byte `[rcx] = 1` | `0x917b69b` (post-physics) |

### 3.2 `onFallOn` Landing Block Multipliers

| Block | Handler RVA | Effect on `fallDistance` / Cause |
|---|---|---|
| `minecraft:hay_block` | `0x46ef460` | `fallDistance *= 0.2f` (`0xb7f97e8`) -> base `0x1fd4170` |
| `minecraft:honey_block` | `0x46ef490` | Calls `0x328a260` with `fallDistance * 0.5f` (`0xb78ff70`), `mult = 1.0f`, cause `5` (`Fall`) |
| `minecraft:bed` | `0x69d6100` | `fallDistance *= 0.5f` (`0xb78ff70`) -> base `0x1fd4170` |
| `minecraft:slime` | `0x4673790` | `fallDistance = 0` -> base `0x1fd4170` |
| `minecraft:pointed_dripstone` (up) | `0x516d750` | `fallDistance += 2.0f` (`0xb790358`), calls `0x328a260` with `mult = 2.0f`, cause **`29` (`0x1d`, `Stalagmite`)** |
| Block ID `0x77` (`119`) | `0x996fab0` | `fallDistance = 0` -> base `0x1fd4170` (BSS `0xe018b50`) |

### 3.3 Damage Calculation & Post-Fall Reduction Pipeline

1. **`calculateFallDamage`** (`0x28cfa10`, called by `causeFallDamage` `0x1790580`):
   ```c
   float jumpBoost = hasEffect(8 /* JUMP_BOOST */) ? float(amp + 1) : 0.0f;
   float raw = (fallDistance - 3.0f - jumpBoost) * fallbackScale;   // 0xb8f7078 = -3.0f
   float dmg = ceil(raw * multiplier);                              // call 0x14b6c04c0
   ```
2. **`Player::_hurt` (`0x1750d30`) -> `HealthAttributeDelegate::calculateChange` (`0x2ac82f0`)**:
   - **Armor / Toughness / Breach** (`0x28d4420`, bypassed by fall damage).
   - **Protection + Feather Falling EPF** (`vtable+0x530` -> `0x28d43d0` -> `0x20f3570..0x20f385a`):
     ```c
     int capped = (epf < 20) ? epf : 20;         // 0x20f3839: cmp r12d, 0x14
     float mult = 1.0f + capped * -0.04f;        // 0xb9235d8 = -0.04f (max 80% reduction)
     ```
   - **Resistance (`effectId = 11 / 0xb`, `"potion.resistance"` @ `0x220bb10`)** (`0x2ac8429..0x2ac847b`):
     ```c
     if (hasEffect(11) && source->canReduceByResistance()) {  // source vtable+0x28
         if (amp > 3) return 0.0f;                            // Resistance V+ (amp >= 4) => full immunity
         dmg *= 1.0f + (float)(amp + 1) * -0.2f;              // 0xb7fb468 = -0.2f (20% per level)
     }
     ```
     *(A second Resistance check exists at `0x9851f1..0x98523d` for cause `14` / `0xe` with post-scale `0.15f`.)*
   - **DamageSensor** (`0x28d46c0`) -> **i-frame delta** (`0x2ac84c1`) -> **Absorption** (`0x2ac6f7d`) -> **Totem** (`0x28cbd10`).

### 3.4 Elytra Wall-Crash Kinetic Damage

- **`GlidingCollisionDamageCalculateSystem`** (`0x9eac210..0x9eac306`, registered @ `0x917b7ab` after post-physics):
  - Computes horizontal speed delta from previous (`[rdx+0x90]`) and current (`[r8+0x18]`, `[r8+0x20]`) velocity lanes:
    ```c
    float dmg = (oldHorizSpeed - newHorizSpeed) * 10.0f - 3.0f;  // 0xb7778b4 = 10.0f, 0xb8f7078 = -3.0f
    if (dmg > 0.0f)
        GlidingCollisionDamageComponent.damage = dmg;
    ```
- **`GlidingCollisionDamageHurtSystem`** (`0x9ecbc50..0x9ecbdaf`, registered @ `0x917b84b`):
  - Selects damage cause **`24` (`0x18`) vs `25` (`0x19`)** using `dmg > 4.0f` (`0xb7eebb0`, `seta dl; xor edx, 0x19` @ `0x9ecbcbc..0x9ecbcc6`).
  - Dispatches `Actor::hurt` (`0x1793670`) through normal Resistance/EPF/Armor gates (unless invulnerable via `vtable+0x9e8`).

---

## 4. Fluids, Lava Drag, Flow-Push Order, Underwater Mining & Drowning

### 4.1 Lava Drag `0.5f`, Water Drag & Fluid Gravity

- **Lava drag `0.5f` (all 3 axes)** — **`0x6e3ba70..0x6e3bb05`** (registered via `0x6e04860` vtable `0xba8d3e0`):
  ```c
  if (!hasNav || !(nav.flags & 0x80)) {       // 0x6e3bad9: js skip
      vx *= 0.5f;                             // 0xb7fb480 = {0.5f, 0.5f}
      vy *= 0.5f;
      vz *= 0.5f;                             // 0xb78ff70 = 0.5f
  }
  ```
- **Water drag** — **`0x6e39f00`** (registered via `0x6e04860` vtable `0xba8d380`):
  - Horizontal drag: `baseDrag` (`0.9f` sprinting, `waterMovement.dragFactor`, or `0.8f`), interpolated toward `0.546000063f` by `(DepthStrider * (onGround ? 1.0f : 0.5f)) / maxLv`. Overridden to `baseDrag` if `swimSpeedMultiplier > 1.0f`.
  - Vertical drag: **always fixed `0.8f`** (`0xba8c730[1]`).
- **Water / Lava gravity** — **`0x6e07c70`** (`0x6e07eea`) and **`0x6e07f10`** (`0x6e081e4`): both store **`-0.02f`** (`0xbca3d70a`).
- **Fluid relative acceleration**:
  - `WaterTravelSystem` (`0x70fe5d0`) sets `MobTravelComponent.mSlowDown` (`+0x0c`) with Depth Strider (`7`) + `DolphinBoostSystem` (`2.0f`); `0x7126a60` adds `(yaw-rotated normalized dir) * mSlowDown` to `StateVector.delta`.
  - `LavaTravelSystem` (`0xb32c280`) copies `EntityLavaMovementComponent` (`+0x10` when `[rdx+0x14] != 0`) into `MobTravelComponent.mSlowDown`; `0xb33fee0` adds `(yaw-rotated normalized dir) * mSlowDown` to `StateVector.delta`, checks climbables/powder snow (`fallDistance = 0`, `vy >= -0.2f`), and multiplies `vy *= 0.5f` (`0xb3401fc`) when lava-walking.
  - *(Note: the exact C++ constructor default store of `0.02f` into `WaterMovementComponent` / `EntityLavaMovementComponent` was not isolated in this pass.)*

### 4.2 Proof of Fluid Flow-Push Execution Order (`0.014f` / `0.0035f`)

`LiquidPhysicsSystem` (`0xb32dec0`, kernel `0xb32e070`, tail `0xb32ec5c..0xb32ecec`) adds normalized `LiquidBlock::getFlow` (`0x9aa2d10`) scaled by **`0.014f`** (`0xb8f8378`) for Water (`5`) or **`0.0035f`** (`0xb8f8374`) for Lava (`6`, no Overworld/Nether branch).

**Registration proof**:
- `LiquidPhysicsSystem` is registered at **`0x91823f7`** inside `0x9180cc0`.
- `call 0x9177f10` (which registers `TravelTypeSensingSystem`, `WaterTravelSystem`, `LavaTravelSystem`, `0x7126a60`, `0xb33fee0`, `0x9170ec0` move/collision, `WaterDrag` `0x6e39f00`, `LavaDrag` `0x6e3ba70`, `Gravity` `0x6e07c70`/`0x6e07f10`, and `MobMovementFriction`) executes at **`0x9183b11`** inside `0x9180cc0`.
- **Therefore, fluid flow push (`0.014f` water / `0.0035f` lava) runs BEFORE travel acceleration, fluid drag, gravity, and friction** within the tick.

### 4.3 Underwater Mining Speed (`0.2f x 0.2f = 0.04x`) & Aqua Affinity (`8`) Bypass

- **Caller context builder**: **`0x174a190..0x174a2be`** (sole caller of `0x29f7a20` -> **`0x29f7d70`**):

| Context Offset | Stack Slot | Source RVA / Call | Meaning |
|---|---|---|---|
| `ctx + 0x20` | `rsp + 0x48` | `0x141781190(actor) != nullptr` | `isRiding` |
| `ctx + 0x21` | `rsp + 0x49` | ECS `0xc29078a0` (`OnGroundFlagComponent`) | `onGround` |
| `ctx + 0x22` | `rsp + 0x4a` | `0x141740bb0(actor)` (ECS `0x68b75d48`) | Ground-bypass flag (e.g. flying/no-clip) |
| `ctx + 0x23` | `rsp + 0x4b` | `0x141785780(actor, 5)` | `isUnderLiquid(MaterialType::Water)` |
| `ctx + 0x24` | `rsp + 0x4c` | **`0x1420f0e00(8, actor, 3)`** (`vtable+0x28`) | **`hasAquaAffinity`** (enchant ID **`8`** registered @ `0x20fb6d3`, armor slots `3`) |

- **Exact formula in `0x29f7d70..0x29f80a9`**:
  ```c
  // 1. Base item destroy speed (0x29f7e59..0x29f7ea3)
  float speed = carriedItem ? carriedItem->getDestroySpeed(block) : 1.0f;

  // 2. Haste (3) vs Conduit Power (26): MAX level (0x29f7fd5..0x29f802c)
  //    MobEffects array stride 0xa8: Haste @ +0x1f8 (3*0xa8), Conduit @ +0x1110 (26*0xa8)
  int eff = 0;
  if (hasEffect(3))  eff = haste.amp + 1;
  if (hasEffect(26)) eff = max(eff, conduit.amp + 1);
  if (eff > 0)
      speed *= 1.0f + 0.2f * (float)eff;              // 0xb7f97e8 = 0.2f, 0xb6c1090 = 1.0f

  // 3. Mining Fatigue (4): pow(0.3, amp + 1) (0x29f8030..0x29f806f)
  //    Fatigue @ +0x2a0 (4*0xa8)
  if (hasEffect(4))
      speed = (float)((double)speed * pow(0.30000001192092896, (double)(fatigue.amp + 1)));
      // 0xb957c20 = (double)0.3f, call 0x14b6c0590 (pow)

  // 4. Airborne penalty: / 5.0f (0.2x) (0x29f8073..0x29f808c)
  if (ctx.isRiding || (!ctx.onGround && !ctx.flag_0x68b75d48))
      speed /= 5.0f;                                  // 0xb78fb58 = 5.0f

  // 5. Underwater penalty: / 5.0f (0.2x), bypassed by Aqua Affinity (8) (0x29f808d..0x29f80a9)
  float out = ctx.hasAquaAffinity ? speed : (speed / 5.0f);
  if (!ctx.isUnderWater)
      out = speed;
  return out;
  // Underwater (no Aqua Affinity) AND airborne => speed / 5.0f / 5.0f = speed / 25.0f (0.04x)!
  ```
- *(Related: `Mob::getCurrentSwingDuration` @ `0x28cd1e0` uses `base = 6`, `-max(Haste, Conduit)+1` or `+2*(MiningFatigue+1)`.)*

### 4.4 Complete Drowning Causal Chain

| Stage / Factor | RVA / Source | Exact Behavior (`1.26.71.1`) |
|---|---|---|
| **Player `BreathableComponent`** | `vanilla_1.26.70/entities/player.json` | `total_supply: 15` (`300` ticks), `suffocate_time: -1` (`-20` ticks), `inhale_time: 3.75` s, `generates_bubbles: false`. |
| **Turtle Shell** (`minecraft:turtle_helmet`, BSS `0xe007d38`) | **`0x1759b39..0x1759c69`** | Checks equipped head item (`vtable+0x38(0)`). When **NOT** submerged in water (ECS hash `0x89718a63`), calls `addEffect` (`0x17b2090`) with **`effectId = 13 (0x0d, Water Breathing)`** and **`duration = 200 ticks (0xc8 = 10.0 s)`** (`movabs rax, 0xc80000000d` @ `0x1759bf3`). |
| **Water Breathing (`13`) & Conduit Power (`26`)** | `0xa0789f2`, `0xa0789fe` (`BreathableSystem` `0xa078960`) | Grants full drowning immunity (skips air decrement & drowning hurt). |
| **Respiration (`6`)** | `0xa078dfe..0xa078f1c` -> `0x28d0610` | Calls `0x28d0610(cl=6 /* Respiration */, rdx=actor, r8d=3 /* armor set */)` which returns **max** level via `0x20f3150`. Rolls `rng->nextInt(respLevel + 1)`; decrements `airSupply` by `1` iff roll `== 0` (`1 / (level + 1)`). *(Resolves parameter-order note in `bds-1-26-71-swimming-and-fluids.md`.)* |
| **Bubble Column refill & velocity** | `0x2f7f310` / `0x2f7f420` | Soul Sand (`dragDown=0`): surface `min(1.8f, vy + 0.1f)`, submerged `min(0.7f, vy + 0.06f)`. Magma (`dragDown=1`): surface `max(-0.9f, vy - 0.03f)`, submerged `max(-0.3f, vy - 0.03f)`. All branches reset `fallDistance = 0` (`0x2f7f393`). |
| **Air recovery (`inhale_time`)** | `0xa078e93..0xa078ec3` | When out of drowning state and `airSupply < maxAirSupply`: if `inhaleTime > 0.0f`, adds `word [rbx+8]` clamped to `[0, maxAirSupply]`; else resets directly to `maxAirSupply`. |
| **Drowning damage** | `0xa078f21..0xa078f95` | When `airSupply <= suffocateTime` (`-20` ticks): if not invulnerable (`vtable+0x9e8`), calls `Actor::hurt` (`0x17917d0`) with **`2.0f`** damage and resets **`airSupply = 0`**. |
| **Related Water Breathing/Conduit check in Player** | `0x173e790..0x173e836` | When block material is Water (`5`), `!hasEffect(13)`, and `!hasEffect(26)`, scans armor via `0x20f3150(6, item)` (Respiration). |

---

## Remaining Unlocated Minor Details

- Exact C++ constructor literal store of default `0.02f` into `WaterMovementComponent` / `EntityLavaMovementComponent` (runtime read paths `0x70fe5d0` and `0xb32c280` are verified).
- Exact string name of block ID `0x77` (`119`, BSS `0xe018b50`, `fallDistance = 0` handler `0x996fab0`).
- Exact ECS component name of hash `0x68b75d48` checked by `0x1740bb0` (`ctx+0x22` airborne mining-penalty bypass).
- Runtime live-server verification: all findings above are static analysis (`{code}`); no BDS process was executed.
