# Client & BDS `1.26.71.1`: Block Permutation Explosion Scaling, Limits & Workarounds

- **Target binaries (read-only static analysis, ImageBase `0x140000000`)**:
  - Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`)
  - Official Windows BDS `1.26.71.1` (`bedrock_server.exe`, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`)
- **Method**: Static read-only PE / `.pdata` / Capstone x64 disassembly. All RVAs are offsets from `ImageBase = 0x140000000`.
- **Companion baseline**: `native-notes/client-1-26-71-join-blocks-and-atlas.md` (not duplicated verbatim; cross-referenced where shared).
- **Tagging**: Verified binary facts are marked `{code}`. Derived scaling consequences and design guidance are marked `{inferred}` or `{recommendation}`.

---

## 1. Executive Summary: Why Permutations Hurt So Badly

In `1.26.71.1`, adding custom block states does **not** merely add JSON metadata — it triggers a **multiplicative chain** across memory, CPU, startup, wire payload, and single-threaded client join `{code}`:

1. **Per-block power-of-two dense pointer table** (`BDS 0x01fcce00`): Each block allocates `2^mBitsUsed` pointers (rounded up per state to `ceil(log2(cardinality))`), leaving `nullptr` holes for non-power-of-two state counts (e.g., 3, 5, 6, 7 values).
2. **`304`-byte (`0x130`) heap object per valid permutation** (`BDS 0x01fccfce`): Every valid bitfield combination constructs a separate `Block` instance on the heap.
3. **Unconditional dual hashing at registry build time** (`BDS 0x0327d2f0`): Every permutation runs **both** a 64-bit hash (`0x2521e00`) **and** an allocating canonical NBT `FNV-1a-32` hash (`0x3279780` / `Client 0x4c963e0`) — even when `block-network-ids-are-hashes=false`.
4. **Single-threaded `StartGamePacket` `XXH64` checksum with per-permutation heap churn** (`Client 0x4d524d0`): Walks every block's permutation vector synchronously on the client join path, calling a virtual serializer into a fresh `std::string`, hashing it with `XXH64`, appending 1 byte (`al`) to a `P`-byte accumulator string, freeing the temp string, and hashing the accumulator again.
5. **World-wide `65,536` diagnostic/warning pass** (`BDS 0x01f08500`, `Client 0x4d50840`): Walks the RB-tree, counts non-null permutations with SIMD, sorts blocks by count (`O(B log B)`), and logs a warning if total permutations exceed `65,536`.

---

## 2. Complete Cost-Site Inventory (`O(B)`, `O(P)`, `O(P log P)`, `O(2^bits)`)

Let:
- `B` = registered `BlockType` count
- `P` = sum of valid `BlockPermutation` objects across all blocks
- `S_bits = sum_i ceil(log2(cardinality_i))` for one block (`mBitsUsed`, capped at `16`)
- `E` = number of JSON rules in a block's `permutations[]` array

| Pipeline Stage | Binary & RVA | Complexity | Verified Work per Element `{code}` |
| --- | --- | --- | --- |
| **JSON doc parser** | BDS `0x041225f0..0x04124fc8`<br>Client `0x0a2d5d00..0x0a2d86df` | `O(B)` | Parses `"minecraft:block"`, `"format_version"`, `"description"`, `"properties"`, `"states"`, `"traits"`, `"permutations"`, `"components"`, `"events"`. |
| **Permutation rule array parser** | BDS `0x04126280..0x04129ba5`<br>Client `0x0a2d9990..0x0a2dd2a5` | `O(E)` | Validates each `permutations[]` object, compiles Molang `"condition"` (`"permutation condition failed to parse"` @ BDS `0x0412892c`), checks disallowed components, and linearly scans for `"minecraft:unit_cube"` (BDS `0x041287b3`). No `TaskGroup` dispatch inside. |
| **Cartesian permutation materialization** | BDS `0x01fcce00..0x01fcd319` | `O(2^mBitsUsed)` per block | Clamps `mBitsUsed` to `16` (`0x10`). Allocates dense `Block*[1 << mBitsUsed]` vector at `[block + 0x228, block + 0x230)`. Checks each state's bitfield slice `(idx & mask) >> shift < state->mVariationCount` (`0x01fcd038..0x01fcd04e`); writes `nullptr` for invalid slots, or allocates `0x130` B (`304` B) and invokes `Block::Block` (`0x03279210`) + `Block::buildSerializationId` (`0x0327d2f0`). |
| **Per-permutation canonical NBT `FNV-1a-32`** | BDS `0x03279780..0x03279a5f`<br>Client `0x04c963e0..0x04c966fa` | `O(P)` | Called unconditionally from `0x0327d713` (inside `0x0327d2f0`) alongside 64-bit hash `0x02521e00` (`[block+0x110]`). Clones `"name"` and `"states"` into a stack `CompoundTag` (strips `"version"`), serializes to Little-Endian NBT `std::string`, runs 8-way unrolled unsigned-byte `FNV-1a-32` (`basis = 0x811c9dc5`, `prime = 0x01000193`), frees buffer, stores at `[block + 0x118]`. No `PropertiesSettings + 0x5e9` guard. |
| **Client `StartGamePacket` `XXH64` checksum** | Client `0x04d524d0..0x04d52725`<br>(called at `0x03f0e8ef` in `0x03f0a740`) | `O(B log B + P)` | Single-threaded RB-tree walk of `BlockType` (`[r15+0x58]`). For each non-null permutation in `[block+0x228, block+0x230)`: calls virtual serialize `[rcx+0xf8]->vtable[0x20]` into a temporary `std::string`, calls `XXH64(ptr, len, 0)` (`0x00bbc9d0`), appends low byte `al` to a `P`-byte accumulator string (reallocated via `0x0090f880`), frees temp string if capacity >= 16 (`0x100e0ec0`). Finally calls `XXH64` once more over the `P`-byte accumulator (`0x04d526c8`). Compared to `StartGamePacket + 0x680` at `0x03f0e903`. |
| **Permutation count diagnostic & warning** | BDS `0x01f08500..0x01f08a82`<br>Client `0x04d50840..0x04d50999` | `O(B log B + P)` | RB-tree walk skipping `[block+0x174] < 0` (BDS). Counts non-null pointers in `[block+0x228, block+0x230)` via SIMD `pcmpeqd` (4 qwords/iter), pushes `(block*, count)` pairs, sorts vector (`BDS 0x01f7ecb0`), formats `"Block permutation counts:"` log, and warns if `total >= 0x10001` (`> 65,536`). |
| **`StartGamePacket` custom block definitions** | BDS `0x02586a60` (Cereal)<br>`ServerBlockProperty` @ `0x025874b6` | `O(B)` (size grows with state schemas) | Serializes `"Block Properties"` (`0x02588ecf`) containing `ServerBlockProperty` entries (`"Block Name"` @ `0x025874f5`, `"Block Definition"` @ `0x025876c6` — NBT schema describing states, traits, components, and permutations), `"Server Block Type Registry Checksum"` (`0x025895d1`), and `"BlockNetworkIds Are Hashes"` (`0x0258995f`). |
| **Block-item / creative / crafting registries** | BDS Cereal anchors:<br>`ItemRegistryPacketPayload` (`0x0bc47284`)<br>`CreativeContentPacketPayload` (`0x0bc47674`)<br>`CraftingDataPacketPayload` (`0x0bc4873a`) | `O(B)` (item entries) | Custom blocks mirror item descriptors (`BlockItemVisualDescription` @ `0x0bca22de`), whereas individual block **permutations** do not inherently require one creative/crafting entry each `{inferred}` (exact wire-byte deltas are measured in the companion live BDS benchmark). |

### 2.1 Closer Look at `Client 0x04d524d0` (Why Join Lag Spikes With `P`) `{code}`

```text
for each BlockType node in RB-tree:                 # B nodes
    if block->flag_198 != 0 or experiment mismatch:
        skip
    for each ptr in [block+0x228, block+0x230):     # 2^mBitsUsed slots
        if ptr == nullptr: continue                 # skipped (sparse hole)
        temp_str = ptr->vtable_f8[0x20]()           # heap alloc when len >= 16
        h = XXH64(temp_str.data, temp_str.size, 0)  # call 0xbbc9d0
        accum.push_back(uint8_t(h))                 # low byte only; grows to P bytes
        free(temp_str)                              # free when cap >= 16
return XXH64(accum.data, accum.size, 0)             # 2nd XXH64 over P bytes
```

- Because `accum` stores 1 byte per permutation, a world with `65,536` permutations triggers up to `65,536` virtual serializations, up to `65,536` heap alloc/free pairs, `65,536` `XXH64` calls, and a final `64 KiB` `XXH64` pass — **all single-threaded** before the client completes `StartGamePacket` (`0x03f0a740`) `{code}` / `{inferred}`.

### 2.2 Why `block-network-ids-are-hashes=false` Does Not Save Registry CPU `{code}`

Inside `Block::buildSerializationId` (`BDS 0x0327d2f0`), lines `0x0327d6fb..0x0327d719` execute unconditionally:

```text
[block + 0x110] = hash64(compoundTag)         ; call 0x2521e00
[block + 0x118] = canonicalFnv1a32(block)     ; call 0x3279780 (CompoundTag clone + LE NBT + FNV-1a-32)
```

There is **no** check of `PropertiesSettings + 0x5e9` (`block-network-ids-are-hashes`) here. Turning it off changes wire/network ID representation, **not** the startup `CompoundTag` clone + NBT serialize + FNV-1a-32 allocation/hash cost `{code}`.

---

## 3. Block State Caps, Placement Traits & `bone_visibility`

### 3.1 Exact Validation Caps in `1.26.71.1` (Do Not Conflate These!) `{code}`

| Threshold | Binary & RVA | Behavior | Type |
| --- | --- | --- | --- |
| **`16` bits (`2^16 = 65,536` slots) per single block** | BDS `0x01fcce28..0x01fccead`<br>Client `.rdata 0x10b89d92` | `cmp ecx, 0x11; jb ...`. If `mBitsUsed > 16`, logs:<br>`"Block %s has %u states that use %u bits. The maximum supported number of bits is %u (2^%u permutations). Some specified states may not be applied to this block."`<br>and **clamps `mBitsUsed = 0x10` (`16`)**. | **Hard per-block clamp** |
| **`65,536` real permutations across the whole world** | BDS `0x01f0896e..0x01f089a4`<br>Client `0x04d508ce..0x04d50904` | `cmp total, 0x10001; jb skip`. Logs:<br>`"World with over %i block permutations may degrade performance. Current world has %i permutations."` | **Soft warning only** |
| **`32` properties (`0x20`)** | BDS `0x02ab89d0`, `.rdata 0x0be5f9dc` | `"Error loading properties - Too many properties on the definition (Limit is %d)"`. | **Entity/actor properties cap (NOT block states)** |

**Bit-width waste detail `{code}` / `{inferred}`**: Because `BlockType` packs states into a contiguous bitfield (`mBitsUsed`), every non-power-of-two state wastes address space inside `[block + 0x228, block + 0x230)`. For example:
- A 3-value state uses `2` bits (`4` pointer slots; `1` `nullptr` hole per combo of other states).
- A 5-value state uses `3` bits (`8` pointer slots; `3` `nullptr` holes per combo).
- A 6-value state (`facing_direction`) uses `3` bits (`8` pointer slots; `2` `nullptr` holes per combo).

### 3.2 `minecraft:placement_direction` & `minecraft:placement_position` Traits `{code}`

Static inspection of the trait handlers confirms they expand into standard block state entries and go through the **exact same** `BlockType` bitfield + Cartesian `BlockPermutation` pipeline (`0x01fcce00`):

- **`minecraft:placement_direction`** (`BDS 0x01c3a350`, schema strings `0x01c3ac7d..0x01c3ae29`):
  - `enabled_states` maps to `"cardinal_direction"` (4 values → 2 bits), `"facing_direction"` (6 values → 3 bits / 8 slots), `"corner_and_cardinal_direction"`, and `"sixteen_way_rotation"` (16 values → 4 bits).
  - Writes state definitions via `0x02520480` into the block definition compound.
- **`minecraft:placement_position`** (`BDS 0x01c3c070`, schema strings `0x01c3c9e6..0x01c3ca4e`):
  - `enabled_states` maps to `"vertical_half"` (2 values → 1 bit) and `"block_face"` (6 values → 3 bits / 8 slots).
- **Takeaway `{inferred}`**: Traits save **JSON authoring boilerplate**, NOT `BlockPermutation` allocations or `XXH64` / `FNV-1a-32` hashing cost. Enabling unused trait states (e.g., `facing_direction` `6` values when only `cardinal_direction` `4` values are needed) multiplies every other state by `6` real permutations and `8` pointer slots (`2×` real cost vs `cardinal_direction`!).

### 3.3 `geometry` `bone_visibility` (Molang Boolean) `{code}`

- Validated in **Client `0x0710a660..0x0710aacb`** (`"bone_visibility | %s: Only boolean values are supported for bone visibilities..."` @ `0x10b7f53b`).
- It operates on the **geometry resource** during client-side rendering/tessellation (`0x07b11d70` path), **not** inside `BlockType::createBlockPermutations` (`0x01fcce00`).
- Therefore, toggling bones via `bone_visibility` (when driven by non-state Molang expressions or existing states) creates **zero** extra `BlockPermutation` objects, **zero** extra `0x130`-byte allocations, and **zero** extra `XXH64` / `FNV-1a-32` hashes `{inferred}`.

---

## 4. Concrete Architectural Workarounds for `1.26.71.1`

| Strategy | Primary Cost Reduced | Mechanism & Tradeoff (`{recommendation}` / `{inferred}`) |
| --- | --- | --- |
| **1. State collapse (merge mutually exclusive flags into 1 enum/int state)** | `O(2^bits)` slots, `O(P)` heap/hash, `XXH64` join lag | Four independent `bool` states = `4` bits (`16` perms). If mutually exclusive (e.g., `mode` 0..4), one `int` state uses `3` bits (`5` real perms, `8` slots) — **`3.2×` fewer real permutations**. |
| **2. Enable only the minimum `placement_*` trait state** | `O(P)` & `O(2^bits)` | Use `minecraft:cardinal_direction` (4 values, 2 bits) instead of `minecraft:facing_direction` (6 values, 3 bits) or `minecraft:sixteen_way_rotation` (16 values, 4 bits) whenever vertical/diagonal facing isn't required. |
| **3. Minimize `permutations[]` rule count independently of state count** | `O(E)` startup parse & Molang compile (`0x04126280` / `0x0a2d9990`) | Group conditions with OR (`||`) instead of duplicating identical component blocks across many `permutations[]` entries. This cuts `E` (JSON parse + Molang compile + `minecraft:unit_cube` scan), even when Cartesian `P` cannot be reduced. |
| **4. Use `bone_visibility` / `material_instances` instead of extra states** | `O(P)` + `O(2^bits)` + `StartGamePacket` schema bytes | Keep visual toggles out of `description.states` where gameplay collision/light/selection box doesn't differ. One shared geometry with `bone_visibility` avoids allocating new `0x130`-byte `Block` instances per toggle. |
| **5. Offload high-variant visuals to block-entity / dynamic entity / attachable channels** | `O(P)` join/boot + `TerrainAtlas` pressure | Use 1 lightweight invisible/collision base block + entity/attachable with `actor_properties` (cap `32`, `BDS 0x02ab89d0`) or `variant` for furniture, multi-part machines, crops, signs, and decorative variants. Tradeoff: runtime entity render/tick cost vs permanent startup/join/RAM cost for every player. |
| **6. `StartGamePacket` payload trimming (proxy / custom servers only)** | Join wire bytes (`ServerBlockProperty`) | In `StartGamePacketPayload` (`BDS 0x02586a60`), custom blocks carry `"Block Name"` and `"Block Definition"` NBT (`0x025874b6` / `0x025876c6`), plus the `BlockTypeRegistry` checksum (`+0x680`). Proxies/custom servers must **preserve exact state definitions & checksum match** (client disconnects on mismatch at `0x03f0e903`), so trimming only works by removing truly unused custom block registrations/components on the **server side** (or coalescing blocks), never by stripping live state NBT on the wire. |
| **7. Do NOT rely on `block-network-ids-are-hashes=false` for startup speedup** | None at registry build | Confirmed in `BDS 0x0327d713`: `FNV-1a-32` canonical NBT hashing runs unconditionally on every permutation regardless of `server.properties`. |
