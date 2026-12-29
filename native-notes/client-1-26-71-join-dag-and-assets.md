# Client `1.26.71.1` Complete `ResourceLoadManager` DAG, Asset Decode Pipeline & Reload-Skip Internals

- **Target binary (Client)**: Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`, read-only)
  - File size: `342,161,224` bytes | `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C57C1`
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
- **Method**: Static read-only PE64 / `.pdata` / Capstone x64 disassembly (`Minecraft.Windows.exe` was never executed or modified). Bare RVAs are offsets from `ImageBase = 0x140000000`; full VAs are written `0x14...` / `0x15...`.
- **Related notes**: `native-notes/client-1-26-71-join-blocks-and-atlas.md`, `native-notes/client-1-26-71-join-loading-bottlenecks.md`, `native-notes/client-bds-1-26-71-join-packs-net-deep.md`, `native-notes/server-join-and-chunks-client-1-26-71.md`.
- **Evidence discipline**: Verified static binary facts are tagged **`{code}`**. Interpretations and engineering recommendations derived from those paths are tagged **`{inferred}`** or **`{recommendation}`**. Unlocated or runtime-unverified items are listed explicitly in Section 6.

---

## 1. Complete 36-Node Client `ResourceLoadManager` DAG (+2 Server-Level Nodes)

### 1.1 Queue Architecture & Sentinel `0x2b` (`All`) Expansion `{code}`

- `ResourceLoadManager` ctor **`0x1b73600..0x1b75345`** initializes two task queues:
  - **`"Main Thread"`** (`0x1b736dd`, ctor `0x112d000`, stored at BSS `0x139d73e0` and `[mgr + 0x20]`).
  - **`"resource dispatch"`** (`0x1b73991`, ctor `0x112ec50`, stored at `[mgr + 0x70]`).
- Node registration is gated by boolean **`byte[args + 0x28] == 1`** (`0x1b739d2`). The integrated/local server caller **`0x20a31f0`** sets `[args + 0x28] = 0`, skipping all 36 client nodes and registering only `0x29` and `0x2a`.
- **All callers of node-registration helper `0x1b75e10`**: exactly **`38`** total — **`36`** in `0x1b73600` and **`2`** in `0x20a31f0`.
- **Barrier expansion (`0x1b75e60..0x1b75f88`)**: if a node's dependency vector contains sentinel **`0x2b` (`All`)**, `0x1b75e10` clears the vector and populates **every `ResourceLoadType` ID `0x00..0x2a` except itself** (`42` explicit wait edges for `FinalizeLoad = 0x1e`).
- **Missing enum IDs in `0x00..0x2a`**: `0x00`, `0x21`, `0x22`, `0x24`, `0x25` (unused/retired/none).

### 1.2 Task-Queueing Helpers (`Main Thread` vs Worker Pool) `{code}`

`ResourceLoadManager` exposes three queueing entry points, all forwarding into `0x0f02d70` (`TaskGroup::queue`, 7 callers binary-wide):

| Helper RVA | Callers | Inner Dispatch | `r9d` / `bl` Flag Passed to `0x0f02d70` | Observed `ResourceLoadType` IDs Queued via Helper |
| --- | ---: | --- | --- | --- |
| **`0x1b76b90`** | `8` | `0x1b73140` | `taskGroup->vtable[+0x48]()` (dynamic priority/queue) | `0x05` (`Geometry`), `0x10` (`UIDefinitionReferences`), `0x13` (`ActorAnimation`), `0x14` (`ActorAnimationController`), `0x16` (`RenderController`), `0x1f` (`ParticleEffect`), `0x23` (`BlockCulling`) |
| **`0x1b76d80`** | `17` | `0x1b733c0` | **`0`** (non-main / fixed queue arg) | `0x06` (`TerrainAtlas`), `0x07` (`ItemAtlas`), `0x08` (`AnimatedAtlas`), `0x0a` (`BlockGraphics`), `0x0d` (`Seasons`), `0x12` (`UIDefinitionResults`), `0x18` (`ItemRenderer`), `0x19` (`DynamicTextures`), `0x1a` (`LevelRenderer`), `0x1b` (`ParticleStaticResources`), `0x1c` (`FoliageColors`), `0x1d` (`ClearAndResetFontData`), `0x1e` (`FinalizeLoad`) |
| **`0x1b76900`** | `30` | Direct node `TaskGroup` `[node + 0x10]` | Dual-callback (`r9` + `[rsp+0x20]`) | `0x02` (`Sound`), `0x06` (`TerrainAtlas`), `0x07` (`ItemAtlas`), `0x17` (`ClientInstanceLoadResources`), `0x1e` (`FinalizeLoad`) |

- Note: **`0x124dbe0`** is the central batch dispatcher that queues `0x06`, `0x07`, `0x08`, `0x0a`, `0x0d`, `0x18`, `0x19`, `0x1a`, `0x1b`, `0x1c`, `0x1d`, and `0x1e` via `0x1b76d80` (with priority/flags `8` at `[rsp+0x20]`, and `0x1e` also queued via `0x1b76900` with `0x40`).
- Every node registered via `0x1b75e10` stores the `"Main Thread"` `TaskGroup` at `[node + 0x20]` (`0x1b75e8a`) and the parent/dispatch group from `[mgr + 0x28]` (BSS `0x139d7400` or caller override), while per-node async scheduling dispatches through `0x1b76900` / `0x1b76b90` / `0x1b76d80` `{code}`.
- `ResourceLoadManager::queueFromBackground` is at `0x1b76f70` (string anchor `0x10baf8fc`), and `ResourceLoadManager::ResourceLoadTaskGroup::queue` is at `0x096a400` (string anchor `0x10baf88e`).

### 1.3 Complete 38-Entry DAG Table (Corrections vs Prior Summary) `{code}`

*Important correction to `client-1-26-71-join-blocks-and-atlas.md` §3.1*: 12 nodes previously listed with `[]` or truncated dependency lists actually carry explicit dependencies (including `.rdata` arrays at `0x10391d80`, `0x10391d90`, `0x10391db8`, `0x10391dcc`). The table below is parsed and verified directly from `0x1b73600` and `0x20a31f0`:

| # | Call Site RVA | `ID` | Name | Explicit Dependency IDs (Exact) | Primary Queue Helper(s) Seen |
| ---: | --- | --- | --- | --- | --- |
| 1 | `0x1b73a69` | `0x14` | `ActorAnimationController` | `[0x13, 0x05]` (`ActorAnimation`, `Geometry`) | `0x1b76b90` (`0x2f395b7`, prio `0x40`) |
| 2 | `0x1b73ae3` | `0x13` | `ActorAnimation` | `[]` | `0x1b76b90` (`0x2f3f177` `0x40`, `0x5c37e3a` `1`) |
| 3 | `0x1b73bb0` | `0x16` | `RenderController` | **`[0x05, 0x01, 0x13, 0x14, 0x0c]`** (`0x10391db8`: `Geometry`, `Texture`, `ActorAnimation`, `ActorAnimationController`, `Material`) | `0x1b76b90` (`0x301ae37`, prio `0x40`) |
| 4 | `0x1b73c2a` | `0x15` | `MaterialDescription` | `[]` | — |
| 5 | `0x1b73ca4` | `0x20` | `Lighting` | `[]` | — |
| 6 | `0x1b73d1d` | `0x1f` | `ParticleEffect` | `[]` | `0x1b76b90` (`0x3874a44`, prio `0x40`) |
| 7 | `0x1b73d97` | `0x05` | `Geometry` | `[]` | `0x1b76b90` (`0x791b402`, prio `8`) |
| 8 | `0x1b73e11` | `0x23` | `BlockCulling` | `[]` | `0x1b76b90` (`0x787fd50`, prio `0x40`) |
| 9 | `0x1b73ee2` | `0x0e` | `ActorResourceDefinition` | **`[0x05, 0x01, 0x13, 0x14, 0x16, 0x0c, 0x1f]`** (`0x10391dcc`: `Geometry`, `Texture`, `ActorAnimation`, `ActorAnimationController`, `RenderController`, `Material`, `ParticleEffect`) | — |
| 10 | `0x1b73f5c` | `0x0f` | `UIDefinitions` | `[]` | — |
| 11 | `0x1b7401e` | `0x10` | `UIDefinitionReferences` | `[0x0f]` (`UIDefinitions`) | `0x1b76b90` (`0xdbd989`) |
| 12 | `0x1b74098` | `0x11` | `UIDefinitionReports` | `[]` | — |
| 13 | `0x1b7415a` | `0x12` | `UIDefinitionResults` | `[0x11]` (`UIDefinitionReports`) | `0x1b76d80` (`0xdbfec8`, prio `1`) |
| 14 | `0x1b741dd` | `0x02` | `Sound` | `[]` | `0x1b76900` (`0x11fd50f`, prio `0x40`) |
| 15 | `0x1b74260` | `0x03` | `MusicDefinition` | `[]` | — |
| 16 | `0x1b742e3` | `0x28` | `OfflineMusicPacks` | `[]` | — |
| 17 | `0x1b74366` | `0x0c` | `Material` | `[]` | — |
| 18 | `0x1b743e9` | `0x01` | `Texture` | `[]` | — |
| 19 | `0x1b7446c` | `0x09` | `FontGlyph` | `[]` | — |
| 20 | `0x1b744ef` | `0x04` | `Localization` | `[]` | — |
| 21 | `0x1b745c1` | `0x0b` | `Tessellator` | **`[0x0a, 0x06]`** (`BlockGraphics`, `TerrainAtlas`) | — |
| 22 | `0x1b74690` | `0x17` | `ClientInstanceLoadResources` | **`[0x0e, 0x01, 0x05, 0x06]`** (`0x10391d80`: `ActorResourceDefinition`, `Texture`, `Geometry`, `TerrainAtlas`) | `0x1b76900` (`0x11fd271`, prio `8`) |
| 23 | `0x1b7475b` | `0x06` | `TerrainAtlas` | `[0x01]` (`Texture`) | `0x1b76d80` (`0x124ddf9`, `8`) + `0x1b76900` (`1`) |
| 24 | `0x1b74826` | `0x07` | `ItemAtlas` | `[0x01]` (`Texture`) | `0x1b76d80` (`0x124dea0`, `8`) + `0x1b76900` (`1`) |
| 25 | `0x1b748f1` | `0x08` | `AnimatedAtlas` | `[0x01]` (`Texture`) | `0x1b76d80` (`0x124df0e`, `8`) |
| 26 | `0x1b749c0` | `0x26` | `BlockThumbnailAtlas` | **`[0x06, 0x07, 0x0a, 0x18]`** (`0x10391d90`: `TerrainAtlas`, `ItemAtlas`, `BlockGraphics`, `ItemRenderer`) | — |
| 27 | `0x1b74a8b` | `0x0a` | `BlockGraphics` | `[0x06]` (`TerrainAtlas`) | `0x1b76d80` (`0x124df7c`, `8`) |
| 28 | `0x1b74b5d` | `0x18` | `ItemRenderer` | **`[0x07, 0x06]`** (`ItemAtlas`, `TerrainAtlas`) | `0x1b76d80` (`0x124dfea`, `8`) |
| 29 | `0x1b74c2f` | `0x19` | `DynamicTextures` | **`[0x06, 0x07]`** (`TerrainAtlas`, `ItemAtlas`) | `0x1b76d80` (`0x124e068`, `8`) |
| 30 | `0x1b74ce5` | `0x27` | `TextureShift` | `[0x06]` (`TerrainAtlas`) | — |
| 31 | `0x1b74da2` | `0x1a` | `LevelRenderer` | **`[0x05, 0x06]`** (`Geometry`, `TerrainAtlas`) | `0x1b76d80` (`0x124e14c`, `8`) |
| 32 | `0x1b74e55` | `0x1b` | `ParticleStaticResources` | **`[0x06, 0x07]`** (`TerrainAtlas`, `ItemAtlas`) | `0x1b76d80` (`0x124e1c1`, `8`) |
| 33 | `0x1b74f0b` | `0x1c` | `FoliageColors` | `[0x01]` (`Texture`) | — |
| 34 | `0x1b74fc8` | `0x0d` | `Seasons` | **`[0x01, 0x19]`** (`Texture`, `DynamicTextures`) | `0x1b76d80` (`0x124e2ab`, `8`) |
| 35 | `0x1b75085` | `0x1d` | `ClearAndResetFontData` | **`[0x01, 0x09]`** (`Texture`, `FontGlyph`) | `0x1b76d80` (`0x124e320`, `8`) |
| 36 | `0x1b75138` | `0x1e` | `FinalizeLoad` | **`[0x2b]`** (`All` barrier -> `0x00..0x2a` except self) | `0x1b76d80` (`0x124dd52`) + `0x1b76900` (`0x124e530`, `0x40`) |
| 37 | `0x20a32bf` | `0x29` | `ResourceLoadType::ServerLevelLoad` | `[]` | (server-level mgr `0x20a31f0`) |
| 38 | `0x20a3363` | `0x2a` | `ResourceLoadType::ServerLevelAssignResults` | `[0x29]` (`ServerLevelLoad`) | (server-level mgr `0x20a31f0`) |

### 1.4 Critical-Path Topology `{code}`

```mermaid
flowchart LR
  TEX["Texture (0x01)"]
  GEO["Geometry (0x05)"]
  MAT["Material (0x0c)"]
  ANIM["ActorAnimation (0x13)"]
  AC["ActorAnimationController (0x14)"]
  PE["ParticleEffect (0x1f)"]
  FONT["FontGlyph (0x09)"]
  UIDEF["UIDefinitions (0x0f)"]
  UIREP["UIDefinitionReports (0x11)"]

  TA["TerrainAtlas (0x06)"]
  IA["ItemAtlas (0x07)"]
  AA["AnimatedAtlas (0x08)"]
  FC["FoliageColors (0x1c)"]
  CLR["ClearAndResetFontData (0x1d)"]
  RC["RenderController (0x16)"]
  ARD["ActorResourceDefinition (0x0e)"]

  BG["BlockGraphics (0x0a)"]
  IR["ItemRenderer (0x18)"]
  DT["DynamicTextures (0x19)"]
  TS["TextureShift (0x27)"]
  LR["LevelRenderer (0x1a)"]
  PSR["ParticleStaticResources (0x1b)"]
  TESS["Tessellator (0x0b)"]
  BTA["BlockThumbnailAtlas (0x26)"]
  CILR["ClientInstanceLoadResources (0x17)"]
  SEA["Seasons (0x0d)"]
  FIN["FinalizeLoad (0x1e, barrier 0x2b)"]

  TEX --> TA & IA & AA & FC & CLR & RC & ARD & CILR & SEA
  FONT --> CLR
  ANIM --> AC --> RC --> ARD --> CILR
  GEO --> AC & RC & ARD & LR & CILR
  MAT --> RC & ARD
  PE --> ARD
  UIDEF --> UIREF["UIDefinitionReferences (0x10)"]
  UIREP --> UIRES["UIDefinitionResults (0x12)"]

  TA --> BG & IR & DT & TS & LR & PSR & TESS & BTA & CILR
  IA --> IR & DT & PSR & BTA
  BG --> TESS & BTA
  IR --> BTA
  DT --> SEA

  CILR & BTA & TESS & TS & LR & PSR & SEA & CLR & UIREF & UIRES --> FIN
```

- **Longest fan-out / serial bottleneck**: **`Texture (0x01)` -> `TerrainAtlas (0x06)` -> `BlockGraphics (0x0a)` -> `BlockThumbnailAtlas (0x26)` / `Tessellator (0x0b)` -> `FinalizeLoad (0x1e)`** — `TerrainAtlas (0x06)` directly gates **9** downstream nodes (`0x0a`, `0x0b`, `0x17`, `0x18`, `0x19`, `0x1a`, `0x1b`, `0x26`, `0x27`), and **`ActorResourceDefinition (0x0e)`** forms a parallel 5-deep chain (`0x05/0x13` -> `0x14` -> `0x16` -> `0x0e` -> `0x17`).

---

## 2. Texture Decode, `textures_list.json`, PBR, Flipbook & Font Pipeline

### 2.1 Resource-Pack Extension Probe Order vs Container Decoders `{code}`

Two completely separate mechanisms exist — **this explains why community reports about `PNG` vs `TGA` vs `DDS` conflict**:

1. **Resource-pack extension probing (`0x100ec10`, 30 callers, tables at BSS `0x139d4dc0..0x139d4e30`)**:

| Table Index | Exact Probe Order (`{code}`) |
| ---: | --- |
| `0` | `[".tga", ".png", ".jpg", ".jpeg", ".hdr", ".ktx"]` |
| `1` | `["", ".tga", ".png", ".jpg", ".jpeg", ".hdr", ".ktx"]` |
| `2` | `[".fsb", ".ogg", ".wav"]` *(audio probe order — `.fsb` before `.ogg` before `.wav`!)* |
| `3` | `[".texture_set.json"]` |
| `4` | **`[".texture_set.json", ".tga", ".png", ".jpg", ".jpeg", ".hdr", ".ktx"]`** |

   - **`.tga` is probed BEFORE `.png` in every texture list** (`0x100ecc1..0x100edd6`, `0x1056fc2..0x1057060`).
   - **`.dds` is NOT in any resource-pack extension probe table!** Using bare `.dds` files for pack texture short-names will not be discovered by `0x100ec10` callers `{inferred}`.
   - **`.texture_set.json` is probed FIRST in table `4`** (`0x100ef58..0x100f073`), before any image extension — so every PBR-enabled texture lookup checks for `.texture_set.json` before falling back to `.tga`/`.png`.

2. **Linked image decoders (`{code}`)**:
   - **PNG**: linked **`libpng`** (`"libpng error: %s"` @ `0x108681ca` -> `0x3f0a0`; `"libpng warning: %s"` @ `0x10868689` -> `0x3f360`, `0x3fa50`, `0x13c5ed0`, `0xafacea0`). No `stb_image` (`stbi_*`) strings exist.
   - **TGA**: registered in `0x100ec10` / `0x1056d30` (`.tga` table `0x1033ebe8`; writer/helper `0x488bee0` @ `0x10949541`).
   - **JPEG**: `.jpg` / `.jpeg` registered in `0x100ec10` / `0x1056d30`.
   - **KTX**: **two** paths exist — `bimg` magic `"KTX\xAB"` (`0x58544bab`) -> `0xc5fd0` (inside `0xc6a00`), and dedicated **`"KTX 11"`** loader **`0x4a25e50`** (sole caller `0x4ba5c90`, calling `0x4832480` per mip level).
   - **DDS / GNF / PVR / TEX** (container dispatcher **`0xc6a00..0xc6bff`**): switches on 4-byte magic:
     - `0x20534444` (`"DDS "`) -> **`0xc5630..0xc5fc4`** (validates header size `>= 0x7c`, flags `0x1007`, caps `0x10`, DX10 extended header magic `0x30315844` = `"DX10"`).
     - `0x58544bab` (`\xAB"KTX"`) -> `0xc5fd0`.
     - `0x20464e47` (`"GNF "`) -> `0x359e50`.
     - `0x03525650` (`"PVR\x03"`) -> `0xc64e0`.
     - `0x00584554` (`"TEX\0"`) -> inline header read.
   - **Why community reports differ `{inferred}`**:
     - `.tga` wins **both** on pack-lookup syscall count (probed before `.png`, skipping a failed `.tga` stat) **and** on raw decode simplicity (no zlib deflate inflate inside `libpng`), **at the cost of much larger download/archive bytes** if uncompressed.
     - `.dds` *is* supported inside the client's `bimg` container decoder (`0xc5630`), which is why people see DDS strings/support in engine internals or render pipelines, yet it is **absent** from `0x100ec10`'s pack extension probe list.

### 2.2 `textures/textures_list.json` — Verified Directory-Scan Skip `{code}`

- Global path string `"textures/textures_list.json"` (`.rdata` `0x10894bc7`) is initialized in `0x2efdb70` (`0x2efeae1`) into BSS **`0x13a07be0`** (len `0x1b`, right after `"pack_manifest.json"` at `0x13a07bd0`).
- **Only two runtime consumers exist binary-wide**:
  - **`0x2d80be0`**: path-string helper returning `"textures/textures_list.json"` alongside `"contents.json"` (`0x2d80c42`).
  - **`0x1b7f090..0x1b7f2a0`**: JSON parser that reads `textures/textures_list.json` from the pack (`0x1b797c0`), parses via `0x000d2d0`, and **recursively merges** the active subpack's `textures/textures_list.json` (`0x1b7f1aa`) via `Json::Value::append` (`0x0002ce0`). Contains **zero image decoding or GPU upload calls**.
- **Exact caller behavior in `0x1a032a0..0x1a0495f` (`0x1a0351e..0x1a03595`)**:
  ```asm
  01a0351e  call 0x141b7f090        ; parse pack (+ active subpack) textures/textures_list.json
  01a03527  call 0x1400023d0        ; Json::Value::empty()
  01a0352d  test al, al
  01a0352f  je   0x141a03970        ; NON-EMPTY -> use JSON list directly (SKIP directory scan!)
  01a03535..01a03595:               ; EMPTY/MISSING & byte[pack+0x98] == 1 ->
                                    ;   call 0x141b7b0a0("textures") (FULL recursive dir scan!)
  ```
- **Verdict `{code}`**: `textures/textures_list.json` does **not** directly trigger GPU texture uploads by itself; it is a **manifest index** that lets `0x1a032a0` **skip the full recursive `"textures"` directory scan (`0x1b7b0a0`)**. It also calls `0x100ec10(buf, 0)` at `0x1a0344a` to resolve candidate image extensions. *(Shipping a bloated `textures_list.json` listing unused textures wastes indexing/probe entries; omitting it triggers a full directory enumeration of `textures/`.)* `{inferred}`

### 2.3 PBR / Vibrant Visuals `*.texture_set.json` & `flipbook_textures.json` `{code}`

- **`*.texture_set.json` (`minecraft:texture_set`)**:
  - Anchors: `0x70503b0` (caller `0x7047dc0`), `0x7054710` (`0x70738f0`, `0x7074bd0`), `0x705f4b0` (`0x7047dc0`), `0x70767d0`.
  - Verified parsed layers (`0x7050bbb..0x7051f07`):
    - **`"color"`** (mandatory: `"TextureSet must have at least one \`color\` layer"` @ `0x10871067`)
    - **`"metalness_emissive_roughness"`** (`0x1084bd64`, or uniform/subfields `"metalness"` `0x1084baf5`, `"emissive"` `0x108daea8`)
    - **`"metalness_emissive_roughness_subsurface"`** (`0x1091332c`)
    - **`"heightmap"`** (`0x1088daa8`)
    - Normal layer referenced in tooltip/schema (`"texture_set.normal.tooltip}"` @ `0x1059d035`).
  - **Join/memory multiplier `{inferred}`**: Each material using texture-file layers for `color` + `normal`/`heightmap` + `metalness_emissive_roughness` (`_mer`) turns **1** image decode/allocation into **up to 3** separate image decodes/maps (even more if `_mer` and `_mers` conflict checks fail validation). Using uniform constant values instead of extra PNG files avoids extra image decodes and VRAM allocations.
- **`textures/flipbook_textures.json` (`0x62066f0..0x62074a0`, sole caller `0x12da250`)**:
  - Parsed keys (`0x620695f..0x6206f1a`): `"flipbook_texture"`, `"atlas_tile"`, `"atlas_index"`, `"replicate"`, `"ticks_per_frame"`, `"blend_frames"`, `"frames"`, `"atlas_tile_variant"`.
  - Caller `0x12da250` loads each entry via `0x305df60` and registers the animated tile vector via `0x12da910` (feeds **`AnimatedAtlas (0x08)`**).
  - Note: `.rdata` also contains `"flipbook-blit-throttle"` (`0x108f9789`), though it has **`0` RIP-relative xrefs in `.text`** (appears to be a metadata/telemetry or config-name literal without a direct code xref in this scan).

### 2.4 Font Sheets (`font/font_metadata.json` & Smooth Fonts) `{code}`

- **`font/font_metadata.json`** loader **`0x25a0030..0x25a26e7`** parses `"version" == 1` and iterates `"fonts"` array:
  - Supported `"font_format"` values (`0x25a0491..0x25a05c4`): **`"ttf"`**, **`"bitmap"`**, **`"msdf"`**, **`"ttfmsdf"`**.
  - **`"lowPerformanceCompatible"`** (`0x25a0394`, default `true`): if `false` and `byte[ctx + 0x340] != 0` (low-perf flag), skips that font entry (`0x25a03e2..0x25a03ea`).
  - **`"generate_pages_on_start"`** (`0x25a036f`, default **`true`** via `0x00015f0(r13, 1)` at `0x25a0382`).
  - Reads `"ascii_font_file"` (`0x25a060c`) and `"unicode_file_prefix"` (`0x25a061f`).
  - Dispatches to format constructors: `0x6698b10` (`ttf`), `0x1c43800` (`msdf`), `0x66a4070` (`ttfmsdf`).
- Smooth glyph sheet prefix `"font/smooth/smooth_"` (`0x1094a83b` in `0x25a98b0`, plus `"font/smooth/smooth_FF"` / `"font/smooth/smooth_CF"` in `0x257f060`).
- **DAG placement**: `FontGlyph (0x09)` has **`[]` deps** and runs independently of `TerrainAtlas`; `ClearAndResetFontData (0x1d)` waits on `[0x01, 0x09]`.
- *(Whether individual `glyph_XX.png` pages are loaded eagerly during `FontGlyph (0x09)` when `generate_pages_on_start` is true vs deferred until first glyph render was not traced past `0x25a0993`; `"generate_pages_on_start"` defaulting to `true` indicates eager page generation is opt-out via metadata `{inferred}`.)*

---

## 3. Audio (`stream: true`), JSON UI, Geometry / Animations / Particles on Join

### 3.1 `sound_definitions.json` & FMOD `createSound` vs `createStream` `{code}`

- **Audio extension probe priority (`0x100ec10` index `2`)**: **`[".fsb", ".ogg", ".wav"]`** — `.fsb` is probed first, then `.ogg`, then `.wav`.
- **`sounds/sound_definitions.json` parser (`0x1a947e0..0x1a962f2`) -> `SoundDefinition` ctor (`0x1a96f80..0x1a97166`, `0x68` bytes)**:
  - Category check (`0x1a94b7a..0x1a94de0`): case-insensitive `"ui"` and `"music"` default `is3D = false`; all other categories default `is3D = true`.
  - Parsed per-sound JSON fields (`0x1a953ca..0x1a954a5`) and exact `SoundDefinition` struct offsets:

| JSON Field | Offset in `SoundDefinition` | Type | Default | Verification Site |
| --- | --- | --- | --- | --- |
| `"volume"` | `+0x48` | `float` | `1.0` | `0x1a953d4` |
| `"pitch"` | `+0x4c` | `float` | `1.0` | `0x1a953f4` |
| `"min_distance"` | `+0x50` | `float` | `0.0` | `0x1a94a87` |
| `"max_distance"` | `+0x54` | `float` | `0.0` | `0x1a94a9a` |
| `"weight"` | `+0x58` | `int32` | `1` | `0x1a95414` |
| **`"stream"`** | **`+0x5c`** | **`bool`** | **`false` (`0`)** | `0x1a95459..0x1a9546a` |
| `"is3D"` | `+0x5d` | `bool` | `!music && !ui` | `0x1a95431` |
| `"interruptible"` | `+0x5e` | `bool` | `true` (`1`) | `0x1a95477` |
| `"__use_legacy_max_distance"` | `+0x5f` | `bool` | `false` (`0`) | `0x1a94f22` |
| `"allow_concurrent_streaming"` | `+0x60` | `bool` | `true` (`1`) | `0x1a95495` |

  - **`"load_on_low_memory"` does NOT exist in `.rdata` of Client `1.26.71.1`** — it is not parsed by `0x1a947e0` (legacy/no-op key if still shipped in resource packs).
- **FMOD (`fmod.dll`) `createSound` vs `createStream` — CRITICAL FINDING `{code}`**:
  - **`FMOD::System::createSound`** (IAT `0x10cf6a48`, thunk `0x100f1b60`) has **exactly `1` caller in the entire binary**: **`0x96890e0`** (callers `0x968eaa0`, `0x969dfc0`):
    ```asm
    09689110  mov dword ptr [rbp + 0x9c], 0x8000a01
    ```
    - Bitmask **`0x08000A01`** = **`FMOD_LOOP_OFF (0x01) | FMOD_CREATECOMPRESSEDSAMPLE (0x200) | FMOD_OPENMEMORY (0x800) | FMOD_LOWMEM (0x08000000)`**.
    - **Key nuance**: Default `createSound` does **NOT** pass `FMOD_CREATESAMPLE (0x100)` (eager full decode to uncompressed PCM)! Instead it holds the **compressed** audio buffer in RAM (`FMOD_OPENMEMORY` + `FMOD_CREATECOMPRESSEDSAMPLE` + `FMOD_LOWMEM`). *(An optional callback at `[arg + 0x38]` vtable `+0x10` at `0x9689170` can mutate the mode dword before calling `createSound`.)*
  - **`FMOD::System::createStream`** (IAT `0x10cf6a50`, thunk `0x100f1060`) has **`3` callers**:
    - `0x283d8c0` (`0x283dbb6`): hardcoded mode **`0x481`** = `FMOD_LOOP_OFF (0x01) | FMOD_CREATESTREAM (0x80) | FMOD_OPENUSER (0x400)`.
    - `0x283fcd0` (called by `0x9689370`, which passes **`0x08000000` = `FMOD_LOWMEM`**).
    - `0x96998b0` (`0x969a2a7`): hardcoded mode **`0x400`** = `FMOD_OPENUSER (0x400)`.
  - **Bottom line `{code}` / `{inferred}`**:
    - `stream: false` (default) uses `FMOD_OPENMEMORY | FMOD_CREATECOMPRESSEDSAMPLE | FMOD_LOWMEM` — **RAM footprint scales with compressed file size (`.ogg`/`.fsb`) rather than full uncompressed PCM**, *unless* the file is already uncompressed `.wav` or a callback overrides `0x200 -> 0x100`!
    - `stream: true` routes through `createStream` (`FMOD_CREATESTREAM` / `FMOD_OPENUSER`), avoiding holding the full audio file in memory (best for music, ambient beds, long voice/dialogue clips).

### 3.2 JSON UI (`ui/_ui_defs.json`) on Join `{code}`

- `ui/_ui_defs.json` (`0x10894eb3`) is referenced by **`0x11c2220`** and **`0x2de41e0`**, and the `"ui_defs"` JSON array key (`0x1085c79e`) is parsed by **`0xdbdf20..0xdbf16d`** (callers `0xdbd470`, `0xdbfcc0`).
- Inside the `ResourceLoadManager` DAG (`0x1b73600`):
  - **`UIDefinitions (0x0f)`** (`[]`) -> **`UIDefinitionReferences (0x10)`** (`[0x0f]`, queued via `0x1b76b90` at `0xdbd989` inside `0xdbd470`).
  - **`UIDefinitionReports (0x11)`** (`[]`) -> **`UIDefinitionResults (0x12)`** (`[0x11]`, queued via `0x1b76d80` at `0xdbfec8` inside `0xdbfcc0`).
- **Implication `{code}`**: JSON UI definitions are parsed and validated **eagerly as part of the resource-load DAG** (and **`FinalizeLoad (0x1e)`** waits on all four UI nodes via barrier `0x2b`), **not** deferred purely until screen open. Adding dozens of large custom UI JSON files extends `UIDefinitions` -> `UIDefinitionReferences` -> `FinalizeLoad` on every pack reload/join.

### 3.3 `Geometry`, `ActorAnimation`, `ParticleEffect`, `RenderController` `{code}`

- Every one of these subsystems is registered as an **eager DAG node** queued through **`0x1b76b90` (`0x1b73140` -> `TaskGroup::queue` `0x0f02d70` with dynamic queue priority `vtable[+0x48]()`)**:
  - `Geometry (0x05)`: deps `[]`, queued at `0x791b402` (prio `8`). (`"models/mobs.json"` @ `0x108953c8` -> `0xc8fc40`, `0x1895230`, `0x79526a0`.)
  - `ActorAnimation (0x13)`: deps `[]`, queued at `0x2f3f177` (prio `0x40`) & `0x5c37e3a` (prio `1`).
  - `ActorAnimationController (0x14)`: deps `[0x13, 0x05]`, queued at `0x2f395b7` (prio `0x40`).
  - `RenderController (0x16)`: deps `[0x05, 0x01, 0x13, 0x14, 0x0c]`, queued at `0x301ae37` (prio `0x40`).
  - `ParticleEffect (0x1f)`: deps `[]`, queued at `0x3874a44` (prio `0x40`).
  - `BlockCulling (0x23)`: deps `[]`, queued at `0x787fd50` (prio `0x40`).
  - `ActorResourceDefinition (0x0e)`: deps `[0x05, 0x01, 0x13, 0x14, 0x16, 0x0c, 0x1f]` (joins **all 7** upstream nodes before `ClientInstanceLoadResources (0x17)` can start!).
- **Critical insight `{code}`**: `RenderController (0x16)` waits on **`Texture (0x01)`** as well as `Geometry`/`ActorAnimation`/`ActorAnimationController`/`Material`, and **`ActorResourceDefinition (0x0e)`** acts as a 7-way fan-in barrier feeding `ClientInstanceLoadResources (0x17)`!

---

## 4. `ResourcePackStackPacket` (`0x07`) Reload-Skip Gate & `TransferPacket` (`0x55`)

### 4.1 Exact Reload-Skip Logic in `ClientNetworkHandler::handle(ResourcePackStackPacket)` (`0x79f1ac0..0x79f3dbd`) `{code}`

`0x79f1ac0` sits at **`ClientNetworkHandler` vtable slot `255` (`+0x7f8`)** (adjacent: slot `257` `+0x808` = `0x79ef640`, `ResourcePacksInfoPacket`, referencing `"salt"`).

Verified step-by-step execution:

1. **Pack stack diff & mismatch check (`0x79f1b67..0x79f1c06`)**:
   - Builds the candidate resource pack stack from `packet + 0x30` (`mResourcePackStack`) into `[rbp + 0x80]`.
   - If `byte[packet + 0x68] == 1` (`mTexturePackRequired` / base-pack flag) and matched pack count `!=` packet pack count, branches to `0x79f1df5` (disconnects with `"disconnectionScreen.incompatiblePack"` @ `0x79f39cf` / code `0x3b`).
2. **Dirty flag computation (`byte[r14 + 0x189]`, `0x79f1c43..0x79f1cd5` & `0x79f2164`)**:
   - Compares `cl = byte[packet + 0x68] ^ 1` against `byte[r14 + 0x18a]`. If changed AND the current stack is non-empty, sets **`byte[r14 + 0x189] |= 1`**.
   - Iterates every pack entry (stride `0x120`): compares `byte[entry + 0x11c]` against `byte[meta + 0x38]`. If any entry changed, sets **`byte[r14 + 0x189] |= 1`**.
3. **Reload-or-Skip Gate (`0x79f269e..0x79f2741`)** — **EXACT CONDITIONS TO SKIP `0x1a08aa0`**:

```asm
079f269e  movzx ebx, byte ptr [r14 + 0x18b]   ; stack already initialized flag
...
079f26e5  mov   rcx, [rax + 0x18]             ; local experiments/game-version data len
079f26e9  cmp   rcx, [r12 + 0x88]             ; packet experiments/game-version data len
079f26f1  jne   0x1479f272d                   ; mismatch -> FORCE RELOAD (call 0x1a08aa0)
079f26f3  mov   rdx, [rdi]                    ; packet data ptr ([r12 + 0x70])
079f26f6  mov   rcx, [rax]                    ; local data ptr
079f2700  call  memcmp
079f2707  jne   0x1479f272d                   ; mismatch -> FORCE RELOAD (call 0x1a08aa0)
079f2709  test  bl, bl                        ; initialized?
079f270b  je    0x1479f272d                   ; not initialized -> FORCE RELOAD
079f270d  cmp   byte ptr [r14 + 0x189], 1     ; dirty flag set?
079f2715  jne   0x1479f2741                   ; *** SKIP 0x1a08aa0 (SKIP FULL RELOAD!) ***
079f2725  call  0x141a08aa0                   ; trigger full stack apply + listener reload
```

**ALL FOUR conditions required to SKIP reload (`0x1a08aa0`)** `{code}`:
1. **Stack already initialized**: `byte[r14 + 0x18b] != 0`.
2. **Identical pack stack & flags**: `byte[r14 + 0x189] == 0` (same `packet + 0x68` flag, same resolved pack entries, same per-entry `byte[+0x11c]` state).
3. **Byte-for-byte identical `[packet + 0x70..+0x88]` list/string** (checked via `memcmp` at `0x79f2700` against `[r14_service + 0x1f0]` vtable `+0x10` — e.g. experiments/base-game-version metadata!).
4. **All packs matched without incompatible-pack failure** (`0x79f1c03`).

### 4.2 What `0x1a08aa0` Does When Reload IS Triggered `{code}`

- `0x1a08aa0..0x1a08c09` (22 callers binary-wide):
  1. Polls every registered listener's `vtable[+0x10]()` guard (`0x1a08ad0..0x1a08aef`).
  2. Locks mutex `[this + 0x190]`, calls **`0x1a08c40`** (rebuilds merged stack from global/override/user/addon layers, deduplicating by pack pointer at `+0xf8`), and **`0x1a08e40`** (updates effective `BaseGameVersion` at `[this + 0x1b0]`).
  3. Recursively refreshes pack metadata (`0x1b7bf50` / `0x1b7b580`).
  4. If `byte[this + 0x188] == 0`, invokes every listener's `vtable[+0x08](mgr)` (`0x1a08bd0`) and **`0x1a09310`**, then clears `word[this + 0x188] = 0`.
- **`subpacks` path**: `0x1b7c110` mounts `<pack>/subpacks/<name>` via `0x2d78a20` and `0x1b78cd0`; changing a pack's selected `subpack` (`"Subpack Name"` @ `0x6cc436f`) or `ResourcePackStack` entry invalidates the stack match and triggers `0x1a08aa0` `{code}` / `{inferred}`.

### 4.3 `TransferPacket` (`0x55`) Fast-Reconnect Note `{code}` / `{inferred}`

- `TransferPacket` (`ID = 0x55`, serializer/schema `0x60ac430` -> `0x60afc10`, `"TransferPacketPayload"` @ `0x1092de82`) is **not** at `ClientNetworkHandler` slot `84`/`85` (`0x1290` empty stubs). Its concrete receive override was not resolved in this static pass.
- **Architectural consequence backed by `0x79f269e..0x79f2741` `{inferred}`**: When a proxy or network transfers a player between two backend servers (lobby -> minigame -> SMP), keeping:
  1. **Identical ordered Resource Pack UUIDs + versions + subpack selections**,
  2. **Identical `mTexturePackRequired` / base-game flags (`packet + 0x68`)**, and
  3. **Byte-for-byte identical experiment toggles / `packet + 0x70` payload**
  allows `ResourcePackStackPacket` (`0x79f1ac0`) to **hit `0x79f2715 -> 0x79f2741` and skip `0x1a08aa0` (full resource reload)**! Conversely, differing experiment toggles or reordering even one shared pack forces a full `ResourceLoadManager` DAG rebuild across all 36 nodes.

---

## 5. 10-Stage End-to-End Client Join Causal Map & Undocumented Fast Paths

### 5.1 10-Stage Causal Map (Connect -> Spawn) `{code}` + `{inferred}`

| Stage | Subsystem / Entrypoint | Verified Constraint / Bottleneck (`{code}`) | Primary Optimization Lever (`{recommendation}`) |
| ---: | --- | --- | --- |
| 1 | `NetworkSettingsPacket` (`0x8F`) | BDS hardcodes `zlib level=7`; client accepts `ZLib`, `Snappy`, or `None` (`0x3f082f0`). | Prefer `compression-algorithm=snappy` on CPU-bound join bursts. |
| 2 | `ResourcePacksInfoPacket` (`0x79ef640`) | CDN vs legacy chunk fallback (`100` in-flight window @ `0x1431a4be9`); `50`/`100 MiB` modal (`0x1468373a8`). | Serve packs over HTTPS CDN (`cdn_config.json`) & keep non-CDN fallback `< 50 MiB`. |
| 3 | Pack Mount & Archive I/O | `contents.json` lazy index (`0x2d6e4d0`); `brpak` (`content.zipe`) streamable entries; `AES-256-CFB8` + `zlib 1.3.1`. | Use `STORE` mode for encrypted ZIPs; avoid unnecessary pack splits. |
| 4 | **`ResourcePackStackPacket` (`0x79f1ac0`)** | **4-way skip gate at `0x79f269e..0x79f2741`** (init flag, dirty flag `+0x189`, `memcmp` on `packet+0x70`). | **Match pack UUID+version+order+subpacks+experiments across transferred servers to skip `0x1a08aa0`.** |
| 5 | Texture Discovery (`0x1a032a0`) | Missing/empty **`textures/textures_list.json`** triggers full dir scan `0x1b7b0a0("textures")`. Probe order checks `.texture_set.json` -> `.tga` -> `.png` -> `.jpg` -> `.jpeg` -> `.hdr` -> `.ktx`. | **Always generate a lean, accurate `textures/textures_list.json`** (and subpack lists) to skip dir scanning; prune unused entries. |
| 6 | Asset Decode (`Texture 0x01`, `Sound 0x02`, `UI 0x0f`, `Geo 0x05`) | `.tga` probed before `.png` (`libpng`); PBR `*.texture_set.json` adds up to `3×` decodes; `sound_definitions.json` uses `FMOD_CREATECOMPRESSEDSAMPLE \| FMOD_OPENMEMORY \| FMOD_LOWMEM` (`0x08000A01`); `ui/_ui_defs.json` parsed eagerly. | Prefer `.fsb`/`.ogg` with `stream: true` for long audio; keep PBR maps uniform where possible; trim unused UI JSONs; consider `.tga` in `brpak`/compressed CDN when decode CPU dominates. |
| 7 | Atlas Build (`TerrainAtlas 0x06`, `ItemAtlas 0x07`) | `num_mip_levels: 0` silently clamped to `1` (`0x3309972`, `0x4a298d8`); max dim `min(device_max/2, 16384)`; oversized tiles halved in loop (`0x330bd70`); serial CPU build closure (`0x3350940`). | Set `num_mip_levels: 1` explicitly on non-mip atlases; deduplicate aliases; downscale oversized PNGs (`4×–256×` area drop). |
| 8 | Dependent Fan-In (`0x0a`, `0x0b`, `0x0e`, `0x17`, `0x26`) | **`TerrainAtlas (0x06)` gates 9 nodes**; **`ActorResourceDefinition (0x0e)` waits on 7 nodes**; **`FinalizeLoad (0x1e)` expands `0x2b` into 42 edges**. | Keep `TerrainAtlas` lean and split optional HD/PBR visuals into subpacks so critical-path fan-in resolves faster. |
| 9 | `StartGamePacket` (`0x3f0a740`) | Synchronous `BlockTypeRegistry` `XXH64` checksum (`0x4d524d0`, **`O(B log B + P)`**); `> 65,536` permutation warning (`0x4d508ce`). | Collapse Cartesian block states using `bone_visibility` on a single geometry; move decorative variants to entities. |
| 10 | Spawn Gate (`SetLocalPlayerAsInitializedPacket`, `0x35ce990`) | Waits on ECS hashes `0x48f5d1e7 == 0x10` & `0x9557c713 == 0` plus `ClientBlobCache` (`XXH64`, `4,095` hashes/packet). | Keep `ClientBlobCache` enabled for recurring joins; avoid stalling initial chunk send. |

### 5.2 Top Newly Discovered / Undocumented Fast Paths `{code}` + `{recommendation}`

1. **Same-pack `ResourcePackStackPacket` reload skip (`0x79f269e..0x79f2741`)**: Multi-server proxies that keep pack stacks, order, subpacks, flags (`+0x68`), and experiments (`+0x70`) identical bypass `0x1a08aa0` completely on transfer/reconnect.
2. **`textures/textures_list.json` skips full `textures/` directory scan (`0x1a0351e..0x1a03595`)**: Providing an accurate non-empty `textures_list.json` (plus per-subpack lists) directly bypasses `0x1b7b0a0("textures")`.
3. **`.tga` is probed BEFORE `.png` (`0x100ec10`) and `.fsb` BEFORE `.ogg`/`.wav`**: Eliminates failed extension-probe lookups when assets match the first entry in each list.
4. **`stream: false` is NOT full PCM decode (`0x9689110: 0x08000A01`)**: Client `1.26.71.1` uses `FMOD_CREATECOMPRESSEDSAMPLE | FMOD_OPENMEMORY | FMOD_LOWMEM` for `createSound`, keeping compressed samples in memory; `stream: true` still wins for long music/ambience via `createStream`.
5. **`load_on_low_memory` is absent in `1.26.71.1`**: Don't waste pack maintenance tuning a key the client parser (`0x1a947e0`) never reads.
6. **`font/font_metadata.json` exposes `"generate_pages_on_start"` (default `true`) and `"lowPerformanceCompatible"`**: Custom font packs can explicitly opt out of eager page generation at startup if appropriate.

---

## 6. Unlocated / Unverified in `1.26.71.1`

- **`TransferPacket` concrete `ClientNetworkHandler` receive handler**: not located in slots `84`/`85` (empty stubs `0x1290`); serializer/schema confirmed at `0x60ac430` / `0x60afc10`.
- **Exact branch linking `SoundDefinition + 0x5c` (`stream`) to `0x96890e0` (`createSound`) vs `0x9689370` (`createStream`)**, and whether any caller's callback `[arg + 0x38]` vtable `+0x10` clears `FMOD_CREATECOMPRESSEDSAMPLE (0x200)` or sets `FMOD_CREATESAMPLE (0x100)` for specific codecs (e.g., `.wav`).
- **`"flipbook-blit-throttle"` (`0x108f9789`)**: `0` RIP-relative xrefs found in `.text` (usage unlocated).
- **Exact per-sheet eager vs lazy behavior of `font/glyph_*.png`** past `0x25a0993` (`generate_pages_on_start` default `true` is verified).
- **All runtime wall-clock / VRAM measurements** (`.tga` vs `.png` decode timings, `textures_list.json` scan savings, `createSound` vs `createStream` memory deltas, reload-skip timing across server transfers) are **unverified at runtime**.

---

## 7. Repeatable Locators Summary

| Target | Exact Locator (Client `1.26.71.1` RVA) |
| --- | --- |
| `ResourceLoadManager` ctor & 36 DAG nodes | `0x1b73600..0x1b75345` (`"Main Thread"` `0x1b736dd`, `"resource dispatch"` `0x1b73991`) |
| Server-level DAG nodes (`0x29`, `0x2a`) | `0x20a31f0..0x20a3408` (`0x20a32bf`, `0x20a3363`) |
| DAG node register helper & `0x2b` (`All`) expansion | `0x1b75e10..0x1b76725` (`0x1b75e60..0x1b75f88`) |
| `.rdata` multi-dep arrays (`0x17`, `0x26`, `0x16`, `0x0e`) | `0x10391d80`, `0x10391d90`, `0x10391db8`, `0x10391dcc` |
| DAG queue dispatch helpers | `0x1b76900` (30 callers), `0x1b76b90` -> `0x1b73140` (8), `0x1b76d80` -> `0x1b733c0` (17) -> `0x0f02d70` |
| Batch queue dispatcher for atlas/final nodes | `0x124dbe0` (`0x124ddf9..0x124e530`) |
| Extension probe tables (`.texture_set.json`, `.tga`, `.png`, `.fsb`, `.ogg`, `.wav`) | `0x100ec10..0x100f1f8` (BSS `0x139d4dc0..0x139d4e30`), `0x1056d30` |
| `DDS` / `KTX` / `GNF` / `PVR` / `TEX` magic dispatch | `0x0c6a00..0x0c6bff` (`DDS` -> `0x0c5630`, `KTX` -> `0x0c5fd0`, `GNF` -> `0x359e50`, `PVR` -> `0x0c64e0`) |
| Dedicated `KTX 11` loader | `0x4a25e50` (sole caller `0x4ba5c90`, per-mip `0x4832480`) |
| `textures/textures_list.json` BSS, parser & scan-skip | Init `0x2efeae1` -> BSS `0x13a07be0`; parser `0x1b7f090..0x1b7f2a0`; skip gate `0x1a0351e..0x1a03595` (`0x1b7b0a0`) |
| `minecraft:texture_set` parsers | `0x70503b0`, `0x7054710`, `0x705f4b0`, `0x70767d0` |
| `textures/flipbook_textures.json` parser | `0x62066f0..0x62074a0` (sole caller `0x12da250`) |
| `font/font_metadata.json` loader | `0x25a0030..0x25a26e7` (`"generate_pages_on_start"` @ `0x25a036f`) |
| `sounds/sound_definitions.json` parser & ctor | `0x1a947e0..0x1a962f2` -> `0x1a96f80..0x1a97166` (`stream` @ `+0x5c`) |
| FMOD `createSound` (`0x08000A01`) / `createStream` | `0x100f1b60` <- `0x96890e0` (`0x9689110`); `0x100f1060` <- `0x283d8c0` (`0x481`), `0x283fcd0`, `0x96998b0` (`0x400`) |
| `ui/_ui_defs.json` / `"ui_defs"` parser | `0x11c2220`, `0x2de41e0`, `0xdbdf20..0xdbf16d` |
| `ResourcePackStackPacket` handler & reload-skip gate | `0x79f1ac0..0x79f3dbd` (CNH slot `255` `+0x7f8`); skip gate `0x79f269e..0x79f2741`; reload `0x1a08aa0` |
| `subpacks` mount helper | `0x1b7c110..0x1b7cb2c` -> `0x1b78cd0` |
| `TransferPacket` schema/ctor | `0x60ac430` -> `0x60afc10` (`"TransferPacketPayload"` @ `0x1092de82`) |
