# Windows BDS & Client 1.26.71.1: `q.noise`, `ScatterParams`, 3x3 Post-Processing, and Material Blend Conversion

Static read-only PE64 verification (plus isolated read-only machine-code verification in private memory; neither binary was executed or modified) of four worldgen and rendering behaviors on Minecraft Bedrock Edition `1.26.71.1`, cross-checked against earlier `1.26.52.3` local RE notes.

- **Server binary (`BDS 1.26.71.1`)**: `bedrock_server.exe` (`244,324,208` bytes)
  - SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
  - PE headers: PE32+ (`0x020b`), `TimeDateStamp=0x6b1c5807`, `SizeOfImage=0x0eb88000`, `ImageBase=0x140000000`, `778,570` `.pdata` functions.
- **Client binary (`Client 1.26.71.1`)**: `Minecraft.Windows.exe` (`342,161,224` bytes)
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
  - PE headers: PE32+ (`0x020b`), `TimeDateStamp=0x6b1c57c1`, `SizeOfImage=0x149ee000`, `ImageBase=0x140000000`, `1,053,616` `.pdata` functions.

All addresses below are RVAs relative to `ImageBase=0x140000000` unless written with the `0x14...` VA prefix. Claims proven directly from the `1.26.71.1` binaries are tagged `{code}`. No in-game runtime capture was performed in this verification pass.

---

## Verification Summary & Diffs vs `1.26.52.3`

| # | Area | Binary | `1.26.71.1` Status | Diff vs `1.26.52.3` notes |
|---|---|---|---|---|
| 1 | `query.noise(x, z)` Molang query | BDS + Client | **Verified (bit-exact)** — `31,576 / 31,576` on both BDS and Client `{code}` | **No behavior change.** Client parity is now directly verified (was unverified in `1.26.52.3`). |
| 2 | `ScatterParams` (`extent`) coordinate formulas | BDS | **Verified (bit-exact)** — `90,000 / 90,000` across distributions `0..6` `{code}` | **No behavior change.** Verified byte-signature match, jump tables, `iterations`/`scatter_chance`, and descending loop. |
| 3 | Post-processing 3x3 chunk bounds | BDS | **Verified (disassembly)** `{code}` | **No behavior change; locator changed.** Symbol string `_launchStructurePostProcessingTask` is absent in `1.26.71.1`; located via `.rdata` `(3,1,3,9)` constant and `StructurePostProcess`. |
| 4 | `.material` 8-pair blend conversion & `alphaSrc`/`alphaDst` ignored | Client | **Verified (bit-exact)** — `13,122 / 13,122` JSON combos, `65,536 / 65,536` byte pairs, `alphaSrc`/`alphaDst` invariance on all `81` pairs `{code}` | **Internal representation refactored; identical external behavior.** Converter `0x48d33c0` now writes a 7-byte `{enabled, srcRGB, dstRGB, opRGB, srcA, dstA, opA}` struct directly instead of a scalar `BlendMode` enum (`0`, `1`, `3..9`) plus an 11-entry bgfx bitmask table. |

---

## 1. `query.noise(x, z)` (BDS + Client `1.26.71.1`)

### 1.1 Locators & Parity RVAs

Exact string locator: `.rdata` `"query.noise"` (BDS `0xbc1c06a`, Client `0x108e5fa4`) and description string `"Returns a Perlin simplex noise value for the given (x, z) position."` (BDS `0xbe372de`, Client `0x10b84b8d`). Permutation generator byte signature (unique `.text` match in both binaries): `41 57 41 56 56 57 55 53 48 83 ec 78 66 44`.

| Role | BDS `1.26.71.1` RVA | Client `1.26.71.1` RVA |
|---|---|---|
| Query registration fn (`"query.noise"` xref) | `0x17e7100..0x17e7ba7` (xref `0x17e792d`) | `0xc4a410..0xc4aeb7` (xref `0xc4ac3d`) |
| `query.noise` handler | `0x17e8790` | `0xc4baa0` |
| Static singleton guard / ptr | `0xdfdba80` / `0xdfdba78` | `0x139cbd60` / `0x139cbd58` |
| Noise wrapper ctor (`seed`, `octaves`) | `0x17fa140` -> `0x6beea60` | `0xc5e480` -> `0x4c79150` |
| Permutation table generator | `0x6bfacf0..0x6bfaf47` | `0x4c85310` |
| `noise2d` evaluator | `0x6beedb0..0x6bef029` | `0x4c794a0..0x4c79719` |
| Constant & gradient initializer | `0x6bfe1f0..0x6bfe29e` | `0x4c88a80..0x4c88b2e` |
| Gradient table (12 x `vec3`, `0x90` bytes) | `0xba7a7a0` (ptr `0xe11d238`) | `0x104ceaa0` (ptr `0x13a62f18`) |
| `F2` / `G2` float32 globals | `0xe11d254` / `0xe11d258` | `0x13a62f34` / `0x13a62f38` |
| Scale `70.0f` (`0x428c0000`) | `0xb9d7f04` | `0x104ce720` |
| MT19937 core (BDS checked) | `0x9452b0` | (inlined seeding at `0x4c791e0` matches BDS `0x6beeaf0`) |

### 1.2 Algorithm & Constants `{code}`

Both BDS and Client handlers enforce an exact argument count of 2 (`sub rax, rcx; cmp rax, 0x20` — two 16-byte `ExpressionNode` entries), lazily construct a single static `PerlinSimplex` instance with **fixed seed `2345` (`0x929`) and `octaves = 1`** (BDS `0x17e8945..0x17e8962`, Client `0xc4bc55..0xc4bc72`), and read no world seed, dimension, entity, or tick state directly (the execution context is only passed when evaluating the argument expressions).

- **MT19937 seeding** (`0x6beea60` / `0x4c79150` and `0x9452b0`): standard multiplier `0x6c078965`, state length `624` (`0x270`), twist offset `397` (`0x18d`), tempering masks `0x9d2c5680` and `0xefc60000`, twist matrix `0x9908b0df` (at `0xb7f9c48` in BDS).
- **Permutation generation** (`0x6bfacf0` / `0x4c85310`): draws 3 floats scaled by `256.0f` (stored at `+0x0..+0x8` as offsets unused by `noise2d`), initializes `p = [0..255]` at `+0xc`, runs Fisher-Yates shuffle `j = i + rng.nextInt(256 - i); swap(p[i], p[j])` for `i = 0..255`, and duplicates `p[0..255]` into `p[256..511]` (`+0x40c`).
- **Simplex constants** (`0x6bfe268..0x6bfe27c` / `0x4c88af8..0x4c88b0c`):
  - `F3 = 0x3fddb3d7` (written to `0xe11d250` / `0x13a62f30`, unused in 2D)
  - **`F2 = 0x3ebb67ae`** (`0.36602539f`, **1 ULP below** the rounded float32 value `0x3ebb67af` of `(sqrt(3) - 1) / 2`)
  - **`G2 = 0x3e58658c`** (`0.21132487f`)
  - **Output multiplier = `70.0f` (`0x428c0000`)**
  - **12 gradient vectors** (`0xba7a7a0` BDS, `0x104ceaa0` Client — byte-for-byte identical): `(±1, ±1, 0)`, `(±1, 0, ±1)`, `(0, ±1, ±1)` (only `.xy` are read in 2D).
- **2D noise evaluation** (`0x6beedb0` / `0x4c794a0`, all `float32`):
  ```text
  s  = (x + z) * F2
  i  = fl(x + s);  j = fl(z + s)      # fl(v) = (v > 0) ? trunc(v) : trunc(v) - 1
                                      # (compiled via cvttps2dq + cmpnltps 0, v + paddd)
  t  = (i + j) * G2
  x0 = x - (i - t);  y0 = z - (j - t)
  (i1, j1) = (x0 > y0) ? (1, 0) : (0, 1)
  (x1, y1) = (x0 - i1 + G2, y0 - j1 + G2)
  (x2, y2) = (x0 - 1 + (G2 + G2), y0 - 1 + (G2 + G2))
  a = i & 255;  b = j & 255
  g0 = p[a + p[b]] % 12
  g1 = p[a + i1 + p[b + j1]] % 12
  g2 = p[a + 1 + p[b + 1]] % 12
  corner(dx, dy, g):
      r = (0.5 - dx*dx) - dy*dy
      return (r < 0) ? 0 : (r*r*r*r) * (dx*GRAD[g].x + dy*GRAD[g].y)
  return 70.0 * (corner(x0,y0,g0) + corner(x1,y1,g1) + corner(x2,y2,g2))
  ```
- **Octave loop**: `sum = 0; scale = 1.0; for k in 0..octaves-1: sum += noise2d(oct[k], (x*scale, z*scale)) / scale; scale *= 0.5`. Since `octaves = 1`, `query.noise(x, z)` returns `noise2d(x, z)` directly.

### 1.3 Native Machine-Code Check & Range `{code}`

Copying `noise2d`, the gradient table, and the float constants from both `1.26.71.1` binaries into private executable memory and invoking them directly with the seed-`2345` permutation matched the float32-rounded Python reimplementation bit-for-bit:

- BDS `1.26.71.1` (`0x6beedb0`): **`31,576 / 31,576` bit-exact (`0` diffs)** across fixed landmarks, a `[-10, +10]` quarter-unit grid (`6,561` points), and `25,000` random coordinates in `[-1e5, +1e5]`.
- Client `1.26.71.1` (`0x4c794a0`): **`31,576 / 31,576` bit-exact (`0` diffs)** on the identical test set.
- Sample values (BDS = Client): `(0, 0) -> 0.0`, `(1, 0) -> 0.420802`, `(0.5, 0.5) -> -0.614313`, `(1, 1) -> -0.880535`, `(1.5625, 3.125) -> -0.537835`, `(10.5, 3.25) -> 0.019277`, `(-45.217976, 183.782024) -> -0.997889`.
- **Output range note**: Because the `1.26.71.1` algorithm, constants, and seed-`2345` permutation are identical to `1.26.52.3`, the prior numerical bound `|q.noise(x, z)| <= ~0.99789` (e.g., `-0.997889` at `(-45.217976, 183.782024)`) and lattice period vectors `(+201.90, -54.10)`, `(-54.10, +201.90)`, `(+147.80, +147.80)` carry over unchanged.

---

## 2. `ScatterParams` (`extent`) Coordinate Formulas (BDS `1.26.71.1`)

### 2.1 Locators & RVAs

Byte signature (unique `.text` match in BDS `1.26.71.1`): `41 57 41 56 56 57 55 53 48 83 ec 28 8b 41 28 48` -> `0x2fde390`.

| Role | BDS `1.26.71.1` RVA |
|---|---|
| `Coordinate Range` schema parser (`"Coordinate Range"` `0xbc2dcc9`) | `0x754af20..0x754c392` (distribution names at `0x754b43c..0x754b503`) |
| `Scatter Params` / `coordinate_eval_order` schema (`0xbbdee2b`) | `0x754ab50..0x754ad1a` |
| Validator & constant-extent cache (`"Bad value for extent..."` `0xbbf916b`, `"grid_offset is only valid..."` `0xbc3c0cd`, `"step_size is only valid..."` `0xbc3c118`) | `0x2fdf8b0..0x2fdfec0` |
| Single-axis coordinate evaluator (jump table `0xb9792a0`) | `0x2fde390..0x2fde56f` |
| Single-axis runtime Molang wrapper (`roundf`, `max <= min` check) | `0x2ff4ea0..0x2ff4f78` |
| 3-axis constant path (no `v.worldx/y/z` writes; jump table `0xb9792bc`) | `0x2fde570..0x2fde763` |
| 3-axis Molang path (writes `v.worldx/y/z` after each axis; jump table `0xb9792d4`) | `0x2fde7b0..` |
| `variable.originx/y/z` and `variable.worldx/y/z` registration | `0x2fdd290..0x2fdd343` (writer `0x2fdd4c0..0x2fdd61a`) |
| `scatter_chance` & `iterations` evaluator | `0x2fdd750..0x2fdd896` |
| `scatter_feature` placement loop & const/Molang dispatch | `0x3ad56b0..0x3ad5ad4` (loop `0x3ad5900`, dispatch `0x3ad5939..0x3ad5985`) |
| Feature-rule caller of `0x2fde570` / `0x2fde7b0` | `0x719a310..0x719ab87` (calls `0x719a93c`, `0x719a968`) |

`CoordinateRange` layout (`0x38` bytes per axis, `x` at `+0x00`, `y` at `+0x38`, `z` at `+0x70`, `coordinate_eval_order` at `+0xa8`):
- `+0x00`: min `ExpressionNode` (`+0x08` tag: `0`=expression, `1`=constant float)
- `+0x10`: max `ExpressionNode` (`+0x18` tag)
- `+0x20`: `step_size` (`int32`)
- `+0x24`: `grid_offset` (`int32`)
- `+0x28`: distribution enum (`0..6`)
- `+0x2c` / `+0x30`: cached `roundf(min)` / `roundf(max)` (`int32`)
- `+0x34`: `isConstant` (`uint8`, set to `1` only when both min and max resolve to constant values in `0x2fdfde9`)

### 2.2 Distribution Enum & Exact Formulas `{code}`

Jump table `0xb9792a0` maps `+0x28` as: `0`=single/none (`0x2fde557`), `1`=uniform (`0x2fde4ea`), `2`=gaussian (`0x2fde436`), `3`=inverse_gaussian (`0x2fde482`), `4`=fixed_grid (`0x2fde3c7`), `5`=jittered_grid (`0x2fde3c7`), `6`=triangle (`0x2fde503`); values `> 6` return `0` (`0x2fde47b`). Schema registration (`0x754b43c..0x754b503`) registers the 6 named distributions `"uniform"`, `"gaussian"`, `"inverse_gaussian"`, `"triangle"`, `"fixed_grid"`, `"jittered_grid"`.

For `lo = (int32)roundf(min)` and `hi = (int32)roundf(max)` (via CRT `roundf` at `0xb6c05b0`, halves away from zero), `n = hi - lo`, C-truncated signed division `/` and remainder `%`, and `rnd(k)` in `0..k-1`:

```text
0 (single):            return lo, counter
1 (uniform):           return (n <= 0 ? lo : lo + rnd(n)), counter          # range [lo, hi-1] (hi excluded!)
2 (gaussian):          h = n / 2
                       d = ((uint32)(n + 1) >= 3) ? (u32()%h - u32()%h) : 0
                       return lo + h + d, counter                           # triangular, NOT true Gaussian; endpoints excluded for n>=2
3 (inverse_gaussian):  if (uint32)(n + 1) >= 3:
                           h = n / 2
                           d = (int32)(u32()%h - u32()%h)
                           if d < 0: return lo - d, counter
                           if d > 0: return hi - d, counter
                       return (rng.nextBool() ? hi : lo), counter
4 (fixed_grid) /
5 (jittered_grid):     size = (uint32)(hi - lo + 1)
                       v = lo + grid_offset + counter * step_size
                       if dist == 5 && (uint32)step_size >= 2:
                           v += rnd(step_size)
                       coord   = v % (int32)size                            # signed C remainder; lo is NOT added back!
                       counter = (uint32)(counter * step_size + grid_offset) / size   # unsigned div -> next grid axis
                       return coord, counter
6 (triangle):          h = n / 2;  upper = n - h
                       a = (n >= -1) ? rnd(h + 1) : 0
                       b = (upper >= 0) ? rnd(upper + 1) : 0
                       return lo + a + b, counter                           # range [lo, hi] (inclusive)
```

- **Key `grid` quirk**: Because `coord = v % size` does **not** add `lo` back, any grid `extent` that does not include `0` drops the `lo` offset (e.g., `[4, 19]` yields `0..15`, `[-20, -5]` yields `-15..0`).
- **Native machine-code check** (`0x2fde390`, jump table `0xb9792a0`, MT19937 `0x9452b0`): **`90,000 / 90,000` exact matches (`0` diffs)** across all 7 distributions (`0`: 12,894, `1`: 12,910, `2`: 12,914, `3`: 12,695, `4`: 12,690, `5`: 12,802, `6`: 13,095).

### 2.3 Evaluation Order, Loop Direction, & Molang Quirks `{code}`

- **`coordinate_eval_order` jump tables** (`0xb9792bc` const path, `0xb9792d4` Molang path; out-of-range defaults to `xzy`):
  - `0` (`0x2fde625` / `0x2fde87c`): `x`, `y`, `z` (`xyz`)
  - `1` (`0x2fde61f` / `0x2fde877`): `x`, `z`, `y` (`xzy` — also out-of-range default)
  - `2` (`0x2fde5fe` / `0x2fde83b`): `y`, `x`, `z` (`yxz`)
  - `3` (`0x2fde5f9` / `0x2fde836`): `y`, `z`, `x` (`yzx`)
  - `4` (`0x2fde649` / `0x2fde8ba`): `z`, `x`, `y` (`zxy`)
  - `5` (`0x2fde644` / `0x2fde8b5`): `z`, `y`, `x` (`zyx`)
  - Note: Only `fixed_grid` / `jittered_grid` axes mutate the shared `counter` passed from one axis to the next; random and single-value axes leave `counter` untouched.
- **Iteration loop direction** (`0x3ad5900..0x3ad5924`): starts at `iterations` and executes `dec r8d` before passing the index to `0x2fde570` / `0x2fde7b0`, so iterations run **descending from `iterations - 1` down to `0`**, resetting `counter` from `index` on every iteration.
- **Constant vs Molang path** (`0x3ad5939..0x3ad5985`):
  - If all three axes have `isConstant == 1` (`+0x34`, `+0x6c`, `+0xa4`), BDS calls `0x2fde570`, which **does not update `variable.worldx/y/z`** between axes.
  - Otherwise it calls `0x2fde7b0`, which evaluates each axis via `0x2ff4ea0` (if `max <= min`, returns `min` without advancing `counter`) and **writes `variable.worldx/y/z`** via `0x13e4df0` / `0x13e4ce0` after each axis (`0x2fde8f4..0x2fde919`).
  - `variable.originx/y/z` and `variable.worldx/y/z` are initialized to the input origin before the loop (`0x2fdd4c0..0x2fdd61a`).
- **`scatter_chance` & `iterations`** (`0x2fdd750..0x2fdd881`):
  - Rational chance (`num > 0 && den > 0`): passes if `num == den` or `rng.nextInt(den) < num`.
  - Percentage chance: `>= 100.0f` (`0xb7f22c0`) always passes; `<= 0.0f` always fails; otherwise passes if `chance > rng.nextFloat() * 100.0f`.
  - `iterations`: `roundf` (`0xb6c05b0`), clamped to `0` if `<= 0.0f`.
- **Validation** (`0x2fdf8b0..0x2fdfec0`): constant extents enforce `hi > lo` (`pcmpgtd` @ `0x2fdfe11`, else `"Bad value for extent - maximum must be greater than minimum"`). `step_size` and `grid_offset` reject distributions other than `4`/`5` (`and eax, 0xfffffffe; cmp eax, 4`).

---

## 3. Post-Processing 3x3 Chunk Bounds (BDS `1.26.71.1`)

### 3.1 Locators & Diff vs `1.26.52.3`

The diagnostic signature string `void ChunkSource::_launchStructurePostProcessingTask(...)` present in `1.26.52.3` is **no longer present** in BDS `1.26.71.1`. The equivalent function was located directly via:
- `.rdata` `ivec4` constants `(-1, 0, -1, 1)` at `0xb90d1c0` and `(3, 1, 3, 9)` at `0xb90d1d0` (xref at `0x1c54814` / `0x1c5481c`)
- Function range: `0x1c54660..0x1c56bd9`
- Companion trace string `"StructurePostProcess"` (`0xbbbdfbd`, xref at `0x1ca0fd3` in `0x1ca0f80..0x1ca1244`) and `"DecorationPostProcess"` (`0xbbbdfa7`, xref at `0x1ca12b6` in `0x1ca1250..0x1ca15ba`).

### 3.2 Exact Bounds & Neighbor Readiness Check `{code}`

Inside `0x1c54660..0x1c56bd9`:

1. **Chunk-view bounds construction** (`0x1c558fe..0x1c55969`):
   - Reads target chunk `(x, z)` from `[r14 - 0x18]` / `[r14 - 0x14]`.
   - Computes `min = (x - 1, 0, z - 1)` using `xmm7 = (-1, 0, -1, 1)` (`paddd xmm1, xmm7` -> `[rbp + 0x100]`).
   - Computes `max = (x + 1, 0, z + 1)` (`[rbp + 0x110] = 0`, `[rbp + 0x114] = z + 1`, and `x + 1` in `xmm1`'s upper lane).
   - Stores `dim = (3, 1, 3)` and `area = 9` from `xmm8 = (3, 1, 3, 9)` at `[rbp + 0x118]`.
   - Stores `volume = 9` at `[rbp + 0x128]` and chunk side length `16` (`0x10`) at `[rbp + 0x12c]`.
   - Allocates a `0x1c0`-byte chunk-view object (`0x1c55964: mov edx, 0x1c0`, vtable `0xb8875f0`, inner interface `0xb90e830`).

2. **3x3 neighbor dependency loop** (`0x1c55da6..0x1c55f16`):
   - First checks the center chunk state byte: `byte [center + 0xf0] == byte [r14 - 0x10]` and `byte [center + 0xf0] >= 2` (`0x1c55dbe..0x1c55dc7`).
   - Then iterates a double loop over **`cx in [x - 1 .. x + 1]`** (`0x1c55dcf..0x1c55df4`) and **`cz in [z - 1 .. z + 1]`** (`0x1c55dfa..0x1c55e2a`).
   - Fetches each neighbor chunk via virtual call `[rbx] + 0x18` (`0x1c55e33..0x1c55e47`):
     - If missing (`rax == nullptr`), aborts with status `1` (`0x1c55ec0` -> `0x1c56650`).
     - If `byte [neighbor + 0x164e] == 1`, queues `(cx << 4, 0, cz << 4)` via `0x1ca3930` (`0x1c55e62..0x1c55eaf`) and continues with status `7`.
     - If `0` or `7`, continues the 3x3 scan; any other status exits early to `0x1c56650`.

**Implication for worldgen features**: Coordinate generation (`ScatterParams`) itself has no chunk clamp, but the post-processing task view only spans the **3x3 chunk neighborhood** centered on the target chunk (`[-1..+1]` in chunk coordinates, i.e., **-16..+31** = `48x48` blocks relative to the center chunk's minimum x/z corner). Note: exact out-of-bounds write rejection inside the block setter was not traced in this pass.

---

## 4. `.material` Blend Conversion Table & `alphaSrc`/`alphaDst` (Client `1.26.71.1`)

### 4.1 Locators & RVAs

| Role | Client `1.26.71.1` RVA |
|---|---|
| Material JSON parser (`blendSrc` `0x10935e15`, `blendDst` `0x1082b444`, `alphaSrc` `0x10935e1e`, `alphaDst` `0x1082b44d`) | `0x4b947a0..0x4b9666f` (blend block `0x4b94a15..0x4b94b2e`) |
| Material constructor defaults (`[rdi+0x180] = 0x08030806`, `[rdi+0x184] = 0x000f`) | `0x4b94432..0x4b94445` |
| Factor name -> byte lookup map (`DestColor=0` .. `OneMinusSrcAlpha=8`) | `0x4b863c7..0x4b86653` (lookup helper `0x4b980b0`) |
| **Material -> `0x58`-byte render-state description (blend table)** | **`0x48d33c0..0x48d36df`** (blend branches `0x48d3411..0x48d346b`, `0x48d3631..0x48d36d5`) |
| Renderer `setState` (`sort_table_sig` `0x10be4fa5` xref `0xcc1a79b`) | `0xcc1a600..0xcc1a7f1` |
| D3D blend state check (`test edi, 0xffff000` @ `0xcb74fff`) & factor table | `0xcb75056`, `0xcb9668a` -> table `0x1072fa80` |

### 4.2 Parser, Factor Names, & Defaults `{code}`

- **Exact 9 factor names** in `0x4b863c7..0x4b86653`:
  `0=DestColor`, `1=SourceColor`, `2=Zero`, `3=One`, `4=OneMinusDestColor`, `5=OneMinusSrcColor`, `6=SourceAlpha`, `7=DestAlpha`, `8=OneMinusSrcAlpha`.
  - **`OneMinusSourceColor` is absent** from `.rdata` in Client `1.26.71.1` (use `OneMinusSrcColor`).
  - **`OneMinusDestAlpha` is absent** from `.rdata` in Client `1.26.71.1`.
- **Constructor defaults** (`0x4b94432..0x4b94445`): `blendSrc=6 (SourceAlpha)`, `blendDst=8 (OneMinusSrcAlpha)`, `alphaSrc=3 (One)`, `alphaDst=8 (OneMinusSrcAlpha)`, writeMask=`0x0f`, blending=`0`.
- **Parser storage** (`0x4b94a15..0x4b94b2e`): stores parsed bytes at `+0x180` (`blendSrc`), `+0x181` (`blendDst`), `+0x182` (`alphaSrc`), `+0x183` (`alphaDst`). If `blendSrc` is provided and `alphaSrc` is omitted, `blendSrc` is copied to `+0x182` (`0x4b94ad6..0x4b94ae5`); likewise `blendDst` is copied to `+0x183` (`0x4b94ae8..0x4b94af4`). The `Blending` state flag (bit 1 of word `+0xa8`) is stored at `+0x185` (`0x4b94b23..0x4b94b27`).

### 4.3 Exact 8-Pair Conversion Table & `alphaSrc`/`alphaDst` Ignored `{code}`

Function `0x48d33c0` checks `cmp byte ptr [rdx + 0x185], 1` (`Blending`) and reads **only** `blendSrc = [rdx + 0x180]` and `blendDst = [rdx + 0x181]`. **`alphaSrc` (`+0x182`) and `alphaDst` (`+0x183`) are never read anywhere in `0x48d33c0..0x48d36df`.**

It writes a 7-byte blend struct directly at the start of the `0x58`-byte render-state description (`[rax+0]=enabled, [rax+1]=srcRGB, [rax+2]=dstRGB, [rax+3]=opRGB (0), [rax+4]=srcA, [rax+5]=dstA, [rax+6]=opA (0)`), using internal factor values `0=ZERO`, `1=ONE`, `2=SRC_COLOR`, `3=INV_SRC_COLOR`, `4=DEST_COLOR`, `5=INV_DEST_COLOR`, `6=SRC_ALPHA`, `7=INV_SRC_ALPHA`:

| `blendSrc` (byte) | `blendDst` (byte) | `[desc+0..+6]` (`en, srcRGB, dstRGB, opRGB, srcA, dstA, opA`) | Effective color (`src, dst`) | Effective alpha (`src, dst`) |
|---|---|---|---|---|
| `One` (`3`) | `Zero` (`2`) | `(1, 1, 0, 0, 1, 0, 0)` | `ONE, ZERO` | `ONE, ZERO` |
| `SourceAlpha` (`6`) | `OneMinusSrcAlpha` (`8`) | `(1, 6, 7, 0, 1, 7, 0)` | `SRC_ALPHA, INV_SRC_ALPHA` | **`ONE`**, `INV_SRC_ALPHA` |
| `One` (`3`) | `OneMinusSrcAlpha` (`8`) | `(1, 1, 7, 0, 1, 7, 0)` | `ONE, INV_SRC_ALPHA` | `ONE, INV_SRC_ALPHA` |
| `OneMinusDestColor` (`4`) | `OneMinusSrcColor` (`5`) | `(1, 5, 3, 0, 5, 3, 0)` | `INV_DEST_COLOR, INV_SRC_COLOR` | `INV_DEST_COLOR, INV_SRC_COLOR` |
| `One` (`3`) | `One` (`3`) | `(1, 1, 1, 0, 1, 1, 0)` | `ONE, ONE` | `ONE, ONE` |
| `SourceAlpha` (`6`) | `One` (`3`) | `(1, 6, 1, 0, 6, 1, 0)` | `SRC_ALPHA, ONE` | `SRC_ALPHA, ONE` |
| `DestColor` (`0`) | `Zero` (`2`) | `(1, 4, 0, 0, 4, 0, 0)` | `DEST_COLOR, ZERO` | `DEST_COLOR, ZERO` |
| `DestColor` (`0`) | `SourceColor` (`1`) | `(1, 4, 2, 0, 4, 2, 0)` | `DEST_COLOR, SRC_COLOR` | `DEST_COLOR, SRC_COLOR` |
| **All other 73 JSON pairs** (and all other 65,528 byte pairs) | | `(0, 1, 0, 0, 1, 0, 0)` | **blending disabled** (`enabled=0`) | **blending disabled** (`enabled=0`) |
| `Blending` != `1` (any pair) | | `(0, 1, 0, 0, 1, 0, 0)` | **blending disabled** (`enabled=0`) | **blending disabled** (`enabled=0`) |

- **Note on `alpha` column in `1.26.71.1`**: Notice `0x48d33c0` writes `5` (`INV_DEST_COLOR`) and `3` (`INV_SRC_COLOR`) into `srcA`/`dstA` for `(OneMinusDestColor, OneMinusSrcColor)`, and `4` (`DEST_COLOR`) / `2` (`SRC_COLOR`) for `Multiply`/`MultiplyBoth`. Downstream, the D3D factor table at `0x1072fa80` (unchanged from `1.26.52.3`: `0:(0,0), 1:(1,1), 2:(2,2), 3:(3,5), 4:(4,6), 5:(5,5), 6:(6,6), 7:(7,7), 8:(8,8), 9:(9,7), 10:(10,8)`) maps color factors to their alpha equivalents (`SRC_COLOR -> SRC_ALPHA`, `INV_SRC_COLOR -> INV_SRC_ALPHA`, `DEST_COLOR -> DEST_ALPHA`, `INV_DEST_COLOR -> INV_DEST_ALPHA`).
- **Callers of `0x48d33c0` (9 callsites across 8 functions)**: actor/entity paths `0x48f10a0` (2 calls: `0x48f293f`, `0x48f2d31`; refs `ActorFPEpsilon`, `BannerColors`, `GlintColor`, `MERSTexture`, `MultiplicativeTintColor`) and `0x48f90c0` (`0x48fff09`; refs `ActorFPEpsilon`, `GlintColor`, `MERSTexture`, `MultiplicativeTintColor`), block/overlay path `0x4912250` (`0x4912deb`; refs `BlockSelectionOverlay`, `BlockSelectionOverlayBlockEntity`, `UIStructureVolumeCapture texture`), PBR/fullscreen paths `0x490b9e0` (`0x490c138`), `0x490d8a0` (`0x490da39`), `0x4908570` (`0x49085cd`; refs `FullscreenEffect`, `SingleBlockForwardPBR`), plus `0x48d36e0` (`0x48d3840`; refs `PrevBones`, `PrevWorld`) and `0x4904490` (`0x49044e7`).
- **Native machine-code check** (`0x48d33c0`):
  - All `9 x 9 x 9 x 9 x 2 = 13,122` JSON factor combinations (`Blending` on/off): **`13,122 / 13,122` exact matches (`0` diffs)**.
  - All `256 x 256 = 65,536` raw byte pairs `(blendSrc, blendDst)` with `Blending=1`: **`65,536 / 65,536` exact matches (`0` diffs)**.
  - `alphaSrc`/`alphaDst` invariance check across all `81` `(blendSrc, blendDst)` pairs: **`True` (`0` pairs changed output)**.
- **Scope caveat**: The intermediate mapping from the `0x58`-byte render-state struct (`0..7` factor codes) to the packed bgfx bitfield read at `0xcb74fff` was not traced end-to-end in this pass, and other specialized render paths (e.g., sky/stars, portal, UI inventory glint) that bypass `0x48d33c0` were not audited.
