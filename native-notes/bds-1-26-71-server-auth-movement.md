# BDS `1.26.71.1` Server-Authoritative Movement, Combat, and Block Breaking (Static Analysis)

- **Target binary**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`)
- **File size**: `244,324,208` bytes
- **SHA-256**: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- **PE layout**: PE32+ (`0x020b`), `Machine = 0x8664`, `ImageBase = 0x140000000`, `TimeDateStamp = 0x6b1c5807`, `SizeOfImage = 0x0eb88000`
  - `.text`: RVA `0x00001000`, vsize `0x0b6bf686`, raw `0x00000400`, rsize `0x0b6bf800`
  - `.rdata`: RVA `0x0b6c1000`, vsize `0x028771f4`, raw `0x0b6bfc00`, rsize `0x02877200`
  - `.data`: RVA `0x0df39000`, vsize `0x002b5c30`, raw `0x0df36e00`, rsize `0x00031000`
  - `.pdata`: RVA `0x0e1ef000`, vsize `0x008e8f78`, raw `0x0df67e00`, rsize `0x008e9000`
- **Method**: Static read-only PE/Capstone disassembly (`bedrock_server.exe` was never executed; all addresses below are **RVAs** unless prefixed `0x140...`).
- **Paired wiki pages**: `docs/server/movement-and-fluid-physics.mdx`, `docs/server/protocol-basics.mdx`
- **Verification note**: All items below are **static code findings (`{code}`)** unless explicitly listed under **Unlocated / unverified**. Shipped `server.properties` values were cross-checked read-only against the official BDS `1.26.71.1` archive's `server.properties`.

---

## 1. `server.properties` Movement, Combat, Block-Breaking, Chat & Disable Keys (`PropertiesSettings`)

Key functions:
- `PropertiesSettings` default constructor: RVA `0x7ebf30..0x7ec8f2`
- `PropertiesSettingsLoader::loadPropertiesSettingsFromStream`: RVA `0x816fb0..0x81b4f4` (string locator: `"Couldn't load properties from invalid data stream."` @ `0xbe3ac2f`)
- `PropertiesSettings` diff/telemetry logger: RVA `0x807550..0x808100` (confirms internal field names for `+0x248..+0x288`)
- Parser helpers:
  - `0x812b20`: string comparator wrapping `0xb93d580` (shipped `server.properties` uses `chat-restriction=None` with capital `N`)
  - `0x812bc0`: boolean parser
  - `0x81d350`: signed integer parser (`strtol`, radix `0`)
  - `0x814d20`: float parser (`strtof`)
  - `0x8148d0`: attack-validation enum parser (`"disabled"` -> `0`, `"observe"` -> `1`, `"enforce"` -> `2`)
- Shared default float vector @ `0xb7f21e0`: `[0.85f, 0.5f, 2.5e-05f, 0.005f]` (`0x3f59999a`, `0x3f000000`, `0x37d1b717`, `0x3ba3d70a`), copied into `PropertiesSettings+0x248..+0x257` (`0x7ec258..0x7ec25f`) and also loaded by `0xdbaeb4` and `0xdbb0f2`.

### 1.1 Present Keys, Struct Offsets, Ctor Defaults, and Parser Clamps

| Key | String RVA | Parser site RVA | Struct offset & type | Internal diff name (`0x807550..`) | Ctor default (`0x7ebf30`) | Shipped file | Parser clamp / behavior |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `server-authoritative-movement-strict` | `0xbbb7ed7` | `0x819079..0x81909f` | `+0x278` (`bool`) | `isStrictServerAuthoritativeMovement` | `false` (`0x7ec298`) | `false` | Bool parser `0x812bc0`. |
| `server-authoritative-dismount-strict` | `0xbbb7eb2` | `0x8190b2..0x8190d8` | `+0x279` (`bool`) | `isStrictServerAuthoritativeDismount` | `false` (`0x7ec298`) | `false` | Bool parser `0x812bc0`. |
| `server-authoritative-entity-interactions-strict` | `0xbbb7efc` | `0x8190dd..0x819103` | `+0x27a` (`bool`) | `isStrictServerAuthoritativeEntityInteractions` | `false` (`0x7ec2a1`) | `false` | Bool parser `0x812bc0`. |
| `server-authoritative-entity-attack-request-validation` *(extra)* | `0xbbf28df` | `0x819108..0x819228` | `+0x288` (`uint8`) | `entityAttackRequestValidationMode` | `0` (`disabled`, `0x7ec2be`) | `disabled` | `0x8148d0`: `"disabled"->0`, `"observe"->1`, `"enforce"->2`. Unknown value logs `0xbe29ee0` and sets **`0`**. |
| `server-authoritative-entity-attack-range-validation` *(extra)* | `0xbbf2915` | `0x81914e..0x819400` | `+0x289` (`uint8`) | — | `0` (`disabled`, `0x7ec2be`) | `disabled` | `0x8148d0`: same mapping. Unknown value logs `0xbe29f65` and sets **`0`**. |
| `server-authoritative-entity-attack-range-tolerance` *(extra)* | `0xbc34e92` | `0x819234..0x81951b` | `+0x28c` (`float`) | — | `0.5f` (`0x3f000000`, `0x7ec2c7`) | `0.5` | `strtof` with endptr check (`0x81927f..0x81928b`) and finite non-negative bit check (`0x819291..0x8192c9`). Invalid logs `0xbe29e5f` and resets to **`0.5f`**. Values `> 1.0f` log warning `0xbe44ace` but are **kept as-is**. |
| `server-authoritative-block-breaking` | `0xbc0f41b` | `0x81940c..0x819432` | `+0x280` (`bool`) | `serverAuthBlockBreaking` | `call 0x16f0870` (`0x7ec2a8`, toggle `0x21`) | *(absent)* | Bool parser `0x812bc0`. Ctor reads feature toggle `0x21` (`enable_server_auth_block_breaking` @ `0xbc0f3f9`). |
| `server-authoritative-block-breaking-pick-range-scalar` | `0xbbe0540` | `0x81944b..0x819486` | `+0x284` (`float`) | `serverAuthBlockBreakingPickRangeScalar` | `1.5f` (`0x3fc00000`, `0x7ec2b4`) | `1.5` | `strtof` (`0x814d20`), clamped to **`>= 1.0f`** via `maxss xmm0, [0xb6c1090]` (`1.0f`). No upper clamp in parser. |
| `player-position-acceptance-threshold` | `0xbc3ae36` | `0x819520..0x819567` | `+0x24c` (`float`), derived `+0x254` & `+0x250` | `playerRewindPosThreshold` (`+0x24c`), `playerRewindPosPersuasion` (`+0x254`), `playerRewindPosAcceptance` (`+0x250`) | `0.5f`, derived `0.005f` & `2.5e-05f` (`0x7ec258`) | `0.5` | `strtof`, stores raw `v` to `+0x24c`, stores **`v / 100.0f`** (`[0xb7f22c0]=100.0f`) to `+0x254`, and stores **`(v / 100.0f)^2`** to `+0x250`. **No clamp in parser.** |
| `player-rewind-min-correction-delay-ticks` *(extra)* | `0xbbc7985` | `0x81956c..0x819592` | `+0x259` (`uint8`) | `playerRewindMinCorrectionDelayTicks` | `5` (`0x7ec24f`: `word [+0x258]=0x0502`) | *(absent)* | `0x81d350` (`strtol`), truncated to `uint8` (`mov [rsi+0x259], al`). **No clamp in parser.** |
| `player-rewind-history-size-ticks` *(extra)* | `0xbbc79ae` | `0x819597..0x8195be` | `+0x25c` (`uint16`) | `playerRewindHistorySizeTicks` | `40` (`0x28`, `0x7ec26d`) | *(absent)* | `0x81d350` (`strtol`), truncated to `uint16` (`mov [rsi+0x25c], ax`). **No clamp in parser**; history allocator `0xb346b32..0xb346b4a` clamps to **`[1, 1000]`**. |
| `player-movement-action-direction-threshold` | `0xbc3ad9c` | `0x8195c3..0x8195ee` | `+0x248` (`float`) | `playerMovementActionDirectionThreshold` | `0.85f` (`0x3f59999a`, `0x7ec258`) | `0.85` | `strtof`, stored directly to `+0x248`. **No clamp in parser.** |
| `player-tick-throttled-input-batch-size` *(extra)* | `0xbc136f0` | `0x8195f3..0x81961c` | `+0x268` (`int64`) | `playerTickThrottledInputBatchSize` | `-1` (`0xffffffffffffffff`, `0x7ec246..0x7ec289`) | *(absent)* | `0x81d350` (`strtol`), sign-extended (`cdqe`) to `int64`. **No clamp in parser.** |
| `player-tick-throttled-max-tick-credits` *(extra)* | `0xbbbc1f5` | `0x819621..0x81964a` | `+0x270` (`int64`) | `playerTickThrottledMaxTickCredits` | `-1` (`0xffffffffffffffff`, `0x7ec246..0x7ec297`) | *(absent)* | `0x81d350` (`strtol`), sign-extended (`cdqe`) to `int64`. **No clamp in parser.** |
| `disable-player-interaction` | `0xbbef1b4` | `0x818779..0x81879f` | `+0xee` (`bool`) | — | `false` (`0x7ec0f6`: `qword [+0xe8]=0x10001010000`) | `false` | Bool parser `0x812bc0`. |
| `chat-restriction` | `0xbbedf9d` | `0x819e58..0x819f4b` | `+0x5d8` (`uint8`) | — | `0` (`none`, `0x7ec55d`) | `None` | Matches `"dropped"`->`1`, `"disabled"`->`2`, `"none"`->leaves default `0`; otherwise jumps to error path `0x81ae2e` w/ `0xbc43452`. |
| `disable-persona` | `0xbc5dddf` | `0x819e92..0x819eb8` | `+0x5d9` (`bool`) | — | `false` (`0x7ec55d`) | `false` | Bool parser `0x812bc0`. |
| `disable-custom-skins` | `0xbbc49b7` | `0x819ee0..0x819f06` | `+0x5da` (`bool`) | — | `false` (`0x7ec55d`) | `false` | Bool parser `0x812bc0`. |
| `disable-emote-chat` *(extra)* | `0xbbb95dd` | `0x819f50..0x819f70` | `+0x5db` (`bool`) | — | `false` (`0x7ec55d`) | *(absent)* | Bool parser `0x812bc0`. |

*(Additional initialized bytes inside `PropertiesSettings` `+0x258..+0x260` and the `0x40`-byte structs at `0xdbaeb4`/`0xdbb0f2`: `+0x258 = 2`, `+0x25a = 10` (`0x0a`), `+0x260 = 0`; their property names were not identified in this pass.)*

### 1.2 Removed / Absent Keys in BDS `1.26.71.1`

Full `.rdata` string/case-insensitive pattern scans and the complete `PropertiesSettingsLoader` (`0x816fb0..0x81b4f4`) kebab-case key sweep confirmed **0 hits** for all of the following legacy keys:
- `server-authoritative-movement` (standalone without `-strict` — only `server-authoritative-movement-strict` exists)
- `correct-player-movement`
- `player-movement-score-threshold`
- `player-movement-distance-threshold`
- `player-movement-duration-threshold-in-ms`

---

## 2. `PlayerAuthInputPacket(144)` & `CorrectPlayerMovePredictionPacket(161)`

### 2.1 Packet Identifiers & Layout
- **`PlayerAuthInputPacket` (ID `144` / `0x90`)**:
  - `getName` @ `0x42bc450` (`"PlayerAuthInputPacket"` @ `0xbbb5925`, len `0x15`).
  - Field offsets read by movement correction code (`0x699d760`, `0x26d7de0`):
    - `+0x38..+0x40`: `Vec3 mPos`
    - `+0x54`, `+0x58`: `Vec2` rotation angles compared against entity rotation component `0x75df36b7`
    - `+0x88`: `uint64` `InputData` bitset (bit `0x2d` = `45` tested at `0x26d807c` / `0x26d8171`)
- **`CorrectPlayerMovePredictionPacket` (ID `161` / `0xa1`)**:
  - Vtable @ `0xb9af400` (`getId` @ `0x3be4080` returns `0xa1`, `getName` @ `0x3be4090`, `write` @ `0x3be40b0`, factory `0x1301870`).
  - Serialized fields (`CorrectPlayerMovePredictionPacket::write` @ `0x3be40b0..0x3be42d3`):
    - `+0x30..+0x38`: `Vec3 mPos`
    - `+0x3c..+0x44`: `Vec3 mPosDelta`
    - `+0x48..+0x4c`: `Vec2 mVehicleRotation`
    - `+0x50`: `float mVehicleAngularVelocity` (written only when `byte [+0x54] == 1`)
    - `+0x58`: `uint64 mTick` (`"Input tick"`)
    - `+0x60`: `bool mOnGround` (`"On Ground"`)
    - `+0x61`: `uint8 mPredictionType` (`"PredictionType"` — `"Vehicle or Player Prediction"`)
- **`SyncedPlayerMovementSettings` schema** (`0x2586a60..0x258a12d`): registers `"Rewind History Size"` (`0x2586b3b`) and `"Server Authoritative Block Breaking"` (`0x2586d5f`).
- **ECS correction system registration**: `"TickServerPlayerMovementCorrection"` @ `0x919ac45` (inside `0x918e780..0x91a1f7c`).

### 2.2 Rewind History Buffer Size (`[1, 1000]` Clamp)
- Default `player-rewind-history-size-ticks` = **`40` (`0x28`) ticks** (`PropertiesSettings+0x25c`, `0x7ec26d`; also copied at `0xdbaecb`, `0xdbb10a`).
- In the `ReplayStatePolicy` + history allocator (`0xb346ac0`, lines `0xb346b32..0xb346b82`):
  - `cmp ax, 1; adc eax, 0` raises `0` to **`1`**.
  - `cmp ecx, 0x3e8; mov edi, 0x3e8; cmovb edi, eax` caps at **`1000` (`0x3e8`)** ticks.
  - Clamped `uint16` is stored as `uint64` at `[r14+0x00]` (history buffer capacity).

### 2.3 Correction Decision & `CorrectPlayerMovePredictionPacket` Emission

Verified callers of `CorrectPlayerMovePredictionPacket` vtable `0xb9af400`:
- Packet factory `0x1301870` (caller `0x12e8bf7`)
- Packet/cereal helpers `0x3cee360`, `0x3cee580`, `0x3ceea50`, `0x3cef5e0`
- **Live sender**: `0x699d760..0x699dde8` (called from `0x699ef36`).

Flow in `0x699d760`:
1. If `byte [rsi+0xc] == 1`, computes `distSq = |clientPos - serverPos|^2` (`[rbx+0x38]` vs `[r13]`) and compares against `float [rsi+8]` (`ucomiss xmm0, xmm3; jae 0x699d9a1`). If within tolerance, skips packet emission, accepts client position (calling `0x30690f0` if `[r12+0x200]` is null, clamping `[rax+0x28..0x30]` >= 0), and resets `byte [r15+3] = 0`.
2. Else if `byte [r15] == 1` (forced correction flag), clears `byte [r15+3] = 0` and jumps straight to packet emission (`0x699da31`).
3. Else calls virtual `[r15+0x10]->vtable[+0x10]` = **`ReplayStatePolicy` (`0x26d7de0..0x26d8369`, vtable `0xb9421c0`)**, passing:
   - `byte [r15+3]`: consecutive persuasion counter (`bl`)
   - `qword [r15+0x18]`: current `mTick` (`rsi`)
   - `bool`: `isStrictServerAuthoritativeMovement` from `[rsi+0x18]->vtable[+0x18]` (`bpl`)
   - `PlayerAuthInputPacketPayload*` (`r9`)
   Returns result byte:
   - **`0`**: do nothing
   - **`1`**: apply persuasion/acceptance delta `(adjustedPos - serverPos)` to `[r13+0x18..0x20]` (`0x699dcc0..0x699dce9`)
   - **`2`**: emit `CorrectPlayerMovePredictionPacket` (`0x699da31..0x699dcbb`)

Exact logic inside **`0x26d7de0..0x26d8369`**:
1. **Enabled gate (`0x26d8006`)**: if `byte [rcx+0x2c] == 0`, return `0`.
2. **Minimum correction interval (`0x26d8010..0x26d801f`)**:
   ```c
   if ((currentTick - lastCorrectionTick) <= mMinCorrectionDelayTicks) // uint8 [rcx+0x2d], default 5
       return 0;
   ```
   Because of `jbe` (`<=`), with the default `5` ticks, the minimum spacing between consecutive emitted corrections is **`6` ticks**.
3. **Position distance squared (`0x26d8036..0x26d806d`)**: `distSq = |clientPos - serverPos|^2` (`xmm11`), using entity component `0x1b5d5238`.
4. **Hard mismatch / consecutive persuasion (`0x26d8132..0x26d8167`)**: emits `2` immediately (and stores `lastCorrectionTick = currentTick`) if:
   - `distSq > 1e-7f` (`0xb892d50`) **and** `consecutivePersuades >= byte [rcx+0x2e]`, **or**
   - `distSq > float [rcx+0x20]`.
5. **Input bit `0x2d` (`45`) rotation check (`0x26d807c..0x26d812b`, `0x26d8171..0x26d8254`)**: when `InputData` bit `0x2d` is set, wraps both client (`[r9+0x54..0x58]`) and server (`0x75df36b7`) angles to `[-180, 180)` using `180.0f`/`360.0f` (`0xb7f9860`/`0xb7f9864`), computes component difference, and compares against `float [rcx+0x20]`; emits `2` if exceeded.
6. **External-position grace period (`0x26d8178..0x26d818d`)**: if `byte [rcx+0x18] == 1` (set by vtable `+0x18` @ `0x26d8370`) and `(currentTick - [rcx+0x10]) < 21` (`0x15`, i.e., `<= 20` ticks), returns `0`.
7. **Acceptance threshold (`0x26d8259..0x26d82bb`)**: if `distSq < float [rcx+0x24]` (tagged `"3 ReplayState packet pos"` @ `0xbbc21e1`), returns `1` with `clientPos` and resets `consecutivePersuades = 0`.
8. **Strict mode vs persuasion (`0x26d82c0..0x26d8364`)**:
   - If `bpl != 0` (`server-authoritative-movement-strict=true`), returns **`2`** (emits `CorrectPlayerMovePredictionPacket`).
   - Else if `distSq <= 1e-7f` or `persuasion <= 0.0f` (`[rcx+0x28]`), returns `0`.
   - Else computes `frac = min(sqrt(distSq), persuasion) / sqrt(distSq)` and `acceptPos = serverPos + (clientPos - serverPos) * frac` (tagged `"3 ReplayState acceptPos"` @ `0xbbc22c2`), increments `consecutivePersuades`, and returns `1`.

### 2.4 Packet Construction / Vehicle Handling (`0x699da31..0x699dcbb`)
- Queries ECS component hash `0xf95d258f`:
  - If present: sets `mVehicleRotation = (0, 0)`, `hasAngularVelocity = false`, **`mPredictionType = 0`**.
  - If absent: copies `mVehicleRotation` from `rbp` (`[rsp+0x78]`-adjacent lookup) when non-null, sets `mVehicleAngularVelocity = [rdi+8]` and `hasAngularVelocity = true` when `rdi` is non-null, and sets **`mPredictionType = 1`**.
- Queries ECS component hash `0xc29078a0` to populate `mOnGround` (`[rsp+0xb8]`).
- Copies `mTick = [r15+0x18]` (`[rsp+0xb0]`).
- Sends the stack-constructed `CorrectPlayerMovePredictionPacket` via `PacketSender` vtable `+0x30` (`0x699dcb5`).
- Clears `byte [r15] = 0` and `byte [rsi+0xc] = 0` after handling.

---

## 3. Pick-Range Validation Constants

- **`getPickRange` (`0x2b1c550..0x2b1c5c4`)**, called by `ItemUseOnActorInventoryTransaction::handle` (`0x3a6fe4d`, `0x3a6fe63`, `0x3a6ffb7`):
  - Queries player game type via `0x29f5510`:
    - `GameType == 1` (Creative), **or** `GameType == 5` with `[rcx+0x468] == 1` -> **`12.0f`** (`0xb89fa54`).
    - All other game types (including Survival, Adventure, and `-1`) -> **`6.7f`** (`6.699999809265137f` @ `0xb8f6390`).
  - Preceding distance check inside `ItemUseOnActorInventoryTransaction::handle` (`0x3a6fda3`) also compares Euclidean distance against **`6.0f`** (`0xb7778ac`): if `<= 6.0f`, enters the `getPickRange` comparison branch (`0x3a6fe38..0x3a6fe56`).
  - Error log string: `"ItemUseOnActorInventoryTransaction::handle - InventoryTransactionError::StateMismatch playerDistanceToEntity = "` + `", maxPickRange = "` (`0xbe6e2c5`).
- **`ItemUseInventoryTransaction::handle` (`0x3a6c816..0x3a6c8c7`)**:
  - Reads base pick range from virtual slot `+0x40` on the transaction context wrapper (`0x3a6c820..0x3a6c82e`).
  - Adds a fixed wiggle margin of **`0.5f`** (`0xb78ff70`, `0x3a6c86f`) before comparing Euclidean distance from block pos to `[rbp+0x180]`, rejecting when `distance > maxPickRangeWithWiggle` and `!isSenderAuthority`.
  - Error log fragment: `", maxPickRangeWithWiggle = "` (`0xbe6e2a9`).

---

## 4. Unlocated / Unverified

- **Runtime verification**: `bedrock_server.exe` was never executed; all findings above are static (`{code}`) only.
- **`server-authoritative-block-breaking` ctor default value**: `0x16f0870` reads feature toggle `0x21` (`enable_server_auth_block_breaking`, registered @ `0xa6f9b0..0xa6fac2` with `r8d=0x28`, `[rsp+0x28]=1`, `[rbp+0x1d89]=1` passed to `0xa76d00`) and follows parent chain `+0x238`, returning `byte [rcx+0x10]`; the final resolved default boolean was not statically traced through `0xa76d00` and parent toggles.
- **`ReplayStatePolicy` field initialization mapping**: The exact copy mapping from `PropertiesSettings` (`+0x248..+0x25c`) into the `0x14`-byte struct passed to `0x26cfd80` / `0xb346ac0` (and copied into `ReplayStatePolicy+0x20..+0x30`) was not traced in full. In particular, the default values of `[rcx+0x20]`, `[rcx+0x2c]`, and `[rcx+0x2e]` (and whether `0x250`/`0x254` feed `+0x24`/`+0x28` directly) were not proven in this pass.
- **Unidentified `PropertiesSettings` bytes**: `+0x258` (`2`), `+0x25a` (`10`), `+0x260` (`0`).
- **Downstream consumers not traced**: runtime usage sites of `server-authoritative-block-breaking-pick-range-scalar` (`+0x284`), `player-movement-action-direction-threshold` (`+0x248`), `player-tick-throttled-input-batch-size` (`+0x268`), `player-tick-throttled-max-tick-credits` (`+0x270`), `server-authoritative-dismount-strict` (`+0x279`), `server-authoritative-entity-interactions-strict` (`+0x27a`), and `server-authoritative-entity-attack-*` (`+0x288`, `+0x289`, `+0x28c`).
- **`PlayerAuthInputPacketPayload::InputData` bit `0x2d` (`45`)**: exact enum name not verified in this pass.
- **ECS component names** for hashes `0x1b5d5238`, `0x75df36b7`, `0xf95d258f`, `0xc29078a0`, `0x256b41f6`, `0x98e40c0e` were not resolved to type strings in this pass (and consequently the `mPredictionType` `0` vs `1` mapping for `0xf95d258f` presence/absence is recorded structurally without naming the component).
- **`getPickRange` (`0x2b1c550`)**: meaning of virtual call `[rcx+0x468]` for `GameType == 5` and exact `ItemUseInventoryTransaction` base pick range (`[vtable+0x40]`) were not traced.
- **`PlayerAuthInputPacket` full wire serializer**: not read in this pass.

---

## 5. Repeatable Locators Summary

| Target | Exact locator |
| --- | --- |
| `PropertiesSettings` ctor | Callers of `0x7ebf30` (`0x7ec246..0x7ec2d0` for movement/auth block) |
| `PropertiesSettingsLoader` | `"Couldn't load properties from invalid data stream."` @ `0xbe3ac2f` -> fn `0x816fb0` (`0x819079..0x81964a`) |
| `PropertiesSettings` diff names | `"serverAuthBlockBreaking"` @ `0xbc0f448` -> `0x807571..0x808092` |
| Shared movement float defaults | `movaps xmm0, [0xb7f21e0]` (`[0.85, 0.5, 2.5e-5, 0.005]`) @ `0x7ec258`, `0xdbaeb4`, `0xdbb0f2` |
| `attack-validation` enum parser | `0x8148d0` (`"disabled"->0`, `"observe"->1`, `"enforce"->2`) |
| `enable_server_auth_block_breaking` | `0xbc0f3f9` -> registration `0xa6f9b0..0xa6fac2`; getter `0x16f0870` (toggle ID `0x21`) |
| `CorrectPlayerMovePredictionPacket` | Vtable `0xb9af400`; `getId` `0x3be4080` (`0xa1`); `write` `0x3be40b0`; factory `0x1301870` |
| Emission / send path | Vtable xref `0x699dc3b` -> `0x699d760..0x699dde8` <- `0x699ef36` |
| `ReplayStatePolicy` decision fn | `"3 ReplayState packet pos"` @ `0xbbc21e1` -> `0x26d7de0..0x26d8369` (vtable `0xb9421c0`) |
| Rewind history `[1, 1000]` clamp | Vtable xref `0xb346b0f` -> `0xb346b32..0xb346b4a` |
| `getPickRange` (`6.7f` / `12.0f`) | `", maxPickRange = "` @ `0xbe6e2c5` -> `0x3a6fe4d` -> `0x2b1c550` |
| Block wiggle margin (`+0.5f`) | `", maxPickRangeWithWiggle = "` @ `0xbe6e2a9` -> `0x3a6c816..0x3a6c8c7` |
| Movement correction system | `"TickServerPlayerMovementCorrection"` @ `0xbbee47d` -> `0x919ac45` |
