# Windows BDS 1.26.71.1 chunks, packet serialization, blob cache, and packet limits

Static read-only PE64 verification on Windows Dedicated Server `1.26.71.1` (`bedrock_server.exe` was never executed; the installed client binary was never touched).

- Binary: `bedrock_server.exe` (`244,324,208` bytes)
- SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- PE headers: PE32+ (`0x020b`), `Machine=0x8664`, `TimeDateStamp=0x6b1c5807`, `SizeOfImage=0x0eb88000`, `ImageBase=0x140000000`, 8 sections (`.text` RVA `0x1000` size `0x0b6bf800`, `.rdata` RVA `0x0b6c1000` size `0x02877200`).
- Cross-check baselines:
  - `1.26.70.3`: SHA-256 `D3A63550E2A8C414941CFED0DB71460ECF02B5ABB62CE63D65EB9A44B6F684DD`
  - `1.26.52.3`: SHA-256 `19C88569AF2E4B7D984E999055A31CBCB0799DACF8BBBF7371EDA42F5772A443`
- Delta summary vs `1.26.70.3` / `1.26.52.3`: typical `.text`/`.rdata` RVA shift of roughly `+0x24f00..+0x25c00` vs `1.26.70.3` (e.g. `ActiveTransfersManager::onBlobStatus` `0x1851b10 -> 0x1876b00`, `+0x24ff0`). **No functional or constant deltas** were observed on any verified item below.

Paired: `docs/server/protocol-basics.mdx`, `docs/server/fake-blocks-and-chunks.mdx`, `docs/server/performance.mdx`, `docs/server/server-software.mdx`.

---

## Verification Status Summary

| # | Area | Status in `1.26.71.1` |
|---|---|---|
| 1 | `10 MiB (0xa00000)` max size & `CerealOnly (5)` vs Dual mode across 18 chunk packets | **Verified** (18/18) |
| 2 | `LevelChunkPacket::isValid()`, `SubChunkPacket::isValid()`, `ClientCacheBlobStatusPacket::isValid()` | **Verified** (3/3) |
| 3 | `view-distance`, `tick-distance`, `ServerPlayer::setChunkRadius`, `NetworkChunkPublisher` `+46` / `mForceUpdate` / warning | **Verified** (`LevelSettings::serverChunkTickRange` ctor default `4` & one-shot `savedChunks` `.clear()` callsite noted as **not re-verified**) |
| 4 | Palette bitwidth jump tables `{0,1,2,3,4,5,6,8,16}` in `SubChunk::deserialize` & `LevelChunk::deserialize3DBiomes` | **Verified** (with `0x7f` sentinel & `0xfe`/`0xff` note) |
| 5 | Per-tick chunk send budget (threads `<4 -> 20`, `>=4 -> 40`, tier `(40,20,8)`, fallback `20`, `max(1, total/players)`) & `SubChunkPacketData` stride `0x248` | **Verified** (`_sendQueuedChunk` `mLoadState==0x0b`, `SubChunk` stride `0x68`, `UpdateSubChunkNetworkBlockInfo` stride `0x28` **not re-verified**) |
| 6 | `ClientBlobCache`: `XXH64(data, len, 0)`, `ActiveTransfersManager::onBlobStatus` `(200,100,40)` fallback `20`, `startTransfer` backpressure | **Verified** (`TransferBuilder` `0xf8` B & cleanup node `0xc8` B **not re-verified**) |
| 7 | `packetlimitconfig.json` loader, `reloadpacketlimitconfig`, `BucketPacketLimitAlgorithm` clamps, `"Client Request SubChunk Limit"` Cereal field, shipped defaults | **Verified** |

---

## 1. Chunk Packet VTables, `10 MiB` Cap, and Serialization Modes (Verified)

All 18 chunk-related packets share `slot[3]` = RVA `0x00c3a7a0` (VA `0x140c3a7a0`, file offset `0xc39ba0`, bytes `b8 00 00 a0 00 c3 cc cc` -> `mov eax, 0xa00000; ret`, **10 MiB**).

- **CerealOnly (5)**: `write()` checks `cmp r15d, 5; jne ...` with no Dual `cmp eax, 2; jb` branch — packets **58, 174, 175**.
- **Dual (3/4/5 Cereal, else BinaryStream)**: `write()` branches with `cmp eax, 2; jb ...; cmp r14d/r15d, 5; jne ...` — the other **15** packets.

| Packet | ID | vtable RVA | `write()` RVA | `_read()` RVA | `isValid()` RVA | Mode |
|---|---:|---|---|---|---|---|
| `UpdateBlockPacket` | 21 | `0x0b904e10` | `0x1a15590` | `0x1a156c0` | `0xbb1b0` | Dual |
| `LevelEventPacket` | 25 | `0x0b987530` | `0x32e2ad0` | `0x32e2bf0` | `0xbb1b0` | Dual |
| `BlockActorDataPacket` | 56 | `0x0b96fe10` | `0x2d75510` | `0x2d755f0` | `0xbb1b0` | Dual |
| `LevelChunkPacket` | 58 | `0x0b9874a0` | `0x32db4c0` | `0x32db880` | `0x32dc0b0` | **CerealOnly (5)** |
| `ChangeDimensionPacket` | 61 | `0x0ba45ac0` | `0x618b3b0` | `0x618b530` | `0xbb1b0` | Dual |
| `RequestChunkRadiusPacket` | 69 | `0x0b9428a0` | `0x2714bd0` | `0x2714c90` | `0xbb1b0` | Dual |
| `ChunkRadiusUpdatedPacket` | 70 | `0x0ba45be0` | `0x619b1b0` | `0x619b250` | `0xbb1b0` | Dual |
| `UpdateBlockSyncedPacket` | 110 | `0x0b904ea0` | `0x1a19000` | `0x1a19170` | `0xbb1b0` | Dual |
| `NetworkChunkPublisherUpdatePacket` | 121 | `0x0b88ee20` | `0x427d890` | `0x427daf0` | `0xbb1b0` | Dual |
| `BiomeDefinitionListPacket` | 122 | `0x0b8a1060` | `0x2d48120` | `0x2d48360` | `0xbb1b0` | Dual |
| `LevelEventGenericPacket` | 124 | `0x0b891390` | `0x32dfd80` | `0x32dfe40` | `0xbb1b0` | Dual |
| `ClientCacheStatusPacket` | 129 | `0x0ba45d00` | `0x61a5330` | `0x61a53d0` | `0xbb1b0` | Dual |
| `ClientCacheBlobStatusPacket` | 135 | `0x0ba45c70` | `0x619d550` | `0x619d6c0` | `0x619def0` | Dual |
| `ClientCacheMissResponsePacket` | 136 | `0x0b8a12a0` | `0x61a1020` | `0x61a1220` | `0xbb1b0` | Dual |
| `UpdateSubChunkBlocksPacket` | 172 | `0x0b909a80` | `0x1a2f1c0` | `0x1a2f570` | `0xbb1b0` | Dual |
| `SubChunkPacket` | 174 | `0x0b8a0d00` | `0x19cf5a0` | `0x19cf960` | `0x19d0190` | **CerealOnly (5)** |
| `SubChunkRequestPacket` | 175 | `0x0b904a20` | `0x19d79e0` | `0x19d7da0` | `0xbb1b0` | **CerealOnly (5)** |
| `TickingAreasLoadStatusPacket` | 179 | `0x0b904bd0` | `0x19f8b00` | `0x19f8ba0` | `0xbb1b0` | Dual |

Locator: exact `.rdata` packet name C-strings (e.g. `"LevelChunkPacket"` @ `0xbbb6700`, `"SubChunkPacket"` @ `0xbbb6711`, `"SubChunkRequestPacket"` @ `0xbbb5a9a`) -> leaf `getName()` function -> `.rdata` qword pointer at vtable `slot[2]`.

---

## 2. `isValid()` Implementations (Verified)

- **`LevelChunkPacket::isValid()`** — RVA `0x32dc0b0` (VA `0x1432dc0b0`, file offset `0x32db4b0`, leaf, locator `83 79 38 03 74 0d 8b 41 3c 85 c0 0f 95 c2 84 51`):
  - Rejects `dimension == 3` (`[rcx+0x38]`).
  - If request mode flag (`[rcx+0x44]`) is set and `subChunksCount` (`[rcx+0x3c]`) != 0, returns `false`.
  - If `cacheEnabled` (`[rcx+0x48]`) != 0, requires `blobIds.size() >= subChunksCount + 1` (`([rcx+0x58] - [rcx+0x50]) >> 3 >= eax + 1`).
  - Otherwise requires `blobIds.empty()`.
- **`SubChunkPacket::isValid()`** — RVA `0x19d0190` (VA `0x1419d0190`, vtable `slot[11]` of `0x0b8a0d00`):
  - Iterates entries at stride `0x248` (584 bytes, `lea rax, [rsi + 0x248]` @ `0x19d01e0`).
  - Main heightmap type (`[rsi-0x103]`) restricted to `0..3` (`> 4` or `== 4` rejected).
  - Render heightmap type (`[rsi-0x1]`) restricted to `0..4` (`> 4` rejected).
  - `SuccessAllAir (6)` requires empty payload (`[rsi-0x10b] == 0`) and no blob id (`[rsi+0x10d] == 0`).
  - `Success (1)` with empty payload requires `hasBlobId == 1` (`[rsi+0x10d]`) and `cacheEnabled != 0` (`bl` loaded from `[rcx+0x30]`).
- **`ClientCacheBlobStatusPacket::isValid()`** — RVA `0x619def0` (VA `0x14619def0`, file offset `0x619d2f0`, leaf, locator `48 8b 41 38 48 2b 41 30 48 c1 f8 03 48 3d ff 0f`):
  - `missing = ([rcx+0x38] - [rcx+0x30]) >> 3 <= 0xfff` (`4095`).
  - `found = ([rcx+0x50] - [rcx+0x48]) >> 3 <= 0xfff` (`4095`).
  - **`missing + found < 0x1000` (`4096`)** (`cmp rdx, 0x1000; setb al`).

---

## 3. Radius, Distance Clamping, and `NetworkChunkPublisher` (Verified / Partial)

- **`view-distance` parser** (Verified) — string `"view-distance"` @ `0xbc34ac0`, xref `0x8187cf` in `0x816fb0`. Clamp at RVA `0x8187ef` (VA `0x1408187ef`, file offset `0x817bef`, bytes `83 f8 06 b9 05 00 00 00 0f 42 c1 89 86 f8 00 00`): lower bound **`5`**, stored to `[rsi+0xf8]`. No upper bound in the parser.
- **`tick-distance` parser** (Verified) — string `"tick-distance"` @ `0xbc34ace`, xref `0x818c17` in `0x816fb0`. Clamp at RVA `0x818c3a` (VA `0x140818c3a`, file offset `0x81803a`, bytes `83 f8 05 b9 04 00 00 00 0f 4c c1 83 f8 0c b9 0c 00 00 00 0f 4d c1 89 86`): clamped to **`[4, 12]`**, stored to `[rsi+0xc4]`.
- **`ServerPlayer::setChunkRadius`** (Verified) — RVA `0x18656f0` (VA `0x1418656f0`, file offset `0x1864af0`, bytes `56 57 53 48 83 ec 60 48 89 ce 89 91 34 0e 00 00`):
  - Stores raw request to `[rcx+0xe34]`, clamps against `serverViewDistance` (`[rcx+0xe18]`) with floor **`5`** -> `[rsi+0xe30]`.
  - When `[rsi+0xe38] == 1`, clamps client platform cap to **`[5, 28]`** (`0x1c`) and scales `[rsi+0xb3c]` using `-28.0f` / `23.0f` (`0xb8a2828` / `0xb8a282c`).
  - Reads `[LevelData+0x370]` (`serverChunkTickRange`) at `0x18657f0` (file offset `0x1864bf0`, bytes `8b 90 70 03 00 00 8b 86 30 0e 00 00 39 d0 0f 47 d0 83 c2 06 48 89 f1 e8`), computes **`max(clampedRadius, serverChunkTickRange) + 6`**, and calls `0x175db90`.
  - Emits `ChunkRadiusUpdatedPacket (70)` (vtable `0x0ba45be0` @ `0x1865838`).
- **`LevelSettings::serverChunkTickRange` constructor default `4` & `[4, 12]`** (**Not re-verified** as a standalone constructor in `1.26.71.1`; the field read `[rax+0x370]` at `0x18657f0` and shipped `server.properties` `tick-distance=4` are verified. Historical `1.26.52.3` reference was `0x821de8`.)
- **`NetworkChunkPublisher`** (Verified except `.clear()` callsite):
  - `moveRegion` / publish block: `0xd45620..0xd4628e` (constructs `NetworkChunkPublisherUpdatePacket (121)` vtable `0x0b88ee20` @ `0xd45d86`, `0xd461e4`).
  - **`chunkRadius << 4`** block-space conversion & **`+ 0x2e` (`+46`)**: `0xd45cbb..0xd45cc2` (`mov r13d, [rsi+0xe0]; add r13d, 0x2e`) and distance check at `0xd4659d..0xd465cc` (`shl edx, 4; or edx, 8; shl eax, 4; or eax, 8; ... add r8d, 0x2e; cmp edx, r8d`).
  - `mForceUpdate` reset: `mov byte ptr [rsi+0x1b8], 0` @ `0xd461c0`.
  - Warning helper: `"NetworkChunkPublisherUpdatePacket has saved chunk size that is too large"` @ `0xbc2c953`, xref `0x428177a` in `0x4281720`.
  - **Not re-verified in full**: the exact `.clear()` callsite on the `savedChunks` (`Server Built Chunks List`) container inside `0xd45620` (`[r13+0xd0]` reads are present at `0xd46016..0xd460d2`; the post-copy clear loop was not individually disassembled).

---

## 4. Palette Bitwidth Jump Tables (Verified)

All three jump tables allow **`{0, 1, 2, 3, 4, 5, 6, 8, 16}`** and reject **`{7, 9, 10, 11, 12, 13, 14, 15}`**:

- **`SubChunk::deserialize`** — RVA `0x37ea6c0` (locator string `"deserializing subchunk palette"` @ `0xbc1705a`).
  - Header bitmask `0xfd` (`0x37ea6ef`, file offset `0x37e9aef`, `cmp eax, 9; ja ...; mov ecx, 0xfd; bt ecx, eax`) splits legacy vs paletted (`v1`/`v8`/`v9`) formats.
  - **JT1** @ `0xb9a3720` (`0x37eab01`, file offset `0x37e9f01`, bytes `3c 10 0f 87 04 03 00 00 48 8d 0d 10 8c 1b 08 48 63 04 81 48 01 c8 ff e0`):
    - `{0,1,2,3,4,5,6,8,16}` -> distinct handlers; `{7,9..15}` -> `0x37ec937` (sets `[r12] = [rbp+0x9838]`, clears `r12 = 0`, returns).
    - `> 0x10` -> `0x37eae0d`, which checks **`eax == 0x7f`** (special sentinel allocating `0x30` bytes and calling `0x37f5270`) before jumping to `0x37ec937`.
  - **JT2** @ `0xb9a3764` (`0x37eac5b`):
    - `{0,1,2,3,4,5,6,8,16}` -> distinct handlers; `{7,9..15}` -> `0x37edd9d` (clears `r12 = 0`, calls `0x37f51a0`).
    - `> 0x10` -> `0x37eae57` (same `0x7f` sentinel check before `0x37edd9d`).
- **`LevelChunk::deserialize3DBiomes`** — RVA `0x1286460..0x1289eab` (size `0x3a4b`).
  - At `0x12866aa` (file offset `0x1285aaa`, bytes `0f b6 85 80 00 00 00 88 45 00 3c fd 0f 87 94 35 00 00 d0 e8 45 31 ff 3c`): `cmp al, 0xfd; ja 0x141289c50` (`0xFE`/`0xFF` inheritance/cleanup path), then `shr al, 1; cmp al, 0x10; ja 0x141289bf0`.
  - **JT** @ `0xb8a37ec` (`0x12866c1`): `{0,1,2,3,4,5,6,8,16}` -> distinct handlers; `{7,9..15}` and `> 0x10` -> `0x1289bf0`.

---

## 5. Per-Tick Chunk Send Budget & Tier Table (Verified / Partial)

In `NetworkChunkPublisher` send loop RVA `0xd46f10`:

- **Worker-thread branch** (`0xd47828..0xd47842`, file offset `0xd46c28`, bytes `48 8b 48 28 48 2b 48 20 48 c1 e9 03 83 f9 04 b8 14 00 00 00 41 be 28 00 00 00 44 0f`):
  - Computes `([rax+0x28] - [rax+0x20]) >> 3`, `cmp ecx, 4; mov eax, 0x14; mov r14d, 0x28; cmovl r14d, eax` -> **`< 4` -> `20`**, **`>= 4` -> `40`**.
- **Client tier table** (`.rdata` RVA `0xb88efd8`, `uint32[3] = {40, 20, 8}`):
  - Referenced at `0xd478f1..0xd47907` (file offset `0xd46cf1`, bytes `45 31 f6 48 83 f8 03 73 13 48 8d 0d d7 76 b4 0a 44 8b 34 81 eb 06`).
  - `cmp rax, 3; jae 0xd4790d` (tiers `0, 1, 2` -> `40, 20, 8`; note fallback label at `0xd47907` sets `r14d = 0x14` (**`20`**) when player/network object is missing, while `rax >= 3` jumps to `0xd4790d` leaving `r14d = 0`).
- **Per-player division** (`0xd47922..0xd47947`):
  - Divides `totalBudget / activePlayerCount`, then `cmp eax, 2; mov r14d, 1; cmovae r14d, eax` -> **`max(1, totalBudget / activePlayerCount)`**.
- **`SubChunkPacketData` stride `0x248` (584 bytes)** (Verified): seen in `SubChunkRequest` handler `0x1231b70..0x1232b3f` (`add [rbp+0x408], 0x248`, `lea rcx, [rax+0x248]`) and `SubChunkPacket::isValid()` (`0x19d01e0`).
- **Not re-verified in `1.26.71.1`**: `_sendQueuedChunk` (`mLoadState == 0x0b`), `SubChunk` element stride `0x68` (104 B), and `UpdateSubChunkNetworkBlockInfo` stride `0x28` (40 B).

---

## 6. `ClientBlobCache::Server` (Verified / Partial)

- **`XXH64` (`seed = 0`)** (Verified):
  - Standard constants `PRIME64_1 = 0x9e3779b185ebca87`, `PRIME64_2 = 0xc2b2ae3d27d4eb4f`, `PRIME64_5 = 0x27d4eb2f165667c5` at RVA `0x942fe0` (plus `0x943290`, `0x9435c0`).
  - `seed = 0` (`xor r8d, r8d; call 0x140943290`) verified at `0xd49bc1` (in `0xd49ad0`), `0x12326a1` (in `SubChunkRequest` handler `0x1231b70`), and `0x37e90cc` (in `0x37e8f80`).
- **`ActiveTransfersManager::onBlobStatus`** (Verified) — RVA `0x1876b00`:
  - Tier table `.rdata` RVA `0xb9005f8` (`uint32[3] = {200, 100, 40}`).
  - At `0x1876c11..0x1876c28` (file offset `0x1876011`, bytes `8b 44 24 28 b9 14 00 00 00 48 83 f8 02 0f 87 1c ff ff ff 41 8b 0c 84 e9`): tier `0, 1, 2` -> **`(200, 100, 40)`**, `> 2` -> fallback **`20` (`0x14`)**, written to `[r13+0xd0]`.
- **`ActiveTransfersManager::startTransfer` backpressure** (Verified) — RVA `0x18760a0`:
  - Called from `sendLoop` at `0xd4797e`.
  - At `0x1876120..0x1876156` (file offset `0x1875520`, magic `0xef7bdef7bdef7bdf`): computes pending count from `[rdx+0xb8..0xc0]`, compares against cap `[rdx+0xd0]`. If `count <= cap` (`jbe 0x18761e3`), populates the builder; otherwise sets `[rsi] = 0` (empty/null return, stopping the tick's chunk sends at `0xd47984`).
- **Not re-verified in `1.26.71.1`**: `TransferBuilder` struct size `0xf8` (248 B) and `ClientCacheBlobStatus` cleanup node size `0xc8` (200 B).

---

## 7. `packetlimitconfig.json`, `BucketPacketLimitAlgorithm`, and `"Client Request SubChunk Limit"` (Verified)

> Note for wiki editors: the shipped filename is **`packetlimitconfig.json`** (not `packetratelimitconfig`).

- **Loader**: RVA `0xd49e50`, string `"packetlimitconfig.json"` @ `0xbbe970d` (xref `0xd49ea9`). Parser `0xd49f80` references `"limitGroups"` (`0xbbc1f1f`) and `"minecraftPacketIds"` (`0xbbcf520`).
- **Command**: `reloadpacketlimitconfig` registered in `0x876e00` (string `0xbc1071a`, description `"Reload packet limit config from file"` @ `0xbc28ca5`).
- **`BucketPacketLimitAlgorithm` validator** — RVA `0x1340610`:
  - **`drainRatePerSec`** (`float32`): checked at `0x13406cb..0x13406db` (file offset `0x133facb`, bytes `0f 2e f8 0f 87 af 02 00 00 0f 2e 35 79 f4 44 0a 0f 87 a2 02`) against `0.0f` and `10000.0f` (`0x461c4000` @ `0xb78fb54`). Range error builder at `0x1340d40` (string `0xbc1316a`).
  - **`maxBucketSize`** (`uint32`): checked at `0x1340727..0x1340735` (file offset `0x133fb27`, bytes `89 c1 81 c1 ef d8 ff ff 81 f9 ef d8 ff ff 0f 86`) via `add ecx, 0xffffd8ef; cmp ecx, 0xffffd8ef; jbe` -> valid range **`[1, 10000]`** (`0x1..0x2710`). Range error builder at `0x1341060` (string `0xbba36a5`).
- **`"Client Request SubChunk Limit"` Cereal field**: string @ `0xbbb26fb`, length `0x1d`, hash `0x4e59e625`, bound at RVA `0x32de2fb` inside `0x32dd7f0` (`LevelChunkPacketPayload`).
- **Shipped `1.26.71.1` `packetlimitconfig.json` defaults** (identical to `1.26.70.3`; chunk packets `58, 69, 135, 174, 175` are **not** included):

| `minecraftPacketIds` | `algorithm.name` | `drainRatePerSec` | `maxBucketSize` |
|---|---|---:|---:|
| `[193, 4]` | `BucketPacketLimitAlgorithm` | `0.0013` | `1` |
| `[9, 97]` | `BucketPacketLimitAlgorithm` | `10` | `50` |
| `[93]` | `BucketPacketLimitAlgorithm` | `10` | `50` |
| `[154]` | `BucketPacketLimitAlgorithm` | `20` | `60` |
| `[356]` | `BucketPacketLimitAlgorithm` | `1` | `5` |

- **Relevant shipped `1.26.71.1` `server.properties` defaults** (recorded during prep; no `server-portv6` or `transport` key present): `view-distance=32`, `tick-distance=4`, `max-threads=8`, `client-side-chunk-generation-enabled=true`, `server-build-radius-ratio=Disabled`, `block-network-ids-are-hashes=true`, `compression-threshold=1`, `compression-algorithm=zlib`, `persistent-ticking-area-max-count=10`, `persistent-ticking-area-max-chunks=100`, `transient-ticking-area-max-chunks=300`.
