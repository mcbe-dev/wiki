# BDS `1.26.71.1` Join, Network, and Resource Pack Delivery (Static Analysis)

- **Target binary**: `D:\개발빠른\04_modding\mcbe-modding\references\binaries\bds\1.26.71.1\windows\bedrock_server.exe`
- **File size**: `244,324,208` bytes
- **SHA-256**: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- **PE layout**: PE32+ (`0x020b`), `Machine = 0x8664`, `ImageBase = 0x140000000`, `TimeDateStamp = 0x6b1c5807`, `SizeOfImage = 0x0eb88000`
  - `.text`: RVA `0x00001000`, size `0x0b6bf800`, raw `0x00000400`
  - `.rdata`: RVA `0x0b6c1000`, size `0x02877200`, raw `0x0b6bfc00`
  - `.data`: RVA `0x0df39000`, size `0x00031000`, raw `0x0df36e00`
  - `.pdata`: RVA `0x0e1ef000`, size `0x008e9000`, raw `0x0df67e00`
- **Method**: Static read-only PE/Capstone disassembly (`bedrock_server.exe` was never executed; all addresses below are **RVAs** unless prefixed `0x140...`).
- **Paired wiki pages**: `docs/server/performance.mdx`, `docs/server/resource-pack-delivery.mdx`, `docs/server/server-software.mdx`, `docs/server/protocol-basics.mdx`
- **Verification note**: All items below are **static code findings (`{code}`)** unless explicitly marked `not located in this static pass` or `unverified at runtime`. Shipped `server.properties` defaults were cross-checked against `#14`.

---

## 1. `server.properties` Network & Join Keys (`PropertiesSettings`)

Key functions:
- `PropertiesSettings` default constructor: RVA `0x7ebf30..0x7ec8f2` (called by `PropertiesSettingsLoader` path `0x7dced0` and diff/telemetry logger `0x806590`).
- `PropertiesSettingsLoader::loadPropertiesSettingsFromStream`: RVA `0x816fb0..0x81b4f4` (string locator: `"Couldn't load properties from invalid data stream."` @ `0xbe3ac2f`).
- Parser helpers:
  - `0x81d350`: integer parser wrapping `api-ms-win-crt-convert-l1-1-0.dll!strtol` (IAT `0xbf448e0`) with radix **`0`** (so hex/octal prefixes are accepted by `strtol`).
  - `0x81d630`: unsigned parser wrapping `strtoul` (IAT `0xbf448f0`) with radix **`0`**.
  - `0x814d20`: float parser wrapping `strtof` (IAT `0xbf448d8`).

### Verified Defaults, Offsets, and Parser Clamps

| Key | String RVA | Parser site RVA | Struct offset | Ctor default (`0x7ebf30`) | Parser clamp / behavior |
| --- | --- | --- | --- | --- | --- |
| `compression-threshold` | `0xbc3adc7` | `0x818f0e..0x818f35` | `+0x1f0` (`uint16`) | `1` (`0x7ec1f5`) | Calls `0x81d350` (`strtol`), stores low 16 bits (`mov word [rsi+0x1f0], ax`). **No explicit `0..65535` clamp in parser** (values wrap/truncate to `uint16`). |
| `compression-algorithm` | `0xbbfa4f5` | `0x818f3a..0x8190ad` | `+0x1f2` (`uint16`) | `0` (`ZLib`, `0x7ec1f5`) | FNV-1a 32-bit hash (seed `0x811c9dc5`, prime `0x1000193`): `0x0b4df52a` (`"snappy"`) -> `1`; `0x7c5452c4` (`"zlib"`) or **any other/empty value** -> `0` (`ZLib`). Enum table @ `0xb7f2cf0`: `[0]="ZLib"`, `[1]="Snappy"`. |
| `client-throttle-enabled` | **absent** | — | — | — | **0 string/substring hits** in binary (`client-throttle[A-Za-z0-9_-]*` yields only `-scalar` and `-threshold`). Note `NetworkSettingsPacket` still serializes a bool field `"Client Throttle Enabled"` (`+0x34`). |
| `client-throttle-threshold` | `0xbc3adfc` | `0x818805..0x81882b` | `+0x1f5` (`uint8`) | `0` (`0x7ec1ff`) | Calls `0x81d630` (`strtoul`), stores low byte (`mov byte [rsi+0x1f5], al`). No explicit clamp in parser. |
| `client-throttle-scalar` | `0xbbe0529` | `0x818830..0x8188a7` | `+0x1f8` (`float`) | `0.0f` (`0x7ec21c`) | Calls `0x814d20` (`strtof`). If `val < 0.0f`, logs `0xbe7548f` (`"Throttle scalar {} is negative and not allowed, scalar set to 1\n"`) and sets **`1.0f`** (`0x3f800000`). |
| `max-threads` | `0xbbcf4e2` | `0x818bbc..0x818be2` | `+0xc0` (`int32/uint32`) | `8` (`0x7ec0b5`) | Calls `0x81d350` (`strtol`), stores directly. No clamp in parser. |
| `tick-distance` | `0xbc34ace` | `0x818c17..0x818c56` | `+0xc4` (`int32`) | `4` (`0x7ec0b5`) | Calls `0x81d350`, clamped to **`[4, 12]`** (`cmp eax, 5; cmovl 4; cmp eax, 0xc; cmovge 0xc`). |
| `view-distance` | `0xbc34ac0` | `0x8187cf..0x818800` | `+0xf8` (`uint32`) | `32` (`0x7ec121`, tbl `0xb7f21d0`) | Calls `0x81d350`, clamped to **`>= 5`** unsigned (`cmp eax, 6; cmovb 5`). No upper clamp in parser. |
| `texturepack-required` | `0xbc40a71` | `0x8187a4..0x8187ca` | `+0xef` (`bool`) | `false` (`0x7ec0f6`) | Calls bool parser `0x812bc0`. |
| `enable-lan-visibility` | `0xbb99d7a` | `0x817caf..0x817cd9` | `+0xf3` (`bool`) | `true` (`0x7ec107`) | Calls bool parser `0x812bc0`. |
| `server-performance-warning-threshold-ms` | `0xbbc616f` | `0x818d94..0x818dba` | `+0x104` (`int32`) | `125` (`0x7ec121`, tbl `0xb7f21d0`) | Calls `0x81d350`, no clamp in parser. |
| `server-performance-warning-cooldown-minutes` | `0xbbca739` | `0x818dbf..0x818de5` | `+0x108` (`int32`) | `2` (`0x7ec12f`) | Calls `0x81d350`, no clamp in parser. |
| `client-side-chunk-generation-enabled` | `0xbc43792` | `0x819f7b..0x819fa1` | `+0x5dc` (`bool`) | `false` (`0x7ec569`) | Calls bool parser `0x812bc0`. Note: shipped `server.properties` overrides this to `true`. |
| `server-build-radius-ratio` | `0xbbe5931` | `0x819fa6..0x81a16d` | `+0x5e0` (`std::optional<float>`, engaged `@ +0x5e4`) | empty (`Disabled`, `0x7ec554`) | Exact `"Disabled"` (`0xbc43621`) clears optional (`qword [rsi+0x5e0]=0`). Otherwise `strtof`, warns on parse failure (`0xbe6abeb`) or out of range (`0xbe6ac50`), and **clamps to `[0.0f, 1.0f]`**. |
| `server-port` | `0xbba8756` | `0x817c7d..0x817df1` | `+0x68` (`uint16`) | `19132` (`0x4abc`, `0x7ec010`) | Parsed via `0x814140` + `0x81d4a0` (base `10`). |
| `server-portv6` | **absent** | — | — | — | **0 string/substring hits** in binary and absent from shipped `server.properties`. |
| `transport-recovery-profile` *(extra key)* | `0xbc28970` | `0x818f5e..0x818f89` | `+0x1fe` (`uint8`) | `0` (not verified in ctor slice) | `0x812bf0` maps `"default" -> 0`, `"fast" -> 1`, `"balanced" -> 2`; serialized as `"SCTP Recovery Profile"` in `NetworkSettingsPacket`. |
| `server-ip` / `server-public-ip` | `0xbbe4802` / `0xbbe480c` | `0x81a25a..0x81a338` | (map/string) | — | Handled together in parser; downstream NetherNet HTTP signaling bind defaults **not traced in this static pass**. |
| `server-udp-ports` / `server-port-mappings` | `0xbbba938` / `0xbbc8d47` | `0x81a2a3..0x81a5f4` | `+0x638` | empty (`0x7ec5fb`) | Rejects unexpected `'='` separator (`0xbe32be7`); `server-udp-ports` calls `0x812dc0`. Full range-mapping syntax rules **not read in this static pass**. |
| `persistent-ticking-area-max-count` | `0xbbaa926` | `0x817cde..0x817d26` (helpers `0x814940`, `0x8149b0`) | — | — | Key validation confirmed in `0x814940`/`0x8149b0`; exact defaults/clamps **not read in this static pass**. |
| `persistent-ticking-area-max-chunks` | `0xbbc6e56` | `0x817d09..0x817d26` (helpers `0x814940`, `0x8149b0`) | — | — | Same as above. |
| `transient-ticking-area-max-chunks` | `0xbbc6e79` | `0x817cf7..0x817d26` (helpers `0x814940`, `0x8149b0`) | — | — | Same as above. |

Notes on unlocated / unread items in Section 1:
- **`client-throttle-threshold` / `client-throttle-scalar` runtime formula**: **not located in this static pass**. The `"isThrottlingEnabled"` string xref (`0xf12854`) belongs to a separate settings/graphics serializer (`graphicsQualityPreset`), not packet throttling.
- **`max-threads` worker pool sizing formula**: **not located in this static pass** beyond the raw ctor default (`8`) and raw parser store (`0x818bdc`). Downstream, the per-tick chunk send budget (`0xd47828..0xd47842`) checks `workerThreadCount < 4 ? 20 : 40` (also noted in `bds-1-26-71-chunks-and-limits.md`).
- **`transport` as a `server.properties` key**: absent from shipped `server.properties`; the generic `"transport"` literal hits (`0xb6d34fe`) were not tied to `PropertiesSettingsLoader` (`0x816fb0`).
- **NetherNet signaling defaults** (timeout, HTTP bind fallback, retry): **not traced in this static pass** (only symbol strings such as `NetherNet::HttpServer::_tryCreateListeningSocket` @ `0xbbb53be` and `NetherNetHttpClient::getTimeout` @ `0xbba4c1b` were noted).

---

## 2. Packet Compression Pipeline (`zlib` vs `snappy`)

- **Linked zlib version**: **`1.3.1`** (`"1.3.1"` @ `0xbe1ed41`, banner `" deflate 1.3.1 Copyright 1995-2024 Jean-loup Gai..."` @ `0xb6c7f50`).
- **Wire compression dispatch** (virtual method @ RVA `0x1343250..0x13438e0`, vtable slot @ `0xb8a6b28`):
  - Fields on `this` (`rbx`): `+0x58` (`bool enabled`), `+0x59` (`bool`), `+0x68` (`uint16 threshold`), `+0x6a` (`uint16 algorithm`).
  - Default header byte `r13b = 0xff` (`0x134329c`, uncompressed).
  - Threshold gate (`0x13432af..0x13432bf`):
    - If `threshold == 0` (`je 0x13432c5`) **or** `payload.size() < threshold`: skips the `0x134349d` compress branch and goes to `0x13432c5` (where `[rbx+0x59] == 0` invokes `0x1269c90` with **`level = 0`, `raw = true`**, i.e., `Z_NO_COMPRESSION`; otherwise copies raw payload).
    - If `threshold != 0 && payload.size() >= threshold` (`jae 0x134349d`):
      - `algorithm == 1` (`"snappy"`): calls `0x002aaf0` (`snappy::Compress`), sets header byte **`r13b = 0x01`** (`0x1343611`).
      - `algorithm == 0` (`"zlib"`) **or any other value** (`jne 0x13437ea`): calls `0x1269c90(out, span, level=7, raw=true)`, sets header byte **`r13b = 0x00`** (`0x134348b`).
  - Post-check (`0x1343597..0x13435ab`): if `compressed.size() >= original.size()` and `[rbx+0x59] != 0`, resets **`r13b = 0xff`**.
  - Header byte is written to `byte [rbx]` at `0x134376b`.
- **Exact `zlib` parameters** in `0x1269c90` (`deflateInit2_` @ `0x0234e0`, called at `0x1269d88`):
  - **`level` = `7`** (at `0x13434d2` and `0x134380a`; also `7` at non-packet caller `0x2f237fc`; `0` at `0x1343330`)
  - **`method` = `8`** (`Z_DEFLATED`)
  - **`windowBits` = `-15`** (`0xfffffff1`, raw deflate when `raw=true`) / **`15`** (`raw=false`)
  - **`memLevel` = `8`**
  - **`strategy` = `0`** (`Z_DEFAULT_STRATEGY`)
  - Scratch output buffer size per deflate call: `0x20000` (128 KiB, `0x1269d39`).
- **Separate streaming compressor** (`0x337510..0x3375b9`): calls `deflateInit2_` (`0x337573`) with `windowBits = -15`, `method = 8`, reading `level` from `[rsi+0xc]` and `memLevel` from `[rsi+0x10]` (callers / default field values **not traced in this static pass**).
- **`NetworkSettingsPacket::write`** (RVA `0x42819f0..0x4281b27`, vtable slot @ `0xb9c7598`):
  - `+0x30` (`uint16`): `"Compression Threshold"` (`0xbc3aef8`)
  - `+0x32` (`uint16`): `"CompressionAlgorithm"` (`0xbbfa941`)
  - `+0x34` (`bool`): `"Client Throttle Enabled"` (`0xbc43cc2`)
  - `+0x35` (`uint8`): `"Client Throttle Threshold"` (`0xbc3af0e`)
  - `+0x38` (`float`): `"Client Throttle Scalar"` (`0xbbe05b2`)
  - `+0x3c` (`uint8`): `"SCTP Recovery Profile"` (`0xbc28a7e`)

*(Note: `0x1343250` threshold-0 behavior vs runtime wire output is **unverified at runtime**.)*

---

## 3. Resource Pack Delivery & CDN Config

### `cdn_config.json` Loading (Verified)
- **Filename is SSO-inlined (absent from `.rdata` string scans)**: constructed at RVA `0x7e13d5..0x7e13f7` via two overlapping 64-bit immediates:
  - `0x666e6f635f6e6463` (`"cdn_conf"`) @ `[rbp+0xb40]`
  - `0x6e6f736a2e676966` (`"fig.json"`) @ `[rbp+0xb47]`
  - Length = `0xf` (15 bytes), NUL terminator @ `[rbp+0xb4f]`, passed to `CDNConfig` ctor `0xd429d0`.
- **Reader implementation**: `(anonymous namespace)::CDNConfigAnon::_readConfigFile` @ RVA `0xd75980..0xd7636f` (vtable @ `0xb88e1f0`, slot `+0x10` @ `0xb88e200`).
  - Logs `"No CDN config file found at: {} for dedicated server"` (`0xbbd8013`) when missing, and `"Failed to parse CDN config"` (`0xbc10841`) when JSON parsing fails.
  - Reload failure string exists @ `0xbbf10fb` (`"Unable to reload cdn configuration"`, ref `0x687cf50`).
- **Population rules**: `ServerNetworkHandler::_populateCDNValues` @ RVA `0x121da80..0x121e120`, called from `ServerNetworkHandler::_onClientAuthenticated` (`0x1217090`) at `0x1217cdb` and `0x1217cf1`:
  - **Console platform skip** (`0x1217ae6..0x1217b50`): compares client platform string against `"playstation_4_pro"` (`0xb89f9b0`) and `"playstation_5_emu"` (`0xb89f9d0`); on match, clears the CDN vector before populating.
  - **Count check** (`0x1217b53..0x1217b8c`): compares `cdnEntries.size() != packInfos.size()`. On mismatch, calls `_populateCDNValues`.
  - **Mismatch fallback** (`0x121da80..0x121e055`): logs `"Mismatch detected between CDN config and required resource packs.\nCDN config packIdVersions:\n"` (`0xbe7502e`) and appends `"Reverting to legacy world pack downloading."` (`0xbe3e078`), clearing the CDN list so clients fall back to server-sent pack chunks.
- **`ResourcePacksInfoPacket` dispatch** (`0x1217e5b..0x1217e8a`):
  - Constructs `ResourcePacksInfoPacketPayload` via `0x27366d0`: sets `mResourcePackRequired` (`byte [rcx]`) from `[rax+0x4ca]`, `mHasAddonPacks` (`byte [rcx+1]`), `mHasScripts = 0` (`byte [rcx+2]`), `mForceDisableVibrantVisuals` (`byte [rcx+3]`), copies world template field (`0x20` bytes from `[rbx+0x28]`), and passes the populated pack info vector.
  - Sends to client via `mPacketSender` vtable `+0x28` (`0x1217e7d`).
  - Cereal schema field `"CDN URL"` is registered @ `0x2739cb6` (`0xbe03307`).

### `ResourcePackChunkData` Size & `texturepack-required` Handling
- **`ResourcePackChunkData` chunk size constant (`102400` / `0x19000`?)**: **not located in this static pass**.
  - A full `.text` scan for `0x19000` found hits inside OpenSSL (`0x4d665e` in `ssl\ssl_lib.c` `SSL_CTX_new_ex`), `msblob2obj_decode` (`0x6eacdb`), and one unattributed `sub rbx, 0x19000; cmovae r8, rbx` (`0x43c6b6`). None were attributed to `ResourcePackChunkDataPacket` or `ResourcePackDataInfoPacket` in this pass.
- **Chunk-send throttling / rate limit**: **not located in this static pass**.
- **`texturepack-required` handling on `ResourcePackClientResponse`** (refusal disconnect vs `HaveAllPacks` vs `Completed`): **not located in this static pass**. (Only the `PropertiesSettings` field `[+0xef]` and `ResourcePacksInfoPacket` payload constructor `0x27366d0` were read; `ServerNetworkHandler::handle(NetworkIdentifier const&, ResourcePackClientResponsePacket const&)` was not identified inside the `NetEventCallback` vtable slice `0xb89fb00..0xb8a0280`.)

---

## 4. Initial Join-to-Spawn Burst Sequence

What was **statically verified** in this pass:
- Packet factory/registration table includes `ResourcePackChunkDataPacket` (`0x271e250`), `ResourcePackChunkRequestPacket` (`0x2722170`), `ResourcePackClientResponsePacket` (`0x2725160`), `ResourcePackDataInfoPacket` (`0x272b350`), `ResourcePacksInfoPacket` (`0x2737740`), and `ResourcePackStackPacket` (`0x27305d0`) registered sequentially in `0x3ecfdc0..0x3ed056a` (`0x3ed0258..0x3ed0280`).
- `ServerNetworkHandler::_onClientAuthenticated` (`0x1217090`) performs the `player connected` log (`0x1217733`), CDN check/fallback (`0x1217ae6..0x1217cf1`), and sends `ResourcePacksInfoPacket` (`0x1217e5b..0x1217e8a`).
- Embedded packet docstring fragments confirm ordering intent:
  - `0xbe2b2a0`: `"...This packet should always be sent before StartGamePacket."` (voxel shapes data packet)
  - `0xbe2ce50`: `"...be sent immediately after the StartGamePacket for primary clients."`
  - `0xbc3a1e3`: `"...sent once from _sendLevelData() in the start of a game..."`

What was **not located in this static pass** (and remains **unverified at runtime**):
- Exact call-by-call order and batching/flushing boundaries inside `ServerNetworkHandler::handle(ResourcePackClientResponsePacket)` (`Completed`) -> `_sendLevelData()` -> `StartGamePacket` -> registries (`BiomeDefinitionListPacket`, `CreativeContentPacket`, `ItemRegistryPacket`, `AvailableActorIdentifiersPacket`) -> `NetworkChunkPublisherUpdatePacket` -> initial chunk queue -> `PlayStatusPacket(PlayerSpawn)`.

---

## 5. Repeatable Locators Summary

| Target | Exact locator |
| --- | --- |
| `PropertiesSettings` ctor | Callers of `0x7ebf30` (`0x7dced0`, `0x806590`) |
| `server.properties` parser | String `"Couldn't load properties from invalid data stream."` @ `0xbe3ac2f` -> fn `0x816fb0` |
| `compression-algorithm` FNV-1a | `"compression-algorithm"` @ `0xbbfa4f5` -> `0x818f3a`, compare `0x0b4df52a` (`snappy`) / `0x7c5452c4` (`zlib`) |
| Packet compressor dispatch | String `"corrupted snappy compressed block length"` or vtable slot `0xb8a6b28` -> `0x1343250` |
| `zlib` `deflateInit2_` level `7` | String `"Zlib deflateInit2 failed"` @ `0xbe408ac` -> helper `0x1269f90` <- `0x1269c90` <- `0x13434db`, `0x1343813` |
| `cdn_config.json` literal | `movabs 0x666e6f635f6e6463` @ `0x7e13d5` -> `CDNConfig` ctor `0xd429d0` |
| `_readConfigFile` | `"(anonymous namespace)::CDNConfigAnon::_readConfigFile"` @ `0xbc28fd6` -> `0xd75980` (vtable `0xb88e1f0`) |
| `_populateCDNValues` | `"Mismatch detected between CDN config"` @ `0xbe7502e` -> `0x121da80` <- `0x1217090` |
| `NetworkSettingsPacket::write` | `"Client Throttle Enabled"` @ `0xbc43cc2` -> `0x42819f0` (vtable slot `0xb9c7598`) |
| `ResourcePacksInfoPacket` send | `0x1217e5b` (`call 0x27366d0`) -> `0x1217e8a` |
