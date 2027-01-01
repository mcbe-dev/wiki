# Client `1.26.71.1` Custom Blocks, Hashing, Resource DAG & `TextureAtlas` Internals

- **Target binary (Client)**: Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`, read-only)
  - File size: `342,161,224` bytes | `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C57C1`
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
- **Cross-check binary (BDS)**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`, read-only)
  - File size: `244,324,208` bytes | SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- **Method**: Static read-only PE / `.pdata` / Capstone x64 disassembly (`Minecraft.Windows.exe` and `bedrock_server.exe` were never executed or modified). Bare RVAs are offsets from `ImageBase = 0x140000000`.
- **Baseline reference**: `native-notes/client-1-26-71-join-loading-bottlenecks.md` (not duplicated here; corrections are explicitly called out).
- **Evidence tagging**: Verified static findings are tagged **`{code}`**. Design tradeoffs and workarounds derived from those paths are tagged **`{recommendation}`** or **`{inference}`**. Unlocated items are listed honestly in Section 6.

---

## 1. Custom Block Definition, Permutation & `StartGamePacket` Pipeline

### 1.1 `StartGamePacket` Client Handler Call Graph `{code}`

- `ClientNetworkHandler::handle(StartGamePacket)` spans RVA `0x3f0a740..0x3f0f651` (`78` unique direct `call` targets, **zero `TaskGroup` or worker-pool dispatches** inside the handler body).
- Notable direct callees verified in this pass:
  - `0x3f0e8ef` -> **`0x4d524d0..0x4d52725`** (`BlockTypeRegistry` `XXH64` checksum over RB-tree of `BlockType` and every `BlockPermutation` vector `[block+0x228, block+0x230)` — `O(B log B + P)` single-threaded).
  - `0x3f0e903`: compares local checksum against `qword[StartGamePacket + 0x680]`; mismatch disconnects with `"BlockTypeRegistry checksums did not match between server and client"` (`.rdata` `0x10837112`).
  - `0x3f0ee0a` -> `0xa2ca9e0..0xa2caa84` (small `0xa4`-byte helper followed by vector count passed to `0x75af140`).
  - `0x3f0b9b9..0x3f0b9da`: copies three consecutive flag bytes from the packet into the local settings struct (`[rbp + 0xaa0..0xaa2]`):
    - `byte[packet + 0x68a]` -> `[rbp + 0xaa0]`
    - `byte[packet + 0x688]` -> `[rbp + 0xaa1]` (`BlockNetworkIds Are Hashes`, proved in Section 2.1)
    - `byte[packet + 0x689]` -> `[rbp + 0xaa2]`
  - `0x3f0e170..0x3f0e1b9`: when `byte[packet + 0x688] == 1` and `[rdi + 0x828] != nullptr`, copies `0x22` bytes of header fields plus `0x84` bytes (`0x3f0e1b3: mov r8d, 0x84; call 0x1500f1fe0`) into `[rdi + 0x828] + 0x40`.
  - `0x3f0e1fd` -> `0x6b21540` (copies SSO `std::string` at `[rcx + 0x5f0]`).
- **Second caller of `0x4d524d0` (Client)**: `0x767b3a8` inside **`0x767b040`** (integrated/local server world-start path). At `0x767b3f8`, the code advances a packet pointer by **`add rax, 0x30`**, independently confirming the `0x30`-byte `Packet` base header before `StartGamePacketPayload`.

### 1.2 Block Definition & Permutation Parsing Chain (Client & BDS) `{code}`

| Stage | Client `1.26.71.1` | BDS `1.26.71.1` | Verified Behavior |
| --- | --- | --- | --- |
| Legacy/top-level loader | `0xa2f4de0..0xa2f5472` | `0x41420d0..0x4142762` | Anchor: `"Block definition parsing failed"` (`Client 0x10925ef6` / `BDS 0xbc42a64`), `"BlockDefinition legacy parser expects jsonString input format"` (`BDS 0xbbb9340`) |
| Document parser | `0xa2d5d00..0xa2d86df` (`0x29df` B, caller `0xa2f516e`) | `0x41225f0..0x4124fc8` (`0x29d8` B, caller `0x414245e`) | Parses `"minecraft:block"`, `"format_version"`, `"description"`, `"properties"`, `"states"`, `"permutations"`, `"condition"`, `"components"`, `"events"` |
| Permutation array parser | `0xa2d9990..0xa2dd2a5` (caller `0xa2d8522`) | `0x4126280..0x4129b70` (caller `0x4124e12`) | Per-entry JSON check, Molang `"condition"` parse, linear scan for `"minecraft:unit_cube"`, component bitmask `0x20220` walk; no `TaskGroup` calls |
| Registry checksum (`O(B log B + P)`) | `0x4d524d0..0x4d52725` (callers `0x3f0e8ef`, `0x767b3a8`) | Not matched by client error string | Walks `std::map` of `BlockType`, then every permutation pointer `[block+0x228, block+0x230)` running virtual serialize + `XXH64(..., 0)` |

- **Disambiguation (do not confuse with block properties)**: BDS `0x2ab89d0..0x2aba276` (caller `0xa288ad` in `0xa28320`) enforces a hard cap of **`0x20` (`32`)** entries (`cmp rax, 0x400; jbe ...; mov qword [rsp+0x20], 0x20`, `"Error loading properties - Too many properties on the definition (Limit is %d)"` @ `0xbe5f9dc`). Its inner parser reads `"type"` (`"int"`, `"float"`, `"bool"`) and `"client_sync"` (`0x2ab9df5`) — this is the **actor/entity properties** limit (`32`), **not** a custom block state limit `{code}`.
- **Complexity summary `{code}` / `{inference}`**:
  - Definition & permutation validation scales linearly with JSON permutation entries `E` (plus Molang compile cost per `"condition"` and linear component scan for `"minecraft:unit_cube"`).
  - Synchronous `StartGamePacket` checksum (`0x4d524d0`) scales as **`O(B log B + P)`** where `P = sum(cartesian permutations per block)`. A block with `k` states of cardinalities `n_1, ..., n_k` contributes `product(n_i)` permutations even if only a few visual combinations exist.

---

## 2. `block-network-ids-are-hashes` Cereal Binding & FNV-1a Audit

### 2.1 Proof Linking `"BlockNetworkIds Are Hashes"` to `StartGamePacket + 0x688` `{code}`

This closes the open question from `client-1-26-71-join-loading-bottlenecks.md`:

- **Shared Cereal registration**: `"BlockNetworkIds Are Hashes"` (length `0x1a`, field hash `0xf6b274c6`) is registered in both binaries:
  - **Client**: `0x6b1f33f..0x6b1f374` inside `0x6b1c440` (`"StartGamePacketPayload"` @ `0x6b1d78c`, parent `"StartGamePacket"` @ `0x6b1ac30..0x6b1ac6f`).
  - **BDS**: `0x258995f..0x2589994` inside `0x2586a60` (`"StartGamePacketPayload"` @ `0xbc48321`, parent `"StartGamePacket"` @ `0x2585250..0x258528f`).
- **Bound `entt::meta` getter/setter wrappers** (immediately preceding the field registration, type hash `0x2cdcc971` = `StartGamePacketPayload`, property type hash `0xc894953d` = `bool`):
  - **Client getter `0x6c50bb0`** (`0x6b1f2f2`) -> **`0x6c50d04: mov byte ptr [rsi + 0x658], al`**
  - **Client setter `0x6c50dc0`** (`0x6b1f300`) -> **`0x6c50e63: add rbx, 0x658`**
  - **BDS getter `0x26c65b0`** (`0x2589912`) -> **`0x26c6704: mov byte ptr [rsi + 0x658], al`**
  - **BDS setter `0x26c67c0`** (`0x2589920`) -> **`0x26c6863: add rbx, 0x658`**
- **Header offset reconciliation**:
  - `sizeof(Packet)` header = `0x30` (verified at Client `0x767b3f8`: `add rax, 0x30`).
  - **`0x658 + 0x30 = 0x688`** -> **`StartGamePacket + 0x688` is proven to be `StartGamePacketPayload::mBlockNetworkIdsAreHashes` (`bool`)**.

### 2.2 BDS Configuration & Propagation `{code}`

- `server.properties` key `"block-network-ids-are-hashes"` (`0xbbcdb97`) parsed at BDS `0x819fe1..0x81a00b` into **`PropertiesSettings + 0x5e9`**, default **`1` (`true`)** at `0x7ec572`.
- All direct BDS reads of `PropertiesSettings + 0x5e9`:
  - `0x7f4f98..0x7f4fa2` (inside `0x7ed280`): `movzx eax, byte ptr [r9 + 0x5e9]; inc al; mov byte ptr [rbp + 0x1b9e], al` (`0 -> 1`, `1 -> 2` optional/enum encoding), passed by pointer at `0x7f5a95` (`[rdi + 0x70]`).
  - `0x808aa1` (inside `0x806590`): emits/serializes `"blockNetworkIdsAreHashes"` (`0xbbcdbb4`).
- Feature/toggle registration in BDS `0xa6c3d0` (`0xa70004..0xa7007c`): `"block_network_ids_are_hashes"` (`0xbbcdb7a`), display name `"Enable 32-bit Hash Block Network IDs"` (`0xbbd0136`), default `byte [rbp + 0x1d81] = 1` (`0xa70038`).

### 2.3 Exact Canonical Block-State NBT FNV-1a-32 Function (`BDS 0x3279780`, `Client 0x4c963e0`) `{code}`

Located via unsigned-byte (`movzx`) FNV-1a scan (`prime = 0x01000193`, `basis = 0x811c9dc5`) — both binaries emit **byte-for-byte identical size `0x31a` and `2` direct callers**:

- **BDS `0x3279780..0x3279a5f`** (callers `0x32795ce` in `0x3279460`, `0x327d713` in `0x327d2f0`).
- **Client `0x4c963e0..0x4c966fa`** (callers `0x4c9622e`, `0x4c9a803`).

Verified algorithm (from BDS `0x3279780..0x3279a5f`):
1. Allocates a fresh temporary `CompoundTag` on the stack (`[rbp + 0x58]`, vtable `0xb93b9f0`, `0x70`-byte head node).
2. Looks up `"name"` (`0xbc273d9`) in `Block::mSerializationId` (`[this + 0xf8]`) via `0x25206a0`, clones it (`vtable + 0x48`), and inserts `"name"` (`0x656d616e`) via `0x251f2e0`.
3. Looks up `"states"` (`0xbbca9e8`) in `[this + 0xf8]`, clones it, and inserts `"states"`. (**`"version"` is deliberately stripped** — only `"name"` and `"states"` contribute to the network hash.)
4. Serializes the temporary `CompoundTag` to Little-Endian NBT bytes in a `std::string` (`[rbp + 0x30]`, `call 0x25226f0`).
5. Computes **8-way unrolled unsigned-byte 32-bit FNV-1a** (`0x3279936..0x32799f5`):
   - Basis: `esi = 0x811c9dc5` (also returned for empty buffer at `0x32799ff`).
   - Per byte (8× unrolled + scalar tail): `movzx r9d, byte ptr [rbx]; xor r9d, esi; imul r9d, r9d, 0x1000193`.
6. Frees the temporary `std::string` and `CompoundTag`, returning `uint32_t` in `eax`.

**Critical performance finding on `block-network-ids-are-hashes=false` `{code}`**:
- In BDS `0x3279460` (`0x32795bd..0x32795e4`) and `0x327d2f0` (`0x327d6fb..0x327d719`), **both** the 64-bit hash (`0x2521e00` -> `[block + 0x110]`) **and** the 32-bit canonical NBT FNV-1a hash (`0x3279780` -> `[block + 0x118]`) are computed **unconditionally** when constructing/rebuilding every `Block` permutation — there is **no `PropertiesSettings + 0x5e9` guard** inside `0x3279780` or `0x3279460`.
- Therefore, setting `block-network-ids-are-hashes=false` does **not** eliminate the per-permutation `CompoundTag` clone + Little-Endian NBT serialize + FNV-1a-32 allocation/hash cost at registry build time.

*(Background scan counts: `52,962` prime / `26,926` basis / `5,217` combined fragments in Client; `41,215` / `22,040` / `4,435` in BDS — mostly inlined `entt::meta`/Cereal/`HashedString` hashes. Example signed-byte `HashedString` loop: Client `0xc9ef7a0..0xc9ef7f8` hashing `"Rendering_BlockTessellator"`. BDS `0x32a0e70` initializes static `HashedString` entries for `"minecraft:air"`, `"minecraft:unknown"`, `"minecraft:client_request_placeholder_block"`. BDS `0x38520c0` and `0x3854450` use `XXH64` for `"block_match"` / `"block_rule"` / `"block_tag_rule"` / `"actor_rule"`.)*

---

## 3. Resource Load Dependency DAG, `BlockGraphics` & Block Geometry Tessellation

### 3.1 Correction to Baseline: `0x1b73600` Is `ResourceLoadManager` DAG Setup `{code}`

In `client-1-26-71-join-loading-bottlenecks.md`, `0x1b73600` was loosely labeled as a `"BlockGraphics"` constructor/setup anchor. Static disassembly of `0x1b73600..0x1b75345` proves it actually configures the **client `ResourceLoadManager` task queues and full resource-load dependency DAG**:

- **Task groups initialized**:
  - `"Main Thread"` (`0x1b736dd`, `call 0x14112d000`, stored at BSS `0x139d73e0` and `[mgr + 0x20]`).
  - `"resource dispatch"` (`0x1b73991`, `call 0x14112ec50`, stored at `[mgr + 0x70]`).
- **Node registration helper**: `0x1b75e10(mgr, name_sv, deps_vec, type_id, ...)` — note `0x1b75e60` tests for sentinel dependency **`0x2b` (`All`)**, which acts as a full-barrier wait.
- **Verified key stages in registration order** (showing `id`, name, and explicit dependency IDs):

| `ResourceLoadType` ID | Name | Explicit Dependencies | Registration Site |
| --- | --- | --- | --- |
| `0x05` | `Geometry` | `[]` | `0x1b73d97` |
| `0x23` | `BlockCulling` | `[]` | `0x1b73e11` |
| `0x0c` | `Material` | `[]` | `0x1b74366` |
| `0x01` | `Texture` | `[]` | `0x1b743e9` |
| `0x0b` | `Tessellator` | `[]` | `0x1b745c1` |
| `0x17` | `ClientInstanceLoadResources` | `[]` | `0x1b74690` |
| **`0x06`** | **`TerrainAtlas`** | **`[0x01]` (`Texture`)** | `0x1b7475b` |
| **`0x07`** | **`ItemAtlas`** | **`[0x01]` (`Texture`)** | `0x1b74826` |
| **`0x08`** | **`AnimatedAtlas`** | **`[0x01]` (`Texture`)** | `0x1b748f1` |
| `0x26` | `BlockThumbnailAtlas` | `[]` | `0x1b749c0` |
| **`0x0a`** | **`BlockGraphics`** | **`[0x06]` (`TerrainAtlas`)** | `0x1b74a8b` |
| `0x18` | `ItemRenderer` | `[]` | `0x1b74b5d` |
| `0x19` | `DynamicTextures` | `[]` | `0x1b74c2f` |
| **`0x27`** | **`TextureShift`** | **`[0x06]` (`TerrainAtlas`)** | `0x1b74ce5` |
| `0x1a` | `LevelRenderer` | `[]` | `0x1b74da2` |
| `0x1c` | `FoliageColors` | `[0x01]` (`Texture`) | `0x1b74f0b` |
| `0x1e` | `FinalizeLoad` | **`[0x2b]` (`All` barrier)** | `0x1b75138` |
| `0x29` | `ResourceLoadType::ServerLevelLoad` | (registered in `0x20a31f0`) | `0x20a32b9` |
| `0x2a` | `ResourceLoadType::ServerLevelAssignResults` | `[0x29]` (registered in `0x20a31f0`) | `0x20a335d` |

Other nodes registered in `0x1b73600`: `ActorAnimationController (0x14)`, `ActorAnimation (0x13)`, `RenderController (0x16, dep=[0x0c])`, `MaterialDescription (0x15)`, `Lighting (0x20)`, `ParticleEffect (0x1f)`, `ActorResourceDefinition (0x0e)`, `UIDefinitions (0x0f)`, `UIDefinitionReferences (0x10, dep=[0x0f])`, `UIDefinitionReports (0x11)`, `UIDefinitionResults (0x12, dep=[0x11])`, `Sound (0x02)`, `MusicDefinition (0x03)`, `OfflineMusicPacks (0x28)`, `FontGlyph (0x09)`, `Localization (0x04)`, `ParticleStaticResources (0x1b)`, `Seasons (0x0d)`, `ClearAndResetFontData (0x1d)`.

**Critical path `{code}`**: `Texture (0x01)` -> `TerrainAtlas (0x06)` -> `BlockGraphics (0x0a)` & `TextureShift (0x27)` -> `FinalizeLoad (0x1e, barrier 0x2b)`. Every extra block texture, atlas tile, or mipmap level delays **`TerrainAtlas`**, which directly stalls **`BlockGraphics`** and **`FinalizeLoad`**.

### 3.2 Block Geometry Tessellation & `bone_visibility` `{code}`

- **Block geometry tessellation validator/worker**: **`0x7b11d70..0x7b13b83`** (`0x1e13` B, callers `0x605fbfc` in `0x605f860` and `0x7b15f39` in `0x7b146a0`):
  - Requires baked material data (`"A block must have baked material data in order to tessellate!"` @ `0x7b1296a`).
  - Requires a geometry component (`"A block must have a geometry component in order to tessellate!"` @ `0x7b12ab9`).
  - Requires a valid schematic (`"A block must have a valid schematic in order to tessellate!"` @ `0x7b12da1`).
  - Caller `0x605f860` is invoked from `0x7b0f230` (`0x7b0f4c5`) and `0x5f1b460` (`0x5f1bc66`, string `"ui_item"`). This confirms custom block geometry tessellation is invoked both on-demand for UI/item thumbnails and by the block-mesh path (`0x7b0f230`), rather than inside `StartGamePacket` (`0x3f0a740`).
- **`Rendering_BlockTessellator`**: telemetry/hash tag inside `0xc9e2640..0xc9f7b63` (`0x15523` B, caller `0xa0010eb`).
- **`bone_visibility` validator**: `0x710a660..0x710aacb` (vtable slot `0x1059f3f0`), error string `"bone_visibility | %s: Only boolean values are supported for bone visibilities..."` (`0x10b7f53b`).

---

## 4. `TextureAtlas` Pipeline: Clamping, Mipmaps, `16,384` Cap & Two-Phase Callbacks

### 4.1 Verified Call Chain `{code}`

```text
0x11ec380
  |-- 0x11efee4: "textures/terrain_texture.json" -> 0x33028a0 (0x210-B TextureAtlas, "atlas.terrain")
  |-- 0x11f008c: "textures/item_texture.json"    -> 0x33028a0 (0x210-B TextureAtlas)
         |
         v
0x3303cc0 / 0x3306f30
  -> 0x3304460..0x3306372 (JSON metadata parser: padding +0xf8, num_mip_levels +0xfc)
       |
       +-> 0x3306295 -> 0x33098c0..0x33119a6 (0x80e6 B atlas builder & callback factory)
             |
             |-- 0x3309972: clamp num_mip_levels >= 1 (0 -> 1!)
             |-- 0x330b936: call 0x3315670 -> device max dim query, cap at 0x4000 (16,384 px)
             |-- 0x330bf8e: call 0x4a29880 -> TextureDescription mip pyramid size calc
             |-- 0x3310a6e: package build lambda 0x3350940 (vtable 0x1040d210, size 0x1a8 B)
             |                |-- 0x4a2e290 (0xd6b B)
             |                |-- 0x4a2aab0 (0x11a0 B, SIMD float filter xmm6..xmm15)
             |                +-- 0x3355700 (0x516 B)
             +-- 0x3310f4a: package upload lambda 0x3355cc0 (vtable 0x1040d228, size 0xb8 B)
                              +-- _createBuildAtlasCallbacks -> 0x4b9af70 (mce::TextureGroup)
```

### 4.2 Exact Defaults, Clamps & Constants `{code}`

- **`TextureAtlas` ctor (`0x33028a0`)**:
  - Allocates/initializes `padding` (`[this + 0xf8]`) = `0`, `num_mip_levels` (`[this + 0xfc]`) = `0` (JSON parser `0x3304b89` defaults absent key to `1`), `[this + 0x118]` = `1`.
- **`num_mip_levels: 0` is silently clamped to `1`** (both places!):
  - At `0x3309972..0x330997e`:
    ```asm
    mov  eax, dword ptr [rcx + 0xfc]   ; num_mip_levels
    cmp  eax, 1
    adc  eax, 0                        ; if eax == 0 -> CF=1 -> eax = 1
    mov  dword ptr [rcx + 0xfc], eax
    ```
  - At `0x4a298d8..0x4a298eb` (inside `0x4a29880`): repeats `cmp edx, 1; adc edx, 0` and stores `mMipCount = enableMips ? max(1, num_mip_levels) : 1` at `[TextureDescription + 0x44]`.
  - In this convention, **`1` = single base level (mip 0 only, no downsampled pyramid)**. Setting `num_mip_levels: 0` does **not** disable the base level or beat `1`; setting `num_mip_levels: 4` allocates and computes 4 pyramid levels (`sum_{m=0}^{3} (tileArea >> (2*m))` computed via SIMD `psrld` loop at `0x4a29930..0x4a29998`, ~`1.33×` base texel memory and fill work).
- **Power-of-two mip alignment & `16,384` px hard ceiling (`0x330b90e..0x330b972`)**:
  - `esi = max([atlas + 0x118], [atlas + 0xfc])`
  - `alignment = max(2 << (esi - 1), [atlas + 0xfc])` (stored at `[rbp + 0x14c8]`)
  - Calls `0x3315670` (reads service `0x13980cf8` vtable `+0xc8`), then:
    ```asm
    mov  ecx, eax
    shr  ecx, 1                ; device_max / 2
    cmp  eax, 0x4000           ; 16,384 px
    mov  r13d, 0x4000
    cmovb r13d, ecx            ; r13d = (device_max < 16384) ? (device_max / 2) : 16384
    ```
  - **Atlas overflow / oversized-tile downscale loop (`0x330bc1d..0x330bd8a`)**:
    - Computes `maxTileDim = max(16, min(device_max / 2, 16384) - 2 * mipAlign)` (`sub r13d, eax; cmp r13d, 0x11; mov eax, 0x10; cmovb r13d, eax`).
    - For each `0x68`-byte tile group, computes dimensions into `[r14 + 0x5c]` / `[r14 + 0x60]` via `0x33169a0`.
    - If **either** `width > maxTileDim` or `height > maxTileDim`, **does not split atlas pages or log an error** — it **halves both dimensions (`shr ecx, 1; shr eax, 1`) in a loop** (`0x330bd70..0x330bd7c`) until both fit, stores them back at `[r14 + 0x5c/+0x60]`, and then **sorts** all `0x68`-byte tile groups (`0x3372650` insertion sort / `0x3372b00` introsort) before packing.
  - Renderer capabilities telemetry (`0xbdca80`) separately logs `"maxTextureSize"` (`0xbdd4ae`, BSS `0x13a5db38`) and `"maxTextures"` (`0xbdd61a`, BSS `0x13a5db54`).
- **Two-phase async-capable execution (`0x3310a6e..0x33111c4`)**:
  - `0x33098c0` does **not** execute the image blit/filter or GPU upload inline; it constructs **two `std::function<void()>` closures** and writes them to caller out-parameters (`[rbp + 0x1340]` = `rdx`, `[rbp + 0x1468]` = `r8`):
    1. **CPU build closure (`0x3350940..0x3353c90`)**: composites source `cg::ImageBuffer` tiles into the atlas image buffer using `0x4a2e290`, the SIMD float filter kernel `0x4a2aab0`, and `0x3355700`. Notice `0x3350940` calls **zero** internal `TaskGroup` dispatches — each atlas builds **serially inside that closure**.
    2. **GPU upload / finish closure (`0x3355cc0..0x33561fe`, `_createBuildAtlasCallbacks`)**: validates every mip/layer/face byte size against `cg::ImageBuffer` dimensions and uploads/registers the texture via `0x4b9af70` (`mce::TextureGroup`).
  - Related atlas keys also located: `AtlasTile_{}` (`0xcc1f282`), `MaterialTerrainTextureAtlas` (`0x4b58e30`), `textures/flipbook_textures.json` (`0x1192a5d`, `0x62067de`, `0xca7cb10`).

---

## 5. Concrete Workarounds Backed by Verified `1.26.71.1` Code Paths

| Workaround | Verified Backing (`{code}`) | Action (`{recommendation}` / `{inference}`) |
| --- | --- | --- |
| **1. Collapse block permutations via `bone_visibility` / single geometry** | `0x4d524d0` runs synchronously inside `StartGamePacket` (`0x3f0a740`) in `O(B log B + P)` across every permutation; `0xa2d9990` / `0x4126280` parses Molang `condition` + linear-scans `minecraft:unit_cube` per permutation; `bone_visibility` (`0x710a660`) evaluates boolean expressions on a single geometry. | Replace Cartesian state products with fewer states driving `bone_visibility` toggles on one shared geometry (or `material_instances` swaps). Every `10×` drop in total permutations `P` cuts `0x4d524d0` hashing work by `~10×`. |
| **2. Delegate high-variant decorative props to entities / attachables** | Custom block permutations pay synchronous `O(P)` cost on **every join** even when unrendered; `0x7b11d70` tessellation runs only for blocks needing geometry/UI thumbnails. | Use one lightweight collision/base block + entity or attachable visual for furniture, signs, plants, and multi-variant props instead of exploding block states. |
| **3. Set `num_mip_levels: 1` (not `0`) & `padding: 0` when mips/bleeding aren't needed** | `0x3309972` and `0x4a298d8` both **clamp `num_mip_levels < 1` to `1`**; `0x4a29880` accumulates mip pyramid texels for `m = 0..M-1`; `padding` (`[+0xf8]`) defaults to `0` and feeds `0x4a29880` (`r9d`). | Use `num_mip_levels: 1` explicitly on UI/item atlases (`item_texture.json`) or packs that don't require mipmaps to avoid wasting ~`33%` pyramid area/filtering work in `0x4a2aab0`. Keep `padding: 0` unless mip bleeding actually occurs (with `num_mip_levels > 1`). |
| **4. Deduplicate atlas tiles & keep textures power-of-2 within device limits** | `0x330b90e..0x330b972` aligns tiles to `max(2^(max-1)*2, num_mip_levels)` and caps atlas sizing at `min(device_max / 2, 16384)` (or `16384`); `TerrainAtlas (0x06)` runs serially inside `0x3350940` and blocks `BlockGraphics (0x0a)`, `TextureShift (0x27)`, and `FinalizeLoad (0x1e)`. | Reference identical PNG paths under one short name in `terrain_texture.json` / `item_texture.json` instead of registering duplicate aliases. Downscale unnecessarily huge custom block/item PNGs (e.g., `128x128`/`512x512` -> `16x16`/`32x32`), which shrink atlas area **quadratically** (`4×–256×`). |
| **5. Keep `terrain_texture.json` lean & avoid excess `flipbook_textures.json` frames** | `0x11ec380` parses both `terrain_texture.json` and `item_texture.json` at init, and `TerrainAtlas (0x06)` gates `BlockGraphics (0x0a)` and `FinalizeLoad (0x1e)` in `0x1b73600`. | Prune unused template entries from `terrain_texture.json` and `item_texture.json`; limit `flipbook_textures.json` frame counts because animated frames add extra per-frame upload work. |
| **6. Keep `block-network-ids-are-hashes=true` & strip unused custom blocks on proxies/custom servers** | `StartGamePacketPayload + 0x658` (`StartGamePacket + 0x688`) is bound to `"BlockNetworkIds Are Hashes"` (`0xf6b274c6`, Client `0x6c50d04`, BDS `0x26c6704`); `0x3f0e170` gates the `0x84`-byte state copy on `== 1`; `0x4d524d0` checks `[StartGamePacket + 0x680]`. | Keep `block-network-ids-are-hashes=true` (default) for stable add-on ordering. On custom servers/proxies sending synthetic `StartGamePacket`s, omit unused custom block definitions/states from the packet to cut both payload size (10 MiB packet cap) and client-side block registration/checksum time `{inference}`. |
| **7. Defer non-essential visuals out of join-critical packs** | `FinalizeLoad (0x1e)` blocks on barrier **`0x2b`** waiting for `Texture (0x01)` -> `TerrainAtlas (0x06)` -> `BlockGraphics (0x0a)` & `TextureShift (0x27)`. | Split optional HD PBR/textures into subpacks or non-forced packs; keep base join packs minimal so `TerrainAtlas` and `BlockGraphics` finish quickly on first join `{recommendation}`. |

---

- **Built-in `65,536` (`0x10000`) block permutation warning (`Client 0x4d50460..0x4d509e2`, caller `0x2080bc1`) `{code}`**:
  - Walks the `BlockTypeRegistry` RB-tree summing non-null entries in every block's permutation vector `[block + 0x228, block + 0x230)`, sorts the per-block counts (`0x4dc4ad0`), logs `"Block permutation counts:"` (`0x10b4e69f`), and at **`0x4d508ce..0x4d508f0`** triggers:
    - `cmp qword ptr [rbp + 0xc8], 0x10001` (`> 65,536`) -> `"World with over %i block permutations may degrade performance. Current..."` (`0x10b7a9fb`, `%i = 0x10000`).
  - Client `0x4d50a90..0x4d5201c` (`5,276` callers) is the main block registration/init helper touching `[block + 0x228, block + 0x230)`.

## 6. Unlocated / Unverified in `1.26.71.1`

- **Exact `BlockType` Cartesian state-expansion constructor loop**: downstream `O(P)` iteration over `[block+0x228, block+0x230)` (`0x4d524d0` checksum, `0x4d50460` `> 65,536` warning), `BlockType` init helper (`0x4d50a90`, `5,276` callers), and JSON permutation parser (`0xa2d9990` / `0x4126280`) are verified; BDS `0x326ea10` / `0x326ebd0` / `0x32766f0..0x328944b` also read/manage `[+0x228, +0x230)`. The exact single Cartesian-product expansion loop itself was **not decompiled line-by-line**.
- **Whether total-atlas-area overflow (many small tiles summing beyond `16,384 × 16,384`) triggers multi-page splitting vs downscaling** inside the downstream rect packer (`0x4a2e290` / `0x330c000+`) — the **per-tile-group** `maxTileDim` halving loop (`0x330bd70`) is verified, while total-page overflow was not traced.
- **PNG decode threading inside `ResourceLoadType::Texture (0x01)`** and exact caller invoking the two returned `std::function<void()>` closures from `0x33098c0` (whether `0x3350940` runs on a background `"resource dispatch"` worker thread vs `"Main Thread"`).
- **All runtime benchmarks** (wall-clock timings for `0x4d524d0`, `0x3279780`/`0x4c963e0`, `0x3350940`, `0x4a2aab0`, `0x3355cc0`, and peak VRAM deltas for `num_mip_levels: 1` vs `4`) are unverified at runtime.

---

## 7. Repeatable Locators Summary

| Target | Binary | Exact Locator |
| --- | --- | --- |
| `StartGamePacket` handler & `0x688` read | Client | `0x3f0a740..0x3f0f651` (`0x3f0b9c6`, `0x3f0e170`, `0x3f0e8ef`) |
| `BlockTypeRegistry` `XXH64` checksum | Client | `0x4d524d0..0x4d52725` (callers `0x3f0e8ef`, `0x767b3a8`; `Packet + 0x30` @ `0x767b3f8`) |
| `"BlockNetworkIds Are Hashes"` Cereal binding | Client / BDS | Hash `0xf6b274c6`: Client `0x6b1f33f` -> getters/setters `0x6c50bb0`/`0x6c50dc0` (`+0x658`); BDS `0x258995f` -> `0x26c65b0`/`0x26c67c0` (`+0x658`) |
| `block-network-ids-are-hashes` prop & toggle | BDS | `0x819fe1` (`+0x5e9`), `0x7f4f98`/`0x7f5a95`, `0x808aa1`, toggle `0xa70004` (`fn 0xa6c3d0`) |
| Block definition / permutation parser | Client / BDS | Client `0xa2f4de0` -> `0xa2d5d00` -> `0xa2d9990`; BDS `0x41420d0` -> `0x41225f0` -> `0x4126280` |
| Actor property 32-entry limit (not block) | BDS | `"Too many properties on the definition"` @ `0xbe5f9dc` -> `0x2ab89d0` (`0x2ab8a5c`) |
| `ResourceLoadManager` DAG & barrier `0x2b` | Client | `0x1b73600..0x1b75345` -> `0x1b75e10` (`"Main Thread"` `0x1b736dd`, `"resource dispatch"` `0x1b73991`) |
| Block geometry tessellation checks | Client | `0x7b11d70..0x7b13b83` (`0x7b1296a`, `0x7b12ab9`, `0x7b12da1`); callers `0x605f860`, `0x7b146a0` |
| `Rendering_BlockTessellator` & FNV-1a sample | Client | `0xc9ef76f..0xc9ef7f8` inside `0xc9e2640..0xc9f7b63` |
| `terrain_texture.json` / `item_texture.json` load | Client | `0x11ec380` (`0x11efee4`, `0x11f008c`) -> `0x33028a0` -> `0x3304460` -> `0x33098c0` (`0x3306295`) |
| `num_mip_levels` clamp (`0 -> 1`) & `16384` cap | Client | `0x3309972..0x330997e`, `0x330b90e..0x330b972`, `0x4a29880` (`0x4a298d8`) |
| Atlas build & upload closures | Client | `0x3310a6e` -> `0x3350940` (vtable `0x1040d210`); `0x3310f4a` -> `0x3355cc0` (vtable `0x1040d228`, `_createBuildAtlasCallbacks`) |
| Canonical block-state NBT FNV-1a-32 hash | Client / BDS | BDS `0x3279780..0x3279a5f` (callers `0x32795ce`, `0x327d713`); Client `0x4c963e0..0x4c966fa` (callers `0x4c9622e`, `0x4c9a803`) — identical `0x31a` B |
| `65,536` permutation warning | Client | `0x4d50460..0x4d509e2` (`0x4d508ce: cmp [rbp+0xc8], 0x10001`, caller `0x2080bc1`); block init `0x4d50a90` (`5,276` callers) |
| Oversized tile halving loop & sort | Client | `0x330bc1d..0x330bd8a` (`shr ecx,1; shr eax,1`); sort `0x3372650`/`0x3372b00` |
| `maxTextureSize` / `maxTextures` telemetry | Client | `0xbdca80` (`0xbdd4ae` -> BSS `0x13a5db38`; `0xbdd61a` -> BSS `0x13a5db54`) |
