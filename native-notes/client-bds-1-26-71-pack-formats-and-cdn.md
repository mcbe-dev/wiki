# Client & BDS `1.26.71.1` Pack Formats, `PackOptimizerConfigPath`, Encryption, `cdn_config.json`, and `server-build-radius-ratio`

- **Target binary (Client)**: Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`, read-only)
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD` | `ImageBase`: `0x140000000`
- **Target binary (BDS)**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`, read-only)
  - SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0` | `ImageBase`: `0x140000000`
- **Real data files inspected (read-only)**:
  - BDS `behavior_packs/` (`672` `.brarchive` archives, `9,437` entries) & `resource_packs/` (`7` `.brarchive`, `329` entries)
  - Client `data/resource_packs/` (`1,335` `.brarchive` archives, `25,358` entries)
- **Method**: Static PE64 + Capstone disassembly (`FastPE` rip-relative / rel32 xref scans + `.pdata` unwinding) cross-checked against real `1.26.71.1` archive files and live wire/CLI measurements in `trials/server-join-and-chunks/bds-1-26-71-packopt-results.json`.
- **Evidence tags**: **`{code}`** = verified machine code / `.rdata` / shipped binary file bytes; **`{inferred}`** / **`{recommendation}`** = engineering deductions derived from verified code; live wire results cite `trials/server-join-and-chunks/bds-1-26-71-packopt-results.json` (`{observed}`).

---

## Executive Summary of Major Corrections & Discoveries

1. **`cdn_config.json` is NOT read at BDS startup `{code}` (live-confirmed `{observed}`)**: `DedicatedServer` constructs the `CDNConfig` object with bare relative path `"cdn_config.json"` at `0x7e13d5..0x7e1468`, but its sole reader `CDNConfigAnon::_readConfigFile` (`0xd75980`) is only wired into the **`reloadconfig`** command (permission level `4`, `0x80216b..0x803630` -> `0x8696e0` -> `0x876ff0`). That explains why Suite C got `DownloadURL=""` and zero stdout logs before running `reloadconfig`.
2. **`server-build-radius-ratio` disables `ClientSideGeneration` for ANY numeric value `{code}` (live-confirmed `{observed}`)**: `0x123714f..0x1237160` skips calling `0x133cbc0` (`"CompatibleWithClientSideChunkGen"`) and skips writing `ServerPlayer + 0xe38` whenever `byte[0xdfd34a0] != 0` (`server-build-radius-ratio.has_value()`). Even `0.0`, `0.1`, `0.2`, `0.5`, or `1.0` unconditionally leaves `ClientSideGeneration=false`.
3. **`BRPAK/1` ZIP comment has NO colon and official `1.26.71.1` uses libzip STORE entries without `__brpak_index.bin` `{code}`**: Both BDS writer (`0x18f34db`, `r8w=7`) and Client/BDS readers (`0x4ebf7d8`, `0x14be0ec`, `0x1c23fed`) enforce the exact 7-byte ZIP comment **`"BRPAK/1"`**.
4. **`.brarchive` is NOT restricted to JSON directories and `pack_optimization_version` is NOT restricted to `format_version: 3` `{code}`**: Real BDS/Client `1.26.71.1` `.brarchive` files contain `.png`, `.tga`, `.fsb`, `.ogg`, `.fontdata`, `.material`, `.js`, `.nbt`, `.mcstructure`, and `0 B` `.lang` placeholders; all `76` BDS vanilla `behavior_packs/*/manifest.json` files use `format_version: 2` with `"pack_optimization_version": "0.1.0"`.
5. **BDS `PackOptimizerConfigPath` explicitly disables `MCB` binary optimization `{code}`**: `.rdata` help string `0xbe75b92` literally states: `"Binary optimization is always disabled during optimization; JSON minification is always enabled."`
6. **`contents.json` selective encryption (`"key"` omitted or empty) `{code}`**: In `0x2ee10ca..0x2ee10e5` omitting `"key"` (or non-string `"key"`) causes the entry to be **skipped completely**. In `0x2d70e13` / `0x2d72590` -> `0x2d764b0`, `"key"` defaults to `""` and is passed straight into the `AES-256-CFB8` cipher wrapper (`0x1039b990` / `0x1def6e0`) with **no `key.empty()` plaintext bypass**.

---

## 1. `brarchive` (`__brarchive/*.brarchive`) & `MCB` Binary Format + Loader

### 1.1 Exact `brarchive` Binary Layout (Client & BDS Identical) `{code}`

Verified in **BDS writer** `0x1916630..0x191675e`, **BDS validator/readers** `0x1916fa0..0x191720d` & `0x1917270..0x1917520`, and **Client validator/reader** `0x4ed8830..0x4ed8a40` (plus `0x4ed8b00`, `0x4ed95e0`):

| Offset | Size | Field | Validation in Machine Code `{code}` |
| --- | ---: | --- | --- |
| `0x00` | `8` B | `magic` | Exact uint64 LE **`0x267052a0b125277d`** (bytes `7d 27 25 b1 a0 52 70 26`). |
| `0x08` | `4` B | `entryCount` | `uint32_t`. Table size = `entryCount << 8` (`entryCount * 256`); must satisfy `tableSize <= fileSize - 16`. |
| `0x0c` | `4` B | `version` | `uint32_t`. Must equal **`1`**. |
| `0x10` | `entryCount * 256` B | `entries[]` | Fixed **`0x100` (256 B)** stride per entry (see below). |
| `0x10 + entryCount * 256` | remaining | `payloads` | Raw concatenated file bytes (NO internal compression). |

Each **`256`-byte (`0x100`) entry** (`rax + r9 + 0x10`):
- `+0x00` (`1` B): `uint8_t nameLen` — must be **`<= 0xf6` (`246`)** (`cmp byte [rax+r9+0x10], 0xf6; ja fail`).
- `+0x01` (`247` B): `char name[247]` — UTF-8 relative path/filename inside that archive's folder, zero-padded.
- `+0xf8` (`4` B, `+0x108` from `rax+r9`): `uint32_t relOffset` — byte offset relative to `payloadBase = 0x10 + entryCount * 256`.
- `+0xfc` (`4` B, `+0x10c` from `rax+r9`): `uint32_t size` — validator checks `(uint64_t)relOffset + (uint64_t)size <= fileSize - payloadBase` (prevents 32-bit wraparound).

Cross-check on real shipped BDS file `behavior_packs/chemistry/__brarchive/entities.brarchive` (`1,557` B) `{code}`:
- Header: `7d2725b1a0527026 02000000 01000000` (`entryCount=2`, `version=1`).
- Entry `[0]`: `nameLen=12`, `name="balloon.json"`, `relOffset=0x0`, `size=361`, payload starts with `b'{"format_version":"1.26.0","minecraft:en'`.
- Entry `[1]`: `nameLen=13`, `name="ice_bomb.json"`, `relOffset=0x169` (`361`), `size=668`.
- Total: `16 + 2 * 256 + 361 + 668 = 1,557` B (exact EOF match).

### 1.2 Shipped `1.26.71.1` `.brarchive` Corpus & Directory Support `{code}`

| Corpus | `.brarchive` Files | Total Entries | `0 B` Placeholders | Extension Breakdown `{code}` |
| --- | ---: | ---: | ---: | --- |
| BDS `behavior_packs/` | `672` | `9,437` | `1,670` | `.json`: `7,752`, `.nbt`: `1,623`, `.lang`: `29`, `.mcstructure`: `15`, `.js`: `15`, `.dat`: `3` |
| BDS `resource_packs/` | `7` | `329` | `87` | `.png`: `238`, `.lang`: `87`, `.json`: `4` |
| Client `data/resource_packs/` | `1,335` | `25,358` | `6,073` | `.png`: `9,040`, `.json`: `6,496`, `.fsb`: `5,336`, `.tga`: `3,749`, `.lang`: `349`, `.fontdata`: `177`, `.ogg`: `106`, `.jpg`: `50`, `.gif`: `26`, `.material`: `20`, `.hdr`: `6`, `.ttf`: `1`, `.dat`: `1`, `.pdn`: `1` |

- **Critical finding on directory allowlist/denylist `{code}`**: The older wiki claim that `brarchive` cannot hold `textures`, `sounds`, `scripts`, `loot_tables`, `materials`, `font`, or `texts` is **outdated for `1.26.71.1`**. Shipped `1.26.71.1` packs actively archive:
  - `behavior_packs/editor/__brarchive/scripts.brarchive` (`1,689,079` B, `.js`), `server_library/__brarchive/scripts.brarchive`, `server_editor_library`, `server_ui_library`.
  - `behavior_packs/experimental_villager_trade/__brarchive/loot_tables/chests.brarchive` (`14,084` B).
  - Client `data/resource_packs/vanilla_1.26.70/__brarchive/textures/blocks.brarchive` (`.tga`/`.png`), `.fsb`/`.ogg` audio, `.fontdata`, and `.material`.
- **Why `.lang` entries are `0 B` placeholders `{code}`**: In `behavior_packs/chemistry/__brarchive/texts.brarchive` (`count=31`), `bg_BG.lang`, `cs_CZ.lang`, `da_DK.lang`, `de_DE.lang`, `el_GR.lang` all have `relOffset=0x0, size=0` while `chemistry/texts/` retains `30` loose `.lang` files on disk (for direct streaming/locale lookup). Empty nested folder placeholders (e.g., `cameras.brarchive`, `loot_tables.brarchive`, `trading.brarchive` = `16` B, `count=0`) exist alongside subfolder archives (`cameras/presets.brarchive`).
- **Live packopt confirmation `{observed}`** (`trials/server-join-and-chunks/bds-1-26-71-packopt-results.json`): BDS `1.26.71.1` `PackOptimizerConfigPath` with `mode="brarchive"` placed PNGs inside `textures/blocks.brarchive` & `textures/items.brarchive` and emitted a `0 B` `en_US.lang` placeholder inside `texts.brarchive`.
- **Caveat `{inferred}`**: Legacy/console third-party add-on compatibility issues reported for `textures`/`loot_tables` reflect older loaders or tools (e.g., Regolith filter rules) rather than a hard restriction in the `1.26.71.1` `brarchive` container format itself.

### 1.3 `MCB` Binary Format (`\x7fMCB`) `{code}`

Verified in **BDS** (`0x18d57f0`, `0x1937ed0`), **Client** (`0x4ebf360`, `0x4ee2f40`), and real shipped `1.26.71.1` `.brarchive` entries:

- **Magic**: `uint32_t` LE **`0x42434d7f`** (ASCII **`\x7fMCB`**).
  - BDS detector `0x18d57f0..0x18d5871`: returns `false` if length `< 4`; deserializes header via `0x1263340` and checks `dword[rbp-0x58] == 0x42434d7f`.
  - Client detector `0x4ebf360..0x4ebf3e1`: identical check via `0x1135a40`.
  - Serializer ctor (BDS `0x1937ed0`, Client `0x4ee2f40`): initializes magic `0x42434d7f` (`+0x00`), schema hash/tag `0x95e97e5e` (`+0x20`), version/flags byte **`2`** (`+0x24`).
- **Real shipped `MCB` examples inside `1.26.71.1` `.brarchive` `{code}`**:
  - `BDS behavior_packs/vanilla_1.26.70/__brarchive/items.brarchive` -> `ice_ball.json` (`147` B): `7f 4d 43 42 01 00 1a 00 46 00 00 00 0e "minecraft:item" ...`
  - `BDS behavior_packs/vanilla_1.26.70/__brarchive/item_catalog.brarchive` -> `crafting_item_catalog.json` (`53,234` B): `7f 4d 43 42 01 00 1a 00 32 00 00 00 20 "minecraft:c..."`
  - `BDS behavior_packs/vanilla_1.26.70/__brarchive/poi/blocks.brarchive` -> `armorer.json` (`108` B), `bee_nest.json` (`93` B), etc.
  - `Client data/resource_packs/vanilla_1.26.70/__brarchive/particles.brarchive` -> `freezing_ambient.json` (`705` B): `7f 4d 43 42 01 00 1a 00 46 00 00 00 0f "particle_ef..."`
- **Observed header prefix**: `\x7fMCB` (`4` B) + `0x0001` (`2` B, `u16` version) + `0x001a` (`2` B) + `u32` schema-id/header field (`0x46` / `0x32` / `0x28`) + length-prefixed root schema string (e.g., `0x0e "minecraft:item"`). Full schema codec internals were not expanded in this pass.

### 1.4 `pack_optimization_version` (`"0.1.0"` vs `"1.0.0"`) `{code}` / `{observed}`

- BDS string `0xbbf4169` (`"pack_optimization_version"`) is checked at `0x14818ab`, `0x14e1e1e`, `0x18d7aea`, and `0x18f0363` (`isAlreadyOptimized`).
- **BDS `isAlreadyOptimized` (`0x18efe80..0x18f03a8`) `{code}`**:
  1. Opens `<pack>/manifest.json` (max JSON size `0x8000000` = `128 MiB`, warning at `0x6000000` = `96 MiB`, strips UTF-8 BOM `EF BB BF`).
  2. Verifies `"header"` is a JSON object (`word[+0xe] == 3`) and contains `"pack_optimization_version"`.
  3. Returns `(byte[val + 0xf] & 4) != 0` (string/present type flag in engine JSON node). Does **NOT** require `format_version == 3`.
- **Values `{code}` / `{observed}`**:
  - **`"0.1.0"`**: written for `brarchive` output (all `76` shipped BDS `behavior_packs/*/manifest.json` files use `format_version: 2` + `pack_optimization_version: "0.1.0"`; live packopt confirmed `"0.1.0"` on both `format_version: 2` and `3`).
  - **`"1.0.0"`**: written for `brpak` output (confirmed live `{observed}`).

### 1.5 Why `brarchive` + `MCB` Accelerate Join & Load `{code}` / `{inferred}`

1. **Cross-file LZ77 compression inside outer Deflate `.mcpack` `{inferred}`**: Because `.brarchive` stores raw concatenated payloads with no per-file Deflate stream reset, an outer ZIP/Deflate (`.mcpack`) shares a single **32 KiB LZ77 sliding dictionary** across dozens/hundreds of repetitive JSON files (e.g., `format_version`, `minecraft:entity`, `components`), slashing wire size. Live `{observed}` synthetic RP dropped from `289,527 B` (`minified_loose` Deflate) to **`215,764 B`** (`brarchive` Deflate, **`-25.5%`**), and BP dropped from `48,548 B` to **`16,720 B`** (**`-65.6%`**).
2. **ZIP entry overhead reduction `{inferred}`**: Replacing hundreds of individual ZIP entries with a few `.brarchive` containers eliminates per-entry Local File Header + Central Directory records (~`100–150 B`/entry plus filename length) — offset slightly by `.brarchive`'s fixed `256 B` entry table (net compression win comes primarily from cross-file LZ77 dictionary sharing).
3. **OS syscall & directory-walk elimination `{code}` / `{inferred}`**: Loading one contiguous `.brarchive` buffer (`0x1916fa0` / `0x4ed8830`) replaces hundreds of `CreateFileW` / `FindFirstFile` / `ReadFile` / `CloseHandle` calls with one sequential read + in-memory `256`-byte stride bounds check.
4. **Binary schema (`MCB`) vs JSON text parsing `{inferred}`**: `\x7fMCB` files carry a typed binary header and length-prefixed root schema tag (`0x18d57f0` / `0x4ebf360`), eliminating lexical scanning, whitespace/comment skipping, and float/string parsing during load.

---

## 2. `brpak` (`"BRPAK/1"`) & `PackOptimizerConfigPath` CLI

### 2.1 `PackOptimizerConfigPath` Inside BDS `1.26.71.1` `{code}`

- **CLI parsing**: `0x956ed6..0x957037` looks up `"PackOptimizerConfigPath"` (`0xbc09dff`) in the CLI options hash map.
- **Full built-in help string (`0xbe75b92`) `{code}`**:
  ```json
  {
      "input_directory": "path/to/packs",
      "output_directory": "path/to/output",
      "verbose_logging": false,
      "mode": "brpak"
  }
  ```
  - Supported `mode` values: **`"brpak"`** (default), **`"brarchive"`**, **`"unpacked"`** (`0xbc441e6`, parsed at `0x7e685f`).
  - Verbatim behavioral statement in `.rdata`:
    > `"unpacked - Write loose files. Does not reverse binary optimization or JSON minification."`
    > `"Binary optimization is always disabled during optimization; JSON minification is always enabled."`
  - **No `MCB` emitter** is invoked by `PackOptimizerConfigPath` (always disabled).
- **`skip already optimized pack {}` (`0xbe72c59`) `{code}`**: Checked at `0x18ed4bb` and `0x18efcdd` via `isAlreadyOptimized` (`0x18efe80`). When `manifest.json`'s `header.pack_optimization_version` is already present (e.g., running `brpak` input with `mode="brarchive"`), it logs `"skip already optimized pack {}\n"` (when `verbose_logging == true`, `[r13+0x66] == 1`) and skips re-archiving.
- **Output writer (`0x18f191e..0x18f3d78`) `{code}`**:
  - Rejects path traversal (`"Entry name must not contain path traversal"`, `0x18f257c`) and duplicate entries (`"Duplicate entry name"`, `0x18f2e23`).
  - Writes `<packname>.brpak` via **libzip** (`zip_source_buffer` -> `zip_file_add`).
  - Forces **`ZIP_CM_STORE` (`0`)** compression on every entry (`0x18f34bf..0x18f34c5`: `xor r8d, r8d; xor r9d, r9d; call zip_set_file_compression`).
  - Writes the exact **7-byte ZIP archive comment `"BRPAK/1"`** (`0x18f34db..0x18f34ea`: `r8w = 7`, **NO colon**).
  - Error strings confirm strict failure handling (`"Failed to create brpak archive via libzip"`, `"Failed to set STORE compression on brpak entry"`, `"Failed to set brpak archive comment"`, `"Failed to finalize brpak archive"`).
- **Live confirmation `{observed}`**: Official Windows BDS `1.26.71.1` **has `PackOptimizerConfigPath` enabled** (`exitCode: 0`, `"Quit correctly"` for `brarchive`, `brpak`, and `unpacked`), producing `.brpak` with comment `"BRPAK/1"` and **no `__brpak_index.bin`** entry (unlike the older `1.27.0.20` preview note).

### 2.2 Client & BDS `brpak` Readers `{code}`

- **BDS pack recognizer (`0x14be0ec..0x14be113`) & uploader (`0x1c23fed..0x1c24040`)**:
  - Calls `zip_get_archive_comment` (`0x14008d690`), enforces **`comment_len == 7`** and exact match **`"BRPAK/1"`** (`0xbe1eba2`), branching to the `brpak` upload path (`0x1c2439a`) without re-zipping/compressing.
- **Client `brpak` parser (`0x4ebf690..0x4ec071b`) & `content.zipe` scanner (`0x2d6dc10`, `0x2d834b0`)**:
  - `0x2d6dc10`: constructs `<pack_dir>/content.zipe` (`0x108eefa8`).
  - `0x2d834b0`: scans pack hierarchy for `brpak` files (rejects multiple `brpak`s).
  - `0x4ebf690` **strict validation rules** (all `{code}`):
    1. Exact 7-byte ZIP comment **`"BRPAK/1"`** (`0x4ebf7d8..0x4ebf7f2`: `0x41505242` / `0x312f4b41`) -> else `"Unsupported brpak archive version"`.
    2. Entry count `1 <= count <= 500,000` (`0x7a120`, `0x4ebfb39..0x4ebfdff`) -> else `"brpak archive is empty"` / `"brpak has too many entries"` / `"Failed to read brpak entry count"`.
    3. Entry stat must have size (`flag 0x20`, `"brpak entry is missing size metadata"` @ `0x4ec1b64`) and CRC (`flag 0x04`, `"brpak entry is missing CRC metadata"` @ `0x4ec19f4`).
    4. **Strict `STORE` only** (`0x4ebffeb..0x4ebfffc`): if `flag 0x40` and `comp_method != 0`, rejects with **`"brpak entry is not STORE compressed"`** (`0x4ec08c8`).
    5. Entry name checks: no trailing `'/'` (`0x4ec0116`), no `".."` path segment (`0x4ec0170..0x4ec0186`, `"brpak entry contains path traversal"`), no `'\\'` (`0x4ec02fb..0x4ec0315`, `"brpak entry contains backslash"`), no duplicate names (`0x4ec066b`, `"brpak contains duplicate entry name"` @ `0x4ec1fc4`).
    6. Single entry max size: **`0x10000000` (`256 MiB`)** (`0x4ec058a`, `"brpak entry exceeds maximum allowed size"` @ `0x4ec1cd4`), and non-zero size must have non-zero offset (`0x4ec05d5`, `"brpak entry has invalid data offset"` @ `0x4ec1e54`).
  - Builds an in-memory red-black tree (`std::map<std::string, {offset, size, crc32}>` at `[rbp+0x490]`, inserted via `0x4f27e40`).

### 2.3 Why `brpak` (`STORE`) Speeds Up Random Reads & Avoids Double Decompression (With Wire Tradeoff!) `{code}` / `{observed}` / `{inferred}`

- **Fast local random reads `{code}` / `{inferred}`**: Because every entry is stored uncompressed (`ZIP_CM_STORE`, method `0`) and indexed into an in-memory map at mount, reading any asset is a single `O(log N)` lookup + direct file seek/read of raw bytes — **zero `zlib` `inflate` CPU cost** and **no per-asset decompression buffer allocation**.
- **Avoids double decompression on HTTP CDN `{inferred}`**: If served over an HTTPS CDN with `Content-Encoding: br`/`gzip` (or inside an already-compressed outer container), `STORE` avoids Deflating incompressible assets or double-compressing.
- **Direct BDS wire tradeoff `{observed}`**: Because BDS serves `.brpak` directly without outer Deflate (`0x1c2439a`), on the live wire (`trials/server-join-and-chunks/bds-1-26-71-packopt-results.json`) the synthetic RP `.brpak` was **`407,718 B` (`4` chunks, `166.33 ms`)** vs `brarchive` Deflate `.mcpack` **`216,104 B` (`3` chunks, `132.71 ms`)** (`1.89×` larger wire transfer!). Warm BDS startup was **fastest on `brpak` (`3,671.50 ms`)** vs `brarchive` (`4,394.72 ms`) vs `minified_loose` (`4,743.75 ms`) vs `unpacked` (`6,557.28 ms`).
  - **`{recommendation}`**: Use **`brpak`** for local/bundled packs or HTTP CDNs with transport compression; prefer **`brarchive` (inside Deflate `.mcpack`)** for direct BDS chunk transfers (`ResourcePackChunkData`).

---

## 3. `PackAccessStrategy` Comparison & `contents.json` Selective Encryption

### 3.1 Access Strategy Comparison (`1.26.71.1`) `{code}` / `{inferred}`

| Strategy / Format | Mount Work | Asset Read Path | Compression | Encryption | `isTrusted` (≤26.63 ref) |
| --- | --- | --- | --- | --- | --- |
| `DirectoryPackAccessStrategy` (loose files) | Dir walk / `CreateFile` per asset | OS open + read per file | None | None | Only app package (`fs==1`) |
| `ZipPackAccessStrategy` (Deflate `.mcpack`) | Parse ZIP Central Directory | Seek + `zlib 1.3.1` `inflate` | Per-file Deflate | None | `fs==1` or `+0x170` flag |
| `brarchive` (inside `.mcpack` or folder) | Read archive, validate `256 B` table (`0x4ed8830`) | Direct offset slice (after outer `.mcpack` unzip if zipped) | Cross-file LZ77 in outer `.mcpack` | Optional (`.brarchive` encrypted at `0x2d71034`) | Inherits host strategy |
| `brpak` (`BRPAK/1`, `STORE` ZIP) | Validate comment + all entries -> in-memory map (`0x4ebf690`) | `O(log N)` map lookup + raw seek/read (no inflate) | None (`STORE`, method `0`) | None (or outer transport) | Inherits host strategy |
| `EncryptedFileAccessStrategy` (`contents.json`) | Read & parse `contents.json` lazily (`0x2d6e4d0`); **no asset decrypt on mount** | Read ciphertext + `AES-256-CFB8` decrypt (`0x2d72590` -> `0x2d764b0`) | Ciphertext defeats Deflate | Per-file `AES-256-CFB8` | Always `true` (`native-notes/pack-access-strategies.md`) |
| `ZippedEncryptedFilesAccessStrategy` (`.mcpack` + `contents.json`) | Parse ZIP + lazy `contents.json` index | Inflate ciphertext + `AES-256-CFB8` decrypt (no streaming: `0x2d74a53`) | Deflate ineffective on ciphertext | Per-file `AES-256-CFB8` | Always `true` |

*(Note: `manifest.json`, `contents.json`, and `pack_icon.png` remain plaintext in encrypted packs — `0x2ee44cf..0x2ee4529`.)*

### 3.2 Why `AES-256-CFB8` Ciphertext Defeats ZIP Deflate `{code}` / `{inferred}`

- `AES-256-CFB8` (`0x10b5031d`) encrypts each byte using feedback from the previous ciphertext block, producing statistically **uniform pseudo-random byte entropy (~8.0 bits/byte)**.
- Deflate relies on repeated byte sequences (LZ77 back-references) and skewed symbol frequencies (Huffman coding). Neither exists in high-entropy ciphertext, so Deflate expands or leaves size unchanged (~`100%` of raw plaintext size).
- Live `{observed}` confirmation (`trials/server-join-and-chunks/bds-1-26-71-packopt-results.json`):
  - Synthetic RP `pretty_loose`: Deflate `323,979 B` vs AES-256-CFB8 encrypted `1,036,810 B` (**`3.200×` bloat**).
  - Synthetic BP `brarchive`: Deflate `16,720 B` vs encrypted `91,141 B` (**`5.451×` bloat**).
  - Minifying JSON *before* encrypting dramatically shrinks encrypted pack size (`pretty` enc `1,036,810 B` -> `minified` enc `429,000 B`, **`-58.6%`**!).

### 3.3 Definitive Answer: Does `contents.json` Permit Omitting `"key"` or Empty `"key"`? `{code}`

Traced directly through Client `1.26.71.1` (`0x2d76220`, `0x2ee9b10`, `0x2d6e4d0`, `0x2d70ce0`, `0x2ee10ca`, `0x2d72590`, `0x2d764b0`, `0x1def6e0`):

1. **`contents.json` binary header (`0x2d76220`, `0x2ee9b10`, `0x1b890a0`) `{code}`**:
   - Minimum size `0x100` (`256`) bytes.
   - `+0x00` (`u32`): version **`0`**.
   - `+0x04` (`u32`): magic **`0x9BCFB9FC`**.
   - `+0x10` (`u8`): `contentIdLen`, followed by `contentId` string in `0x11..0xff` (padded with `0`).
   - `0x100..EOF`: encrypted JSON `{"content": [{"path": "...", "key": "...", "type": "..."}]}`.
2. **Path 1 — `0x2d6e4d0` (vtable `0x10391f18` / `0x10392bc8` / `0x103ed718`) `{code}`**:
   - Reads only `"content"` (`0x10832f25`) -> `"path"` (`0x108c8fd9`) to lazily index entries. Does **no** `"key"` reading or AES decryption during mount.
3. **Path 2 — `0x2ee10ca..0x2ee11a1` (stream-aware `contents.json` reader) `{code}`**:
   - Checks `entry["path"].isString()` (`0x2ee10c0`); if false, skips entry.
   - Checks `entry["key"].isString()` (`0x2ee10dd`); **if `"key"` is omitted or non-string, SKIPS the entry completely (`je 0x2ee1080`)**.
   - Also reads `"type"` (`0x108ecea4`) and checks `== "stream"` (`0x108b642a`).
4. **Path 3 — `0x2d70ce0..0x2d7107c` -> `0x2d72590` -> `0x2d764b0` (asset decryption path) `{code}`**:
   - `0x2d70e13..0x2d70e4a`: reads `"key"` (`0x10815338`, pooled inside `b"key\x00crea"`) via `asString(default="")` into `[rbp+0xcb0]`.
   - Checks if path ends with `.brarchive` (`0x2d7102f..0x2d71050`); if so, calls `0x2d72590(this, out, path, key)`.
   - `0x2d72590` reads raw asset bytes (only skips if **file bytes** are empty at `0x2d725eb`) and unconditionally calls `0x2d764b0(cipherBuf, out, key, ...)`.
   - `0x2d764b0` instantiates the cipher object (vtable **`0x1039b990`**, `+0x18 = 0x1def6e0`, `+0x28 = 0x1def9a0` IV-length returning `0` when mode `>= 2`, `+0x20` key-length) and copies `min(key.size(), keyLen)` bytes (`0x2d7655b..0x2d76562`) with **NO `if (key.empty()) return plaintext;` branch**.
5. **Conclusion `{code}` / `{recommendation}`**:
   - **Omitting `"key"`** causes `0x2ee10e5` to **skip/ignore the entry** (and `0x2d70e4a` defaults it to `""`).
   - **Empty `"key": ""`** has **no plaintext bypass** in `0x2d72590 -> 0x2d764b0 -> 0x1def6e0` (it feeds a `0`-byte key slice into the cipher wrapper!).
   - Therefore, **selective encryption inside a single encrypted `contents.json` pack is NOT supported by Client `1.26.71.1`'s decryptor paths examined**. To avoid encrypting bloaty non-sensitive PNG/OGG assets, split them into a **separate unencrypted companion RP** stacked alongside the encrypted pack `{recommendation}`.

*(Also noted: `0x2d74a53` emits `"Encrypted asset does not support streaming."` on legacy non-streamable encrypted reads, and `0x298d3d0` is a separate authenticated/HMAC-verified decrypt path calling `0x72ba0` + `0x72fb0` `CRYPTO_memcmp`.)*

---

## 4. `cdn_config.json` — Exact Path, Schema, Key Format & Runtime Trigger (BDS `1.26.71.1`)

### 4.1 Exact Path & Allocation `{code}`

Inside `DedicatedServer::start` (`0x7dced0`, at **`0x7e1399..0x7e1468`**):
- Allocates `0x70`-byte `CDNConfig` object (`0x7e13ac`).
- Builds SSO `std::string` **`"cdn_config.json"`** (length `15` = `0xf`, **NO subdirectory prefix** — relative to BDS CWD, right next to `server.properties` and `permissions.json`!):
  ```asm
  007e13d5  movabs rax, 0x666e6f635f6e6463   ; "cdn_conf"
  007e13e6  movabs rax, 0x6e6f736a2e676966   ; "fig.json"
  007e13f7  mov    byte ptr [rbp+0xb4f], 0
  ```
- Calls `CDNConfig` ctor **`0xd429d0`** (`vtable 0xb88cee8` at `+0x00`, inner reader vtable **`0xb88e1f0`** at `+0x30`, heap-copied path string at `+0x38`).
- Stores pointer at **`[DedicatedServer + 0x160]`** (`0x7e1468`). Destroyed in `~DedicatedServer` (`0x7dc321` -> `0xd8b4d0`).

### 4.2 Exact JSON Schema & Key Parser `{code}`

`CDNConfigAnon::_readConfigFile` (**`0xd75980..0xd7636f`**, vtable slot `0xb88e200` = `0xb88e1f0 + 0x10`):
1. Opens `cdn_config.json` with `std::ifstream` (`0xd759f6`). If missing/unreadable: logs **`"No CDN config file found at: {} for dedicated server"`** (`0xbbd8013`, log level `2`, line `0x26`).
2. Parses JSON (`0xd75a9d` -> `0x0005520`). If invalid JSON: logs **`"Failed to parse CDN config"`** (`0xbc10841`, log level `8`, line `0x1e`).
3. Calls `Json::Value::getMemberNames()` (`0xd75ab9` -> `0x00032f0`) and reads each top-level key's value via `operator[]` (`0xd75b16`) + `asString("")` (`0xd75b42`) into a `std::map<std::string, std::string>`, then copies into the output `std::vector<std::pair<std::string, std::string>>` (`stride 0x40`).
   - **Exact JSON schema** (flat object only — arrays are rejected/ignored):
     ```json
     {
       "<uuid>_<semver>": "https://cdn.example.com/my_pack.mcpack"
     }
     ```
4. **Exact key parser (`0x15b6240`) & formatter (`0x15b5cf0` + `0x15b5f00`) `{code}`**:
   - Splits key on `'_'` (`0x5f`, `0x15b6291`); **must yield exactly 2 parts** (`cmp rax, 0x40` @ `0x15b62a8`).
   - Part 0: **36-char hyphenated UUID** (`0x24`, hyphen mask `0x842100` -> indices `8, 13, 18, 23`) **OR 32-char hex UUID** (`0x20`). Formatted lowercase as `"{:08x}-{:04x}-{:04x}-{:04x}-{:08x}{:04x}"` (`0xbb9684d`).
   - Part 1: **SemVersion string** (e.g., **`"1.0.0"`**, parsed by `SemVersion::fromString` `0x15b4ad0` — **NOT** `[1,0,0]`). Formatted as `"{}.{}.{}"` (plus optional `-<prerelease>`, `"beta"`, or `"*"`).
   - Combined format string: **`"{}_{}"`** (`0xbb92d35`).

### 4.3 Matching Rules & Console Bypass (`_populateCDNValues`, `0x1217090..0x1218203`) `{code}`

- Reads `cdnList` from `[ServerNetworkHandler + 0x548]` (`[+0x10]` control block `== 1`, `[+0x20]` -> `+0x18..+0x20` vector of `0x40`-byte pairs).
- **Platform bypass (`0x1217aa8..0x1217b50`)**: clears `cdnList` silently if client platform string matches `"playstation_4"` (len `13`), `"playstation_4_pro"` (len `17`), or `"playstation_5_emu"` (len `17`).
- **Empty list short-circuit (`0x1217b53..0x1217b56`)**: if `cdnList.empty()`, jumps straight to `0x1217cf7` (**no log, all `DownloadURL=""`**).
- **Strict 1:1 check (`0x1217b89..0x1217cf6`)**:
  - `cdnList.size()` must equal `requiredResourcePacks.size()`.
  - Every required RP UUID+version must match a parsed entry (`0x15b6240` + `0x15b5c00`).
  - On ANY mismatch or count difference, calls **`0x121da80`**, which clears **all** `DownloadURL` strings on the packet and logs `"Mismatch detected between CDN config and required resource packs.\nCDN config packIdVersions:\n...\nServer required resource pack packIdVersions:\n...\nReverting to legacy world pack downloading."`

### 4.4 Exact Reason Suite C Got `DownloadURL=""` AND Zero Logs `{code}` / `{observed}`

- `0xd75980` (`_readConfigFile`) has **ONLY ONE** reference in the binary: vtable entry `0xb88e200`.
- Lambda **`0x8696e0`** (the **ONLY** code calling `DedicatedServer + 0x160 -> [+0x30] -> vtable[+0x10]`, i.e., `0xd75980`) has **ONLY ONE** reference in the binary: vtable entry `0xb7f30f8`.
- `DedicatedServer::_setupPostInitLevel` (`0x80216b..0x803630`) wraps `0xb7f30f8` into `0x876ff0`, which registers the **`reloadconfig`** console command (`0xbc10732`, permission level **`4`** = host/console).
- **`_readConfigFile` is NEVER called automatically at BDS startup.**
- **Live confirmation `{observed}`** (`trials/server-join-and-chunks/bds-1-26-71-packopt-results.json`):
  - Before `reloadconfig`: valid `cdn_config.json` -> `DownloadURL=""` and zero CDN logs.
  - After running `reloadconfig` on BDS stdin: `ResourcePacksInfoPacket` emitted **`DownloadURL="https://cdn.example.invalid/synth_rp_1.0.0.mcpack"`** live on the wire (for both `texturepack-required=true` and `false`), and missing / invalid JSON / mismatch cases reproduced all three log messages verbatim.

---

## 5. Why `server-build-radius-ratio` Flips `ClientSideGeneration=false` (BDS `1.26.71.1`)

### 5.1 Parsing & Storage `{code}`

Inside `PropertiesSettingsLoader` (`0x816fb0`):
- **`0x819f7b..0x819fa1`**: `"client-side-chunk-generation-enabled"` -> `byte[PropertiesSettings + 0x5dc]` (ctor default `0` at `0x7ec569`; shipped `server.properties` sets `true`).
- **`0x819fa6..0x81a174`**: `"server-build-radius-ratio"` -> `std::optional<float>` at `PropertiesSettings + 0x5e0` (value) and **`+0x5e4`** (`has_value` bool):
  - `"Disabled"` (`0x819fd1`): `qword[+0x5e0] = 0` (`has_value = 0`).
  - Numeric string (`0x81a010..0x81a16d`): parsed float clamped to `[0.0f, 1.0f]`, stored at `dword[+0x5e0]`, and **`byte[+0x5e4] = 1`**.
  - Invalid non-numeric string (`0x81a077..0x81a0a1`): logs error and sets `qword[+0x5e0] = 0`.
- **`0x7f4714..0x7f471b`** (inside `0x7ed280`): copies the 8-byte `std::optional<float>` to BSS global **`0xdfd349c`** (float) / **`0xdfd34a0`** (`has_value` byte).
- **`0x7f4fa8..0x7f4fc7`**: copies `client-side-chunk-generation-enabled` (`+0x5dc`) into world staging `[rbp+0x1c4e]`, forcing `0` if `0xd52ff0` returns `true` (generator type `0` = Legacy, `2` = Flat, or `5` = Void).

### 5.2 Smoking Gun: `0x123714f..0x1237160` Forces `ClientSideGeneration=false` `{code}`

Inside `0x1235660` (player spawn/login setup):
```asm
0123714f  cmp    byte ptr [rip + 0xcd9c34a], 0   ; 0xdfd34a0 = server-build-radius-ratio.has_value()
01237156  jne    0x141237167                     ; IF != "Disabled" (ANY float 0.0..1.0): SKIP!
01237158  mov    rcx, rbx                        ; client Login/ClientData JSON
0123715b  call   0x14133cbc0                     ; reads "CompatibleWithClientSideChunkGen" (default true)
01237160  mov    byte ptr [r14 + 0xe38], al      ; ServerPlayer::mClientSideGenerationEnabled
```

- When `server-build-radius-ratio` is **ANY numeric value** (`0.0`, `0.1`, `0.2`, `0.5`, `1.0`), `byte[0xdfd34a0] == 1`, so BDS **unconditionally skips setting `[r14 + 0xe38]`**, leaving it `false` (`0`)!
- In `0x18656f0` (chunk radius updater, called by `0x1203175` and `0x1865692`):
  - `0x1865727`: checks `byte[rsi + 0xe38] == 1`. If `0`, sets ratio `[rsi + 0xb3c] = 1.0f` (server builds **full** radius!).
  - `0x186575f`: if `byte[0xdfd34a0] == 1`, uses the configured ratio; otherwise (`Disabled`) computes the automatic curve from view distance (`|vd - 28.0f| / 23.0f`, clamped `[0, 1]`, for `vd >= 9`, with `0x1865871` adjustment).
- **Live confirmation `{observed}`** (`trials/server-join-and-chunks/bds-1-26-71-packopt-results.json`, `vd=12`, `csgen=true`):
  - `Disabled` -> `ClientSideGeneration=true`, **`65` chunks (`44,571 B`)**, `spawn=3,107.37 ms`.
  - `0.0`, `0.1`, `0.2`, `0.5`, `1.0` -> ALL `ClientSideGeneration=false`, **`545` chunks (`1,100,381 B`, `8.38×` count / `24.69×` bytes)**, `spawn=7.08–7.74 s`.
- **`{recommendation}`**: Keep **`server-build-radius-ratio=Disabled`** in `server.properties` whenever you want `client-side-chunk-generation-enabled=true` to actually remain active on the wire! Setting any numeric ratio (even `0.0` or `0.2`) silently disables client-side chunk generation in BDS `1.26.71.1`.

---

## 6. Repeatable Locators Summary

| Target | Binary | Exact RVA / Locator |
| --- | --- | --- |
| `brarchive` writer / validator / reader | BDS | `0x1916630`, `0x1916fa0`, `0x1917270` (magic `0x267052a0b125277d`) |
| `brarchive` validator / reader | Client | `0x4ed8830`, `0x4ed8b00`, `0x4ed95e0` |
| `MCB` detector / serializer ctor | BDS | `0x18d57f0`, `0x1937ed0` (magic `0x42434d7f`) |
| `MCB` detector / serializer ctor | Client | `0x4ebf360`, `0x4ee2f40` |
| `PackOptimizerConfigPath` CLI / help | BDS | `0x956ed6`, `0xbe75b92`, `mode` `"unpacked"` @ `0x7e685f` |
| `isAlreadyOptimized` / `skip already optimized pack` | BDS | `0x18efe80` (`0x18f0360`), `0x18ed4bb`, `0x18efcdd` |
| `brpak` writer (`ZIP_CM_STORE`, `"BRPAK/1"`) | BDS | `0x18f34bf..0x18f34ea` (`0xbe1eba2`) |
| `brpak` recognizer / upload path | BDS | `0x14be0ec`, `0x1c23fed` -> `0x1c2439a` |
| `brpak` parser / validator & `content.zipe` | Client | `0x4ebf690..0x4ec071b` (`500,000` cap, `256 MiB` entry, `STORE`), `0x2d6dc10`, `0x2d834b0` |
| `contents.json` header (`0x9BCFB9FC`) | Client | `0x2d76220`, `0x2ee9b10`, `0x1b890a0` |
| `contents.json` lazy mount / `"key"` skip / decrypt | Client | `0x2d6e4d0`, `0x2ee10ca..0x2ee10e5`, `0x2d70e13` -> `0x2d72590` -> `0x2d764b0` -> `0x1def6e0` |
| `cdn_config.json` path & ctor | BDS | `0x7e13d5..0x7e1468` -> `0xd429d0` (`[DedicatedServer+0x160]`) |
| `CDNConfigAnon::_readConfigFile` | BDS | `0xd75980` (`0xb88e200`) <- `0x8696e0` (`0xb7f30f8`) <- `reloadconfig` (`0x80216b..0x803630` -> `0x876ff0`) |
| `cdn_config.json` key parser / formatter | BDS | `0x15b6240`, `0x15b5cf0`, `0x15b5f00` (`"{}_{}"`) |
| `_populateCDNValues` & mismatch clear | BDS | `0x1217090..0x1218203`, `0x121da80` |
| `server-build-radius-ratio` parser & BSS | BDS | `0x819fa6..0x81a174` -> `0x7f4714` -> `0xdfd349c` (`+4 = has_value`) |
| `ClientSideGeneration` forced-off gate | BDS | `0x123714f..0x1237160` (`0x133cbc0`), `0x18656f0` (`0x186575f`) |
