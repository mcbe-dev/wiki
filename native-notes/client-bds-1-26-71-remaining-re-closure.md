# Windows Client & BDS 1.26.71.1 — Remaining Static RE Closure

Follow-up static reverse-engineering note closing or scoping the five remaining targets identified in the documentation audit (`#147` / `#149`).

**Targets**:
- **Windows Client `1.26.71.1`**: `Minecraft.Windows.exe` (SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`, ImageBase `0x140000000`)
- **Windows BDS `1.26.71.1`**: `bedrock_server.exe` (SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`)
- All addresses below are **RVAs** unless prefixed with `0x140...`/`0x150...` (virtual addresses).
- Evidence tags: **`{code}`** = verified directly in disassembly / PE data; **`{inferred}`** = deduced naming or semantics.

---

## Summary Table

| # | Target | Status | Headline Finding |
| --- | --- | --- | --- |
| 1 | Single `BlockType` Cartesian permutation-expansion loop (`[block+0x228, +0x230)`) | **Open (readers verified)** | BDS `0x1f5bd90` & `0x326ea10..0x328944b` are read-only state lookups; Client `0x4d50a90` is `"tile."` name lookup. Writer/expansion loop unlocated. |
| 2 | Total-atlas-area overflow (`>16,384x16,384`) | **Closed `{code}`** | **Automatic mip-drop + re-pack** (`Client 0x4a29880..0x4a2a0a9`), plus per-sprite halving (`0x330bc5d..0x330bd86`). No multi-page split, no assert/error. |
| 3 | `ResourceLoadType::Texture (0x01)` threading & `0x3350940` thread | **Partially closed `{code}`** | `0x1b73600` registers `Texture (1)` & `TerrainAtlas (6)` onto `[this+0x28]` (`0x139d7400`), **not** `"Main Thread"` (`0x139d73e0`). `0x3350940` sits in a `FrameBuilder`-adjacent vtable (`0x1040d220`). PNG fan-out & runtime thread unverified. |
| 4 | BDS `max-threads` (`+0xc0`) downstream `WorkerPool` creation | **Closed `{code}`** | `0x7e1060 -> 0xd3d330(r15d, ebx)` computes `r8d` and writes **only** `"Streaming Pool"` (`0xdfc3938` = `0xdfc3918 + 0x20`). |
| 5 | `SoundDefinition+0x5c` (`stream`) -> `createSound`/`createStream` branch | **Open (endpoints verified)** | `0x1a96f80` stores `stream` at `[SoundDefinition+0x5c]`; `0x96890e0`/`0x9689370` are FMOD wrappers. Indirect bridge between them unlocated statically. |

---

## 1. Single `BlockType` Cartesian Permutation-Expansion Loop

- **`{code}` BDS `0x1f5bd90` (`BlockType::getPermutation`)**:
  - Bit-masks/shifts the state value (`[rcx+0x4]`, `[rcx+0x8]`, `[rcx+0xc]`) into a flat state index `eax`.
  - Reads the permutation pointer array `[r9, r9+8)` (passed as `block+0x228` from callers such as `0x3271ec7`), computes `(end - begin) >> 3`, and bounds-checks `len > idx`.
- **`{code}` BDS `0x326ea10..0x328944b`**:
  - Contains 63 raw `disp32` matches for `0x228`/`0x230`/`0x238`.
  - Inspected `[reg+0x228, +0x230)` sites (`0x326eaf2`, `0x326edc7`, `0x3271043`, `0x3271ca0`, `0x3273522`, `0x327360e`, `0x32736fe`, `0x3273840`, `0x327394e`) are all **read-only lookups** (`sub end, begin; sar 3; cmp len, idx; jbe ...`).
  - `0x238` hits in this window (`0x327c53a`, `0x3286742`) are unrelated stack frame allocations (`sub rsp, 0x238`).
- **`{code}` Client `0x4d50a90..0x4d5201c`**:
  - References `"tile."` (`0x104d85a0`) for block name lookup, not permutation vector allocation or push/resize.
- **Still open**:
  - Scanning BDS `0x1f40000..0x1f70000` and `0x3250000..0x3270000` for `mov [reg+0x228/0x230/0x238], reg` and `lea reg, [reg+0x228/0x230/0x238]` returned only stack-frame (`[rbp+0x228]`) locals in `0x324f1d0..0x3251ce3` and `0x326cae0..0x326da89`. The actual writer loop performing the Cartesian product expansion into `[block+0x228, +0x230)` remains **unlocated**.

---

## 2. Total-Atlas-Area Overflow (`>16,384x16,384`) — Closed

### 2.1 Per-Sprite Dimension Cap (`Client 0x330b936..0x330bd86`) `{code}`
1. `0x330b936` calls `0x3315670` to fetch GPU `maxTexDim`.
2. `0x330b95f..0x330b96e` computes the ceiling:
   ```asm
   mov  ecx, eax
   shr  ecx, 1              ; maxTexDim / 2
   cmp  eax, 0x4000         ; 16,384
   mov  r13d, 0x4000
   cmovb r13d, ecx          ; r13d = (maxTexDim >= 16384) ? 16384 : (maxTexDim >> 1)
   ```
3. `0x330bc1d..0x330bc31` subtracts `2 * pad` (`[rbp+0x14c8] = max(2 << (mipLevels - 1), tilePadding)`), clamping `r13d >= 16`.
4. `0x330bc5d..0x330bd86` iterates over each sprite entry (`stride 0x68`) with `targetW` (`+0x5c`) and `targetH` (`+0x60`), halving both dimensions (`shr ecx, 1; shr eax, 1`) in a loop until `targetW <= r13d && targetH <= r13d`.
5. `0x330bd8b..0x330beb5` sorts the sprite array before packing.

### 2.2 Total-Area Packing & Overflow Handler (`Client 0x330bed8..0x330bf8e` -> `0x4a29880..0x4a2a473`) `{code}`
1. At `0x330bed8..0x330bf8e`, the caller computes `maxAtlasArea = maxTexDim * maxTexDim` (`imul eax, eax`, 32-bit unsigned; e.g., `16,384 * 16,384 = 0x10000000` = `268,435,456`) and passes it as `r8d` into `0x4a29880`.
2. `0x4a29930..0x4a29a2e` computes the **total mip-chain pixel budget** `[rbp-0x2c]` (SIMD-vectorized loop over `shr r9d, 2*i`):
   `budget = sum(floor(maxTexDim^2 / 4^i), i = 0 .. mipLevels - 1)`.
3. `0x4a29d21..0x4a29d69` invokes the shelf/bin packer `0x4a2a4d0`, doubling atlas `width` (`[rsi+0x30]`) or `height` (`[rsi+0x34]`) until all rectangles fit.
   - When `w >= 0x2000 || h >= 0x2000` (`8,192`) and mip padding flag `[rsi+0x4c] == 1`, per-tile padding doubles from `1 << (mipLevels - 1)` to `2 << (mipLevels - 1)` (`0x4a29b57..0x4a29b72`, `0x4a29d4f..0x4a29d69`).
4. `0x4a29d70..0x4a2a065` computes the **actual packed mip-chain footprint**:
   `used = sum(floor((w * h) / 4^i), i = 0 .. mipLevels - 1)`.
5. **Overflow branch (`0x4a2a065..0x4a2a0a9`)**:
   ```asm
   cmp  r11d, dword ptr [rbp - 0x2c]   ; if used < budget: done
   jb   0x4a2a0b6
   cmp  eax, 2                         ; if mipLevels < 2: done (cannot drop below 1)
   jb   0x4a2a0b6
   lea  r10d, [rax - 1]                ; mipLevels -= 1
   mov  dword ptr [rsi + 0x44], r10d
   ...                                 ; halve per-tile padding (clamped >= new min padding)
   jmp  0x4a29aa0                      ; re-pack from scratch with fewer mip levels
   ```

**Behavior summary**: Total-atlas-area overflow does **not** split into multiple atlas pages and does **not** trigger an error or assert. It performs **automatic mip-level reduction (`mipLevels--`) + padding halving + full re-pack** until `used < budget` or `mipLevels == 1`. All area products (`imul eax, eax`, `imul r9d, edx`) use 32-bit arithmetic.

---

## 3. `ResourceLoadType::Texture (0x01)` Threading & `0x3350940`

### 3.1 `ResourceLoadManager` Registration (`Client 0x1b73600..0x1b75345`, `0x1b75e10`) `{code}`
- `0x1b736dd..0x1b7374b` creates the `"Main Thread"` scheduler, stores it in global `0x139d73e0`, and saves it at `[this+0x20]`.
  - **Only 2** references to `0x139d73e0` exist anywhere inside `0x1b73600..0x1b75345` — both are in this initialization block.
- `0x1b7374f..0x1b73781` reads global `0x139d7400` (the shared background/resource dispatch `Scheduler` `{inferred}`) and saves it at `[this+0x28]`.
- Registrations go through `0x1b75e10(this, name, &taskGroupOut, ResourceLoadType, &depsVec)`:
  - `0x1b743ad..0x1b743e9`: `"Texture"` (`r9d = 1`)
  - `0x1b7471f..0x1b7475b`: `"TerrainAtlas"` (`r9d = 6`), dependency vector initialized with `{1}` (`0x1b74707: mov dword ptr [rdi], 1`)
  - `0x1b747ea..0x1b74826`: `"ItemAtlas"` (`r9d = 7`)
  - `0x1b748b5..`: `"AnimatedAtlas"`; `0x1b74984..`: `"BlockThumbnailAtlas"`
- Inside `0x1b75e10`:
  - `0x1b75e60..0x1b75f88`: if the dependency list contains sentinel `0x2b` (`43`), it clears the list and populates all enum values `0..0x2a` except `type`.
  - `0x1b75e8e`: loads **`r12 = [this+0x28]`** (`0x139d7400`, **not** `"Main Thread"` `0x139d73e0`).
  - `0x1b761dd..0x1b761e7`: passes `r12` as `rdx` (`Scheduler*`) to `TaskGroup` ctor (`0x112ec50`).
- Helper lookup/queue methods over the map at `[this+0x30]`:
  - `0x1b76900` (2 callers: `0xdbecf6`, `0xe13c5b` with `r8d = 4`)
  - `0x1b76b90` (1 caller: `0xdbd989` with `r8d = 0x10`)
  - `0x1b76d80` (1 caller: `0xdbfec8` with `r8d = 0x12`)

### 3.2 `0x3350940` Executing Thread
- **`{code}`** `0x3350940..0x3353c90` contains an assert referencing `TextureAtlas.cpp` (`0x33525e1`).
- **`{code}`** Zero direct `E8`/`E9` callers; its sole `.rdata` pointer is at `0x1040d220`.
- **`{inferred}`** The `.rdata` strings immediately following `0x1040d238` (`0x108cc3b7`, `0x1099cb07`) reference `FrameBuilder::insert`, suggesting a `FrameBuilder` / renderer-side callback rather than a `ResourceLoadManager` task slot.
- **Still open**: Whether PNG decode fans out into multiple concurrent worker tasks on `0x139d7400` or runs sequentially inside one task, and the exact runtime thread executing `0x3350940` (requires a dynamic trace).

---

## 4. BDS `max-threads` (`+0xc0`) Downstream `WorkerPool` Creation — Closed

### 4.1 Loading & Clamping (`BDS 0x7dced0..0x7e3161`) `{code}`
1. `0x7e04fb` calls `0x816fb0(stream, &PropertiesSettings [rbp+0xe0], &path [rbp+0x1370])`.
   - `0x818bbc..0x818bdc` parses `"max-threads"` (`0xbbcf4e2`) into `PropertiesSettings+0xc0` (which is `[rbp+0x1a0]` in `DedicatedServer::start`).
   - Note: `0x7ed280` receives `PropertiesSettings` as `r8` (`[rbp+0x1cb0]`) for other server setup.
2. `0x7e0e1c` queries `service_vtbl[+0xf0]()` into `r15` (hardware/platform concurrency `{inferred}`).
3. `0x7e0ec0..0x7e0ed3` applies `PropertiesSettings.max-threads`:
   ```asm
   mov   eax, dword ptr [rbp + 0x1a0]   ; max-threads
   cmp   r15, rax
   mov   rbx, rax
   cmovb rbx, r15                       ; rbx = min(r15, max_threads)
   test  rax, rax
   cmove rbx, r15                       ; if max_threads == 0: rbx = r15
   ```
4. `0x7e0f83..0x7e0f90` queries `service_vtbl[+0xe8]()` (platform cap `{inferred}`) and sets `r15 = min(rbx, cap)`.
5. `0x7e105b..0x7e1060` calls `0xd3d330(ecx = r15d, edx = ebx)`, followed by `0xd3d540` and `0xd3d640`.

### 4.2 Sizing Formula (`BDS 0xd3d330`) `{code}`
```c
uint32_t r8d = ecx - 1;
if (r8d < 3) r8d = 2;   // ecx in {2, 3} -> 2; ecx >= 4 -> ecx - 1
if (edx < 3) r8d = 1;   // pre-cap count < 3 -> 1
if (ecx < 2) r8d = 1;   // final max-threads < 2 -> 1
// Stored exclusively to 0xdfc3938 (= [0xdfc3918 + 0x20])
```

### 4.3 Pool Config Table (`BDS 0xd3d330` -> `0xd3d640` -> `0xd3d090`) `{code}`
`0xd3d090` reads `dword ptr [r9 + 0x20]` (`0xd3d0a1`, `0xd3d0e3`): if `0`, the pool is not spawned; otherwise it is initialized with that thread count.

| Pool Name (`0xd3d640`) | Config Base (`r9`) | `numThreads` Global (`r9+0x20`) | Value (`0xd3d330`) |
| --- | --- | --- | --- |
| `"Streaming Pool"` (`0xbbff920`) | `0xdfc3918` | **`0xdfc3938`** | **`r8d` (`max-threads` formula)** |
| `"IO Thread"` (`0xbc4af8a`) | `0xdfc3940` | `0xdfc3960` | `1` (hardcoded) |
| `"REST Thread"` (`0xbc4af7e`) | `0xdfc3968` | `0xdfc3988` | `1` (hardcoded) |
| `"Rendering Pool"` (`0xbbff911`) | `0xdfc3990` | `0xdfc39b0` | `0` (not spawned) |
| `"LevelDB"` (`0xbe0709f`) | `0xdfc39b8` | `0xdfc39d8` | `1` (hardcoded) |
| `"LevelDBCompaction"` (`0xbbef34d`) | `0xdfc39e0` | `0xdfc3a00` | `1` (hardcoded) |
| `"Connected Storage"` (`0xbc2eb48`) | `0xdfc3a08` | `0xdfc3a28` | `0` (not spawned) |
| `"Watchdog"` (`0xbc0c4d4`) | `0xdfc3a30` | `0xdfc3a50` | `0` (not spawned) |
| `"Input"` (`0xbba496f`) | `0xdfc3a58` | `0xdfc3a78` | `0` (not spawned) `{inferred}` |
| `"Gameface Layout"` (`0xbba4a0a`) | `0xdfc3a80` | `0xdfc3aa0` | `1` (hardcoded) |

*(Earlier unnamed slots `0xdfc3898`, `0xdfc38b8`, `0xdfc38d8`, `0xdfc38f8` are hardcoded `2, 2, 0, 1`.)*

---

## 5. `SoundDefinition+0x5c` (`stream`) -> `createSound` / `createStream` Branch

- **`{code}` `SoundDefinition` constructor (`Client 0x1a96f80`)**:
  - Layout: `+0x00` byte, `+0x08` string, `+0x28` string (`name`), `+0x48` float (`volume`), `+0x4c` float (`pitch`), `+0x50` float, `+0x54` float, `+0x58` dword (`weight`), **`+0x5c` byte (`stream`)**, `+0x5d` byte (`load_on_low_memory` `{inferred}`), `+0x5e` byte (`is3D` `{inferred}`), `+0x5f` byte, `+0x60` byte.
- **`{code}` FMOD wrapper endpoints & strings**:
  - `.rdata` contains `"FMOD createStream failed"` (`0x10925e40`), `"createStream@System@FMOD@@..."` (`0x10cfbf43`), and `"createSound@System@FMOD@@..."` (`0x10cfbedf`).
  - `0x96890e0..0x96892e1` initializes a stack block starting with `0x8000a01` and dispatches via CFG indirect thunk `0x10cefd40`.
  - `0x9689370..0x9689723` acquires the mutex at `[rcx+0x40]` before proceeding.
- **Still open**:
  - Zero direct `E8`/`E9` callers, zero RIP-relative `lea`/`mov` references, and zero `.rdata` 64-bit pointer entries point to `0x96890e0`, `0x9689370`, or `0x10925e40`.
  - A scan of `0x9688000..0x968b000` found no direct `movzx [reg+0x5c]` reads. The exact caller bridging `[SoundDefinition+0x5c]` to `createSound` vs `createStream` remains **unlocated** statically.
