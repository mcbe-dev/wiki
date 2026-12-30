# Client & BDS `1.26.71.1`: Permutation Wire Serialization, `CompoundTag::toString` Checksum & `format_version` Gates

- **Target binaries (read-only static analysis, ImageBase `0x140000000`)**:
  - Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`)
  - Official Windows BDS `1.26.71.1` (`bedrock_server.exe`, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`)
- **Method**: Static read-only PE / `.pdata` / Capstone x64 disassembly. All RVAs are offsets from `ImageBase = 0x140000000`.
- **Companion notes**: `native-notes/client-bds-1-26-71-block-permutation-scaling.md` and `native-notes/client-1-26-71-join-blocks-and-atlas.md` (cross-referenced, not duplicated).
- **Tagging**: Verified binary facts are marked `{code}`. Derived scaling consequences and design guidance are marked `{inferred}` or `{recommendation}`.

---

## 1. Major Correction: What `Client 0x04d524d0` Actually Serializes & Hashes (`"{} entries"`, Zero Heap Alloc!) `{code}`

Earlier notes assumed `[perm+0xf8]->vtable[0x20]` inside `Client 0x04d524d0` serialized each permutation's block name and state strings into a temporary `std::string`, causing `P` heap alloc/free pairs when state names/values exceeded MSVC's 15-byte SSO buffer.

**Static disassembly of `Block::Block` and `CompoundTag`'s vtable disproves that assumption `{code}`:**

1. **`[perm + 0xf8]` is `CompoundTag` (`Block::mSerializationId`)**:
   - `BDS 0x032792d6..0x032792dd` (`Block::Block`): writes `CompoundTag` vtable **`0x0b93b9f0`** to `[rcx + 0xf8]`.
   - `Client 0x04c95f36..0x04c95f3d` (`Block::Block`): writes `CompoundTag` vtable **`0x10477940`** to `[rcx + 0xf8]`.
2. **`vtable[0x20]` is `Tag::toString()` -> `CompoundTag::toString()`**, which **only formats the map entry count**:
   - **Client `0x03c9fe50..0x03c9fec6`** (at `vtable[0x10477940 + 0x20] = 0x143c9fe50`):
     ```asm
     03c9fe67: mov  rax, qword ptr [rcx + 0x10]   ; mTags.size() (entry count)
     ...
     03c9fe83: lea  rax, [rip + 0xcbc2172]        ; [0x10861ffc] "{} entries" (len 0xa)
     ...
     03c9fea5: call 0x140005c70                   ; fmt::format(out, "{} entries", count)
     ```
   - **BDS `0x025211e0..0x02521256`** (at `vtable[0x0b93b9f0 + 0x20] = 0x1425211e0`): identical logic using `"{} entries"` (`0x0bbcd6a1`).
3. **Consequences `{code}` / `{inferred}`**:
   - Because `mSerializationId` for a block permutation contains 3 top-level entries (`"name"`, `"states"`, `"version"`), `vtable[0x20]` returns the **9-byte string `"3 entries"`** (always `< 16` bytes).
   - **MSVC `std::string` SSO completely avoids the per-permutation heap alloc/free** at `Client 0x04d52665` (`cmp rax, 0x10; jb skip_free` is **always taken** for `"3 entries"`!). Only the `P`-byte 1-byte-per-permutation accumulator string (`accum`) reallocates as it grows.
   - **State name and state value lengths do NOT affect `Client 0x04d524d0` SSO or `XXH64` string length!** They only affect the canonical NBT `FNV-1a-32` hash (`BDS 0x03279780` / `Client 0x04c963e0`) and `StartGamePacket` wire size.
   - Because `0x04d524d0` hashes `"3 entries"` with `XXH64(..., 0)` and appends only the low byte `al` to `accum`, **the `BlockTypeRegistry` checksum (`StartGamePacket + 0x680`) is a checksum over `(permutation count, entry counts)` rather than state names/values** `{code}`. This directly explains why live BDS `1.26.71.1` benchmarks with completely different block counts and state schemas (`B_200x1`: 200 blocks x 1 perm vs `C_50x4`: 50 blocks x 4 perms) produce the **exact same `uint64_t` checksum** (`9439486475974426649`) `{code}` / `{inferred}`.

---

## 2. `flag_198` & `flag_186` Skip Guards Inside `Client 0x04d524d0` `{code}`

Before iterating `[r13 + 0x228, r13 + 0x230)` (`BlockType`'s dense permutation vector), `Client 0x04d524d0..0x04d52567` evaluates three skip guards:

```asm
04d5252c: mov  r13, qword ptr [r15 + 0x58]    ; BlockType*
04d52530: test r13, r13
04d52533: je   skip                           ; 0x04d52570
04d52535: cmp  byte ptr [r13 + 0x198], 0      ; guard 1: block->flag_198 != 0
04d5253d: jne  skip
04d5253f: cmp  byte ptr [rsi + 0x18], 0       ; guard 2: ctx->byte_18 != 0
04d52543: jne  skip
04d52545: cmp  byte ptr [r13 + 0x186], 1      ; guard 3: block->flag_186 == 1
04d5254d: jne  process                        ; 0x04d525c0
04d5254f: cmp  byte ptr [rsi + 0x7], 0        ; ctx->isAnyVersion != 0
04d52553: jne  process
04d52555: lea  rdx, [r13 + 0x180]             ; block BaseGameVersion
04d5255c: mov  rcx, rsi                       ; world BaseGameVersion ([rbp+0x2c0])
04d5255f: call 0x1409245b0                    ; BaseGameVersion::operator<
04d52565: test al, al
04d52567: je   process                        ; if !(world < block_ver), include block
```

- **`Client 0x009245b0`** is verified to be **`BaseGameVersion::operator<`**: it checks the sentinel byte `[rcx + 0x07]` (`isAny`), compares `uint16_t` major/minor/patch at offsets `+0x00`, `+0x02`, `+0x04`, and masks the bitfield at `+0x08` with `0xff00ffffffffffff` (`SemVersion` pre-release/build tag).
- **`[rbp + 0x2c0]`** is passed as `rdx` (`rsi`) from `ClientNetworkHandler::handle(StartGamePacket)` (`0x03f0e8e8`), and also forwarded to the virtual init calls at `0x03f0ac7b` and `0x03f0c1e8`.
- **Meaning `{code}` / `{inferred}`**:
  - `flag_186 == 1` gates a block behind a **minimum `BaseGameVersion`** stored at `[block + 0x180]`: if the world's `BaseGameVersion` is older than `[block + 0x180]`, that block's permutations are excluded from the checksum.
  - `flag_198 != 0` unconditionally excludes the `BlockType` from the checksum (e.g., non-checksummed/internal block flag).
  - Neither guard is configurable per custom addon block to skip `XXH64` for active custom blocks `{inferred}`.

---

## 3. `StartGamePacket` `ServerBlockProperty` NBT Schema (`BDS 0x04116cf0` / `Client 0x0a2caac0`) `{code}`

### 3.1 Cereal Wire Envelope (`BDS 0x02586a60..0x0258a12d`) `{code}`

Inside `StartGamePacketPayload`'s Cereal schema registration:
- `"ServerBlockProperty"` (`0x025874b6`, string `0x0bb9860b`) binds two fields:
  1. `"Block Name"` (`0x025874f5`, string `0x0bc27ee1`) — `std::string` (`+0x00..+0x1f`)
  2. `"Block Definition"` (`0x025876c6`, string `0x0bbed341`) — `CompoundTag` (`+0x20..+0x37`)
- Confirmed element stride: `BDS 0x04116de0: add rcx, 0x38` (`0x20 + 0x18 = 0x38` bytes per `ServerBlockProperty`).

### 3.2 Exact Top-Level Keys Read from `"Block Definition"` NBT `{code}`

Both **`BDS 0x04116cf0..0x04118ecf`** (`0x21df` B) and its **Client twin `0x0a2caac0..0x0a2ccc9f`** (`0x21df` B) are byte-for-byte structurally identical consumers of `std::vector<ServerBlockProperty>`. They read **only** the following NBT keys:

| Key | BDS RVA | Client RVA | Sub-keys / Notes `{code}` |
| --- | --- | --- | --- |
| `"molangVersion"` | `0x04116e00` | `0x0a2cabd0` | `int` Molang version passed into `ExpressionNode` compilation |
| `"vanilla_block_data"` | `0x04116f0d` | `0x0a2cacdd` | `"block_id"`, `"material"`, `"block_archetype"` (`"type"`) |
| `"menu_category"` | `0x04117210` | `0x0a2cafe0` | `"group"`, `"category"`, `"is_hidden_in_commands"` |
| `"properties"` | `0x04117378` | `0x0a2cb148` | Array of `{ "name", "enum" }` (block state definitions) |
| `"traits"` | `0x041176d0` | `0x0a2cb4a0` | Array of `{ "name", ... }` |
| `"components"` | `0x04117e70` | `0x0a2cbc40` | Passed to component loader (`BDS 0x04119ac0`), iterates every key in the compound |
| `"permutations"` | `0x04117ebb` | `0x0a2cbc8b` | Array of `CompoundTag` (`tag.getId() == 0xa`), each reading `"components"`, `"condition"`, `"blockTags"` |
| `"blockTags"` | `0x04118a60` | `0x0a2cc830` | Top-level tag list (also read per permutation at `BDS 0x04118115` / `Client 0x0a2cbee5`) |

- **Stripped from wire schema**: **`"events"`** is parsed by the JSON loader (`BDS 0x0412662b`) but is **never** referenced in `BDS 0x04116cf0` or `Client 0x0a2caac0` `{code}`.
- **Component loader (`BDS 0x04119ac0`)**: walks the `"components"` `CompoundTag` RB-tree generically and resolves each key via `entt::meta`/factory lookup (`0x0ab74ca0`). It does not contain a hardcoded allowlist itself — which components appear inside `"components"` is determined by the server-side `ServerBlockProperty` builder and each component's network serialization registration (see Section 6).

---

## 4. Client Join Deserializer: Synchronous Molang `condition` Re-Parse `{code}`

Inside `Client 0x0a2caac0..0x0a2ccc9f` (the `ServerBlockProperty` consumer), for **every** element in `"permutations"` (`tag.getId() == 0xa`):

1. Looks up `"condition"` (`0x0a2cc1c9`) via `CompoundTag::getString` (`0x03c9f910`).
2. Loads the Molang version from `[rbp + 0x2ec]` (originally read from `"molangVersion"`).
3. Calls **`Client 0x0304b210`** at `0x0a2cc2a4` — the **`ExpressionNode` constructor/Molang compiler** (confirmed by the global Molang registry assert `0xdeadc0de` at `0x0304b26a..0x0304b273` and `0x0304ce50` finalization).
4. Calls `BDS 0x04119ac0` equivalent to load the permutation's `"components"` `CompoundTag`.

- **Zero `TaskGroup` or worker dispatch inside `0x0a2caac0`** (`45` unique direct callees, all synchronous) `{code}`.
- **Performance consequence `{inferred}`**: Every `permutations[]` rule sent inside `StartGamePacket` is **re-parsed and re-compiled from raw Molang text on the client** during join. Grouping identical component payloads with `||` in `condition` directly reduces both `StartGamePacket` wire bytes **and** client join-time `ExpressionNode` compilation count.
- **Note on `StartGamePacket` (`0x03f0a740`)**: `0x03f0a740` directly calls `0x04d524d0` (`0x03f0e8ef`, `XXH64` checksum) and `0x0a2ca9e0` (`0x03f0ee0a`, small `0xa4`-byte vector copy helper right next to `0x0a2caac0`), with zero direct `E8` call edges to `0x0a2caac0` (likely reached indirectly or via an earlier virtual/resource-load step).

---

## 5. `format_version` Gates in `BDS 0x04126280` / `Client 0x0a2d9990` `{code}`

Scanning the entire permutation array parser (`BDS 0x04126280..0x04129b70` and `Client 0x0a2d9990..0x0a2dd2a5`) for `SemVersion` field comparisons (`[rbp + 0x38..0x3c]`) and version-gated messages reveals:

- **Only one `format_version` gate** exists in the permutation array parser:
  ```asm
  041286f5: cmp word ptr [rbp + 0x38], 1     ; major == 1
  04128700: cmp word ptr [rbp + 0x3a], 0x13  ; minor == 19
  0412870b: cmp word ptr [rbp + 0x3c], 0x3c  ; patch == 60  (1.19.60)
  04128716: lea r9, [rip + 0x7d0c93b]        ; "To use custom block permutations, use format verison 1.19.70 or higher."
  ```
  - Client twin logs the exact same string (including the `"verison"` typo) at `0x0a2dbe16`.
- A parallel gate for custom block properties logs `"To use custom block properties, use format version 1.19.70 or higher"` (`BDS 0x04129a7c` / `Client 0x0a2dd17c`).
- **Takeaway `{inferred}`**: Above `1.19.70`, changing `format_version` (e.g., `1.20.80` vs `1.21.50` vs `1.26.x`) does **not** branch into a different permutation-rule parser inside `BDS 0x04126280` or `Client 0x0a2d9990` — the `O(E)` Molang compile and `"minecraft:unit_cube"` scan run identically.

---

## 6. Component Registration Sites & Honest Scope Note

For future follow-up or cross-checking against live `StartGamePacket` NBT dumps (`live-perm-micro`):

- **Verified BDS `entt::meta` registration functions** (each binary-searches a sorted component name vector and registers its `entt::meta` descriptor):
  - `minecraft:collision_box`: `BDS 0x040ec4e0..0x040ed3bf`
  - `minecraft:destructible_by_mining`: `BDS 0x040ef950..0x040f0918`
  - `minecraft:flammable`: `BDS 0x040f2ca0..0x040f3554`
  - `minecraft:friction`: `BDS 0x040f4100..0x040f493e`
  - `minecraft:geometry`: `BDS 0x040f57a0..0x040f62f7` (`entt` op `0x041ae520`)
  - `minecraft:light_emission`: `BDS 0x040f7a70..0x040f82ae`
  - `minecraft:loot`: `BDS 0x040f8f30..0x040f9802` (`entt` ctor `0x041b2270`)
  - `minecraft:map_color`: `BDS 0x040f9a10..0x040fa37b`
  - `minecraft:material_instances`: `BDS 0x040fb850..0x040fc0f8`
  - `minecraft:selection_box`: `BDS 0x041024b0..0x04102e9b`
- **Not statically isolated in this pass**:
  - The server-side producer function that populates `"molangVersion"` / `"vanilla_block_data"` / `"Block Definition"` `CompoundTag` before Cereal serialization (likely uses inlined/helper key emission or `entt::meta` iteration). Per-component wire inclusion vs server-only stripping is therefore best confirmed directly from the decoded live `StartGame.Blocks` NBT dump.
  - The exact indirect caller edge into `Client 0x0a2caac0` (no direct `E8` or `.rdata` qword reference was found; it is likely invoked via another dispatch table or inlined/tail-called wrapper).
