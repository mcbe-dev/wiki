# BDS & Client 1.26.71.1 — Next-Level Join-Speed Optimization Levers

Scope: **new, undocumented, or underused** join-speed, networking, and payload-reduction levers in Windows BDS `1.26.71.1` (`bedrock_server.exe`, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`) and Windows Client `1.26.71.1` (`Minecraft.Windows.exe`, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`). Items already documented in `join-loading-optimization.mdx` (e.g., `compression-threshold=0` trap, `server-build-radius-ratio` gate, `transport-recovery-profile`, `client-throttle-*` `+0x1f4` bug, `cdn_config.json` `reloadconfig`, `ResourcePackStack` 4-condition skip gate) are intentionally omitted or referenced only where new evidence extends them.

Evidence badges: `{code}` = directly verified in disassembly / `.rdata`; `{inferred}` = derived from verified code structure; `{recommendation}` = actionable tuning derived from `{code}` / `{inferred}`.

---

## 1. Hidden / Undocumented `server.properties` Keys (`0x816fb0..0x81b4f4`)

Shipped `server.properties` exposes **74** unique keys (`47` active, `28` commented — `1` overlap counted once by parser). Static disassembly of `PropertiesSettingsLoader::loadPropertiesSettingsFromStream` (`0x816fb0..0x81b4f4`) referenced **176** unique strings, revealing the following **hidden / undocumented** keys relevant to join speed, networking, tick scheduling, scripting, and payload/CPU overhead: `{code}`

| Hidden Key | Loader RVA | `PropertiesSettings` Offset | Ctor Default (`0x7ebfa0..0x7ec620`) | Verified Usage / Join Relevance |
| --- | --- | --- | --- | --- |
| `enable-script` | `0x819d61` | `+0x488` (`bool`) | `1` (`true`, `0x7ec44a`) | Copied into server settings at `0x7f4208` (`word [+0x488] -> [rbp+0x10c8]`) and logged at `0x8082e1`. Setting `false` disables the scripting engine when no Script API packs are needed, saving per-pack script context startup memory/CPU (`{code}`, `{inferred}`). |
| `server-wakeup-frequency` | `0x818d69` | `+0x100` (`int32`) | *(not set in window)* | Used as the divisor in `idiv dword ptr [r8 + 0x100]` against `0xf4240` (`1,000,000` µs) at `0x7f65c2..0x7f65e0`, stored at `[r9 + 0x2e8]`. Directly controls the server loop wakeup period in microseconds (`{code}`). |
| `raknet-joinflood-protection` | `0x81a179` | `+0x5ea` (`bool`) | `0` (`false`, `0x7ec572`) | Copied into `NetworkSystemOptions` (`[rbp + 0x14c8]`) at `0x7f4f39..0x7f4f74`. Disabled by default; enabling it protects RakNet join queues from join-flood spikes (`{code}`, `{inferred}`). |
| `enable-packet-rate-limiter` | `0x817e66` | `+0xf4` (`bool`) | `0` (`false`, `0x7ec111`) | Toggles server-side packet rate limiting (`packetlimitconfig.json` enforcement path). Off by default in constructor (`{code}`, `{inferred}`). |
| `enable-packet-receipt-eventing` | `0x817e91` | `+0xf5` (`bool`) | `0` (`false`, `0x7ec111`) | Toggles packet receipt eventing telemetry/callbacks. Keep `false` on high-join servers (`{code}`, `{recommendation}`). |
| `player-tick-throttled-input-batch-size` | `0x8195f3` | `+0x268` (`int64`) | *(from stack copy)* | Throttled player-input batch size. Relevant when many clients finish spawning and begin sending `PlayerAuthInput` simultaneously (`{code}`, `{inferred}`). |
| `player-tick-throttled-max-tick-credits` | `0x819621` | `+0x270` (`int64`) | *(from stack copy)* | Max tick credits for throttled player input handling (`{code}`). |
| `player-rewind-min-correction-delay-ticks` | `0x81956c` | `+0x259` (`uint8`) | `5` (`0x7ec24f`) | Rewind correction delay threshold (`{code}`). |
| `player-rewind-history-size-ticks` | `0x819597` | `+0x25c` (`uint16`) | `40` (`0x28`, `0x7ec26d`) | Per-player rewind history buffer depth (`{code}`). |
| `allow-unconnected-pings` | `0x81a204` | `+0x5eb` (`bool`) | `1` (`true`, `0x7ec572`) | Read at `0x7f4700`. Setting `false` suppresses unconnected ping responses if the server is behind a proxy/lobby (`{code}`, `{recommendation}`). |
| `allow-subclient-login` | `0x81a22f` | `+0x5ec` (`bool`) | `1` (`true`, `0x7ec57e`) | Controls whether split-screen subclient logins are accepted (`{code}`). |
| `disable-emote-chat` | `0x819f50` | `+0x5db` (`bool`) | `0` (`false`) | Logged/registered alongside `disable-persona` (`+0x5d9`) and `disable-custom-skins` (`+0x5da`) at `0x8085c1..0x80875b` (`{code}`). |
| `realms-stories-enabled` | `0x81a0b7` | `+0x6a8` (`bool`) | — | Toggles Realms Stories subsystem (`{code}`). |
| `emit-server-telemetry` | `0x819e2d` | `+0x158` (`bool`) | `0` (`false`, `0x7ec185`) | Controls server telemetry emission (`{code}`). |
| `minecraft-services-timeout` | `0x81a962` | `+0xe4` (`int32`) | `60` s (`0x3c`, `0x7ec0ec`) | Clamped to **`[0, 600]`** (`0x258`) seconds at `0x81a982..0x81a996`. Lowering it avoids stalling auth/service calls when upstream services are slow (`{code}`, `{recommendation}`). |
| `nethernet-log-level` | `0x81a610` | `+0x1e0` (`int32`) | `1` (`0x7ec1dd`) | Accepted values: `verbose`, `information`, `warning`, `error`, `criticalOnly`, `disabled` (`{code}`). |
| `nethernet-id` | `0x81a790` | UUID | — | Pins NetherNet server UUID (`xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`); useful for deterministic signaling identity (`{code}`). |
| `http-log-level` | `0x81a844` | `+0x1e4` (`int32`) | `2` (`0x7ec1dd`) | Supports `off` (`0`) and standard severity levels (`0x81a863..0x81acd8`) (`{code}`). |
| `server-port-mappings` | `0x81a2a3` | — | — | Parsed alongside `server-udp-ports`, `server-public-ip`, and `community-sift-config` (SSO-inlined checks at `0x8171ef..0x81722d`) (`{code}`). |
| `service-discovery` / `service-overrides` | `0x81a3e4` / `0x81a9d2` | JSON | — | JSON configuration blobs parsed at load time (`maxRetryAttempts` referenced near `0x81a511`) (`{code}`). |

Additional hidden non-join keys observed in `0x816fb0..0x81b4f4`: `enable-item-stack-net-manager-deprecated` (`0x818ac6`, `+0xf1`), `item-transaction-logging-enabled` (`0x818b36`), `chat-logging-enabled` (`0x8189f5`), `chat-log-file-enabled` (`0x8189de`), `chat-log-file-path` (`0x81891c`), `server-log-file-enabled` (`0x8189b3`), `server-log-file-path` (`0x8188d7`), `content-log-file-path` (`0x81895e`), `allow-commands` (`0x81869b`), `allow-code-builder` (`0x8186cd`, `+0xea`), `allow-command-blocks` (`0x8186f8`, `+0xeb`), `adventure-mode-overrides-enabled` (`0x81874e`), `server-authoritative-block-breaking` (`0x81940c`), `server-type` (`0x818439`, `+0x78`), `trusted-key` (`0x818492`), `white-list` (`0x818560`), `msa-gamertags-only` (`0x8188ac`), `language` (`0x818b8c`), `server-id` (`0x818be7`), `remote-server-communication-endpoint` (`0x818dea`), `wsserver-encryption` (`0x81813b`), `wserver-retry-time` (`0x817f2f`), `application-id` (`0x81a1a4`), `application-tenant-id` (`0x81a1d4`), `environment` (`0x81a46e`), `editor-enable-export` (`0x81acfb`), `editor-connection-policy` (`0x81ad90`). `{code}`

---

## 2. Dissection of the Top 5 Join-Burst Packets (`2.49 MB` Raw Total)

In BDS `1.26.71.1`, `_sendAdditionalLevelData` (`0x121ff40..0x1222b8c`, called from `0x121fda3` and `0x1237177`) computes a single boolean stack flag `byte [rbp + 0x1b67]` at `0x1220b86..0x1220bb3`: `{code}`

```c
// BDS 1.26.71.1 RVA 0x1220b86..0x1220bb3
bool clientSideGen = level->isClientSideGenerationEnabled()     // Level vtable +0xc30
                  && serverPlayer->mIsCompatibleWithClientSideChunkGen; // [ServerPlayer + 0xe38]
// Stored at [rbp + 0x1b67] AND written into StartGamePacket [rbp + 0xc10]
```

| Packet (ID) | Raw Size (% of Burst) | BDS Vtable / `getName` / `getId` | BDS Join Gate / Caching Behavior | Optimization Lever |
| --- | --- | --- | --- | --- |
| `CraftingDataPacket` (`52` / `0x34`) | `1,075,195 B` (43.2%) | vt `0xb9af490`, `getName` `0x3be9320`, ctor `0x3be914a`, dtor `0x3d556c0` | Cloned via `0x3cfcf17` (`0x148` B object); `clearRecipes` lives at `[pkt + 0x138]` (`0x3be92fc`). No `server.properties` switch to skip it on vanilla BDS (`{code}`). | **Custom server/proxy**: pre-serialize & pre-compress once at startup; optionally send a minimal initial recipe set and push the rest post-spawn with `clearRecipes=0` (`{recommendation}`). |
| `AvailableCommandsPacket` (`76` / `0x4c`) | `406,237 B` (16.3%) | vt `0xb882750`, `getName` `0x2d41fa0`, `getId` `0x2d41f90` | Built per-player by `0xae6e00` (called from `0x121fdcf`) iterating command/enum vectors (`+0xe0/+0xe8`, `+0x110/+0x118`). `mojang-commands.json` (`0xbbe9290`, xref `0xf92098`) is a vanilla data asset, **not** a runtime `config/commands.json` hiding file in shipped BDS (`{code}`). | No shipped `config/commands.json` exists in BDS `1.26.71.1`. On custom servers/proxies, omit non-essential enums/overloads from `AvailableCommandsPacket` to cut up to ~16% of the raw burst (`{inferred}`, `{recommendation}`). |
| `BiomeDefinitionListPacket` (`122` / `0x7a`) | `338,760 B` (13.6%) | vt `0xb8a1060`, `getName` `0x2d480e0`, `getId` `0x2d480d0` | **2-slot cached** in `ServerNetworkHandler` at `[r14 + r13*8 + 0x520]` (`0x1221d8e..0x1221da8`), indexed by `clientSideGen` (`0` or `1`). Passes `clientSideGen` as `r8d` into serializer `0x17f6660` (`0x1221f07`). Always sent on join, but cached per flag value (`{code}`). | Custom servers/proxies serving static hubs can send a minimal/empty biome definition list (client exits loop cleanly on empty list) (`{recommendation}`). |
| **`JigsawStructureDataPacket` (`313` / `0x139`)** | `209,537 B` (8.4%) | vt `0xb8a1960`, `getName` `0x32b2690`, `getId` `0x32b2680` | **Unconditional when registry is non-null**: `0x122041e..0x122048e` checks only `if (level->vtable[+0x2e8]()->[+0x2b8] != nullptr)`, then serializes (`0x32b5530`) and sends. **Not gated** by `client-side-chunk-generation-enabled` or any `server.properties` key (`{code}`). | Cannot be disabled via vanilla BDS `server.properties`. Custom servers/proxies that do not rely on client-side jigsaw structure previews can omit this packet completely (`-209.5 KB` raw) (`{recommendation}`). |
| **`FeatureRegistryPacket` (`191` / `0xbf`)** | `139,733 B` (5.6%) | vt `0xb8a1840`, `getName` near `0x2b56000` | **Fully gated on `clientSideGen` (`byte [rbp + 0x1b67]`)**: `0x1222592: cmp byte ptr [rbp + 0x1b67], 0; je 0x12226ab` completely skips constructing and sending `FeatureRegistryPacket` when `client-side-chunk-generation-enabled=false` or `[ServerPlayer + 0xe38] == 0` (`{code}`). | **Tradeoff**: Disabling `client-side-chunk-generation-enabled` skips **`139.7 KB` raw**, but on vanilla BDS triggers the `545` vs `65` chunk burst (`+1.06 MB` raw) — so it is a **net win only** on custom servers/proxies (void/flat/static lobbies) or tiny `view-distance` where extra chunks are negligible (`{inferred}`, `{recommendation}`). |

---

## 3. NetherNet / WebRTC / ICE / SCTP & Packet Compression Fast-Paths

- **No hidden `server.properties` keys for zlib level, snappy tuning, or flush interval**: Full scan of `0x816fb0..0x81b4f4` and `.rdata` pattern scans (`nethernet-*`, `sctp-*`, `compression-level`, `zlib*level`, `mFlushInterval`, `flush*interval`) confirm only **`nethernet-id`** and **`nethernet-log-level`** exist under `nethernet-*`, and only **`sctp-port`** under `sctp-*`. `{code}`
- **Hardcoded `zlib level=7` confirmed**: The BDS compression dispatcher passes `mov r8d, 7` at `0x13434d2` directly to `deflateInit` wrapper `0x1269c90` with no property override. `{code}`
- **WebRTC internal field trials are compiled in (`88` unique `WebRTC-*` strings)** (e.g., `WebRTC-AddPacingToCongestionWindowPushback`, `WebRTC-Bwe-*`, `WebRTC-UseTurnServerAsStunServer`), but no `server.properties` key exposes them directly. `{code}`
- **Logging fast-path**: Setting hidden `nethernet-log-level=disabled` (or `error`) and `http-log-level=off` eliminates transport/HTTP log formatting overhead during connection bursts. `{recommendation}`

---

## 4. Client Fast-Join / Cache Paths

- **`resource_pack_download_cache` (`Minecraft.Windows.exe` `0x10903a30`, single xref `0x1a40db3`)**: Built by joining the base cache directory (`[rcx + 0x1d0]`) with `"resource_pack_download_cache"` using `'/'` (`0x2f`) via `0x90fc80`. No hidden `server.properties` key disables or resizes this client-side cache; keeping pack UUID + version unchanged maximizes reuse across joins. `{code}`, `{recommendation}`
- **`ClientBlobCache` strings**: `.rdata` exposes only `BlobCacheProtocol`, `BLOB_CACHE`/`blob_cache`, and `CLIENT_BLOB_CACHE`/`client_blob_cache` identifiers — no configurable disk/RAM cap key was found in client `.rdata` (`5 ms` throttle and `4,095`-hash packet cap remain the known structural bounds). `{code}`
- **Skin / Persona / Emote flags (`0x8085c1..0x80875b`)**: BDS reads `disable-persona` (`+0x5d9`), `disable-custom-skins` (`+0x5da`), and hidden `disable-emote-chat` (`+0x5db`) and forwards them into the server configuration map at `0x8085de` / `0x8086a7`. Disabling custom skins (`disable-custom-skins=true`) and persona (`disable-persona=true`) reduces `PlayerListPacket` (`63`) skin-payload bloat in high-player lobbies where every joining client receives skin blobs for all online players. `{code}`, `{inferred}`

---

## 5. Summary of Highest-Value NEW Levers

1. **Custom server/proxy static lobby**: Omit **`JigsawStructureDataPacket` (`209.5 KB`)** and **`FeatureRegistryPacket` (`139.7 KB`)** (total **`-349.3 KB` raw / 14.0% of the join burst**) — BDS itself already skips `FeatureRegistryPacket` whenever `clientSideGen == false` (`0x1222592`). `{code}`, `{recommendation}`
2. **Vanilla BDS without Script API packs**: Test hidden **`enable-script=false`** (`+0x488`, default `1`) to avoid initializing the script runtime. `{code}`, `{recommendation}`
3. **High-churn BDS lobbies**: Enable hidden **`raknet-joinflood-protection=true`** (`+0x5ea`, default `0`), set **`minecraft-services-timeout`** lower than `60` s (`[0, 600]`) to fail fast on slow upstream auth, and disable unused logging with **`nethernet-log-level=error`** / **`http-log-level=off`**. `{code}`, `{recommendation}`
4. **Proxy-fronted BDS**: Consider hidden **`allow-unconnected-pings=false`** (`+0x5eb`, default `1`) if direct server-list pings are unwanted, and **`server-wakeup-frequency`** (`+0x100`, divisor of `1,000,000` µs at `0x7f65d0`) only after profiling tick latency. `{code}`, `{recommendation}`
5. **High-population lobbies**: Pair `disable-custom-skins=true` + `disable-persona=true` (and hidden `disable-emote-chat=true` if unneeded) to trim `PlayerListPacket` burst size. `{code}`, `{inferred}`
