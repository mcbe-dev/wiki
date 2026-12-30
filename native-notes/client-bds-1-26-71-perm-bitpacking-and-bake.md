# Client & BDS `1.26.71.1` — Block State Bit-Packing, Permutation Bake & Zero-Permutation Visual Mechanisms

Binary analysis of **BDS `1.26.71.1`** (`bedrock_server.exe`, ImageBase `0x140000000`, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`) and **Client `1.26.71.1`** (`Minecraft.Windows.exe`, ImageBase `0x140000000`, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`).

Evidence tags:
- `{code}` — directly verified from disassembly / `.rdata` strings in `1.26.71.1`.
- `{inferred}` — logical consequence of verified `{code}` facts.
- `{recommendation}` — practical modding guidance derived from the above.

---

## 1. Exact State Bit-Packing Math (`BlockType::addState` & `createBlockPermutations`)

### 1.1 `BlockType::addState` (`BDS 0x01fd2370..0x01fd262f`) `{code}`

Signature (inferred from register usage):
```cpp
BlockType& BlockType::addState(const BlockState& state, size_t variationCount);
```

Exact bit-width calculation (`BDS 0x01fd238d..0x01fd2475`):
```asm
mov  rbx, r8                      ; rbx = variationCount
cmp  r8, 1                        ; CF = (variationCount == 0)
adc  rbx, 0                       ; rbx = max(variationCount, 1)
...
lea  rdx, [rbx - 1]               ; rdx = count - 1
mov  r14d, 0x7f                   ; sentinel for count == 1 (bsr leaves r14 untouched)
bsr  r14, rdx                     ; r14 = floor(log2(count - 1)) when count > 1
xor  r14, 0xffffffffffffffc0      ; ~0x3f
...
add  r14, 0x41                    ; +65
```

This computes **`ceil(log2(max(variationCount, 1)))`** (equivalently `std::bit_width(max(variationCount, 1) - 1)`), with `variationCount == 1 -> 0 bits`.

### 1.2 How `int` Ranges Set `variationCount` (`BDS 0x01f5cc66..0x01f5cce5`) `{code}`

When parsing `"values": { "min": A, "max": B }` on a block state definition:
1. Reads `"min"` (`ebx`) and `"max"` (`r14d`).
2. Computes `eax = max - min`:
   - If `max - min <= 0`: logs `'Block State enum range values error. Max must be greater than min'`.
   - If `max - min > 15`: logs `'Block State enum range cannot be greater than 16'`.
3. Increments `r14d = max + 1` and pushes every integer `v` in **`[min, max]` inclusive** into the state's value list.
4. Therefore `variationCount = max - min + 1` — **NOT** `max + 1`.

### 1.3 Bit-Width Table for Common State Definitions `{code}`

| State definition | `variationCount` | `mNumBits` | Dense slots (`2^mNumBits`) | Wasted (`nullptr`) slots |
|---|---:|---:|---:|---:|
| `bool` | 2 | 1 | 2 | 0 |
| `int` `[0..1]` | 2 | 1 | 2 | 0 |
| `int` `[0..3]` | 4 | 2 | 4 | 0 |
| **`int` `[1..4]`** | **4** | **2** | **4** | **0** |
| `int` `[0..15]` | 16 | 4 | 16 | 0 |
| `string` enum (2) | 2 | 1 | 2 | 0 |
| `string` enum (3) | 3 | 2 | 4 | 1 |
| `string` enum (4) | 4 | 2 | 4 | 0 |
| `string` enum (5) | 5 | 3 | 8 | 3 |
| `string` enum (8) | 8 | 3 | 8 | 0 |
| `string` enum (9) | 9 | 4 | 16 | 7 |
| edge case (1) | 1 | 0 | 1 | 0 |

### 1.4 State Declaration Order & Bit-Mask Packing `{code}`

At `BDS 0x01fd24d6..0x01fd2503`, each new state is packed **bit-tightly** starting at the current `mBitsUsed` (`[BlockType + 0x1d0]`):
```cpp
uint32_t startBit = mBitsUsed;                        // [rsi + 0x1d0]
uint32_t newBits  = startBit + numBits;
uint32_t endBit   = newBits - 1;                      // [node + 0x30]
uint16_t mask     = uint16_t(0xffff << (16 - numBits)) >> (16 - newBits); // [node + 0x34]
```
- **No padding or byte alignment** between states.
- **State declaration order does NOT affect total `mBitsUsed` or `1 << mBitsUsed`.** It only changes each state's `[startBit..endBit]` slice (and thus which integer `mData` index corresponds to a given state combination).
- Two counters exist on `BlockType`:
  - `+0x1d0`: checked in `addState` (`oldBits > 15 || endBit >= 16`) to log `'The bits to store state %s are out of range. This state may not be applied properly.'`, then incremented by `numBits`.
  - `+0x1d4`: incremented by `numBits` in `addState`; read and clamped in `createBlockPermutations`.

### 1.5 `BlockType::createBlockPermutations` (`BDS 0x01fcce00..0x01fcd319`) `{code}`

1. Reads `mBitsUsed` from `[BlockType + 0x1d4]`.
   - If `mBitsUsed >= 17`, logs:
     `'Block %s has %u states that use %u bits. The maximum supported number of bits is %u (2^%u permutations). Some specified states may not be applied to this block.'`
     and clamps `mBitsUsed = 16`.
2. Computes dense slot count `N = 1 << mBitsUsed` (max `1 << 16 = 65,536` pointer slots).
3. Resizes `BlockType::mBlockPermutations` (`std::vector<Block*>` at `+0x228/+0x230/+0x238`, 8 B per slot). New slots are zero-initialized.
4. For each `rbx` in `[0, N)`:
   - If `rbx > 0`, iterates every `BlockStateInstance` node in the RB-tree map at `[BlockType + 0x1d8]`:
     - `mVariationCount` at `[node + 0x28]`
     - `mNumBits` at `[node + 0x2c]`
     - `mEndBit` at `[node + 0x30]`
     - `mMask` at `[node + 0x34]`
     - Computes `index = (rbx & mMask) >> (mEndBit - mNumBits + 1)`.
     - If `index >= mVariationCount`, leaves `mBlockPermutations[rbx] = nullptr` (**does NOT allocate a `0x130 B` `Block` object for invalid/unused slots**).
   - Otherwise, allocates **`0x130 B` (`304 B`)**, calls `Block::Block(block, rbx, blockType)` (`BDS 0x03279210`) and `BDS 0x0327d2f0(block, baseRuntimeId)`, and stores the pointer in `mBlockPermutations[rbx]`.
5. Calls `vtable + 0x410` on `BlockType` and stores the result in `BlockType + 0x240` (`mDefaultState`).

### 1.6 Verified Offsets of the `0x130 B` (`304 B`) `Block` Object (`BDS 0x03279210`) `{code}`

| Offset | Size | Field / Observation |
|---|---:|---|
| `+0x00` | `0x08` | Primary vtable |
| `+0x08..+0x4f` | `0x48` | Zero-initialized component/storage header |
| `+0x50..+0x52` | `0x03` | Flags (`+0x50 = 1`, `+0x51 = 1` set at end of ctor, `+0x52 = 0`) |
| `+0x58..+0x67` | `0x10` | `std::shared_ptr` copied from `BlockType + 0x358..+0x360` |
| `+0x68` | `0x08` | `BlockType*` owner pointer |
| `+0xa1` | `0x01` | Flag cleared by Client during permutation bake loop (`Client 0x062c4521`) |
| `+0xba` | `0x04` | Initialized to `2` |
| `+0xbe..+0xcb` | `0x0e` | Initialized to `-1` (`0xffffffffffffffff` overlapping stores at `+0xbe` and `+0xc4`) |
| `+0xf8` | `0x08` | Secondary vtable |
| `+0x100..+0x10f` | `0x10` | RB-tree map header (sentinel node size `0x70 B`) |
| `+0x118` | `0x08` | Initialized to `0xffffffff00000000` |
| `+0x128` | `0x02` | `uint16_t mData` (permutation index `rbx`) |
| `+0x12a` | `0x01` | `uint8_t` flag (`0`) |

---

## 2. Per-Permutation vs Per-Geometry Baking & Component Storage

### 2.1 Client Geometry / `bone_visibility` Bake (`Client 0x05f943f0`) `{code}`

`Client 0x05f943f0(const Block* block, ...)` evaluates `minecraft:geometry`'s `bone_visibility` map and bakes visibility for a given `Block` permutation. Its three direct callers are:
- `Client 0x062c44c7`: per-permutation path associated with iterating `BlockType::mBlockPermutations` (`+0x228..+0x230`), guarded by checks at `0x06294cd0` and `0x07afd490`.
- `Client 0x062c55b8`: default-state path passing `BlockType + 0x240` (`mDefaultState`).
- `Client 0x062c5898`: default-state path passing `BlockType + 0x240` (`mDefaultState`).

Note on memory cost `{inferred}`:
- Even when permutations share a single `minecraft:geometry` identifier, each valid permutation still allocates its own **`0x130 B` `Block` object** plus an **`8 B` pointer slot** in `mBlockPermutations` (and `0x130 B` is NOT allocated for wasted bit-packing slots).
- The `Block` object shares ownership of the `shared_ptr` from `BlockType + 0x358..+0x360` (`+0x58..+0x60`) and references the single `BlockType*` (`+0x68`).
- Components inside `minecraft:geometry` that contain `bone_visibility` Molang expressions trigger evaluation against the specific `Block*` permutation in `Client 0x05f943f0`.

### 2.2 Component Reference Points in BDS `1.26.71.1` `{code}`

Verified `.rdata` string registration sites in BDS `.text`:
- `minecraft:material_instances` (`0xbbce33b`): refs at `0x040fb8bd`, `0x040fb97b`, `0x04af487c`, `0x08096b1c`, `0x081c188c`.
- `minecraft:transformation` (`0xbbf1f7f`): refs at `0x04104546`, `0x041045ee`, `0x045bc448`.
- `minecraft:connection_rule` (`0xbc2810d`): refs at `0x040ed9da`, `0x040eda88`.
- `minecraft:liquid_detection` (`0xbbee257`): refs at `0x040f852d`, `0x040f85d8`.
- `bone_visibility` (`0xbb99d6a` in BDS, `0x1080db3b` in Client): parsed inside `minecraft:geometry` (`BDS 0x04148b3f..0x04148ca8`, `Client 0x0a2faf4f..0x0a2fb097`).

---

## 3. `bone_visibility` Molang Queries & Zero-/Low-Permutation Visual Mechanisms

### 3.1 Exact `RenderParams` Used by Block `bone_visibility` (`Client 0x05f943f0..0x05f9474f`) `{code}`

When `Client 0x05f943f0` evaluates each `bone_visibility` entry:
- Entry tag `byte [entry + 0x48] == 1`: constant `float`/`bool`.
- Entry tag `byte [entry + 0x48] == 0`: `ExpressionNode*`, validated via `0x00d794d0` and evaluated via `0x011f7d60(expr, &renderParams)`.
- Before evaluation, the entire `RenderParams` struct on the stack (`[rbp - 0x50]..[rbp + 0x69]`) is **zero-initialized**:
  - `mActor = nullptr`
  - `mBlockSource = nullptr`
  - `mBlockPos = (0, 0, 0)`
- The **only** block context field populated is:
  - `renderParams.mBlock = block` (`[rbp + 0x30]`, i.e., `RenderParams + 0x80` relative to `[rbp - 0x50]`).

Also during parsing, both **BDS (`0x04148c50..0x04148ca8`)** and **Client (`0x0a2fb060..0x0a2fb0a0`)** explicitly construct `"block_state"` and `"block_property"` and pass the expression through the legacy `block_property` → `block_state` migration helper.

### 3.2 What Works vs Does NOT Work in Block `bone_visibility` `{code}`

| Molang Query | Works in block `bone_visibility`? | Evidence |
|---|---|---|
| `q.block_state('...')` | **Yes** | `renderParams.mBlock` is populated; parser rewrites `block_property` → `block_state`. |
| `q.has_block_state('...')` | **Yes** `{inferred}` | Reads block state presence from `mBlock` (string present in Client `.rdata` at `0x108e02e4`). |
| `q.cardinal_facing` | **No** | Client `.rdata 0x10b6e481`: `'Calling query.cardinal_facing without an entity.'` (`mActor == nullptr`). |
| `q.cardinal_facing_2d` | **No** | Client `.rdata 0x10b6e569`: `'Calling query.cardinal_facing_2d without an entity.'` (`mActor == nullptr`). |
| `q.property('...')` | **No** | Client `.rdata 0x10b7f95d`: `'Error: query.property does not have an actor.'` (`mActor == nullptr`). |

### 3.3 Dynamic Visual Mechanisms Compared `{recommendation}`

| Mechanism | Block Permutations | Dynamic Without Block State Change? | Best Use Case |
|---|---:|---|---|
| Block states + `bone_visibility` (`q.block_state`) | `2^mBitsUsed` dense slots (`0x130 B` per valid perm) | **No** (baked per `Block*` permutation) | Discrete shapes/orientations/connections that need chunk-mesh performance and no actor tick cost. |
| Block states + `minecraft:transformation` / `material_instances` | Same as above | **No** | Rotations/material swaps across a small state product. |
| Zero-permutation base block + **Actor proxy** (`query.property` + render controller) | **1** (`0` bits) | **Yes** (per-frame, arbitrary actor properties & animations) | High-combinatorics visuals (e.g., many toggles, smooth animations, continuous colors/rotations) where permutation count would explode toward the 16-bit cap. |
| Zero-permutation base block + `item_display` / attached entity | **1** (`0` bits) | **Yes** | Note: `item_display` is NOT a hardcoded BDS block string in `1.26.71.1` (0 hits in BDS `.rdata`); any entity-backed display uses standard actor/attachable rendering. |

### 3.4 Bit-Budget Rule of Thumb `{recommendation}`

- Always keep each integer state's range size (`max - min + 1`) at or just below a power of two (`2, 4, 8, 16`). Going from `4` to `5` values or `8` to `9` values doubles the dense pointer array (`mBlockPermutations`).
- Remember that `[1..4]` costs **2 bits** (same as `[0..3]`), not 3 bits.
- Reordering state declarations will **never** save bits; there is no inter-state padding.
- Once a block's visual combinations exceed what you can comfortably encode in a few bits, move dynamic visual variation off block permutations onto an actor proxy driven by entity properties (`q.property`).
