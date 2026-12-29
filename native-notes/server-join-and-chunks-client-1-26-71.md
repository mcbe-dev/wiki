# Windows client 1.26.71.1 server join, resource packs, and chunk/cache notes

Binary: `D:\XboxGames\Minecraft for Windows\Content\Minecraft.Windows.exe` (read-only)
Size: `342,161,224` bytes | `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C57C1` | `SizeOfImage`: `0x149EE000`
SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`

Paired site pages: `docs/server/protocol-basics.mdx`, `docs/server/performance.mdx`, `docs/server/resource-pack-delivery.mdx`.

All addresses below are PE VAs (base `0x140000000`). Everything is static `read`-level analysis on Windows client `1.26.71.1` only; no runtime hooks or packet captures were run in this pass. Items not traced are marked **not located in this static pass** or **unverified at runtime**.

## Packet vtables, IDs, max size, and serialization mode

All eight packets checked below share slot `+0x10` = `0x141F04B50` (`mov eax, 0xa00000; ret`, **10 MiB** max size). Dual mode checks `r15d - 3 < 2 || r15d == 5` (Cereal for modes `3, 4, 5`; BinaryStream otherwise). `SubChunkRequestPacket` checks `r15d == 5` only.

| Packet | ID | Vtable base (VA) | `getId` (VA) | `getName` anchor (VA) | Mode check (VA) |
| --- | --- | --- | --- | --- | --- |
| `ResourcePackDataInfoPacket` | `0x52` (82) | `0x15058DCD0` | `0x146CB5510` | `0x15083FE90` | Dual (`0x146CB5593`) |
| `ResourcePackChunkDataPacket` | `0x53` (83) | `0x15058DC40` | `0x146CA81C0` | `0x150840B23` | Dual (`0x146CA8243`) |
| `ResourcePackChunkRequestPacket` | `0x54` (84) | `0x1504023B0` | `0x146CAC130` | `0x15083F535` | Dual (`0x146CAC1B3`) |
| `SetLocalPlayerAsInitializedPacket` | `0x71` (113) | `0x150587F40` | `0x146AD76D0` | `0x1508408C6` | not read |
| `NetworkChunkPublisherUpdatePacket` | `0x79` (121) | `0x1503AB620` | `0x143AA9E60` | `0x150840389` | Dual (`0x143AA9EE8`) |
| `ClientCacheStatusPacket` | `0x81` (129) | `0x150597BA0` | `0x146F2F840` | `0x15083F958` | Dual (`0x146F2F8B4`) |
| `ClientCacheBlobStatusPacket` | `0x87` (135) | `0x1504854D0` | `0x146F27A60` | `0x15083F98D` | Dual (`0x146F27AE3`) |
| `ClientCacheMissResponsePacket` | `0x88` (136) | not located | `0x146F2B530` | `0x150840437` | not read |
| `NetworkSettingsPacket` | `0x8F` (143) | `0x150470130` | `0x143AADFC0` | `0x15083FBAB` | Dual (`0x143AAE044`) |
| `SubChunkPacket` | `0xAE` (174) | not located | `0x14607D900` | `0x1508401F2` | not read |
| `SubChunkRequestPacket` | `0xAF` (175) | `0x15052AFA0` | `0x146085C60` | `0x15083F554` | CerealOnly `5` (`0x146085CE9`) |
| `ServerboundLoadingScreenPacket` | `0x138` (312) | `0x1503A1F20` | `0x141F300E0` | `0x1508400BC` | not read |

`ClientNetworkHandler` vtable slice anchored by `"handle ClientCacheMissResponsePacket"` (`0x150840430`):

- `0x150484138` (`-0x5A8`): `0x1479EB8C0` (`DisconnectPacket`)
- `0x1504846E0` (`+0x00`): `0x143F1E6D0` (`ClientCacheMissResponsePacket`)
- `0x1504846F8` (`+0x18`): `0x147A14030` (`SubChunkPacket`, string `"deserialize SubChunkPacket"`)

## 1. Server join, resource packs, compression, and spawn gate

### Resource pack chunk download pipeline

String anchors in `.rdata`:

- `0x1508877F1`: `D:\a\_work\1\s\handheld/src-client/common/client/util/ResourcePackFileDownloaderManager.cpp`
- `0x150BBEC18`: `ResourcePackFileDownloaderManager::tryStartDownloadingFile(...)` -> `0x14316EA10`
- `0x150BC6288`: `ResourcePackFileDownloader::chunkReceived(...)` -> `0x143170430`

Verified client download flow:

- **Path validation (`0x14316EA10`)**: `tryStartDownloadingFile` rejects pack filenames that are empty, `.`, `..`, or contain `/`, `\`, `:`, or `\0` (`0x14316EA44`–`0x14316EB6A`), returning status `6` through the callback at `0x14316EB6A`.
- **Chunk request sender (`0x1431722D0`)**: builds `ResourcePackChunkRequestPacket` (vtable `0x1504023B0`, header flags `+0x08 = 2`, `+0x10 = 0`, `+0x58 = 1`) and dispatches it via `[rcx + 0x30]` vtable slot `+0x20` (`0x143172357`). Only three call sites exist in `.text`: `0x143172133` (in `0x143171E30`), `0x1431A4C25`, and `0x1431A4D95` (both in `0x1431A2940`).
- **Initial in-flight window of 100 chunks (`0x1431A2940`)**: both download-start loops (`0x1431A4BE9`–`0x1431A4C31` and `0x1431A4D5E`–`0x1431A4DA1`) clamp the initial burst to `min(mChunkCount, 0x64)` (**100** concurrent requests), incrementing next-request index `[r13 + 0xD0]` before each call to `0x1431722D0`:

```asm
0x1431a4be9  mov    eax, dword ptr [r13 + 0xc8]   ; total chunk count
0x1431a4bf0  cmp    eax, 0x64                     ; 100
0x1431a4bf3  mov    esi, 0x64
0x1431a4bf8  cmovl  esi, eax
```

- **In-order buffering and sliding-window refill (`0x143170430` -> `0x143171E30`)**: `chunkReceived` inserts incoming chunks into a vector at `[r13 + 0x100]` (stride `0x30`), sorts it (`0x14117B5C0`), increments received count `[r13 + 0xD8]`, drains contiguous chunks matching expected index `[r13 + 0xE0]`, and calls `0x143171E30`. At `0x143172110`–`0x143172133`, `0x143171E30` compares `[rcx + 0xD0]` against `[rcx + 0xC8]`; if more chunks remain and both paths (`+0x48`, `+0x68`) are non-empty, it increments `[rcx + 0xD0]` and calls `0x1431722D0` to send the next chunk request.
- **Chunk size field (`0x1431A4A55`–`0x1431A4A69`)**: total bytes (`+0xB8`) and chunk size (`+0xC0`) are stored from incoming state (`[rbp + 0xA38]`, `[rbp + 0xA18]`). No hard-coded `102,400` (`0x19000`) comparison was seen inside `0x1431A2940`, `0x143170430`, or `0x143171E30`.

Not located in this static pass / unverified at runtime:

- Whether the client enforces a fixed chunk size expectation (`102,400` B or other) elsewhere during `ResourcePackDataInfoPacket` handling.
- Chunk request retry/timeout timers and maximum retry count.
- HTTP/CDN download transport path (`"CDN URL"` at `0x150B4488F` is referenced by `0x146CC3C40` at `0x146CC4927`, but the HTTP fetch worker was not traced).
- `ResourcePackDataInfoPacket` and `ResourcePackChunkDataPacket` receive handlers in `ClientNetworkHandler`.

### Download confirmation modal and `texturepack-required`

The confirmation modal builder is at `0x1468371A0` (callers: `0x146834580`, `0x1468DC6B0`, `0x1468DD5B0`).

- **Size accumulation (`0x1468371E7`–`0x146837246`)**: iterates pack descriptors at `[rbx + 0xB8, rbx + 0xC0)` (stride `0xB8`, byte size at `+0x30`, flags at `+0x90` and `+0x91`). `r15` sums all pack sizes; `r13` sums sizes where `(byte[+0x91] | byte[+0x90]) & 1`.
- **50 MiB / 100 MiB size threshold (`0x14683724B`–`0x1468373E0`)**: when `byte[rsi + 0xF1A] == 1`, calls vtable slot `+0x60` (`dl = 1`) on the service pointer at `0x153980CF8` (`dil` result). The size threshold is selected at `0x1468373A8`–`0x1468373BC`:

```asm
0x1468373a8  test   dil, dil
0x1468373ab  mov    eax, 0x6400000    ; 104,857,600 B (100 MiB)
0x1468373b0  mov    ecx, 0x3200000    ;  52,428,800 B ( 50 MiB)
0x1468373b5  cmovne rcx, rax
0x1468373b9  cmp    r15, rcx
0x1468373bc  jae    0x1468373e5       ; show confirmation modal
```

If `r15 < threshold`, execution tail-calls `0x142E4A090(this + 0xBF0, 2, 1, 0)` (auto-accepting without showing the modal). When `byte[rsi + 0xF1A] != 1`, the threshold check is skipped and the modal path runs directly.

- **Modal text selection (`0x146837597`–`0x14683793C`)**:
  - `byte[rbx + 0x80] != 0`: `resource_pack_download_server_required` (`progressScreen.dialog.message.resourcePack.serverRequired`, anchor `0x150922CF4`).
  - Non-empty pack list with both required and optional packs (`al & ~r8b`): `resource_pack_download_optional_and_required` (`0x15092291B` / `progressScreen.dialog.message.resourcePack.optionalAndRequired`).
  - Only required packs (or empty list with `byte[rbx + 0x80] == 0`): `resource_pack_download_required` (`0x150922948`).
  - Only optional packs: `resource_pack_download_optional` (`0x1508BDAF5`).

- **Response helper (`0x142E4A090`)**: when called with `dl = 1`, delegates to `0x142E49E40` (`0x142E4A12F`) to send/cancel; caller `0x146836019` passes `dl = 3`.

Not located in this static pass / unverified at runtime:

- Concrete class/meaning of the boolean returned by service `0x153980CF8` vtable `+0x60` (e.g., whether it reflects network type or a setting controlling 50 MiB vs 100 MiB).
- Exact mapping of `texturepack-required` (`mForceAccept`) onto `byte[rbx + 0x80]` vs `byte[rsi + 0xF1A]` and exact disconnect behavior on refusal at runtime.

### `NetworkSettingsPacket` compression fields and enum

- **Enum registration (`0x14A226A40`)**: registers `PacketCompressionAlgorithm` (`0x1508B1160`) with three members: `ZLib` (`0x15094161E`, via `0x14A226B50`), `Snappy` (`0x150812984`, via `0x14A226EB0`), and `None` (`0x1508F00CB`, via `0x14A227210`).
- **BinaryStream payload layout (`0x143AAE000`, non-Cereal branch `0x143AAE06C`–`0x143AAE134`)**:
  - `+0x30` (`u16`): `"Compression Threshold"` (`0x1509197BB`; description at `0x150BB70F9`: `"Determines the smallest size of raw network payload to compress.\nNOTE: 0 is disable compre..."`)
  - `+0x32` (`u16`): `"CompressionAlgorithm"` (`0x1508B1166`)
  - `+0x34` (`u8`): `"Client Throttle Enabled"` (`0x150928B6C`)
  - `+0x35` (`u8`): `"Client Throttle Threshold"` (`0x1509197D1`)
  - `+0x38` (`f32`): `"Client Throttle Scalar"` (`0x15087F641`)
  - `+0x3C` (`u8`): `"SCTP Recovery Profile"` (`0x1508FD4C2`)
- **Cereal branch**: `0x143AAE053` tail-calls `0x143B360C0` for modes `3, 4, 5`.
- Note: `"Invalid compression type specified"` at `0x1509299DA` (`0x1400F89F0`) belongs to libpng (adjacent to grayscale/RGBA/interlace checks), not network packet compression.

Not located in this static pass / unverified at runtime:

- Client receive handler that switches between `ZLib`, `Snappy`, and `None` compressors and applies `Compression Threshold` / `Client Throttle *` / `SCTP Recovery Profile`.
- Client-side zlib compression level constant.

### Join-to-spawn readiness gate (`SetLocalPlayerAsInitializedPacket`)

- **Sender (`0x1435CE990`, `0x1435CEA39`–`0x1435CEC9D`)**: checks local player entity (`rsi + 0x10` registry, `rsi + 0x18` entity ID) before emitting `SetLocalPlayerAsInitializedPacket` (vtable `0x150587F40`, ID `0x71`):
  1. ECS pool hash `0x48F5D1E7` (`0x1435CEA57`–`0x1435CEB38`): component dword at `[comp]` must equal `0x10`.
  2. ECS pool hash `0x9557C713` (`0x1435CEB41`–`0x1435CEBCA`): component dword at `[comp]` must equal `0`.
  3. Sent-once guard `byte[rsi + 0xF83] == 0` (`0x1435CEBF6`).
  4. Virtual predicate `[rsi + 0xDB0]` vtable `+0x428` returns non-zero (`0x1435CEC03`–`0x1435CEC1C`).
  - Sets `byte[rsi + 0xF83] = 1`, reads runtime ID via `0x141BD74F0(rsi)` into packet `+0x30`, sets `+0x08 = 2`, `+0x0C = 1`, `+0x38 = 1`, and sends via `[rsi + 0x838]` vtable `+0x10`.
- **`ServerboundLoadingScreenPacket` (`0x138`)**: constructed at `0x147B746BF`–`0x147B7472B` (vtable `0x1503A1F20`, type enum string `"ServerboundLoadingScreenPacketType"` at `0x1508ED59F`).

Not located in this static pass / unverified at runtime:

- Symbol names of EnTT component hashes `0x48F5D1E7` and `0x9557C713`.
- Client receive handlers for `StartGamePacket`, `ChunkRadiusUpdatedPacket`, and `NetworkChunkPublisherUpdatePacket`, and how they flip the two ECS components checked by `0x1435CE990`.

## 2. Client chunk and blob cache pipeline

### `SubChunkRequestPacket` (`0xAF`)

- CerealOnly (`mode == 5` check at `0x146085CE9`), max size `0xA00000`, vtable `0x15052AFA0`.
- String `"Client Request SubChunk Limit"` (`0x15083A3A7`) is registered inside `0x145237A30` (`0x14523853B`, field hash `0x4E59E625`).
- Client `SubChunkPacket` (`0xAE`) handler is `ClientNetworkHandler` slot `+0x18` (`0x1504846F8` -> `0x147A14030`).

Not located in this static pass:

- Client-side `SubChunkRequestPacket` batch-size limit, outstanding request window, and relative offset encoding helper.

### `ClientCacheStatusPacket`, `ClientCacheBlobStatusPacket`, and `ClientCacheMissResponsePacket`

- **`ClientCacheStatusPacket` sender (`0x1479F612E`–`0x1479F6183`)**: builds packet with vtable `0x150597BA0`, sets `byte[+0x30] = (qword[rdi + 0x18] != 0)` and `dword[+0x34] = 1`, and sends via `[rdi + 0x80]` vtable `+0x10`.
- **`ClientCacheBlobStatusPacket::isValid()` (`0x146F28430`–`0x146F28469`)**:
  - `missing.size() <= 0xFFF` (`4095`)
  - `found.size() <= 0xFFF` (`4095`)
  - `missing.size() + found.size() < 0x1000` (`4096`)
- **Client `ClientCacheBlobStatusPacket` builder (`0x143F1CC00`)**:
  - Calls `0x1423CB5C0` (`0x143F1D07F`) to prune tracked entries older than `0x45D964B800` ns (**300,000,000,000 ns = 300 s**).
  - Appends missing hashes from `[rsi + 0x28]` (recording each in `[rsi + 0x18]` via `0x1423CB020`), then found hashes from `[rsi + 0x38]`, stopping as soon as `(missing + found) > 0xFFE` (`4094`), ensuring every emitted packet has **`missing + found <= 4095`** (`< 4096`).
  - Checks a timestamp gate against `[rsi + 0x3F8]` (`0x143F1CC26`–`0x143F1CD0D`) before building/sending (QPC frequency fast paths for `24 MHz` and `10 MHz`).
- **`ClientCacheMissResponsePacket` handler (`0x143F1E6D0`)**:
  - Iterates response entries at `[rax + 0x30, rax + 0x38)` (stride `0x28`: `uint64` hash at `+0x00`, `std::string` payload at `+0x08`).
  - Checks expected pending/missing state via `0x1423CB0E0` / `0x1423CB420` / `0x1423CB280`.
  - Computes **`XXH64(data, len, seed = 0)`** via `0x140BBC9D0` (primes `0xC2B2AE3D27D4EB4F`, `0x27D4EB2F165667C5`, `0x165667B19E3779F9`, `0x9E3779B185EBCA87`, `0x85EBCA77C2B2AE63`) and compares against the entry hash (`0x143F1E7C5`).
  - On unexpected hash or XXH64 mismatch, invokes `[rsi]` vtable `+0x40` with code `0x31` (**49**) (`0x143F1E82B`, `0x143F1E99C`).

Not located in this static pass / unverified at runtime:

- Exact send-interval duration stored in `[rsi + 0x3F8]`.
- Disk/memory blob cache size caps and eviction policy.
- Whether client blob lookup is coordinate-free across different chunks or server sessions.

### `NetworkChunkPublisherUpdatePacket` (`0x79`)

- **`savedChunks` limit (`0x143AAABC0` at `0x143AAAE64`–`0x143AAAE6F`)**: rejects counts `>= 0x2401`, so the maximum accepted `savedChunks` array length is **`0x2400` = 9,216** (`96 × 96`). Exceeding it calls `0x143AADD20`, which logs `"NetworkChunkPublisherUpdatePacket has saved chunk size that is too large"` (`0x150904266`).

Not located in this static pass / unverified at runtime:

- Client receive handler for `NetworkChunkPublisherUpdatePacket` (`radius` application, chunk eviction, and retention behavior).
