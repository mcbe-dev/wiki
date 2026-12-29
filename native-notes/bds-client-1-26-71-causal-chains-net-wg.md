# BDS & Client `1.26.71.1` Multi-Cause Causal Chains: Network Violation Dispatch, Packet Ingestion, Server-Authoritative Movement, Worldgen, and Material Blending

Static read-only PE64 causal-chain audit closing open interactions across four baseline notes:
- `native-notes/bds-1-26-71-packet-limits-and-violations.md`
- `native-notes/bds-1-26-71-packet-violations-deep.md` (`#85`)
- `native-notes/bds-1-26-71-server-auth-movement.md`
- `native-notes/bds-client-1-26-71-worldgen-and-blend.md`

Plus reconciliation with the live NetherNet wire probe (`#95`, `gophertunnel@v1.64.0`).

- **BDS target (`1.26.71.1`)**: `bedrock_server.exe` (`244,324,208` bytes, SHA-256 `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`, `ImageBase = 0x140000000`).
- **Client target (`1.26.71.1`)**: `Minecraft.Windows.exe` (`342,161,224` bytes, SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`, `ImageBase = 0x140000000`).
- **Method**: Static read-only PE64 / Capstone disassembly (neither binary was executed or modified). All addresses are **RVAs** relative to `0x140000000`.
- **Evidence tag**: All binary claims below are `{code}`. Live wire observations referenced from `#95` are explicitly noted as `{실측}`. Unlocated downstream edges are stated explicitly rather than guessed.

---

## 1. Resolution of `#85` vs `#95`: `PacketViolationWarningPacket (156)` Discrepancy (`{code}`)

Two separate discrepancies existed between static note `#85` (`bds-1-26-71-packet-violations-deep.md`) and live wire capture `#95`:

1. **`#85` claimed** valid rate-limited packets do **not** send `PacketViolationWarningPacket (156)`. **`#95` measured `{실측}`** 3 `PacketViolationWarning (156)` packets on the wire with `"Packet limit reached"` when `enable-packet-rate-limiter=true` triggered.
2. **`#85` reported** internal `PacketSecurityController` returning severities `1 / 2 / 3` (`Warning / FinalWarning / TerminatingConnection`). **`#95` decoded `{실측}`** `type=0, sev=0 / 1 / 2` on the wire via `gophertunnel@v1.64.0`.

Both discrepancies are completely resolved by disassembly:

### 1.1 Why `PacketViolationWarningPacket (156)` IS Sent on Valid Rate-Limited Packets (`{code}`)

Inside `NetworkSystem::_sortAndPacketizeEvents` (`0x12f19a3..0x12f1d13`):

```asm
012f19eb: call    r10                         ; PacketViolationHandler::slot[1] (0x170cbc0)
012f19ee: mov     dword ptr [rbp + 0x4a4], eax ; internal severity: 0=Unknown, 1=Warning, 2=FinalWarning, 3=Terminating
012f19f4: cmp     dword ptr [rbp + 0x4a4], 0
012f19fb: je      0x12f1a2e                   ; 0 => no violation, dispatch packet normally
012f19fd: test    byte ptr [rbp + 0x260], 1   ; readResult.ok
012f1a04: je      0x12f1bb1                   ; malformed: copy nested readResult error vectors
; valid packet that hit PacketSecurityController rate limit:
012f1a0a: mov     rcx, qword ptr [rbp + 0x350]
012f1a11: mov     rax, qword ptr [rcx]
012f1a14: mov     rax, qword ptr [rax + 0x18] ; outer slot[3] (0x170ca00) -> controller error 0x1308ec0 ("Packet limit reached")
012f1a22: call    qword ptr [rip + ...]
012f1a29: jmp     0x12f1c38                   ; <-- MERGES into the SHARED warning-send path!
...
012f1c38:                                     ; collects error context strings into r13
012f1cc5: mov     rdx, qword ptr [rbp + 0x340]
012f1ccf: mov     rax, qword ptr [rax + 0x68] ; NetEventCallback::onPacketViolationWarning (0x1208350)
012f1cfa: mov     r8d, dword ptr [rbp + 0x4a4] ; passes internal severity 1 / 2 / 3
012f1d01: mov     r9d, dword ptr [rbp + 0x4b0] ; packetId
012f1d08: call    r10                         ; ALWAYS sends PacketViolationWarningPacket (156) when severity != 0!
```

**Correction to `#85`**: `#85` misread `0x12f1a04: je 0x12f1bb1` as skipping `onPacketViolationWarning`. In fact, `0x12f1a0a..0x12f1a22` fetches `"Packet limit reached"` via outer `slot[3]` (`0x170ca00 -> 0x1308ec0`, string @ `0xbc44b9a`), and **`0x12f1a29: jmp 0x12f1c38` unconditionally merges into the shared `onPacketViolationWarning` (`0x1208350`) call at `0x12f1d08`**. Therefore, every non-zero violation (strikes 1, 2, and 3 on valid rate-limited packets **and** malformed packets) emits `PacketViolationWarningPacket (156)` on the wire.

### 1.2 Why Wire `sev` Is `0 / 1 / 2` While Internal `sev` Is `1 / 2 / 3` (`{code}`)

`ServerNetworkHandler::onPacketViolationWarning` (`0x1208350`) calls the **`PacketViolationWarningPacketPayload` constructor (`0x429f110`)** at `0x120837d` before setting `mSerializationMode = 1` (`BinaryStream`) at `0x12083dd` and sending via `0x12d4e40`:

```asm
; 0x429f110(outPayload=rcx, unused=rdx, internalSeverity=r8d, packetId=r9d, context=[rsp+0x70])
0429f123: dec     r8d
0429f126: cmp     r8d, 3
0429f12a: mov     eax, 0xffffffff             ; -1 if internalSeverity not in {1, 2, 3}
0429f12f: cmovb   eax, r8d                    ; 1->0, 2->1, 3->2!
0429f133: mov     dword ptr [rcx], 0          ; HARDCODES Violation Type = 0!
0429f139: mov     dword ptr [rcx + 4], eax    ; Violation Severity = internalSeverity - 1
0429f13c: mov     dword ptr [rcx + 8], r9d    ; Violating packet id
```

`PacketViolationWarningPacket::write` (`slot[5]` @ `0x429a1c0`, vtable `0x0b8a19f0`) writes those exact payload fields (`+0x30` `"Violation Type"`, `+0x34` `"Violation Severity"`, `+0x38` `"Violating packet id"`, `+0x40` `"Violation context"`) verbatim in BinaryStream mode (`r15d == 1`, `0x429a253..0x429a2e5`) or via Cereal helper `0x4347870` when `mode in {3, 4, 5}` (`0x429a213..0x429a24e`).

**Exact mapping table (`{code}`):**

| Internal `PacketViolationSeverity` (`0x1308dc0` / `0x170d9f0`) | Name | Wire `PacketViolationWarningPacket+0x34` (`0x429f110`) | Wire `Violation Type` (`+0x30`) |
| ---: | --- | ---: | ---: |
| `0` | `Unknown` (no violation) | `-1` (`0xffffffff`, never sent in normal path) | `0` (hardcoded) |
| `1` | `Warning` | **`0`** | **`0`** (hardcoded) |
| `2` | `FinalWarning` | **`1`** | **`0`** (hardcoded) |
| `3` | `TerminatingConnection` | **`2`** | **`0`** (hardcoded) |

This matches `#95`'s live wire capture (`type=0, sev=0/1/2`, `"Packet limit reached"`, followed by disconnect on strike 3) bit-for-bit.

> Note: `0x429f133` unconditionally stores `0` into `Violation Type` (`+0x30`), discarding the caller's violation type on `PacketViolationWarningPacket (156)` constructed through `0x1208350`.

---

## 2. Complete Packet Ingestion-to-Disconnect Causal Chain (`{code}`)

### 2.1 `NetworkConnection` Peer Stack (`0x12e5370`)

Constructed in strict wrap order (outermost stored at `[conn+0x118]`):

| Layer | `NetworkConnection` offset | Vtable RVA | Alloc size | Role / Limits |
| --- | --- | --- | --- | --- |
| 1. Outermost diagnostic ring peer | `[conn+0x108]` / `[conn+0x118]` | `0x0b8f6400` | `0xd08` | `receivePacket` `0x170d770 -> 0x170d260`. Records a **3-entry ring buffer** (`0x220` B/entry, up to `0x100` B payload preview) for recv (`+0x18`) and send (`+0x688`). No drop/kick gate. |
| 2. `BatchedNetworkPeer` | `[conn+0xe8]` | `0x0b8a6240` | `0x170` | Ctor `0x133eb40`, `receivePacket` `0x133ff20`, `sendPacket` `0x133fc90`. `onNewOutgoingConnection` (`0x12f4cc3`) sets `[BatchedPeer+0x70] = 0xa00000` (`10 MiB` send buffer cap). |
| 3. `CompressedNetworkPeer` | `[conn+0xd8]` | `0x0b8a6b20` | `0x90` | `receivePacket` `0x13439e0`, `sendPacket` `0x1343250`. Ctor (`0x12e5881..0x12e5887`) sets **`enabled=0` (`+0x58`), `prefix=1` (`+0x59`), `maxDecompressedSize = 0x4000000` (`64 MiB` = `67,108,864` B at `+0x60`)**. |
| 4. `EncryptedNetworkPeer` | `[conn+0xc8]` | `0x0b8a6bd0` | `0x100` | `receivePacket` `0x13667d0`. Strips/verifies encryption trailer (`[rax+0x28]`); returns `2` (`BrokenData`) if `decryptedLen <= trailerLen` (`0x1366895`). |
| 5. Transport (`RakNet` / `NetherNet`) | inner | transport-specific | — | Raw framed byte buffers. |

> **Important correction on decompression cap**: In BDS `1.26.71.1`, **`CompressedNetworkPeer` (`+0x60`) enforces `0x4000000` (`64 MiB`)**, **not `10 MiB`**, for both zlib (`0x1343b0a -> 0x126a390`, `r9 = [r14+0x60]`) and snappy (`0x1343c3e: cmp rcx, [r14+0x60]; ja return 2`). The **`10 MiB` (`0xa00000`)** constant in `NetworkSystem` (`0x12f4cc3`) is written to **`[conn+0xe8]` (`BatchedNetworkPeer+0x70`, send-batch cap)** and is also the default per-packet **`Packet::getMaxSize()`** (`0x00c3a7a0`).

### 2.2 Step-by-Step Ingestion-to-Disconnect Gates

| Stage | RVA | Exact Gate / Constant | Failure Action / `DisconnectFailReason` |
| --- | --- | --- | --- |
| 1. Transport decrypt | `0x13667d0` (`EncryptedNetworkPeer`) | If cipher active (`[rsi+0x28] != 0`): decrypt and verify `decryptedLen > trailerLen` (`0x1366895`). | Returns `2` -> `_sortAndPacketizeEvents` (`0x12f2480`) calls `0x12f3450(..., 0x9f)` = **`BrokenData (159)`**. |
| 2. Batch decompress | `0x13439e0` (`CompressedNetworkPeer`) | When `enabled == 1` (`+0x58`): reads 1-byte header if `prefix == 1` (`+0x59`): `0xff` raw, `0x00` zlib (`0x126a390`, chunk `0x10000` B), `0x01` snappy (`0x29840`/`0x2a960`). Both algorithms enforce **`maxDecompressedSize = [r14+0x60] = 0x4000000` (`64 MiB`)**. | Returns `2` (corrupt stream, unknown algo byte, empty buffer, or `> 64 MiB`) -> **`BrokenData (159)`** (`0x12f2480`). |
| 3. Batch unpack (`BatchedNetworkPeer`) | `0x133ff20` | Calls `ReadOnlyBinaryStream::getString` (`0x1265880`) with `maxLen = 0xffffffffffffffff` (`r9 = -1`, `0x1340078`) one entry per `receivePacket` call until `readPos == end` (`0x133ff39`). | **NO hardcoded max packets-per-batch count limit exists** in `BatchedNetworkPeer::receivePacket` or `_sortAndPacketizeEvents`. Malformed length prefix sets `stream.failed` -> returns `2` -> **`BrokenData (159)`**. |
| 4. `_sortAndPacketizeEvents` loop pacing | `0x12f0219`, `0x12f0540`, `0x12f21b5` | Wall-clock time-slice budget: **`deadline = start + 0xf4240` ns (`1 ms`)** (`0x12f0219`). After each packet, `0x12f21b5` compares `now` vs `deadline`; if exceeded, clears `[rbp+0x4cf]` and stops draining for this call. When disconnect pending (`[conn+0x199]==1`), enforces **`0x1dcd6500` ns (`500 ms`)** grace (`0x12f0540`). | Deferral (not a kick); remaining queued packets stay for next call. |
| 5. Packet header decode | `0x12f0fdf..0x12f10f2` | VarUInt header: `packetId = hdr & 0x3ff` (`0..1023`), `senderSubId = (hdr >> 10) & 3`, `targetSubId = (hdr >> 12) & 3`. Looks up handler slot `[netSys + ((hdr>>7)&0x18) + 0x1e0]`. | If handler slot null and `senderSubId == 0` (`0x12f1181`), calls `0x12f3450(..., 0x29)` = **`Disconnected (41)`**. |
| 6. `allowIncomingPacketId` | `0x12f111f..0x12f117f` -> `0x120e5f0` | Checks connection auth/play state against **primary client (`r8d = 0` @ `0x120e84a`)**, then dispatches Script API `IncomingPacketEvent` (`0x1811070 -> 0x18295b0`). | Return `0` = allow. Return **`1`** = **silent drop** (Script cancel; no log/violation/kick, `0x12f1167`). Return **`2`** = **`Disconnected (41)`** at `0x12f1173` (inner call also passes **`UnknownPacket (48)`** @ `0x120e671` or **`UnexpectedPacket (49)`** @ `0x120e8c2` via `0x11fcf40`). |
| 7. `createPacket` factory | `0x12f1227` -> `0x12e8120` | Jump table `0x0b8a5a00`, bounds check `cmp edx, 0x170; ja nullptr` (`243` non-null entries; `324` omitted). | If `nullptr` (`0x12f122d`), skips decode and continues loop (`sil = 1` @ `0x12f126d`). |
| 8. `Packet::checkIncomingSize` (`slot[4]`) | `0x12f138f..0x12f142b` -> `0x1307830` | Active only when `0x12f50e0` returns `true` (`[netSys+0x100]` flag + `vtable+0x78`). Checks `payloadSize <= getMaxSize()`: **`10 MiB` (`0xa00000`)** for 243 packets, **`550` B (`0x226`)** for `CommandRequestPacket (77)` (`0x03bd0ba0`). | Builds error `0x73` `"Server-bound packet too large! Type={} Size={}"` (`0xbb92f70`); jumps to `0x12f22d3 -> 0x12f1720` (skips `read()`, enters violation handler!). |
| 9. `Packet::read` (`slot[9]`) | `0x12f1431..0x12f184c` | Sets `mClientSubId` (`[pkt+0x10]`), deserializes BinaryStream or CerealOnly(5), runs `isValid()` (`16` custom overrides). Sets `readResult.ok` @ `[rbp+0x260]`. | Failure feeds `readResult.ok == 0` into stage 10. |
| 10. `PacketViolationHandler::slot[1]` | `0x12f19a3..0x12f1d08` -> `0x170cbc0` | Returns `max(innerScorer, controllers[subClientId])`. **Malformed (`0x170d9f0`)**: `type=0` promoted to `1` (`2000.0f`) + `count*250.0f` >= `2000.0f` -> **1st malformed packet = `3` (`TerminatingConnection`)**; decays on valid packets via `expf(-dt_ms / 200.0f)` with floor `500.0f`. **Rate limit (`0x1308dc0`)**: non-decaying `uint8` strike counter (`+0x28`): `1->1`, `2->2`, `3->3`, `>=4->0`. | Always calls **`onPacketViolationWarning` (`0x1208350`)** -> sends **`PacketViolationWarningPacket (156)`** with `type=0, sev=internal-1` (`0/1/2`). If rate-limit flag `[rbp+0x4bf]==1` & `readResult.ok==1`, logs `"Packet Limit Violation..."` (`0xbb938a7`). Calls `onPacketViolation` (`0x12080c0`): if `sev==3`, calls `disconnectClient` w/ **`KickedForExploit (56 / 0x38)`** (`0x120815f`) and terminates loop (`esi=3, edi=0`). |
| 11. Concrete handler validation | `ServerNetworkHandler::handle` | Per-packet gameplay checks (e.g., `TextPacket` `512` B cap / `[pkt+0x98]==1` -> `UnexpectedPacket (49)`; `SubClientLoginPacket` -> `116`/`150`/`54`; `ResourcePackChunkRequestPacket` after spawn -> `56`). | Drops packet or disconnects via `0x11fcf40` with handler-specific `DisconnectFailReason` (`0..159`). |

**Max packets-per-batch conclusion (`{code}`)**: No integer max packets-per-batch cap exists in `BatchedNetworkPeer::receivePacket` (`0x133ff20`) or `NetworkSystem::_sortAndPacketizeEvents` (`0x12f00c0`). Batch ingestion is bounded instead by: (a) **`64 MiB` (`0x4000000`)** decompressed batch size in `CompressedNetworkPeer`, (b) the **`1 ms` (`0xf4240` ns)** per-call wall-clock draining budget in `_sortAndPacketizeEvents`, and (c) per-packet `PacketSecurityController` (`BucketPacketLimitAlgorithm`) rate limits when `enable-packet-rate-limiter=true`. *(Note: `maxPacketsReceivedRate` string @ `0xbc1add3` belongs to telemetry/rate stats; no hard batch-count constant was found in `BatchedNetworkPeer`.)*

---

## 3. `ServerAuthoritativeMovement` Rewind/Correction Loop & `PropertiesSettings` `+0x248..+0x28c` (`{code}`)

### 3.1 `PropertiesSettings` -> `PlayerMovementSettings` Copy (`0x86bcbd..0x86bd15`)

`0x86bcbd..0x86bd15` copies `PropertiesSettings + 0x248 .. +0x287` (`0x40` bytes) wholesale into a **`PlayerMovementSettings`** struct (also initialized directly from shared default float vector `[0.85f, 0.5f, 2.5e-5f, 0.005f]` @ `0xb7f21e0` in `0xdbaeb4` and `0xdbb0f2`), and copies `qword [PropertiesSettings + 0x288]` immediately beside it (`[rbp + 0x9e0]`).

**Exact `PropertiesSettings` -> `PlayerMovementSettings` offset map and verified downstream readers (`{code}`):**

| `PropertiesSettings` | `PlayerMovementSettings` | Type / Default | Key Name | Verified Downstream Reader(s) |
| --- | --- | --- | --- | --- |
| `+0x248` | `+0x00` | `float` (`0.85f`) | `player-movement-action-direction-threshold` | Copied at `0x86bcbd`, `0xdbaeb4`, `0xdbb0f2`, and via `ILevel::getPlayerMovementSettings()` (`vtable+0x980`, `0xd5a778`). Individual arithmetic consumer site not located in this pass. |
| `+0x24c` | `+0x04` | `float` (`0.5f`) | `player-position-acceptance-threshold` (raw) | Diff/config (`0x807550`), copied to `PlayerMovementSettings+0x04`. |
| `+0x250` | `+0x08` | `float` (`2.5e-5f`) | derived `(v/100)^2` (`playerRewindPosAcceptance`) | `ReplayStatePolicy` (`0x26d7de0`): acceptance check (`0x26d8259`). |
| `+0x254` | `+0x0c` | `float` (`0.005f`) | derived `v/100` (`playerRewindPosPersuasion`) | `ReplayStatePolicy` (`0x26d7de0`): persuasion step (`0x26d82c0..0x26d8364`). |
| `+0x258` | `+0x10` | `uint8` (`2`) | *(internal)* | Consecutive persuades cap (`0xdbaebf: word 0x502`); maps to `ReplayStatePolicy+0x2e` (default `2`). |
| `+0x259` | `+0x11` | `uint8` (`5`) | `player-rewind-min-correction-delay-ticks` | `ReplayStatePolicy+0x2d` (`0x26d8017..0x26d801f`: `<= 5` => min **`6` ticks** between corrections). |
| `+0x25a` | `+0x12` | `uint8` (`10`) | *(internal)* | Initialized to `0x0a` (`0xdbaec6`). |
| `+0x25c` | `+0x14` | `uint16` (`40`) | `player-rewind-history-size-ticks` | `ReplayStatePolicy` + history allocator `0xb346ac0` (`0xb346b32..0xb346b4a`, clamped **`[1, 1000]`**). Synced in `StartGamePacket` (`0x12206e7 -> 0x258b190`). |
| **`+0x268`** | **`+0x20`** | `int64` (`-1`) | `player-tick-throttled-input-batch-size` | Copied at **`0x185c56f`** into ECS component **`0x70ca8f01`** (`vtable 0xb8f6d40`, offset **`+0x08`**). Read by `slot[1]` (`0x1735bc0`: returns `min(configured, defaultVal)` unsigned when `r8b==1`) and `slot[2]` (`0x1735be0`: rejects batch if `batchSize > [rcx+0x08]` unsigned; `-1 = UINT64_MAX` disables cap). |
| **`+0x270`** | **`+0x28`** | `int64` (`-1`) | `player-tick-throttled-max-tick-credits` | Copied at **`0x185c56f`** into ECS component **`0x70ca8f01`** (offset **`+0x10`**). Read by `slot[1]` (`0x1735bc0`: returns `min(configured, defaultVal)` unsigned when `r8b==0`). |
| `+0x278` | `+0x30` | `bool` (`false`) | `server-authoritative-movement-strict` | Copied at **`0x185c56a`** into component **`0x70ca8f01+0x18`**, returned by `slot[3]` (`0x11390`). Passed to `ReplayStatePolicy` (`0x26d7de0`, `bpl`); when `true`, skips persuasion and emits correction (`2`). |
| **`+0x279`** | **`+0x31`** | `bool` (`false`) | `server-authoritative-dismount-strict` | Copied at **`0x185c566`** into component **`0x70ca8f01+0x19`**, returned by `slot[4]` (`0x113a0`). |
| **`+0x27a`** | **`+0x32`** | `bool` (`false`) | `server-authoritative-entity-interactions-strict` | Read directly in **`ItemUseOnActorInventoryTransaction::handle`** (`0x3a6ff6e: cmp byte [r15+0x32], 1`, where `r15` comes from `Level::getPlayerMovementSettings()` @ `0x3a6eda3`). When `1`, runs server-side aim/raycast check (`0x3a6ff79..0x3a6ffbc`) using `getPickRange` (`0x2b1c550`). |
| `+0x280` | `+0x38` | `bool` (toggle `0x21`) | `server-authoritative-block-breaking` | Read via `ILevel::getPlayerMovementSettings()` (`+0x980`) at **`0x2b15fd6`**, **`0x2b17eec`**, **`0x2b17fd2`**, **`0x2b18838`**, and **`0x3a857f2`**. |
| **`+0x284`** | **`+0x3c`** | `float` (`1.5f`, min `1.0f`) | `server-authoritative-block-breaking-pick-range-scalar` | Multiplies base pick range (`12.0f` Creative/`GameType==5` w/ `[rcx+0x468]==1`, else **`6.7f`**) at **`0x171aca3`**, **`0x171b1b0`**, and **`0x171bf49`** (`mulss xmm0/xmm8, [rax+0x3c]`). At default `1.5f`: **`10.05f`** Survival / **`18.0f`** Creative. |
| **`+0x288`** | *(adjacent `[rbp+0x9e0]`)* | `uint8` (`0`) | `server-authoritative-entity-attack-request-validation` | Parsed by `0x8148d0` (`0=disabled, 1=observe, 2=enforce`); packed with `+0x289` and `+0x28c` into the `qword` copied at `0x86bd0e` -> `[rbp+0x9e0]`. *(Downstream consumer past `0x86bd0e` not located in this pass; note `ItemUseInventoryTransaction::handle` @ `0x3a6d358` logs `"incompatible attack request"` with `"ItemDefined"` / `"TargetedActor"`.)* |
| **`+0x289`** | *(adjacent)* | `uint8` (`0`) | `server-authoritative-entity-attack-range-validation` | Same `qword` copy @ `0x86bd0e`. *(Downstream consumer not located in this pass.)* |
| **`+0x28c`** | *(adjacent)* | `float` (`0.5f`) | `server-authoritative-entity-attack-range-tolerance` | Same `qword` copy @ `0x86bd0e`; values `> 1.0f` warn (`0xbe44ace`) but are kept. *(Downstream consumer not located in this pass.)* |

### 3.2 End-to-End Rewind & Correction Causal Loop (`{code}`)

1. **Ingress & `PlayerMovementSettings` sync on join**: `0x12206e7` fetches `ILevel::getPlayerMovementSettings()` (`+0x980`), passes it at `[rsp+0x78]` (`0x12209cd`) into `StartGamePacket` builder `0x258b190` (`SyncedPlayerMovementSettings` carries `"Rewind History Size"` and `"Server Authoritative Block Breaking"`).
2. **Input validation & batch/credit gate**:
   - `PlayerAuthInputPacket (144)` (`isValid` @ `0x42bd080`) enforces finite float vectors, `|mPos| < 2^25`, `|mYHeadRot| <= 2^25`, **`|mPosDelta| <= 500.0f`**, and `InputData` bit consistency.
   - ECS component **`0x70ca8f01`** (`0x185c598`, vtable `0xb8f6d40`) enforces `playerTickThrottledInputBatchSize` (`+0x268`) and `playerTickThrottledMaxTickCredits` (`+0x270`) via `0x1735bc0` / `0x1735be0` (default `-1 = UINT64_MAX` disables extra throttling beyond caller defaults).
3. **Correction decision (`0x699ef36 -> 0x699d760 -> ReplayStatePolicy 0x26d7de0`)**:
   - Enabled check (`[rcx+0x2c] == 0` -> return `0`).
   - Minimum delay check: `(currentTick - lastCorrectionTick) <= mMinCorrectionDelayTicks` (`[rcx+0x2d]`, default **`5`**) -> return `0` (min spacing **`6` ticks**).
   - Computes `distSq = |clientPos - serverPos|^2` (`0x26d8036..0x26d806d`).
   - **Hard mismatch (`2`)**: `distSq > [rcx+0x20]`, OR `(distSq > 1e-7f && consecutivePersuades >= [rcx+0x2e])`, OR (`InputData` bit `0x2d` set and wrapped angle diff `> [rcx+0x20]`).
   - **Grace period (`0`)**: if `[rcx+0x18] == 1` (external server position update via `vtable+0x18` @ `0x26d8370`) and `dt < 21` (`<= 20` ticks).
   - **Acceptance (`1`)**: if `distSq < [rcx+0x24]` (`2.5e-5f`), accepts `clientPos` and resets `consecutivePersuades = 0`.
   - **Strict vs persuasion**: if `server-authoritative-movement-strict` (`bpl`) is `true`, returns **`2`** immediately. Otherwise, if `distSq > 1e-7f && persuasion > 0.0f` (`0.005f`), nudges server pos toward client by `min(sqrt(distSq), persuasion)` and increments `consecutivePersuades`, returning **`1`**.
4. **History rewind & `CorrectPlayerMovePredictionPacket (161)` emission (`0x699da31..0x699dcb5`)**:
   - Rewind buffer allocated in `0xb346ac0` with capacity clamped **`[1, 1000]`** ticks (default **`40`**).
   - On return code **`2`**, populates `mPos`, `mPosDelta`, `mVehicleRotation`, optional `mVehicleAngularVelocity`, `mTick`, `mOnGround`, and `mPredictionType` (`0` if ECS component `0xf95d258f` present, else `1`), and sends via `PacketSender` `vtable+0x30` (`0x699dcb5`).

---

## 4. Worldgen & Material-Blend Multi-Cause Interactions (`{code}`)

### 4.1 BDS Worldgen: `ScatterParams`, `early_out`, `3×3` Bounds, and `q.noise` Precision

| Factor | RVA | Exact Interaction & Causal Trap |
| --- | --- | --- |
| `scatter_chance` vs `iterations` | `0x2fdd750..0x2fdd881` | `scatter_chance` (rational `num/den` or percentage `> rng.nextFloat() * 100.0f`) is evaluated **once before the loop**. On failure, `iterations` (`r14d`) is forced to **`0`**, skipping the entire scatter! When it passes, `iterations` is `roundf`-ed and clamped `>= 0`. |
| `early_out` / `early_out_scheme` | `0x3a8cafd`, `0x3aa0d6c` vs `0x3ad5900..0x3ad59d8` | **`early_out` and `early_out_scheme` (`"condition_success"` / `"placement_success"`) do NOT belong to `minecraft:scatter_feature` (`ScatterParams`)** — they belong to separate composite feature parsers (`0x3a8b340..0x3a8d480` and `0x3a9e7b0..0x3aa1823`). Inside `minecraft:scatter_feature`'s loop (`0x3ad5900..0x3ad59d8`), every iteration from **`iterations - 1` down to `0`** always runs; if `placedFeature->place()` sets `[rbp+0x21c]==1`, it only records the last output position (`0x3ad59c7..0x3ad59d5`) and unconditionally loops back to `0x3ad5900`. |
| Const vs Molang `extent` | `0x3ad5939..0x3ad5985` | Only if **all three axes** have `isConstant == 1` (`+0x34`, `+0x6c`, `+0xa4`) does `scatter_feature` call `0x2fde570`, which **skips writing `v.worldx/y/z`** between axes. Any non-constant axis forces `0x2fde7b0`, updating `v.worldx/y/z` after each axis in `coordinate_eval_order`. |
| `ScatterParams` vs `3×3` postprocess bounds | `0x1c558fe..0x1c55f16` | `ScatterParams` imposes **no chunk-bounds clamp** (and `fixed_grid`/`jittered_grid` drop `lo` via `v % size` without adding `lo` back!). Meanwhile, the post-processing view only guarantees the **`3×3` chunk neighborhood** (`min = (x-1, 0, z-1)`, `max = (x+1, 0, z+1)`, `dim = (3, 1, 3)`, `volume = 9`), i.e., **`-16..+31`** blocks (`48×48`) relative to the center chunk origin. If any neighbor chunk is missing, postprocess aborts (`status = 1`). |
| `q.noise(x, z)` coordinate domain & `float32` precision | `0x6beedb0..0x6beee1c` | **Zero range/NaN guard.** `s = (x+z) * F2` (`F2 = 0x3ebb67ae`) and `x + s` run in **`float32`**, then **`cvttps2dq xmm3, xmm0`** (`0x6beede9`) converts to `int32` (overflows to `0x80000000` for `|coord + s| >= 2^31` or NaN/Inf). Because `float32` has only 24 bits of significand, cell fractional offsets `x0 = x - (i - t)` degrade rapidly above `~2^20` and quantize to `1.0`-block steps at `2^23..2^24` and **`2.0`-block steps** at `2^24..2^25` (within the `|pos| < 2^25` world border enforced by `MovePlayerPacket::isValid`). |

### 4.2 Client Material Blend: `0x48d33c0`, `states` Bitmask, `writeMask`, and Render Pass / ForwardPBR

1. **`states` JSON array -> `word [mat + 0xa8]` bitmask (`0x3d5fe17..0x3d60100`) -> material flags (`0x4b94a00..0x4b94b28`):**

   | Bit | Mask | State String | Parsed Field in Material |
   | ---: | --- | --- | --- |
   | 0 | `0x0001` | **`DisableDepthTest`** | `[mat+0x188] = !bit0` (`depthTestEnabled`) |
   | 1 | `0x0002` | **`Blending`** | `[mat+0x185] = bit1` |
   | 2 | `0x0004` | *(len `0xe`, `DisableCulling`)* | cull mode |
   | 3 | `0x0008` | **`DisableColorWrite`** | clears RGB bits (`0x07`) of `[mat+0x184]` (`writeMask`) |
   | 4 | `0x0010` | **`DisableAlphaWrite`** | clears Alpha bit (`0x08`) of `[mat+0x184]` (`writeMask`) |
   | 5 | `0x0020` | **`DisableDepthWrite`** | `[mat+0x193] = !bit5` (`depthWriteEnabled`) |
   | 6 | `0x0040` | *(len `0xc`, `*rite`)* | stencil write |
   | 7 | `0x0080` | *(len `0xd`)* | invert culling |
   | 8 | `0x0100` | **`EnableStencilTest`** | `[mat+0x189] = bit8` |

2. **Cross-flag coupling inside `0x48d33c0` (`0x48d3411..0x48d3621`):**
   - **Blend state (`[desc+0x00..+0x06]`)**: Requires `[mat+0x185] == 1` (`Blending`) **AND** `(blendSrc, blendDst)` in the 8 supported pairs (`0x48d341a..0x48d36d5`); otherwise outputs `(0, 1, 0, 0, 1, 0, 0)` (blending disabled). **`alphaSrc` (`+0x182`) and `alphaDst` (`+0x183`) are completely ignored.**
   - **Depth coupling (`0x48d35e2..0x48d35fa`)**:
     - `[desc+0x0c] = [mat+0x188]` (`depthTestEnabled`)
     - **`[desc+0x0d] = [mat+0x193] && [mat+0x188]`** (`depthWriteEnabled`) — **`DisableDepthTest` automatically forces `depthWriteEnabled = 0` even when `DisableDepthWrite` is omitted.**
   - **Write mask (`[desc+0x07]`)**: Copied from `[mat+0x184]` (`0x48d35d8`, default `0x0f`).

3. **Caller-side overrides in render passes & ForwardPBR / Deferred (`{code}`):**
   - **Actor/Entity path (`0x48f293f..0x48f2945`, refs `MERSTexture`, `ActorFPEpsilon`, `GlintColor`)**: Immediately executes **`and byte ptr [rbp + 0x667], 0xf7`** after `0x48d33c0` returns, **unconditionally stripping Alpha write (`0x08`)** from `[desc+0x07]` regardless of `DisableAlphaWrite`.
   - **ForwardPBR mesh/sign path (`0x490c138..0x490c13e`, refs `GlowInkSignForwardPBR`, `MeshFallbackForwardPBR`, `MERSUniforms`)**: Immediately executes **`mov byte ptr [rbp + 0x8f], 0xf`** after `0x48d33c0` returns, **unconditionally forcing full RGBA write (`0x0f`)** regardless of `DisableColorWrite` or `DisableAlphaWrite`.
   - **Fullscreen / SingleBlockForwardPBR path (`0x49085cd..0x4908635`)**: Calls `0x48d33c0`, then checks the material's **`"ALPHA_TEST"`** define map (`[rdi+0x98]`) and `"fullscreen_cube_overlay"` name check (`0x49086a0`) independently of `[desc+0x00]` (`blend.enabled`).

---

## 5. Unlocated / Unverified in This Pass

- **Attack-validation runtime consumers (`+0x288`, `+0x289`, `+0x28c`)**: Packed into the `qword` copied at `0x86bd0e` -> `[rbp+0x9e0]`; exact runtime consumer reading those three fields downstream was not traced past `0x86bd0e`.
- **`player-movement-action-direction-threshold` (`+0x248` -> `PlayerMovementSettings+0x00`)**: Copied at `0x86bcbd`, `0xdbaeb4`, and `0xdbb0f2`; exact dot-product comparison site was not isolated in this pass.
- **Exact names for `states` bits `0x0004`, `0x0040`, `0x0080`**: Only lengths/suffixes (`0xe`, `0xc` ending `"rite"`, `0xd`) were observed in `0x3d5fe6f..0x3d6007f`.
- **Material `opaque`/`alpha_test`/`blend` queue sorting outside `0x48d33c0`**: Exact renderer bucket sort key feeding `Vibrant Visuals` / Deferred G-buffer vs Forward transparent pass was not traced beyond the three `0x48d33c0` caller overrides above.
- **Runtime execution**: No live execution of BDS or Client was performed in this static pass (`#95` values are cross-referenced as `{실측}`).

---

## 6. Repeatable Locators

| Artifact | Binary | RVA / Locator |
| --- | --- | --- |
| `PacketViolationWarningPacketPayload` ctor (`sev - 1`, `type = 0`) | BDS | `0x429f110` (`dec r8d; cmp r8d, 3; cmovb`; `mov [rcx], 0`) |
| Shared `onPacketViolationWarning` merge | BDS | `0x12f1a29: jmp 0x12f1c38` -> `0x12f1d08` -> `0x1208350` |
| `NetworkConnection` peer stack (`64 MiB` compress, `10 MiB` batch send) | BDS | `0x12e5887` (`[rsi+0x70] = 0x4000000`), `0x12f4cc3` (`[rax+0x70] = 0xa00000`) |
| `BatchedNetworkPeer::receivePacket` (no packet-count cap) | BDS | `0x133ff20` (`getString` `r9 = -1` @ `0x1340078`) |
| `_sortAndPacketizeEvents` `1 ms` budget & `BrokenData (159)` | BDS | `0x12f0219` (`0xf4240`), `0x12f21b5`, `0x12f2480` (`0x9f`) |
| `PropertiesSettings+0x248..+0x28f` -> `PlayerMovementSettings` | BDS | `0x86bcbd..0x86bd15`, `0xdbaeb4`, `0xdbb0f2` |
| `ILevel::getPlayerMovementSettings()` (`vtable+0x980`) | BDS | 14 callsites incl. `0x12206e7`, `0x171ac96`, `0x171b1a3`, `0x171bf18`, `0x185c4af`, `0x2b15fd6`, `0x3a6eda3` |
| ECS component `0x70ca8f01` (`+0x268/+0x270/+0x278/+0x279`) | BDS | `0x185c566..0x185c5aa`, vtable `0x0b8f6d40` (`0x1735bc0`, `0x1735be0`, `0x11390`, `0x113a0`) |
| `early_out` / `early_out_scheme` (not in `scatter_feature`) | BDS | `0x3a8cafd`, `0x3aa0d6c`; loop `0x3ad5900..0x3ad59d8` |
| `q.noise` unguarded `float32` `cvttps2dq` | BDS | `0x6beedb0..0x6beede9` |
| Material `states` bitmask (`0x0001..0x0100`) | Client | `0x3d5fe17..0x3d60100`, parser `0x4b94a00..0x4b94b28` |
| Render-state converter & depth coupling | Client | `0x48d33c0..0x48d36df` (`and r10b, cl` @ `0x48d35f7`) |
| Caller `writeMask` overrides (`& 0xf7` / `= 0xf`) | Client | `0x48f2945` (Actor/MERS), `0x490c13e` (ForwardPBR) |
