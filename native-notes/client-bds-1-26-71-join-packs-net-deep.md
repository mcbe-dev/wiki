# Client & BDS `1.26.71.1` Deep Static RE: Resource Packs, Join-Burst Registries, Transport, Chunks, and Spawn Gate

- **Target binary (Client)**: Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`, read-only)
  - File size: `342,161,224` bytes | `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C57C1` | `SizeOfImage`: `0x149EE000`
  - SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
- **Target binary (BDS)**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`, read-only)
  - File size: `244,324,208` bytes | `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6b1c5807` | `SizeOfImage`: `0x0eb88000`
  - SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- **Method**: Static read-only PE64/Capstone disassembly (`Minecraft.Windows.exe` and `bedrock_server.exe` were never executed). All bare RVAs are offsets from `ImageBase = 0x140000000` (full VAs are written `0x14...` / `0x15...`).
- **Baselines (not duplicated here)**: `bds-1-26-71-join-and-network.md`, `bds-1-26-71-chunks-and-limits.md`, `server-join-and-chunks-client-1-26-71.md`, `client-1-26-71-join-loading-bottlenecks.md`.
- **Evidence discipline**: Verified static binary findings are tagged **`{code}`**. Architectural strategies, interpretations, and engineering recommendations derived from those paths are tagged **`{recommendation}`** or **`{inference}`**. Unresolved items are listed explicitly — no RVAs, constants, or runtime timings were invented.

---

## 1. BDS `ResourcePackClientResponse` (`0x08`) & `ResourcePackChunkData` (`0x53`) Pipeline

### 1.1 Packet Handler Dispatch & `ResourcePackClientResponsePacket` Switch `{code}`

- **Dispatcher**: `PacketHandlerDispatcherInstance<ResourcePackClientResponsePacket>` is allocated in `0x12f62e0` (singleton `0xdf56ad0`, vtable `0xb8a4760`). Slot `[1]` (`0x131d990`) dispatches through `NetEventCallback` vtable offset **`+0x7f0`** (slot `254`), falling back to `+0x08` when `[rcx]` subclient lookup (`+0x80`) returns non-null.
- **Concrete handler wrapper**: BDS RVA **`0x1ee5250..0x1ee5941`** (vtable `0xb918028`).
  - Validity check at `0x1ee527b..0x1ee528d` calls `packet->vtable[+0x58]`. If `false`, tail-calls `0x11fce20(snh, netId, 0x31)` (disconnect reason **`0x31` = 49**).
  - Switch jump table @ `.rdata` RVA **`0xb918480`** over `uint8 [rbx + 0x40]` (`0..3`):

| `response` enum (`[rbx+0x40]`) | Jump target | Delegated BDS function | Behavior `{code}` |
| --- | --- | --- | --- |
| `0` (`Cancel` / `Refused`) | `0x1ee52ad` | `0x121fa80` | Looks up peer entry by `NetworkIdentifier` (`0x12e7150`/`0x12e70a0`) and calls `0x11fcf40(snh, netId, 0, 0x36, ...)` — disconnects with reason **`0x36` (54)**. No `texturepack-required` (`+0xef`) conditional was observed inside `0x121fa80` (disconnects directly when the peer entry exists). |
| `1` (`Downloading` / `SendPacks`) | `0x1ee542a` | `0x121f540` | Iterates requested pack IDs via `0x272a760`, matches installed resource/behavior pack vectors (`[rax+0x148]`, stride `0x120`, pack-type check `byte[+0xc4] == 0xc && byte[+0x181] == 6`), and calls **`0x121f780`** to initiate upload via `0x1204ab0` -> `0x1247640` -> **`0x1c23e40`**. |
| `2` (`DownloadingFinished` / `HaveAllPacks`) | `0x1ee534b` | **`0x121f010`** | Builds and sends **`ResourcePackStackPacket`** (vtable `0xb8a09a0` @ `0x121f445`) from behavior (`[rax+0x130]`) and resource (`[rax+0x148]`) pack stacks. |
| `3` (`ResourcePackStackFinished` / `Completed`) | `0x1ee5395` | `0x121fb80` + `0x1225c00` | Copies player/join request record (`0x12105c0`, `0x180`-byte struct), invokes `0x1225c00`, and checks ECS component hash **`0x85b93800`** at `0x1ee5563` on the returned entity (`[rbp+0x238]`, `[rbp+0x240]`). |

### 1.2 `ResourcePackChunkRequestPacket` (`0x54`) & `ResourcePackChunkDataPacket` (`0x53`) Senders `{code}`

- **`ServerNetworkHandler::handle(ResourcePackChunkRequestPacket)`**: BDS RVA **`0x1204630..0x1204981`**.
  - Subclient guard (`0x1204660..0x12046b8`): disconnects with reason **`0x38` (56)** if subclient validation returns non-null.
  - Searches behavior (`[rax+0x130]`) then resource (`[rax+0x148]`) pack lists (stride `0x120`) for matching pack UUID/version (`0x15b6240`, `0x15b5c00`).
  - If no matching pack is found, disconnects with reason **`0x5a` (90)** (`0x12048f7`).
  - Obtains/creates the per-client uploader via **`0x1204ab0`** -> **`0x1247640`** (`0xe0`-byte allocation, vtable **`0xb90cb60`**).
  - Verifies uploader state pointers `[rsi+0x28]`, `[rsi+0x50]`, `[rsi+0x38]` are all non-null (`0x12047c1..0x12047dc`), reads **`chunkIndex = dword[packet + 0x50]`**, calls `[rsi + 0xd8]` vtable **`+0x50`** to fetch `FileChunkInfo`, and dispatches **`0x2273e10`** (`FileUploadManager::_uploadChunk(const FileChunkInfo &)`, `handheld/src/common/util/FileUploadManager.cpp`).
- **Uploader vtable `0xb90cb60` slots**:
  - `+0x00`: `0x1c37120` (destructor)
  - `+0x08`: **`0x1c2b3e0..0x1c2b8ee`** -> constructs `ResourcePackDataInfoPacketPayload` via **`0x272eff0`** (`r8d = chunkSize`, `r9d = chunkCount`), wraps into `ResourcePackDataInfoPacket` (`0x272a8b0`, vtable `0xb90d020`), and sends via `mPacketSender +0x28`. Also sets JSON metadata keys `"packType"` (`"behavior"` / `"resource"`) and `"isPremium"`.
  - `+0x20`: **`0x1c2be00..0x1c2c09f`** -> constructs `ResourcePackChunkDataPacketPayload` via **`0x2721310`**, wraps into `ResourcePackChunkDataPacket` (`0x271d840`, vtable `0xb90cf90`), and sends via `mPacketSender +0x28`.
  - `+0x28`: `0x2274e00` (completion callback setting status dword `3`).
- **`BRPAK/1` native recognition in BDS `{code}`**: **`0x1c23e40`** (`0x1c23ffb..0x1c2400f`) explicitly reads the first 7 bytes of a pack file and compares against **`"BRPAK/1"`** (`0xbe1eba2`), branching to the `brpak` upload path (`0x1c2439a`) before falling back to `.zip` handling (`0x1c24b5a`, `0x1c25e62`).
- **Chunk size constant & chunk-send rate limit (status)**:
  - `chunkSize` (`r8d`) and `chunkCount` (`r9d`) are passed dynamically into `0x1c2b3e0` from the `IFileChunkUploader` / `FileUploadManager` interface (`0x2273710`, `[rcx+0xc8]`), and `_uploadChunk` (`0x2273e10`) obtains chunk offsets from `[rsi+0xd8]` vtable `+0x50` and queues async work via `0x863890` / `0x125d350`.
  - Scanning `0x1200000..0x2800000` for `0x19000` (`102,400`), `0xfa00` (`64,000`), `0x3e800` (`256,000`), `0x40000` (`262,144`), and `0x7d000` (`512,000`) yielded **no confirmed hardcoded literal** belonging to `ResourcePackFileUploadManager` or `FileUploadManager` (hits at `0x1ca7f2b` and `0x122740e` were unrelated `mov dword 0x190` / `0x4` instructions followed by zero padding). Exact numeric default `mChunkSize` and any upload throttle cap remain **unlocated in this static pass** (requires tracing the virtual implementation stored in `[rcx+0xc8]`/`[rsi+0xd8]`). *(Follow-up: subsequently confirmed live as **`102,400 B` (`0x19000`)** in `trials/server-join-and-chunks/bds-1-26-71-wire-results.json` and `trials/server-join-and-chunks/bds-1-26-71-join-verify.json`.)*

---

## 2. Client Pack Access, `contents.json`, `brpak` (`content.zipe`), and `AES-256-CFB8`

### 2.1 `contents.json` Loader (`0x2d6e4d0..0x2d6f2bf`) — Lazy Metadata Indexing `{code}`

- `0x2d6e4d0` appears in three pack-access vtables: **`0x10391f18`**, **`0x10392bc8`**, and **`0x103ed718`** (`readFile` / virtual slot `+0x40` calls back into the strategy itself).
- On mount (`0x2d6e52a..0x2d6ed5f`):
  1. Checks `byte[[this + 0x30] + 8] == 1` (already initialized guard, `0x2d6e510..0x2d6e524`).
  2. Reads only **`"contents.json"`** (`0x10894d10`) via virtual `+0x40` (`0x2d6e5b3`).
  3. Parses JSON (`0x000d2d0`), iterates the **`"content"`** array (`0x2d6ea36`), reads each entry's **`"path"`** (`0x2d6ea7b`), and registers the entry via `[this + 0x30]` vtable `+0x08` (`0x2d6ed3a`).
  4. Checks **`"version" == 1`** (`0x2d6ebec..0x2d6ec0e`) and sets initialized state **`byte[[this + 0x30] + 8] = 1`** (`0x2d6ed5f`).
  5. Calls **`0x2d834b0(..., r8b = 1)`** (`0x2d6edcc`) to check for a `brpak` / `content.zipe` archive.
- **Eager vs lazy decryption conclusion `{code}`**: `0x2d6e4d0` performs **no AES decryption** and calls **no `EVP_Decrypt*`** helpers during mount. Only `"contents.json"` is read and indexed; individual asset decryption happens on demand during file reads (`{code}` for mount path).
- **Per-entry unencrypted (`key` omitted/empty) question**: In `0x2d6ea20..0x2d6ebb7`, only `"path"` is extracted in that specific loop (while `"content_key"` @ `0x108147e2` is referenced at `0x1ac74de` in `0x1ac5bd0`). Whether the per-file decryptor (`0x2d75930` / `0x1ac5bd0`) skips `AES-256-CFB8` when an individual entry omits `"key"` was **not proven in this static pass**; treat selective encryption as requiring runtime verification before relying on it in production.

### 2.2 `EVP_DecryptUpdate` (`0x63090`) & `EVP_DecryptFinal_ex` (`0x637d0`) Call Sites `{code}`

- Direct callers of `0x63090` (`EVP_DecryptUpdate`): `0x55560` (2 calls), `0x62e40`, `0x180440`, `0x49c030`, `0x1def6e0`, `0x1defb30`, and **`0x298d3d0`**.
- Caller **`0x298d3d0..0x298d5e1`** performs standard single-buffer streaming decryption: queries `EVP_CIPHER_iv_length` (`0x574a0` -> `0x5e7c0`), verifies input length `>= iv_len`, initializes the cipher context (`0x63ca0`), copies the IV, resizes the output buffer (`rbx + 0x28`), runs `EVP_DecryptUpdate` (`0x298d4de`) and `EVP_DecryptFinal_ex` (`0x298d50c`).
- Because `AES-256-CFB8` operates as a byte-feedback stream cipher (`1.26.71.1` string anchors `0x10b4fbbe` / `0x10b5031d`), decrypting large compressed ZIP entries compounds per-byte cipher work with `zlib 1.3.1` `inflate` (`0x10143621`) `{inference}`.

### 2.3 `brpak` (`content.zipe`) & ZIP Inflate Threading `{code}`

- **`content.zipe` / `brpak` loaders**:
  - `0x2d6dc10` builds `<pack_dir>/content.zipe` (`0x108eefa8`).
  - `0x2d834b0..0x2d85a36` scans pack hierarchy and rejects multiple `brpak` archives (`"Cannot determine which file to use: Multiple brpaks found in pack's folder hiera..."`).
  - `0x4ebf690` handles `"brpak archive is empty"` (`0x1080be83`).
  - Engine strings confirm both `"brpak entry"` (`0x1080f150`) and **`"brpak streamable entry"`** (`0x1080f19e`, `0x1080f1c3`), indicating direct/streamable archive entry lookup `{code}`.
- **ZIP inflate threading**: `inflate` error/log references cluster in `0x78f59d0..0x794dfe0` (`0x78f9c76`, `0x79078b2`, `0x7907acf`, `0x79227ad`, `0x793a2a4`, `0x7947fe9`, `0x79485f3`, `0x794f0e3`). Whether `ZipPackAccessStrategy` fans out individual file inflates across a `TaskGroup` or runs serially per requested asset was **not located in this static pass**.
- **Store-mode ZIP**: Using ZIP method `0` (`STORE`) skips `zlib 1.3.1` inflate work during local pack reads, trading larger on-disk/raw archive size for lower CPU cost (still compressible on HTTP CDN transit via `Content-Encoding: br`/`gzip` for non-chunk transfers) `{inference}`.

---

## 3. Client HTTP CDN Downloader & `0x153980CF8 +0x60` (`50 MiB` vs `100 MiB`)

### 3.1 HTTP Client Architecture Anchors `{code}`

- No `WinHttp` or `libcurl` C-API symbol strings were found in Client `.rdata`. Instead, Client `1.26.71.1` uses its internal `HttpClient` layer:
  - `HttpClient.cpp` (`0x10884455`), `HttpClientImpl` (`0x108b6f47`), `HttpClient::getTimeout` (`0x10821914`), `HttpClient::RequestProcessor::_encodeAndSendRequest` (`0x10bbee66`).
  - Concurrency/limit strings: `maxConcurrentRequests` (`0x10846c22`), `maxConcurrentConnections` (`0x10853d4e`), `concurrent_requests` (`0x10846b5c`), `"concurrent HTTP requests exceeded."` (`0x10b9e346`).
  - HTTP semantics strings: `"Retry-After"` (`0x108743a3`), `"Content-Encoding"` (`0x108d3744`).
- **CDN & pack download bindings**:
  - `"CDN URL"` (`0x10b4488f`) is referenced by packet schema serializer `0x6cc3c40` (`0x6cc4929`).
  - `"downloadPacks"` (`0x1085a222`) is referenced by `0x9a84a00` (Ore UI / scripting facet exposing `isInitialized`, `isReadyForDownload`, and `worldPacksData`).
- **Not located in this static pass**: Exact numeric defaults for `maxConcurrentRequests`, HTTP retry count/backoff timers, timeout seconds, and local CDN pack disk-cache eviction rules (only the `ResourcePackFileDownloader` RakNet/wire sliding window of **`100` (`0x64`)** concurrent chunk requests @ `0x1431a4be9` is numerically confirmed; see `server-join-and-chunks-client-1-26-71.md`).

### 3.2 Modal Threshold Service `0x153980CF8` (`50 MiB` vs `100 MiB`) `{code}`

- In `0x1468371A0` (`0x14683724b..0x1468373bc`), when `byte[rsi + 0xF1A] == 1`, the client locks `0x13980c80` (service locator mutex), loads the singleton pointer from BSS **`0x13980cf8`** (`VA 0x153980CF8`), calls **`vtable + 0x60`** with `dl = 1`, and selects the auto-accept download threshold:
  - `dil == 0` -> **`0x3200000` (`52,428,800` B = 50 MiB)**
  - `dil != 0` -> **`0x6400000` (`104,857,600` B = 100 MiB)**
- **Single writer in `.text`**: Only **`0xb3ea2c`** (inside **`0xb3db00..0xb3f314`**) writes `0x13980cf8`, simultaneously assigning the same object pointer to `[rdi + 0x358]` (`0xb3ea83`) and installing a sibling service wrapper vtable **`0x102a80b0`** (inner impl vtable **`0x102a8528`**) into `[rax + 0x378]` (`0xb3e8a9`).
  - `0x102a80b0 + 0x60` points to **`0xb65ff0`**, which checks `[rsi + 0xfc] != 0x7fffffff` (a `Bedrock::PubSub` / service handle wrapper); `0x102a8528 + 0x60` is a pure-virtual trap stub (`0x100f0700`).
  - **Exact concrete class identity** of the object assigned to `0x13980cf8` (passed into `0xb3db00` via `[rbp+0x128]`) has no RTTI or string name inside `0xb3db00` and remains **not resolved in this static pass**.

---

## 4. Client `ClientNetworkHandler` Vtable & All 6 Join-Burst Registry Packets

### 4.1 Real `ClientNetworkHandler` Vtable Base (`0x104840f0`) `{code}`

Earlier notes referenced `0x104846b0` (which is simply `0x104840f0 + 0x5c0`). The actual `ClientNetworkHandler` `NetEventCallback` vtable starts at **RVA `0x104840f0`** (referenced by constructor `0x3f05650` and destructor `0x3f3f940`). Confirmed slots:

| Offset | Slot | Handler RVA | Size | Packet / Identification `{code}` |
| --- | ---: | --- | ---: | --- |
| `+0x020` | 4 | `0x3f1cc00` | `0x85c` | `ClientCacheBlobStatusPacket` builder (`5 ms` interval @ `0x3f1d405`) |
| `+0x278` | 79 | `0x7a01760` | `0x39d` | Unverified (strings: `Start`/`Restart`/`Unknown`); baseline `disp` slot `79` |
| `+0x280` | 80 | `0x3f1b060` | `0x18a` | Matches `ItemRegistryPacket` dispatcher `0x2bbcbb0` (`call [rcx+0x280]`) |
| `+0x2f0` | 94 | **`0x7a19e80`** | `0x15ad` | **`BiomeDefinitionListPacket` (`0x7A`)** (`biomeData.*` strings) |
| `+0x320` | 100 | **`0x3f082f0`** | `0x1bcf` | **`NetworkSettingsPacket` (`0x8F`)** (matches `0x2bbca50`: `call [rcx+0x320]`) |
| `+0x5f0` | 190 | **`0x3f1e6d0`** | `0x60a` | **`ClientCacheMissResponsePacket` (`0x88`)** (`XXH64` validation) |
| `+0x608` | 193 | **`0x7a14030`** | `0xfc6` | **`SubChunkPacket` (`0xAE`)** (`"deserialize SubChunkPacket"`) |
| `+0x610` | 194 | **`0x3f1d4c0`** | `0xd13` | **`LevelChunkPacket` (`0x3A`)** (`"deserialize LevelChunkPacket"`) |
| `+0x638` | 199 | **`0x7a02f40`** | `0x4700` | **`CraftingDataPacket` (`0x34`)** (`RepairItemRecipe`, `Map*Recipe`) |
| `+0x7c0` | 248 | **`0x3f0a740`** | `0x4f11` | **`StartGamePacket` (`0x0B`)** (synchronous `O(P)` `XXH64` checksum) |
| `+0x7d8` | 251 | **`0x79f59c0`** | `0x9a2` | **`PlayStatusPacket` (`0x02`)** (jump table `0..9` @ `0x105defc4`) |
| `+0x7f8` | 255 | **`0x79f1ac0`** | `0x22fd` | **`ResourcePackStackPacket` (`0x07`)** (`disconnectionScreen.incompatiblePack`) |
| `+0x800` | 256 | **`0x79f15c0`** | `0x41c` | **`ResourcePacksInfoPacket` (`0x06`)** (`[rdi+0x33]` vibrant visuals flag, `[rdi+0x38]` template) |

*(Note: `ClientNetworkHandler` also has a secondary vtable around `0x105de8f8` sharing `SubChunkPacket` `0x7a14030` and `0x79f6d20`.)*

### 4.2 Detailed Findings for All 6 Join-Burst Registry Packets

| Packet (ID) | Handler RVA / Size | Sync vs Async `{code}` | Key Mechanics & Deferred/Minimal Payload Feasibility |
| --- | --- | --- | --- |
| **`ResourcePackStackPacket`** (`0x07`) | `0x79f1ac0` (`0x22fd` B, 37 unique calls) | **Sync** entry; triggers pack-manager apply (`0x79f4ad0`/`0x79f4cb0`/`0x2d8bf70`) | At `0x79f1b6d..0x79f1c06`, fetches current stack (`[rsi]+0x88`, `[rsi]+0x08`). When `byte[r12+0x68] == 1`, **compares current stack count (`stride 0x120`) against incoming stack count (`stride 0x50`)** (`0x79f1bc1..0x79f1c06`). On mismatch, copies pack entries (`stride 0x30` @ `0x79f1e27`) for reload. **Hub/game transfer optimization `{recommendation}`**: keep identical required pack UUID+version stack across `TransferPacket` targets to maximize stack-reuse / skip reload cost (exact byte-by-byte UUID equality short-circuit inside `0x79f1c0c..0x79f1df0` not fully traced). |
| **`CraftingDataPacket`** (`0x34`) | `0x7a02f40` (`0x4700` B = **18,176 B**, 193 calls) | **Sync** on packet thread (no `TaskGroup` call spotted inside handler) | Largest registry handler after `StartGamePacket`; parses all recipe classes (`RepairItemRecipe`, `MapExtendingRecipe`, `MapCloningRecipe`, `MapUpgradingRecipe`, plus ~40 recipe/ingredient helpers `0x31de8a0..0x3922f20`, `0x7a09790..0x7a0a3c0`). **Deferred/minimal `{recommendation}`/`{inference}`**: sending minimal/empty recipes at join cuts CPU/allocations drastically; full recipe refresh via a later `CraftingDataPacket(clearRecipes=false)` after spawn is commonly used on custom servers/proxies (requires runtime test on `1.26.71.1`). |
| **`AvailableActorIdentifiersPacket`** (`0x77`) | Cereal schema @ `0xa1ea9c0` (`0xa201fa2`); CNH slot not individually disambiguated | **Not proven** in this static pass | Candidate handlers reside among the string-less `ClientNetworkHandler` slots (`0x104840f0`, e.g., `0x7a1cb10`, `0x7a0b2c0`, `0x7a16c70`, `0x7a0dbb0`, `0x7a00800`). Schema uses `AvailableActorIdentifiersPacketAnon::IdentifierListAsCompoundTagConstraint` (`0x10953ebb`). Trimming unused custom entity identifiers reduces NBT size `{recommendation}`. |
| **`BiomeDefinitionListPacket`** (`0x7A`) | `0x7a19e80` (`0x15ad` B = **5,549 B**, 59 calls) | **Sync** on packet thread | Validates biome ID uniqueness, reserved ranges, mixed ID presence, and vanilla biome collisions; disconnects with `disconnectionScreen.biomeData.*` on malformed payloads. Logs `"Custom biome count exceeds limit of %d: %.*s will not generate correctly"` when over cap. **Minimal payload `{inference}`**: keep only biomes actually present in visible chunks; verify empty list behavior at runtime before shipping. |
| **`CreativeContentPacket`** (`0x91`) | Cereal schema @ `0xa1ea9c0` (`0xa207162`); CNH slot not individually disambiguated | **Not proven** in this static pass | Schema uses `CreativeContentPacketPayload` (`0x1092d983`) and feeds `Creative Inventory` (`0x9fc4020`). On survival/adventure/minigame servers where creative search is unused, trimming or sending minimal groups/entries cuts join payload and UI rebuild work `{recommendation}` (verify empty payload handling at runtime). |
| **`ItemRegistryPacket`** (`0xA2`) | Dispatch `0x2bbcbb0` -> `vtable + 0x280` (`0x3f1b060`, `0x18a` B on `0x104840f0`) | **Sync** guard check delegating to level registry | Note: `re_pklife_cli_dispatch.json` listed slot 79 (`+0x278` = `0x7a01760`); direct disassembly of `0x2bbcbb0` shows **`call [rcx + 0x280]`** (slot 80 = `0x3f1b060` when base is `0x104840f0`). Schema enforces `ServerItemComponentsConstraint` (`0x1095329d`). Remove unused custom items/components to shrink join burst `{recommendation}`. |

*(Single-packet size ceiling across all checked packet vtables remains `0xA00000` = **10 MiB**.)*

---

## 5. Transport, `SCTP Recovery Profile`, Chunks, Blob Cache, and Spawn Gate

### 5.1 `ClientNetworkHandler::handle(NetworkSettingsPacket)` (`0x3f082f0`) `{code}`

Verified match via `PacketHandlerDispatcher` `0x2bbca50` (`jmp [rax + 0x320]` -> `0x104840f0 + 0x320` = **`0x3f082f0`**, `sz=0x1bcf`):

1. **SCTP Recovery Profile (`0x3f0832b..0x3f08337`)**: reads `uint8 [packet + 0x3c]` and calls **`NetworkSystem::setSctpRecoveryProfile`** @ RVA **`0x0e36b80`**.
2. **Compression config (`0x3f08433..0x3f08461`)**: sets `enabled = (word[pkt+0x32] != 0xFFFF)` (`[r14+0x58]`), `threshold = word[pkt+0x30]` (`[r14+0x68]`), copies algorithm/flags (`[r14+0x6e..0x76]`), zeroes `[r14+0x78]`.
3. **Client throttle config (`0x3f08499..0x3f084cd`)**: when `byte[pkt+0x34] == 1`, invokes `[rsi+0x60]` vtable **`+0xb78`** with `(enabled=1, threshold=byte[pkt+0x35], scalar=float[pkt+0x38])`; otherwise passes `(0, 0, 0.0f)`.

### 5.2 Exact `SCTP Recovery Profile` Tables (`0x0e36b80` -> `.rdata`) `{code}`

BDS parses `transport-recovery-profile` @ `0x818f5e` -> `0x812bf0` (`"default" -> 0`, `"fast" -> 1`, `"balanced" -> 2`) and sends it via `NetworkSettingsPacket +0x3c` (`0x121d49e`, `cmp ebx, 0x8d3` protocol check @ `0x121d449`).

Client `0x0e36d51..0x0e36dff` loads a **64-byte struct (four `std::optional<uint64>` with engaged flag = `1`)** and passes it to `[rdi + 0xe8]` vtable `+0x98` (backed by **`dcsctp_transport.cc`** @ `0x109383c3`):

| Profile | Enum | `.rdata` RVA | Field 0 (`+0x00`) | Field 1 (`+0x10`) | Field 2 (`+0x20`) | Field 3 (`+0x30`) |
| --- | ---: | --- | ---: | ---: | ---: | ---: |
| **`default`** | `0` | `0x103e4500` | **`400`** | **`220`** | **`200`** | **`3000`** |
| **`balanced`** | `2` | `0x103e4540` | **`200`** | **`220`** | **`100`** | **`3000`** |
| **`fast`** | `1` | `0x103e4580` | **`60`** | **`5`** | **`50`** | **`1000`** |

- **`{inference}`**: These four millisecond values correspond closely to `dcsctp::DcSctpOptions` retransmission/delayed-ACK timing parameters (initial RTO `400 -> 200 -> 60 ms`, field 1 `220 -> 220 -> 5 ms`, min RTO/delayed ACK `200 -> 100 -> 50 ms`, max RTO `3000 -> 3000 -> 1000 ms`). Under packet loss or high-jitter mobile links during join bursts, **`transport-recovery-profile=fast`** dramatically shortens stall recovery (`6.7×` lower Field 0, `44×` lower Field 1, `3×` lower Field 3) at the cost of higher spurious-retransmit risk on ultra-high-RTT links. Exact field-to-`DcSctpOptions` member names were **not resolved** inside `[rdi+0xe8]+0x98`.

### 5.3 BDS `client-throttle-*` & `max-threads` Runtime Status `{code}`

- `PropertiesSettings +0x1f5` (`client-throttle-threshold`): referenced at `0x818827` (parser) and `0x806c52` (telemetry/diff logger `"clientThrottleThreshold"`).
- `PropertiesSettings +0x1fe` (`transport-recovery-profile`): parsed at `0x818f85` and forwarded into server network settings `+0x23a` (read at `0x121d49e` in `NetworkSettingsPacket` sender `0x121d400`).
- `PropertiesSettings +0x1f5`/`+0x1f8` runtime throttling formula and `PropertiesSettings +0xc0` (`max-threads`) worker-pool sizing formula beyond the per-tick chunk budget (`workerThreadCount < 4 ? 20 : 40`, `bds-1-26-71-chunks-and-limits.md`) remain **not located in this static pass**.

### 5.4 `SubChunkPacket`, `ClientCacheBlobStatusPacket` (`5 ms` Interval), and `ClientBlobCache` `{code}`

- **`ClientNetworkHandler::handle(SubChunkPacket)`**: `0x7a14030..0x7a14ff6` (`0x104840f0 + 0x608`, slot `193`, 19 direct calls, string `"deserialize SubChunkPacket"`).
- **`ClientCacheBlobStatusPacket` builder (`0x3f1cc00..0x3f1d45c`)**:
  - Verified exact send-throttle interval at **`0x3f1d405..0x3f1d40c`**:
    ```asm
    03f1d405  add      rdi, 0x4c4b40          ; 5,000,000 ns = 5 ms
    03f1d40c  mov      qword ptr [rsi + 0x3f8], rdi
    ```
  - Initialized to `0` in `ClientNetworkHandler` ctor (`0x3f0583c`), so the first burst fires immediately.
  - Prunes tracked pending hashes older than `0x45d964b800` ns (**300 s**), caps each packet at `missing + found <= 4095`, and validates misses with **`XXH64(data, len, seed=0)`** (`0x3f1e6d0` -> `0x0bbc9d0`).
- **Not located in this static pass**: Client `SubChunkRequestPacket` client-side batch/window cap, relative-offset encoder, `ClientBlobCache` disk storage cap/eviction policy, and proof of coordinate-free cross-session blob lookup.

### 5.5 Spawn-Gate ECS Components — **Resolved** `{code}`

The baseline (`server-join-and-chunks-client-1-26-71.md`) found two unnamed EnTT component hashes guarding `SetLocalPlayerAsInitializedPacket` (`0x71`) inside `0x1435CE990`. Both component names are now statically verified:

| Hash | Verified ECS Component Name | Type-info String Anchor | Transition Site `{code}` |
| --- | --- | --- | --- |
| **`0x48F5D1E7`** | **`LoadingStateComponent`** | `0x35f5800` (`"LoadingStateComponent]"`) | **`0x35dbcc0`** sets `byte[LocalPlayer + 0x749] = 1` and writes **`LoadingStateComponent = 0x10`** (`0x35dbda7`). |
| **`0x9557C713`** | **`DimensionStateComponent`** | `0x33c8bd0` (`"DimensionStateComponent]"`) | **`0x35d39b0`** updates dimension state and adds **`0x6fc23ac00` ns = 30 s** timeout deadline. |

- **Gate predicate (`0x35cea39..0x35cec9d`)**: emits `SetLocalPlayerAsInitializedPacket` (`0x71`) once when:
  1. `LoadingStateComponent == 0x10` (`0x35ceb33`),
  2. `DimensionStateComponent == 0` (`0x35cebc6`),
  3. Sent-once guard `byte[rsi + 0xF83] == 0` (`0x35cebf6`),
  4. Virtual readiness check `[rsi + 0xDB0] vtable +0x428 != 0` (`0x35cec0d`).
- **Early spawn-gate strategy `{recommendation}`/`{inference}`**: Because the gate depends on `LoadingStateComponent` reaching `0x10` (ready) and `DimensionStateComponent == 0` rather than a large fixed radius, a custom server or proxy can send a small initial **`ChunkRadiusUpdatedPacket` (`0x46`)** (e.g., `2`–`4` chunks) alongside the minimum spawn-area chunks to satisfy client readiness and clear the loading screen early, then expand `ChunkRadiusUpdatedPacket` progressively after `SetLocalPlayerAsInitializedPacket` / `PlayerSpawn`. *(Exact minimum chunk count triggering `0x35dbcc0` should be validated at runtime.)*

---

## 6. Comprehensive Join-Speed Optimization Matrix

Every row pairs a verified **`1.26.71.1` `{code}`** mechanism with a concrete **`{recommendation}`** (or **`{inference}`** where runtime benchmarking is required).

### (a) Vanilla BDS `server.properties` & `cdn_config.json`

| Lever | Verified Fact (`{code}`) | Action (`{recommendation}`) |
| --- | --- | --- |
| `compression-algorithm=snappy` | BDS hardcodes `zlib level=7` (`0x13434d2`) with no level knob; `snappy` selects `snappy::Compress` (`0x002aaf0`). | Switch to `snappy` on CPU-bound servers or heavy join bursts (`StartGame`, `CraftingData`, `ItemRegistry`, `BiomeDefinitionList`, `CreativeContent`) `{inference}`. |
| `transport-recovery-profile=fast` | Client applies `dcsctp` table `(60, 5, 50, 1000)` vs default `(400, 220, 200, 3000)` (`0x0e36d51..0x0e36dff`). | Use `fast` (or `balanced`: `(200, 220, 100, 3000)`) for snappier recovery over lossy mobile/Wi-Fi links `{inference}`. |
| `cdn_config.json` synced to pack IDs | BDS loads SSO-inlined `cdn_config.json` (`0x7e13d5`); any mismatch reverts to legacy chunk transfers (`0x121da80`). Console `playstation_4_pro`/`playstation_5_emu` bypass CDN (`0x1217ae6`). | Keep `packIdVersions` strictly matched so clients fetch packs over HTTPS instead of BDS `FileUploadManager` chunks. Keep fallback `< 50 MiB` to avoid the confirmation modal (`0x1468373a8`). |
| `block-network-ids-are-hashes=true` | Default `1` (`0x7ec572`, `+0x5e9`). | Keep `true` for stable cross-reorder block IDs against `BlockTypeRegistry` `XXH64` checksum checks (`0x3f0e913`). |
| `max-threads >= 4` | Per-tick chunk send budget jumps from `20` (`<4`) to `40` (`>=4`) (`0xd47828..0xd47842`). | Never starve `max-threads` below `4` on multi-player lobbies. |
| `client-side-chunk-generation-enabled=true` | Shipped default `true` in BDS `server.properties`. | Keep `true` when terrain matches vanilla generator to offload chunk gen/bandwidth to client. |

### (b) Add-on / Resource Pack Packaging

| Lever | Verified Fact (`{code}`) | Action (`{recommendation}`) |
| --- | --- | --- |
| **`BRPAK/1` (`content.zipe`)** | BDS checks `"BRPAK/1"` magic (`0x1c23ffb`); Client has `"brpak streamable entry"` (`0x1080f19e`). | Evaluate `brpak` packaging for large packs to leverage direct streamable entry access `{inference}`. |
| **Store-mode ZIP for encrypted packs** | `EVP_DecryptUpdate` (`0x63090`) uses streaming `AES-256-CFB8`; `zlib 1.3.1` inflates compressed entries. | Benchmark ZIP `STORE` (no deflate) for encrypted packs to remove double CPU overhead (decrypt + inflate) when CDN HTTP compression is already active `{inference}`. |
| **Lazy `contents.json` + pack consolidation** | `contents.json` (`0x2d6e4d0`) indexes paths lazily without decrypting assets on mount. | Consolidate dozens of tiny packs into fewer packs to cut manifest/index/stack traversal overhead. |
| **Selective encryption (needs runtime check)** | Unencrypted-entry exemption inside `AES-256-CFB8` reader was **not proven** statically. | If supported at runtime, test leaving large non-sensitive PNG/OGG assets unencrypted to avoid byte-at-a-time CFB8 decryption `{inference}`. |
| **UUID + version cache pinning** | Returning clients cache packs by UUID+version; mismatch forces re-download/reload. | Only bump `version` when shipped bytes actually change; avoid build-timestamp churn. |
| **Shared hub/game `ResourcePackStack`** | `0x79f1ac0` checks current stack vs incoming stack count before copying/reloading. | Share the exact same required pack UUID+version stack across `TransferPacket` hub/game nodes to minimize reloads. |
| **Permutation collapse & atlas hygiene** | `StartGamePacket` (`0x3f0a740`) runs synchronous `O(P)` `XXH64` over every block permutation (`0x4d524d0`); `TextureAtlas` (`0x3304460`) parses `padding` + `num_mip_levels` per entry. | Collapse states into `bone_visibility`/entity visuals; deduplicate textures; minify JSONs (cross-ref `client-1-26-71-join-loading-bottlenecks.md`). |

### (c) HTTP CDN Edge Configuration

| Lever | Verified Fact (`{code}`) | Action (`{recommendation}`) |
| --- | --- | --- |
| HTTP/2 / HTTP/3 multiplexing & keep-alive | Client uses internal `HttpClient` with `maxConcurrentRequests` / `maxConcurrentConnections` (`0x10846c22`, `0x10853d4e`). | Serve CDN packs over HTTP/2+ with TLS 1.3, long `Cache-Control: immutable` on versioned URLs, and generous edge concurrency limits to avoid `"concurrent HTTP requests exceeded."`. |
| Content-encoding & range support | Client references `Content-Encoding` (`0x108d3744`) and `Retry-After` (`0x108743a3`). | Enable `gzip`/`br` only where appropriate (avoid double-compressing already deflated ZIPs); avoid aggressive rate-limiting that triggers `429 Retry-After` delays. |
| Origin proximity & CORS/redirect hygiene | Any CDN failure/mismatch reverts client to legacy BDS chunk transfers (`0x121da80`). | Eliminate redirect chains on CDN pack URLs and pre-warm edge PoPs before releases. |

### (d) Custom Server / Proxy (Dragonfly, WaterdogPE, gophertunnel-based)

| Lever | Verified Fact (`{code}`) | Action (`{recommendation}`) |
| --- | --- | --- |
| **Compression algorithm & level** | Client supports `ZLib (0)`, `Snappy (1)`, and `None / 0xFF` (`0x14a226a40`, `0x3f08433`). | Use **`zlib level 1`**, **`snappy`**, or **`0xFF` (no compression)** for small/pre-compressed payloads instead of BDS's hardcoded `zlib level 7` (`0x13434d2`). |
| **Pre-serialized static join-burst packets** | Join-burst packets (`CraftingData`, `ItemRegistry`, `BiomeDefinitionList`, `AvailableActorIdentifiers`, `CreativeContent`) are static across joins and capped at `10 MiB` (`0xA00000`). | Pre-serialize and pre-compress these packets once at server boot and blast raw framed bytes to each joining client. |
| **Minimal initial registries + post-spawn refresh** | `CraftingDataPacket` (`0x7a02f40`, `18 KiB` fn) and `BiomeDefinitionListPacket` (`0x7a19e80`, `5.5 KiB` fn) run synchronously on the packet thread. | Send minimal/empty recipes or unused creative entries during join, then stream updates after `PlayerSpawn` (validate runtime acceptance per packet). |
| **Early tiny `ChunkRadiusUpdated` + progressive expansion** | Spawn gate (`0x35ce990`) checks `LoadingStateComponent == 0x10` & `DimensionStateComponent == 0`, not a large radius. | Send initial radius `2`–`4` to open the spawn gate quickly, then raise `ChunkRadiusUpdatedPacket` progressively post-spawn `{inference}`. |
| **Deterministic shared `ClientBlobCache` subchunks** | Both BDS and Client hash blobs with **`XXH64(data, len, seed=0)`**; Client polls every **`5 ms`** (`0x3f1d405`) up to `4,095` hashes. | Serve identical canonical subchunk payloads (hub lobbies, arenas, void spawn platforms) so repeat visitors hit cached blobs with zero re-compression. |
| **`transport-recovery-profile=fast`** | Client applies `dcsctp` `(60, 5, 50, 1000)` profile from `NetworkSettingsPacket +0x3c` (`0x0e36b80`). | Emit `SCTP Recovery Profile = 1` (`fast`) on proxy `NetworkSettingsPacket` for WebRTC/NetherNet clients `{inference}`. |
| **High-bandwidth direct pack chunking** | Client requests up to **`100` (`0x64`)** `ResourcePackChunkRequestPacket` chunks in flight (`0x1431a4be9`) and stores `mChunkSize` dynamically (`+0xC0`). | Custom servers without HTTPS CDN can serve larger chunk sizes (within MTU/frame comfort and the `10 MiB` packet limit) and handle all `100` concurrent requests asynchronously `{inference}`. |

---

## 7. Repeatable Locators Summary

| Target | Binary | Exact Locator |
| --- | --- | --- |
| `ResourcePackClientResponsePacket` handler (`0..3` switch) | BDS | Dispatcher `0x12f62e0` (`0xb8a4760`) -> `0x1ee5250` (JT `0xb918480`) |
| `Cancel` / `SendPacks` / `HaveAllPacks` / `Completed` | BDS | `0x121fa80` (`0x36`), `0x121f540` -> `0x121f780`, `0x121f010`, `0x121fb80`+`0x1225c00` |
| `handle(ResourcePackChunkRequestPacket)` | BDS | `0x1204630` (disconnect `0x38` / `0x5a`) -> `0x2273e10` (`FileUploadManager::_uploadChunk`) |
| `ResourcePackDataInfo` / `ChunkData` senders | BDS | Uploader vtable `0xb90cb60`: `+0x08 = 0x1c2b3e0`, `+0x20 = 0x1c2be00` (`BRPAK/1` @ `0x1c23ffb`) |
| `NetworkSettingsPacket` sender (`+0x22c..+0x23a`) | BDS | `0x121d400` (`cmp ebx, 0x8d3` @ `0x121d449`); parser `0x818f5e` -> `0x812bf0` |
| `contents.json` loader (lazy) | Client | `0x2d6e4d0..0x2d6f2bf` (vtables `0x10391f18`, `0x10392bc8`, `0x103ed718`) |
| `content.zipe` / `brpak` loader | Client | `0x2d6dc10`, `0x2d834b0..0x2d85a36`, `0x4ebf690` |
| `EVP_DecryptUpdate` / `EVP_DecryptFinal_ex` caller | Client | `0x63090`, `0x637d0` <- `0x298d3d0` |
| `0x153980CF8` single writer | Client | `0xb3ea2c` inside `0xb3db00` (sibling wrapper `0x102a80b0` -> `+0x60 = 0xb65ff0`) |
| `ClientNetworkHandler` vtable base | Client | `0x104840f0` (ctor `0x3f05650`, dtor `0x3f3f940`) |
| `ResourcePackStack` / `CraftingData` / `BiomeDefList` | Client | `0x79f1ac0` (`+0x7f8`), `0x7a02f40` (`+0x638`), `0x7a19e80` (`+0x2f0`) |
| `NetworkSettingsPacket` handler & `SCTP` tables | Client | `0x3f082f0` (`+0x320`) -> `0x0e36b80` (`.rdata` `0x103e4500`, `0x103e4540`, `0x103e4580`) |
| `ClientCacheBlobStatusPacket` `5 ms` interval | Client | `0x3f1d405` (`add rdi, 0x4c4b40`) inside `0x3f1cc00` |
| Spawn-gate ECS components | Client | `0x48F5D1E7` = `LoadingStateComponent` (`0x35f5800`, `0x35dbcc0`); `0x9557C713` = `DimensionStateComponent` (`0x33c8bd0`, `0x35d39b0`) |

---

## 8. Follow-Up Findings (Wave 1 Deep Closure)

### 8.1 BDS `client-throttle-*` Copy Bug (`+0x1f4` vs `+0x1f5`) `{code}`

Traced directly from `PropertiesSettings` ctor (`0x7ec1ff`) through `PropertiesSettingsLoader` (`0x816fb0`) into the server network-settings staging struct (`0x7ed280` @ `0x7f4f2a..0x7f4f6c`, passed via `[rdi+0xd0]` at `0x7f5b37`):

- **`0x7ec1ff`** (`PropertiesSettings` ctor): `mov word ptr [rdi + 0x1f4], 0` zeroes both `+0x1f4` and `+0x1f5`.
- **`0x818825`** (`"client-throttle-threshold"`): writes `al` to **`[rsi + 0x1f5]`**.
- **`0x818853`** (`"client-throttle-scalar"`): writes `xmm0` to **`[rsi + 0x1f8]`** (sets `1.0f` if `< 0.0f` @ `0x81889d`).
- **`0x816fb0` has zero writes to `+0x1f4`** (remains `0` from ctor).
- **`0x7f4f41..0x7f4f6c`** copies settings into `[rbp + 0x14bc]` (`+0x00..+0x0f`):

```asm
007f4f41  movss    xmm0, dword ptr [r9 + 0x1f8]   ; client-throttle-scalar
007f4f4a  movzx    edx, byte ptr [r9 + 0x1f4]     ; ALWAYS 0 (never written in 0x816fb0!)
007f4f52  mov      r8d, dword ptr [r9 + 0x1f0]    ; compression threshold (u16) + alg (u16)
007f4f59  mov      dword ptr [rbp + 0x14bc], r8d
007f4f60  mov      byte ptr [rbp + 0x14c0], dl    ; clientThrottleEnabled   = 0
007f4f66  mov      byte ptr [rbp + 0x14c1], dl    ; clientThrottleThreshold = 0 (ignores +0x1f5!)
007f4f6c  movss    dword ptr [rbp + 0x14c4], xmm0 ; clientThrottleScalar
```

- **Operational consequence `{code}`/`{inference}`**: In vanilla BDS `1.26.71.1`, `client-throttle-threshold` (`+0x1f5`) is only read by the telemetry/diff logger (`0x806c6d`, `"clientThrottleThreshold"`). The network-settings staging struct copies `+0x1f4` (`0`) into **both** `enabled` and `threshold`. On the client side (`0x3f0849d`), `ClientNetworkHandler::handle(NetworkSettingsPacket)` checks `cmp byte ptr [rdi + 0x34], 1` before forwarding threshold/scalar to `[rsi+0x60]` vtable `+0xb78` — otherwise it passes `(0, 0, 0.0f)`. Therefore, setting `client-throttle-threshold`/`client-throttle-scalar` in vanilla BDS `server.properties` has **no wire effect**; only a custom server/proxy sending `Client Throttle Enabled = 1` in `NetworkSettingsPacket` activates client throttling.

### 8.2 Empty/Minimal Payload & Reload-Skip Verification (`Client`) `{code}`

- **`ResourcePackStackPacket` (`0x79f1ac0`) exact reload-skip condition**:
  - Reads `mMustAccept` (`byte[r12 + 0x68]`), stores `!mMustAccept` at `[r14 + 0x18a]`. Only if that boolean changes does it mark dirty (`[r14 + 0x189] |= (stack.begin != stack.end)`, `0x79f1c43..0x79f1c77`).
  - When `mMustAccept == 1` (`0x79f1bb9..0x79f1c06`): compares `currentStack.size()` (`stride 0x120`) vs `incomingStack.size()` (`stride 0x50`). On mismatch, jumps to `0x79f1df5` to copy incoming entries (`stride 0x30`); on match, proceeds directly to `0x79f1c0c`.
  - When `mMustAccept == 0` (`0x79f1c7f..0x79f1cd5`): walks existing stack entries (`stride 0x120`) comparing `byte[entry + 0x11c]` against `byte[info + 0x38]`, setting dirty flag `al = 1` only if any entry differs.
- **`CraftingDataPacket` (`0x7a02f40`) `clearRecipes` flag**:
  - At `0x7a03017..0x7a03027`: tests `byte[pkt + 0x138] == 1`; only calls `0x87f2ca0` (clear existing recipe registry) when `clearRecipes == 1`. Setting `clearRecipes = 0` allows incremental post-spawn recipe pushes without clearing existing recipes (`{code}` for branch; runtime acceptance of empty initial packet still recommended to smoke-test).
- **`BiomeDefinitionListPacket` (`0x7a19e80`) empty-list & ID cap**:
  - At `0x7a1a060..0x7a1a067`: exits the validation/registration loop immediately (`je 0x147a1a341`) when the biome list is empty (`begin == head`) — no malformed-data disconnect in the loop itself.
  - Enforces reserved custom-biome ID threshold **`0x752f` (`29,999`)** (`cmp ecx, 0x752f; ja 0x147a1a2f0`, `0x7a1a0b5..0x7a1a0bb`).

### 8.3 BDS `max-threads` & `IFileChunkUploader` Status (Follow-Up)

- **`max-threads` (`+0xc0`)**: Parser store verified at `0x818bdc` (`strtol`, radix `0`, ctor default `8`). No additional direct consumer inside `0x7dced0..0x81b4f4` was isolated as the `WorkerPool` sizing formula (other `+0xc0` hits in `0x7dced0`/`0x7e5890`/`0x7f5b25` belong to `std::string::size` or unrelated structs).
- **`IFileChunkUploader` `mChunkSize` default**: Direct callers of `FileUploadManager::_uploadChunk` (`0x2273e10`) are `0x120480b` (`handle(ResourcePackChunkRequestPacket)`) and `0x2284a63` (`0x22849d0`); no hardcoded `102,400`/`65,536`/`262,144` chunk-size literal was found in `0x2270000..0x2279000` (hits at `0x2273e4f` were unrelated `mov dword [rcx+0xc0], 2`). Remains supplied virtually via `[rcx+0xc8]`/`[rsi+0xd8]`. *(Follow-up: subsequently confirmed live as **`102,400 B` (`0x19000`)** in `trials/server-join-and-chunks/bds-1-26-71-wire-results.json` and `trials/server-join-and-chunks/bds-1-26-71-join-verify.json`.)*
