# Client `1.26.71.1` Join Loading Bottlenecks & Optimization Guide (Static Analysis)

- **Target binary (Client)**: Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`, read-only)
  - File size: `342,161,224` bytes | `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C57C1` | `SizeOfImage`: `0x149EE000`
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
  - `.text`: RVA `0x00001000` (size `0x100f1600`), `.rdata`: RVA `0x100f3000` (size `0x037f9a00`), `.data`: RVA `0x138ed000` (vsize `0x003e75f4` / raw `0x0004be00`), `.pdata`: RVA `0x13cd5000` (size `0x00c0ee00`)
- **Cross-check binary (BDS)**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`, read-only)
  - File size: `244,324,208` bytes | SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- **Method**: Static read-only PE/Capstone disassembly (`Minecraft.Windows.exe` and `bedrock_server.exe` were never executed). All bare RVAs are offsets from `ImageBase = 0x140000000` (full VAs are written `0x14...` / `0x15...`).
- **Paired site page**: `docs/server/join-loading-optimization.mdx`
- **Cross-references**: `native-notes/bds-1-26-71-join-and-network.md`, `native-notes/server-join-and-chunks-client-1-26-71.md`, `native-notes/pack-access-strategies.md`
- **Evidence tagging**: Verified static binary findings are tagged **`{code}`**. Architectural recommendations and engineering tradeoffs derived from those paths are tagged **`{recommendation}`** or **`{inference}`**. Unread paths are listed in Section 4 ("Unlocated / unverified"). No runtime timings or thread counts were invented.

> **Status note (superseded items)**: Several baseline anchors and open items below were subsequently corrected or closed in follow-up notes and live benchmarks: vtable base `0x104846b0` → **`0x104840f0`**, `0x1b73600` (`BlockGraphics` ctor) → **`ResourceLoadManager` 36-node DAG**, FNV-1a-32 / Cereal `+0x688` binding, `TextureAtlas` clamps/closures, lazy `contents.json`, `mChunkSize=102,400 B`, and live wire/PackOptimizer benchmarks are closed in `client-1-26-71-join-blocks-and-atlas.md`, `client-bds-1-26-71-join-packs-net-deep.md`, `client-bds-1-26-71-pack-formats-and-cdn.md`, `client-1-26-71-join-dag-and-assets.md`, `client-bds-1-26-71-join-audit-addendum.md`, and `trials/server-join-and-chunks/bds-1-26-71-{wire-results,packopt-results,join-verify}.json`.

---

## 1. Custom Block & Permutation Pipeline on Join

### 1.1 `StartGamePacket` (`0x0B`) Client Handler & Synchronous Checksum `{code}`

- **Handler location**: `ClientNetworkHandler::handle(StartGamePacket)` is at RVA `0x3f0a740..0x3f0f651` (20,241 bytes, VA `0x143f0a740`), referenced from vtable slot VA `0x1504848b0` (`0x104846b0 + 0x200`).
  - Adjacent confirmed slots in the same vtable table (`0x104846b0`):
    - `+0x030` (`0x104846e0`): `0x3f1e6d0` (`ClientCacheMissResponsePacket`)
    - `+0x048` (`0x104846f8`): `0x7a14030` (`SubChunkPacket`)
    - `+0x1e0` (`0x10484890`): `0x3f116d0` (`UnlockedRecipesPacket`)
    - `+0x200` (`0x104848b0`): `0x3f0a740` (`StartGamePacket`)
    - `+0x208` (`0x104848b8`): `0x79f6d20` (`NetworkSettingsPacket`)
- **Disconnect guard**: if `[rcx + 0x48] == 0` at entry (`0x3f0a77e`), disconnects via vtable `+0x40` with code `0x94` (`0x3f0a807`).
- **Execution model**: static inspection of `0x3f0a740..0x3f0f651` (`4,272` instructions, `73` unique direct call targets) shows **no `TaskGroup` or worker-pool dispatch** inside the handler body; checksum verification and packet setup run **synchronously on the packet-handling thread**.
- **Server-vs-client `BlockTypeRegistry` checksum comparison** (`0x3f0e8e1..0x3f0e9f6`):
  - Calls `0x144d524d0` (`BlockTypeRegistry` checksum builder, `0x4d524d0..0x4d52725`) with global registry BSS pointer `0x13a65778`.
  - Reads the server-provided 64-bit checksum from `[StartGamePacket + 0x680]` (`0x3f0e903`).
  - If server checksum `!= 0 && localChecksum != serverChecksum`, disconnects via `[rsi + 0x60]` vtable `+0x200` -> `+0xe8` with the message `"BlockTypeRegistry checksums did not match between server and client"` (`.rdata` RVA `0x10837112`).

### 1.2 `O(B log B + P)` Checksum Loop over Every Permutation `{code}`

`0x4d524d0..0x4d52725` computes the `BlockTypeRegistry` checksum **single-threaded** by walking the ordered RB-tree (`std::map`) of all registered `BlockType` entries and then every permutation inside each block:

```cpp
// Verified pseudo-code for Client 1.26.71.1 RVA 0x4d524d0..0x4d52725
uint64_t computeBlockTypeRegistryChecksum(const BlockTypeRegistry& reg, const Filter& filter) {
    std::string digestBytes; // stack [rbp-0x20], heap-grows via 0x14090f880
    // RB-tree in-order traversal over reg.mBlockMap ([rcx])
    for (const auto& node : reg.mBlockMap) {             // O(B log B) tree walk
        const BlockType* block = node.value;             // [r15 + 0x58]
        if (!block) continue;
        if (block->flag_198 != 0 && filter.flag_18 != 0) continue; // skip check
        if (block->flag_186 == 1 && filter.flag_07 == 0 && !checkFeatureFlag(&filter, &block->flag_180)) {
            continue;                                    // 0x1409245b0
        }
        // Inner loop over every BlockPermutation pointer [block+0x228, block+0x230)
        for (const BlockPermutation* perm : block->permutations) { // O(P) total
            if (!perm) continue;
            std::string serialized;
            perm->vtable_f8->serializeState(serialized); // [perm+0xf8] vtable+0x20
            uint64_t h = XXH64(serialized.data(), serialized.size(), /*seed=*/0); // 0x140bbc9d0
            digestBytes.push_back(static_cast<uint8_t>(h & 0xFF));
        }
    }
    return XXH64(digestBytes.data(), digestBytes.size(), /*seed=*/0); // 0x4d526c8
}
```

Key cost observations `{code}`:
- Uses the exact same **`XXH64(..., seed=0)`** helper (`0x140bbc9d0`) used by `ClientCacheMissResponsePacket` validation (`server-join-and-chunks-client-1-26-71.md`).
- **Scales linearly with total permutations `P = sum(permutations per block)`**, not just block count `B`: every single permutation invokes a virtual serializer, allocates/frees a `std::string` if `size >= 16` (exceeds SSO), runs `XXH64`, and appends 1 byte to `digestBytes` (which may reallocate multiple times as `P` grows).
- A single block with 4 independent 16-value states or 10 boolean states explodes `P` by `1,024–65,536×`, directly inflating synchronous `StartGamePacket` processing time.

### 1.3 Block Definition & Permutation JSON Parser (`O(permutations)` + Molang Parsing) `{code}`

- **Top-level block definition loader**: RVA `0xa2f4de0..0xa2f5472` (anchor: `"Block definition parsing failed"` @ `0x10925ef6`).
- **Block permutation JSON parser**:
  - **Client `1.26.71.1`**: RVA `0xa2d9990..0xa2dd2a5` (`14,613` bytes, `3,311` instructions, `50` unique direct calls).
  - **BDS `1.26.71.1`**: RVA `0x4126280..0x4129b70` (identical permutation validation bytecode pattern).
- Verified checks inside the permutation loop (`Client 0xa2d9990`, `BDS 0x4126280`):
  - Enforces `"minecraft:block"` -> `"components"`, `"permutations"`, `"events"`.
  - Requires format version `>= 1.19.70` for custom block permutations (`"To use custom block permutations, use format verison 1.19.70 or higher"` @ `0x10b823a8`) and custom block properties (`0x1087aed7`).
  - Rejects non-array `"permutations"` (`"Permutations requires an array object"` @ `0x10842ab5`) and non-object entries (`"Permutations requires an array of objects"` @ `0x1084a5d3`, Client `0xa2dbfe3` / BDS `0x41288e3`).
  - Reads `"condition"` (`0x1089b709`, Client `0xa2da64c`): validates it is a string (`"permutation condition must be a string value"` @ Client `0x108dcf53` / BDS `0xbc16424`) and parses the Molang expression (`"permutation condition failed to parse"` @ Client `0x108e4de5` / BDS `0xbc1b44c`). Every permutation entry incurs a JSON lookup + string check + Molang parse.
  - Performs a **linear scan** over the block's component vector (`stride 0x10`) looking for `"minecraft:unit_cube"` (Client `0xa2dbeaa..0xa2dbf7a`, BDS `0x41287aa..0x412887a`).
  - Walks the permutation's component linked list (`[r15 + 0x18]`, next at `[node]`) testing `byte[node + 0x6c]` against the bitmask `0x20220` (`cl < 18 && ((0x20220 >> cl) & 1)`) — bits `5, 9, 17` (Client `0xa2dbf91..0xa2dbfc4`, BDS `0x4128891..0x41288c4`).
  - Enforces component pairing and compatibility checks per entry (`"Block needs both a geometry and material instances component."` @ `0x10b73fc6`, `"Component '%s' is not valid in permutations"` @ `0x108541bf`, random-offset collision box min/max bounds checks @ `0x108d81f0..0x108d83d5`).
  - No `TaskGroup` or worker-pool calls appear inside `0xa2d9990` (runs single-threaded per block definition).
- **`BlockGraphics` & `bone_visibility`**:
  - `BlockGraphics` constructor/setup anchor: RVA `0x1b73600..0x1b75345` (string `"BlockGraphics"` @ `0x108659b4`).
  - `bone_visibility` parser/validator anchor: RVA `0x710a660..0x710aacb` (string `"bone_visibility | %s: Only boolean values are supported for bone visibilities in form..."` @ `0x10b7f53b`).
- **`StartGamePacket` Cereal schema & `block-network-ids-are-hashes`**:
  - **BDS `server.properties` key**: `"block-network-ids-are-hashes"` (`.rdata` `0xbbcdb97`) parsed at BDS RVA `0x819fe1..0x81a00b` via bool parser `0x140812bc0`, stored at **`PropertiesSettings + 0x5e9`**.
  - **BDS ctor default** (`0x7ec572`): `mov dword ptr [r12 + 0x5e8], 0x1000100` -> byte `+0x5e9 = 0x01` (**`true` by default**).
  - **Shared Cereal schema field**: `"BlockNetworkIds Are Hashes"` (hash `0xf6b274c6`) is registered in both **BDS** (`0x258995f`, fn `0x2586a60`) and **Client** (`0x6b1f33f`, fn `0x6b1c440`).
  - **Note on client `[packet + 0x688]`**: `StartGamePacket` handler reads `byte[packet + 0x688]` at `0x3f0b9c6` and `0x3f0e170` (copying `0x84` bytes into `[rdi + 0x828] + 0x40` when `== 1`), though the Cereal field-to-offset binding proving `+0x688` is `"BlockNetworkIds Are Hashes"` was **not traced in this static pass** (listed in Section 4).

---

## 2. Resource Pack, Texture Atlas & Join Burst Registry Pipeline

### 2.1 Pack Access, Compression & Decryption `{code}`

- **Pack manager lookup anchor**: `ResourcePackManager::getPackStackIndexOfResource` @ RVA `0x6420a70..0x6420c7b` (error string @ `0x108054ad`).
- **Linked compression libraries in Client `1.26.71.1`**:
  - **`zlib 1.3.1`**: `"inflate 1.3.1 Copyright 1995-2024 Mark Adler "` @ `0x10143621` (matches BDS `1.3.1` @ `0xbe1ed41`).
  - **`snappy`**: `"snappy compressed block length"` @ `0x108c8144`.
- **Encrypted pack & `brpak` / `brarchive` paths**:
  - OpenSSL **`AES-256-CFB8`** linked in Client (`"aes-256-cfb8"` @ `0x10b4fbbe`, `"AES-256-CFB8"` @ `0x10b5031d`).
  - Decryption wrapper functions: `EVP_DecryptUpdate` anchor @ fn `0x63090` (5 refs to `0x108e31ec`), `EVP_DecryptFinal_ex` anchor @ fn `0x637d0` (5 refs to `0x1081b69c`).
  - `contents.json` handlers: `0x2d6e4d0..0x2d6f2bf` (parses `"content"`, `"path"`, `"version"` JSON entries), `0x2d74000`, `0x2d75770`, `0x2d75930..0x2d75d81`.
  - `content.zipe` / **`brpak`** archive loaders: `0x2d6dc10..0x2d6e23d` (`1,581` B) and `0x2d834b0..0x2d85a36` (`9,606` B, checks `"Cannot determine which file to use: Multiple brpaks found in pack's fo..."` @ `0x10b70667`).
  - Note: CFB8 is a **byte-at-a-time streaming feedback mode** (single-block AES invocation per byte in standard implementations unless hardware/pipelined fast paths apply), so decrypting large compressed ZIP entries compounds decryption overhead with zlib inflate overhead `{inference}`.
- **Chunk download & modal thresholds** (cross-ref `server-join-and-chunks-client-1-26-71.md`):
  - Client keeps at most **`100` (`0x64`)** concurrent `ResourcePackChunkRequestPacket` requests in flight (`0x1431a4be9`).
  - Incoming chunks are buffered into a vector, sorted (`0x14117B5C0`), and drained in order (`0x143170430`).
  - Auto-accept download size threshold is **`50 MiB` (`0x3200000`)** or **`100 MiB` (`0x6400000`)** depending on service `0x153980CF8` vtable `+0x60` (`0x1468373a8`).

### 2.2 `TextureAtlas` JSON Parser (`terrain_texture.json`, `item_texture.json`) `{code}`

- **Parser function**: RVA `0x3304460..0x3306372` (`7,954` bytes, `1,719` instructions, `51` unique direct calls).
- **Verified JSON keys & defaults**:
  - `"texture_atlas"` (`0x10865e15`), `"texture_name"` (`0x108f429d`), `"texture_data"` (`0x109457d9`).
  - `"padding"` (`0x108d3eb2`, `0x3304b20..0x3304b58`): stored at `[this + 0xf8]`, default **`0`**.
  - `"num_mip_levels"` (`0x10857ee1`, `0x3304b89..0x3304bc1`): stored at `[this + 0xfc]`, default **`1`**.
  - `"default_leather_color"` (`0x1086ee16`), `"default_horse_leather_color"` (`0x1086ee2c`).
  - Per-entry fields (`0x33055c1..0x330565f`): `"quad"` (`bool`), `"textures"`, `"mip_fade_amount"` (`float`), `"mip_fade_color"`, `"additive"` (`bool`).
- **Scaling implication `{inference}`**: every unique entry in `terrain_texture.json` / `item_texture.json` adds a file lookup, image decode, mipmap generation pass (`num_mip_levels` levels), and atlas-packing rectangle with `padding` texels around each tile. Duplicate texture files registered under distinct short names multiply decode/atlas footprint unless deduplicated.

### 2.3 Join Burst Registry Packets (Client `1.26.71.1` Dispatch Status) `{code}`

From `re_pklife_cli_dispatch.json` + `.rdata` string xref scan:

| Packet | ID | Client `PacketHandlerDispatcher` | `.rdata` / Serializer Anchor | Note |
| --- | --- | --- | --- | --- |
| `ResourcePackStackPacket` | `0x07` | `dispatch=null` (not via `NetEventCallback` template) | `0x10840240` (`0x6cba776`, `0x6cbb110`) | Handler not located in this static pass |
| `StartGamePacket` | `0x0B` | `slot 248` (`0x7c0`), actual CNH slot `+0x200` (`0x104848b0`) | `0x3f0a740..0x3f0f651` | Synchronous handler; runs `0x4d524d0` `XXH64` checksum |
| `CraftingDataPacket` | `0x34` | `dispatch=null` | `0x10840b3f` (`0x89cb736`, `0x89cc250`) | Handler not located in this static pass |
| `AvailableActorIdentifiersPacket` | `0x77` | `dispatch=null` | `0x1083fa78` (`0x45c23b6`, `0x45c2c00`) | Handler not located in this static pass |
| `BiomeDefinitionListPacket` | `0x7A` | `dispatch=null` | `0x1083f422` (`0x45cd1f6`, `0x45cdb80`) | Handler not located in this static pass |
| `CreativeContentPacket` | `0x91` | `dispatch=null` | `0x1083f816` (`0x89dcff6`, `0x89ddaf0`) | Handler not located in this static pass |
| `ItemRegistryPacket` | `0xA2` | `slot 79` (`0x278` -> `0xe67aa0` refcount-release stub) | `0x1083f349` (`0x43bea36`, `0x43bf370`, `0xa1ea9c0`) | Concrete override not located in this static pass |

*(All packet vtables checked in `server-join-and-chunks-client-1-26-71.md` cap single packet size at `0xA00000` = **10 MiB**.)*

---

## 3. Engine-Backed Optimizations & Architectural Workarounds

Every item below clearly marks what is backed by verified **`1.26.71.1` `{code}`** vs what is a **`{recommendation}`** / **`{inference}`**.

| Optimization | Backing Binary Fact (`{code}`) | Concrete Action (`{recommendation}`) |
| --- | --- | --- |
| **1. Permutation collapse (states -> geometry `bone_visibility`)** | `BlockTypeRegistry` checksum (`0x4d524d0`) loops over **every permutation** (`O(P)` virtual serializations + `XXH64`), and permutation parser (`0xa2d9990` / `0x4126280`) parses Molang `condition` + linear-scans `minecraft:unit_cube` + walks component lists **per permutation entry**. | Minimize Cartesian product of block states/traits. Combine visual variants into a **single geometry** controlled by `bone_visibility` (only boolean expressions supported, `0x10b7f53b`) or dynamic texture/material swaps rather than dozens of permutations. |
| **2. Offload high-variant visuals from blocks to entities/attachables** | Custom blocks pay `O(P)` cost synchronously on **every join** inside `StartGamePacket` (`0x3f0a740` -> `0x4d524d0`) even when those variants are never rendered in view. | For decorative props, furniture, signage, and seasonal variants with high visual diversity (>16–32 states), use a **single lightweight base/collision block** (or invisible barrier) plus an entity/attachable visual rather than exploding block permutations `{inference}`. |
| **3. Keep `block-network-ids-are-hashes=true`** | BDS defaults `PropertiesSettings + 0x5e9 = 1` (`true`, `0x7ec572`), parsed from `block-network-ids-are-hashes` (`0x819fe1`). | Keep the default (`true`) so block runtime IDs are stable across add-on reordering without forcing cache invalidations or mismatch kicks against `BlockTypeRegistry` checksum checks (`0x3f0e913`). |
| **4. Prefer `snappy` over BDS hardcoded `zlib level=7`** | BDS `1.26.71.1` wire compressor (`0x1343250`, see `bds-1-26-71-join-and-network.md`) hardcodes **`zlib level=7`, `windowBits=-15`, `memLevel=8`** with no `server.properties` lever to lower zlib level, while `compression-algorithm=snappy` switches to `snappy::Compress` (`0x002aaf0`). | On CPU-bound servers or large join bursts (`StartGamePacket`, `CraftingDataPacket`, `ItemRegistryPacket`, `CreativeContentPacket`, `BiomeDefinitionListPacket`), set `compression-algorithm=snappy` to cut CPU compression latency at the cost of modestly larger wire size `{inference}`. |
| **5. Pack delivery via `cdn_config.json`** | BDS loads SSO-inlined `cdn_config.json` (`0x7e13d5` -> `0xd75980`); mismatch in pack count/IDs reverts to legacy server-sent chunks (`0x121da80`). Console platforms `"playstation_4_pro"` / `"playstation_5_emu"` skip CDN (`0x1217ae6`). Client chunk download window is `100` in-flight (`0x1431a4be9`). | Offload large resource packs to HTTPS CDN via `cdn_config.json`, keeping `packIdVersions` strictly synced with required server packs so clients do not fall back to legacy `ResourcePackChunkData` transfers. Keep non-CDN fallback small (`< 50 MiB`) to avoid the download confirmation modal (`0x1468373a8`). |
| **6. Content-hash `UUID + version` cache hygiene** | Client caches packs by identity/version; changing UUID or bumping version forces re-download, re-parse, and re-stitch. | Only bump pack `version` when shipped bytes actually change; avoid ephemeral build timestamps in `manifest.json` so returning players hit local cache immediately `{recommendation}`. |
| **7. Minify JSON, deduplicate textures, & Store-mode ZIP for encrypted packs** | Client parses `terrain_texture.json`/`item_texture.json` (`0x3304460`, `padding` + `num_mip_levels`), `contents.json` (`0x2d6e4d0`), and decrypts via OpenSSL `AES-256-CFB8` (`0x63090`, `0x637d0`) before zlib inflate (`1.3.1`). | Strip whitespace/comments from JSONs; reuse identical textures by path instead of duplicating PNGs under different names; for AES-encrypted `.mcpack`s, test **Store (uncompressed)** ZIP entries so the client avoids double-CPU (decrypt + inflate) or double-compress bloat if CDN already provides HTTP compression `{inference}` (note: unverified at runtime). |
| **8. Consolidate small packs & trim join registry payloads** | Every extra pack adds manifest/JSON/`contents.json` resolution overhead in `ResourcePackManager` (`0x6420a70`), and join burst packets (`ItemRegistryPacket`, `CreativeContentPacket`, `CraftingDataPacket`, `BiomeDefinitionListPacket`, `AvailableActorIdentifiersPacket`) share the `10 MiB` packet limit (`0xA00000`). | Prefer fewer well-structured packs (or subpacks when only optional high-res textures vary) over dozens of tiny packs. Remove unused recipes, creative entries, biomes, and custom entity identifiers shipped by template packs `{recommendation}`. |
| **9. Enable `ClientBlobCache` (`XXH64`)** | Client validates chunk blobs via `XXH64(seed=0)` (`0x140bbc9d0`, `0x143f1e6d0`) and batches up to `4,095` hashes per `ClientCacheBlobStatusPacket` (`server-join-and-chunks-client-1-26-71.md`). | Leave client blob caching enabled on servers with repeated player joins (hubs, lobbies, recurring SMPs) so unchanged chunk sections skip re-transmission and re-compression `{recommendation}`. |

---

## 4. Unlocated / Unverified in `1.26.71.1`

- **Exact `BlockTypeRegistry` / `BlockType` permutation expansion loop** (Cartesian product of block states constructing `BlockPermutation` objects) — **not located in this static pass**.
- **`block-network-ids-are-hashes` FNV-1a runtime hashing loop** (exact function hashing block state NBT compounds into 32-bit FNV-1a runtime IDs, and Cereal binding proof linking `"BlockNetworkIds Are Hashes"` to `StartGamePacket + 0x688`) — **not located in this static pass**.
- **`BlockTessellator` / `GeometryGroup` baking internals** (per-block / per-permutation mesh bake cost, thread pool vs main thread) — **not located in this static pass**.
- **`TextureAtlas` stitching, mipmap generation, max dimension / GPU memory limits, and worker threading** — **not located in this static pass** (only the JSON metadata parser `0x3304460..0x3306372` was read).
- **Concrete client receive handlers** for `ResourcePackStackPacket`, `ItemRegistryPacket`, `CreativeContentPacket`, `CraftingDataPacket`, `BiomeDefinitionListPacket`, and `AvailableActorIdentifiersPacket` — **not located in this static pass** (only packet serializer/descriptor anchors were located).
- **Exact `ZipPackAccessStrategy` decompression threading** and whether `EncryptedZip` decrypts eagerly during pack mount or lazily per file read — **not located in this static pass**.
- **All runtime measurements** (milliseconds spent in `0x4d524d0`, `0xa2d9990`, `0x3304460`, AES-256-CFB8 throughput, `snappy` vs `zlib level=7` wall-clock timings, Store-vs-Deflate encrypted pack benchmarks, and worker thread counts) — **unverified at runtime**.

---

## 5. Repeatable Locators Summary

| Target | Binary | Exact Locator |
| --- | --- | --- |
| `ClientNetworkHandler::handle(StartGamePacket)` | Client | `"BlockTypeRegistry checksums did not match between server and client"` @ `0x10837112` -> `0x3f0a740..0x3f0f651` (vtable VA `0x1504848b0`) |
| `BlockTypeRegistry` checksum (`O(P)` `XXH64` loop) | Client | Direct call `0x3f0e8ef` -> `0x4d524d0..0x4d52725` (`XXH64` @ `0x140bbc9d0`) |
| Block definition loader | Client | `"Block definition parsing failed"` @ `0x10925ef6` -> `0xa2f4de0..0xa2f5472` |
| `BlockPermutation` JSON / Molang parser | Client / BDS | `"Permutations requires an array of objects"` / `"permutation condition failed to parse"` -> Client `0xa2d9990..0xa2dd2a5`, BDS `0x4126280..0x4129b70` |
| `BlockGraphics` / `bone_visibility` | Client | `"BlockGraphics"` @ `0x108659b4` -> `0x1b73600`; `"bone_visibility \| %s"` @ `0x10b7f53b` -> `0x710a660` |
| `block-network-ids-are-hashes` parser & default | BDS | `"block-network-ids-are-hashes"` @ `0xbbcdb97` -> `0x819fe1` (`+0x5e9`), ctor default `0x7ec572` (`true`) |
| `"BlockNetworkIds Are Hashes"` Cereal schema | Client / BDS | Hash `0xf6b274c6`: Client `0x6b1f33f` (`0x6b1c440`), BDS `0x258995f` (`0x2586a60`) |
| `TextureAtlas` JSON parser | Client | `"num_mip_levels"` @ `0x10857ee1` -> `0x3304460..0x3306372` (`padding` `+0xf8`, `num_mip_levels` `+0xfc`) |
| `contents.json` / `content.zipe` (`brpak`) | Client | `"contents.json"` @ `0x10894d10` -> `0x2d6e4d0`, `0x2d75930`; `"content.zipe"` @ `0x108eefa8` -> `0x2d6dc10`, `0x2d834b0` |
| OpenSSL `AES-256-CFB8` / `EVP_Decrypt*` | Client | `"aes-256-cfb8"` @ `0x10b4fbbe`; `"EVP_DecryptUpdate"` @ `0x108e31ec` -> `0x63090`; `"EVP_DecryptFinal_ex"` @ `0x1081b69c` -> `0x637d0` |
| `ResourcePackManager` lookup | Client | `"ResourcePackManager::getPackStackIndexOfResource"` @ `0x108054ad` -> `0x6420a70` |
