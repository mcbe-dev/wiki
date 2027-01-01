# Windows BDS `1.26.71.1` Deep Packet Violations, Handler Limits, SubClient Rules, and `DisconnectFailReason`

Static read-only PE64 analysis closing the open "Unlocated / unverified" items from `native-notes/bds-1-26-71-packet-limits-and-violations.md` and `native-notes/bds-1-26-71-packet-lifecycle.md`.

- **Target binary**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`)
  - Size: `244,324,208` bytes | SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
  - `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C5807` | `SizeOfImage`: `0x0EB88000`
- **Method**: Static read-only PE64 / Capstone disassembly (`bedrock_server.exe` was never executed or modified). All addresses below are **RVAs** unless prefixed `0x140...`.
- **Evidence tag**: All verified binary findings are `{code}`. Runtime-untested items or absent hardcoded caps are stated explicitly.

---

## 1. Concrete `[conn+0x1a0]` `PacketViolationHandler` & `PacketSecurityController`

### 1.1 Construction & Ownership Chain (`{code}`)

1. **`NetworkConnection` ctor (`0x12e5370`)** accepts `shared_ptr<PacketViolationHandler>` as its 8th parameter (`[rbp+0x78]` -> stored at `[conn+0x1a0]` / control block `[conn+0x1a8]` at `0x12e5580..0x12e558b`).
2. Only **two** callers invoke `NetworkConnection::ctor`:
   - `NetworkSystem::onNewIncomingConnection` (`0x12f3d30`, call @ `0x12f42a1`)
   - `NetworkSystem::onNewOutgoingConnection` (`0x12f46e0`, call @ `0x12f4be6`)
3. At `0x12f40ea..0x12f41a8` (with lazy static init @ `0x12f43ca..0x12f4402`), `NetworkSystem` builds the violation handler via factory globals:
   - `0xdfd9ff8 -> 0x171e570` / `0xdfda000 -> 0x171e660` (no existing `PacketLimitAlgorithm` map)
   - `0xdfda008 -> 0x171e830` / `0xdfda010 -> 0x171e9b0` (with `shared_ptr<PacketLimitMap>` from `[NetworkSystem+0xe8..0xf0]`)
4. All four factory paths allocate a **`0x38`-byte outer `PacketViolationHandler`** (vtable **`0x0b8f63d0`**) via ctor **`0x170cc30`**.

### 1.2 Outer `PacketViolationHandler` Layout & VTable (`0x0b8f63d0`) (`{code}`)

| Offset | Field | Init / Notes |
| --- | --- | --- |
| `+0x00` | `vtable*` | `0x0b8f63d0` |
| `+0x08` | `InnerViolationScorer*` | `0xe0`-byte allocation, vtable `0x0b8f6450` |
| `+0x10..+0x28` | `PacketSecurityController*[4]` | 4 per-subclient instances (stride `8`, size `0x30`, vtable `0x0b8a4190`), created by `0x170ce00` when `[NetworkSystem+0xe8] != nullptr` |
| `+0x30` | `bool mHasRateLimiters` | `1` if `+0x10..+0x28` initialized, else `0` |

| Slot | Offset | RVA | Behavior |
| --- | --- | --- | --- |
| 0 | `+0x00` | `0x1722860` | Deleting destructor (destroys 4 controllers if `+0x30 == 1`, then `+0x08`) |
| 1 | `+0x08` | **`0x170cbc0`** | `checkViolation(packetId, subClientId, readResult&, bool& outIsRateLimit)`: calls `inner->slot[0]` (`0x170d9f0`) **and** (when `+0x30 == 1`) `controllers[subClientId]->slot[0]` (`0x1308dc0`); returns **`max(severityInner, severityController)`** (`cmp ebp, eax; cmovg eax, ebp`) |
| 2 | `+0x10` | `0x170cba0` | Forwards to `inner->slot[1]` (`0x170de90`: returns `mConsecutiveViolations` or `0`) |
| 3 | `+0x18` | `0x170ca00` | Returns error details: if `+0x30 == 1`, forwards to `controllers[subClientId]` via `0x1308ec0` (`"Packet limit reached"`, `0xbc44b9a`); else returns `"Invalid error from PacketSecurityController."` (`0xbe34c44`) |
| 4 | `+0x20` | `0x170d090` | Replaces all 4 `PacketSecurityController` instances (used by `reloadpacketlimitconfig`) |

### 1.3 Inner Malformed-Packet Scorer (`0x0b8f6450`, `0x170d9f0`) (`{code}`)

Constructed inside `0x170cc30` (`0x170cca3..0x170ccce`) using `.rdata` constants at `0x0b8f6370..0x0b8f6384`:

| Offset | Type | Value | Role verified in `0x170d9f0` |
| --- | --- | --- | --- |
| `+0x00` | `vtable*` | `0x0b8f6450` | `slot[0]=0x170d9f0`, `slot[1]=0x170de90`, `slot[2]=0x1722990` |
| `+0x08` | `bool` | `true` (`1`) | Enabled flag (`0x170da07`) |
| `+0x0c` | `float` | **`1500.0f`** (`0x44bb8000`) | `FinalWarning` threshold (`0x170ddfb`) |
| `+0x10` | `float` | **`2000.0f`** (`0x44fa0000`) | `TerminatingConnection` threshold (`0x170de07`) and repeat-`FinalWarning` penalty (`0x170dcec`) |
| `+0x14` | `float` | **`250.0f`** (`0x437a0000`) | Consecutive-violation multiplier: `mConsecutiveViolations * 250.0f` (`0x170dd15`) |
| `+0x18` | `float` | `750.0f` (`0x443b8000`) | Initialized at `0x170ccae`; **not read** in `0x170d9f0` |
| `+0x1c` | `float` | **`500.0f`** (`0x43fa0000`) | Exponential decay floor (`0x170dc32`) and `type == 0` penalty (`0x170dcf7`) |
| `+0x20` | `float` | **`2000.0f`** (`0x44fa0000`) | `type == 1` (`PacketMalformed`) penalty (`0x170dcf7`) |
| `+0x24` | `float` | **`200.0f`** (`0x43480000`) | Exponential decay time constant **in milliseconds** (`0x170dc23`) |
| `+0x28` | `ViolationState*` | `nullptr` | Lazily allocated `0x38`-byte state on first failed packet |
| `+0x30` | `NetworkIdentifier` | `0xb0` B | Copied from `NetworkConnection` |

`ViolationState` (`0x38` B, allocated at `0x170da7c`): `+0x00` `uint32 mConsecutiveViolations`, `+0x04` `float mScore`, `+0x08` `uint32 mLastPacketId` (init `0x170`), `+0x10..0x1f` `std::error_code`, `+0x20` `uint8 mViolationType`, `+0x28` `uint32 mSeverity`, `+0x30` `int64 mLastTimeNs`.

Reconstructed behavior of **`0x170d9f0`** (`{code}`):

```cpp
// IAT 0x0bf44610 = api-ms-win-crt-math-l1-1-0.dll!expf
// Magic signed reciprocal 0xbce4217d2849cb25, sar 18 => divides (now - lastNs) by -1,000,000 ns (-1 ms).
if (!mEnabled) return 0; // Unknown
if (readResult.ok) { // byte [r8+0x40] != 0
    if (!mState) return 0;
    float negDtMs = static_cast<float>(-(nowNs - mState->mLastTimeNs) / 1_000_000LL);
    float decayed = mState->mScore * expf(negDtMs / 200.0f);
    mState->mScore = std::max(500.0f, decayed); // floor = +0x1c (500.0f)
    return 0;
}
if (!mState) mState = alloc_state(nowNs); // mLastPacketId = 0x170
mState->mConsecutiveViolations++;
mState->mLastPacketId = packetId;
mState->mLastError = readResult.error;
if (mState->mViolationType == 0) mState->mViolationType = 1; // PacketMalformed

if (mState->mSeverity == 2) { // FinalWarning
    mState->mScore += 2000.0f; // +0x10
} else {
    mState->mScore += (&mType0Weight)[mState->mViolationType]; // +0x1c + type*4 => type=1 adds 2000.0f
    mState->mScore += static_cast<float>(mState->mConsecutiveViolations) * 250.0f; // +0x14
}
mState->mLastTimeNs = nowNs;

uint32_t sev = (mState->mScore < 1500.0f) ? 1 : 2; // Warning : FinalWarning
if (mState->mScore >= 2000.0f) sev = 3;            // TerminatingConnection
mState->mSeverity = sev;
return sev;
```

**Key consequences (`{code}`)**:
- **Decay formula**: continuous exponential decay `score * expf(-dt_ms / 200.0f)` applied **only on subsequent valid packets** (`byte [r8+0x40] != 0`), with a permanent **floor of `500.0f`** once `mState` exists.
- **Escalation thresholds**: `< 1500.0f` -> `1` (`Warning`), `[1500.0f, 2000.0f)` -> `2` (`FinalWarning`), `>= 2000.0f` -> `3` (`TerminatingConnection`).
- **Effective penalty on malformed packet**: because `mViolationType == 0` is promoted to `1` (`0x170dcd9`), the `type == 1` weight **`2000.0f`** (`+0x20`) plus `count * 250.0f` (`+0x14`) always reaches **`>= 2000.0f` (`TerminatingConnection = 3`)** on the very first malformed packet processed by `0x170d9f0`.
- **Violation enums** (closing baseline Section 6):
  - `PacketViolationSeverity`: `0 = Unknown`, `1 = Warning`, `2 = FinalWarning`, `3 = TerminatingConnection` (`0x170ddff..0x170de13`, `0x12080f6`, `0x12f1ff1`).
  - `PacketViolationType`: `0 = Unknown`, `1 = PacketMalformed` (`0x170dcd3..0x170dcd9`).

### 1.4 `PacketSecurityController` & Exact `BucketPacketLimitAlgorithm` Runtime Action (`{code}`)

Per-subclient controller (`0x30` B, vtable **`0x0b8a4190`**, `slot[0]` = **`0x1308dc0`**, `slot[2]` dtor = `0x1322270`), built in `0x170ce00`:

- `+0x08`: pointer to `0x48`-byte packet-limit map (FNV-1a 64-bit hash of the 4 bytes of `packetId`, fallback default algorithm at `[map+0x40]`).
- `+0x10..+0x1f`: `std::error_code` (set to code **`0x6a` (`106`)**, category `0x0b7f4ed0` when exceeded; `0x1308ec0` renders **`"Packet limit reached"`**, `0xbc44b9a`).
- `+0x20`: `bool mHasLimitError` (init `0`, set `1` when exceeded, cleared when consumed by `0x1308ec0`).
- `+0x28`: `uint8 mViolationCount` (init **`0`** at `0x170ceba`).

Exact logic of **`0x1308dc0`** when `BucketPacketLimitAlgorithm::checkPacket()` (`vtable +0x10`, `0x1340550`) returns `al` (`0` or `1`):

```cpp
uint8_t exceeded = algorithm->checkPacket(); // 0 or 1
mViolationCount += exceeded;                 // byte [rdi+0x28] += al (NEVER decrements/decays!)
if (exceeded) {
    mLastError = {0x6a, PacketLimitCategory};
    mHasLimitError = true;
    if (outIsRateLimitViolation) *outIsRateLimitViolation = true; // [rbp+0x4bf]
}
return (mViolationCount < 4) ? mViolationCount : 0; // cmp al, 4; cmovb ecx, eax
```

Resulting **exact runtime escalation** in `NetworkSystem::_sortAndPacketizeEvents` (`0x12f19a3..0x12f2005`) when `checkPacket()` returns `1`:

| Over-limit packet # | `mViolationCount` | Returned severity | Action (`_sortAndPacketizeEvents` + `onPacketViolation` `0x12080c0`) |
| ---: | ---: | --- | --- |
| 1st | `1` | `1` (`Warning`) | Logs `"Packet Limit Violation on packet id {:d} for connection {}"` (`0xbb938a7`), calls `onPacketViolation(1)`, **drops packet**, connection stays open |
| 2nd | `2` | `2` (`FinalWarning`) | Same log + `onPacketViolation(2)`, **drops packet**, connection stays open |
| 3rd | `3` | `3` (`TerminatingConnection`) | Same log + `onPacketViolation(3)` -> calls `disconnectClient` with **`DisconnectFailReason = 56` (`0x38`, `KickedForExploit`)** and `DisconnectPacketReason = 4`; `_sortAndPacketizeEvents` sets `esi = 3, edi = 0` (**terminates connection**) |
| 4th+ (if somehow kept alive) | `>= 4` | `0` (`Unknown`) | `cmp al, 4; cmovb` clamps return value to `0` (`Unknown`) |

- **No decay on the 3-strike counter**: `mViolationCount` (`+0x28`) is never decremented or timed out. Only **`reloadpacketlimitconfig`** resets it by invoking outer `slot[4]` (`0x170d090`), which replaces all 4 `PacketSecurityController` instances.
- **Rate-limit drops send `PacketViolationWarningPacket (156)`**: at `0x12f19fd`, `test byte [rbp+0x260], 1` checks whether deserialization succeeded; a valid rate-limited packet jumps to `0x12f1a0a` (error string `"Packet limit reached"`). Suite E received three 156 packets per burst; the merge path is in `bds-client-1-26-71-causal-chains-net-wg.md` Section 1.1.

---

## 2. Handler-Level Limits (`TextPacket`, `ItemStackRequestPacket`, `PlayerSkinPacket`, `PurchaseReceiptPacket`)

### 2.1 `TextPacket (9)` — `ServerNetworkHandler::handle` (`0x11fda40..0x11fee9b`) (`{code}`)

| Check | RVA | Exact behavior |
| --- | --- | --- |
| Flag/state gate | `0x11fda6a..0x11fdab3` | If `byte [pkt+0x98] == 1`, disconnects via `0x11fcf40` with **`DisconnectFailReason = 49` (`0x31`, `UnexpectedPacket`)** |
| **Message length cap** | `0x11fdb10`, `0x11fdb20`, `0x11fdb83` | For message types `0`, `1`, and `2`: **`cmp qword ptr [str+0x10], 0x201; jae`** — **max `512` bytes (`0x200`)**. At `>= 513` bytes, invokes `player->vtable[+0x6a8]` -> `vtable[+0x4b8](player, 1)` (`0x11fdb2a..0x11fdb70`) |
| Managed Chat drop | `0x11fdbf0..0x11fdca2` | Drops legacy `TextPacket` on Managed Chat sessions; logs `"Dropping a legacy chat TextPacket on a Managed Chat session (clientId="` (`0xbe5ba68`) |
| Command prefix rejection | `0x11fddfe` | Rejects messages starting with `'/'` (`0x2f`) (`je 0x1411fec27`) |
| Filter / broadcast helpers | `0x11fea23`, `0x11fea5c` | Calls `0x11fae40` (chat event/filter) and `0x11fc6f0` |

- **Not found in `TextPacket::handle`**: no separate hardcoded source-name byte cap, no HTML/XSS sanitizer, and no UTF-8 byte validator inside `0x11fda40` (standard `std::string` reads occur in Cereal `_read` `0x19f2690`).

### 2.2 `ItemStackRequestPacket (147)` — `0x122b850` / `0x2292fa0` (`{code}`)

- Handler `0x122b850` (`0xc7` B) converts requests via `0x32ad6c0`, invokes **`ItemStackNetManagerServer::handleRequestBatch` (`0x2292fa0`)**, then cleans up via `0x22a0dd0`.
- `0x2292fa0` queues requests into `ItemStackNetManagerServer::_processQueue` (`0x2293510`), which delegates text filtering asynchronously to **`ItemStackNetManagerServer::_tryFilterText`** (`0x2293713`).
- `CerealOnly (5)` deserialization (`0x32a9920`) has `isValid() = true` (`0x000bb1b0`) and `getMaxSize() = 10 MiB`.
- **Not found (no hardcoded cap located)**: no explicit requests-per-packet cap, actions-per-request cap, custom-name byte cap, or handler-local rate limit was found inside `0x122b850`, `0x32ad6c0`, `0x2292fa0`, `0x2293510`, or `0x2295850`. *(Note: `cmp r13, 0x200` @ `0x2295a0a` is standard MSVC `std::vector` large-allocation alignment, not a request limit.)*

### 2.3 `PlayerSkinPacket (93)` — `0x122e520`, `0x16f7020`, `0x16f8640`, `0x133d2d0` (`{code}`)

Three distinct validation layers apply to skins (`LoginPacket` ClientData JSON and `PlayerSkinPacket` `SerializedSkin`):

1. **`SerializedSkin::isValid` (`0x16f7020..0x16f7131`)** (called from `PlayerSkinPacket::handle` @ `0x122e7e1`):
   - **Width (`[skin+0x84]`)**: **`1..4096`** (`test eax, eax` and `cmp eax, 0x1001; setb`, `0x16f7092..0x16f70a6`).
   - **Height (`[skin+0x88]`)**: **`1..4096`** (`test esi, esi` and `cmp esi, 0x1001; setb`, `0x16f709a..0x16f70ac`).
   - **Non-persona skin data byte size (`[skin+0xa8]`)**: must equal **`8,192` (`0x2000`, 64×32×4)**, **`16,384` (`0x4000`, 64×64×4)**, or **`65,536` (`0x10000`, 128×128×4)** (`0x16f70fd..0x16f712c`).
   - **Buffer span (`[skin+0xe8] - [skin+0xe0]`)**: **`<= 64,000` bytes (`0xfa00`)** (`cmp r11, 0xfa01; setb`, `0x16f70b0`).
   - **Animation count (`([skin+0x180] - [skin+0x178]) / 0x60`)**: **`< 30`** (max **`29`**, `cmp rdi, 0x1e; setb`, `0x16f7080..0x16f70c9`).
   - Also checks `[skin+0x1a8] <= animationCount` (`0x16f70ba`) and persona/flag bits (`[skin+0x10e]`, `[skin+0x190]`, `[skin+0x1e8]`, `[skin+0x1ea]`).

2. **`SkinImage` base64 validator (`0x16f8640..0x16f8961`)** (called in `0x133d2d0` for `SkinData` @ `0x133d813`, `CapeData` @ `0x133d8cd`, and `AnimatedImageData[i].Image` @ `0x133dbae`):
   - **Decoded RGBA byte length**: **`<= 10,485,760` B (`10 MiB`, `cmp rax, 0xa00001; setb`)** and **divisible by `4`** (`test al, 3; sete`, `0x16f877f..0x16f878f`).
   - **Re-encoded base64 length**: **`<= 67,108,864` B (`64 MiB`, `cmp r8, 0x4000000; ja`, `0x16f87ad`)** with exact round-trip `memcmp` against input (`0x16f87fd..0x16f880f`).
   - **Dimensions**: either `(width == 0 && height == 0 && decodedLen == 0)` (`0x16f8922`) or **`1..4096 × 1..4096`** with **`width * height * 4 == decodedLen`** (`0x16f8815..0x16f8942`).

3. **ClientData JSON validator (`0x133d2d0`) & Geometry hash table (`0x16e63c0`)**:
   - **JSON array nesting depth**: **`<= 64` (`0x40`)** (`cmp rdx, 0x40; jbe`, `0x133d449` and `0x133d5d7`).
   - **`AnimatedImageData` frame array count**: **`<= 999` (`0x3e7`)** (`cmp eax, 0x3e7; ja`, `0x133db09`).
   - **Geometry hash lookup (`0x16e63c0`)**: hashes geometry JSON (`0x2854330`, expects 64-byte hex digest) and scans static table **`0x0b8bca40`** (stride `0x48`, span `0x390a0`, **`3,245`** entries) checking length + 64-byte digest equality.

### 2.4 `PurchaseReceiptPacket (92)` (`{code}`)

- Factory: `0x12fe260` (alloc size `0x60`), vtable **`0x0b9425d0`**, Cereal schema `"PurchaseReceiptPacketPayload"` (`0xbc47515`, registered @ `0x2704903`).
- **Server handler**: `ServerNetworkHandler` slot points to **`0x1290` (`ret` no-op)**. There is **no** server-side receipt count cap, length cap, or validation handler on BDS `1.26.71.1`.

---

## 3. `SubClientId != 0` Gameplay Permission Rules (`{code}`)

An automated audit across all **`83`** BDS C2S + Bidirectional `ServerNetworkHandler` handlers plus `allowIncomingPacketId` and `SubClientLoginPacket` found:

1. **No gameplay handler enforces a `subClientId == 0` kick/ignore gate**:
   - All `83` gameplay handlers resolve the acting player via `ServerNetworkHandler::_getServerPlayer(netId, pkt.mClientSubId)` (`vtable +0x28`, passing `byte [pkt+0x10]`) rather than rejecting `SubClientId != 0`.
2. **Connection-level pre-login gating (`allowIncomingPacketId` `0x120e5f0`)**:
   - Calls `_getServerPlayer` with **`r8d = 0`** (`xor r8d, r8d` @ `0x120e84a`), so connection state (`unauthenticated`, `pending 0/1/2`, `active play`) is gated on the **primary client**.
3. **SubClient login rejection reasons (`SubClientLoginPacket (94)`, `0x1218620`)**:
   - `SubClientLoginDisabled` (**`116` / `0x74`**): `0x12188df` (inside `0x1218620`) and `0x12199f6` (inside `0x1219800`).
   - `SubClientLoginNotBound` (**`150` / `0x96`**): `0x1218efb` (inside `0x1218620`).
   - `MissingClient` (**`54` / `0x36`**): `0x1218ed5` (inside `0x1218620`).
4. **Per-subclient packet-rate tracking**:
   - `PacketViolationHandler` (`0x170ce00`) constructs **`4` independent `PacketSecurityController` instances** (`[wrapper+0x10..0x28]`), indexed by `subClientId` (`0x170cc04`). Rate-limit strikes accumulate per subclient, though reaching strike `3` (`TerminatingConnection`) disconnects the shared connection.
5. **Notable `KickedForExploit (56 / 0x38)` handler sites** (via `disconnectClientWithMessage` `0x11fcf40`):
   - `ResourcePackChunkRequestPacket (84)` (`0x1204630..0x12046b8`): kicks with `0x38` if `_getServerPlayer` returns non-null (sent after spawn).
   - `MapCreateLockedCopyPacket (131)` (`0x12032fe`).
   - `StructureTemplateDataRequestPacket (132)` (`0x120ad29`).
   - `PlayerActionPacket (36)` (`0x122a8b9`, `0x122a99c`, `0x122aa40`, `0x122aa91`, `0x122ae92`).
   - `LevelSoundEventPacket (123)` (`0x122da8d`).

*(Note: `WorldTransferNotPrimaryClient (105 / 0x69)` exists in `DisconnectFailReason` but has no `mov r8d/r9d, 0x69` disconnect call inside `ServerNetworkHandler` `0x11fa000..0x1240000`.)*

---

## 4. `allowIncomingPacketId` Return `1` Caller Handling (`{code}`)

Caller site inside **`NetworkSystem::_sortAndPacketizeEvents`** (`0x12f111f..0x12f1213`):

```asm
012f111f  mov   rax, qword ptr [r15]
012f1122  mov   rax, qword ptr [rax + 0x48]  ; allowIncomingPacketId (0x0b89fae8 -> 0x120e5f0)
...
012f1147  call  qword ptr [rip + ...]
012f115c  test  eax, eax
012f115e  je    0x1412f1213                  ; 0 => ALLOWED (decode & dispatch)
012f1164  cmp   eax, 2
012f1167  jne   0x1412f11a2                  ; 1 => SILENT DROP (no log, no violation, no kick)
012f1169  mov   rcx, r12
012f116c  mov   rdx, qword ptr [rbp + 0x4c0]
012f1173  mov   r8d, 0x29                    ; DisconnectFailReason::Disconnected (41)
012f1179  call  0x1412f3450                  ; disconnect connection
012f117f  jmp   0x1412f11a2
```

- **Return `0`**: proceeds to packet decode and dispatch (`0x12f1213`).
- **Return `1`**: jumps directly to `0x12f11a2` — **silent drop**. No log, no `PacketViolationHandler` call, no `PacketViolationWarningPacket (156)`, and no disconnect; clears `sil = 0`, destroys the local `ReadOnlyBinaryStream`, and jumps to teardown (`0x12f2490`).
- **Return `2`**: calls `0x12f3450(networkSystem, conn, 41)` (`Disconnected`) and tears down at `0x12f11a2`.

> **`allowIncomingPacketId` return `1`**: The call `0x120e77e -> 0x1811070` inside `allowIncomingPacketId` is **not** a `packetlimitconfig.json` rate-limit check. It invokes the coordinator at `[r15+0xa0]` vtable `+0x638` and dispatches an `IncomingPacketEvent` (`0x18295b0`, `0xc0`-byte event vtable `0x0b8fb8d0`); if a listener cancels it (`r12d == 0`), `allowIncomingPacketId` returns `1` (`0x120e820`). Actual `packetlimitconfig.json` rate limiting runs inside `PacketSecurityController::slot[0]` (`0x1308dc0`), called from `PacketViolationHandler::slot[1]` (`0x170cbc0`).

---

## 5. Complete `DisconnectFailReason` Enum Mapping (`0..159`, All `160` Values) (`{code}`)

Extracted in exact registration order from Cereal/EnTT enum registration **`0x13459c0..0x1363a7d`** (type string `"DisconnectFailReason"` @ `0xbbe9e54`, `160` `std::string_view` entries).

Cross-verified directly against hardcoded `ServerNetworkHandler` / `NetworkSystem` disconnect call sites:
- `25 (0x19)` `ServerFull`: `0x12172d1`, `0x121b4b1`
- `34 (0x22)` `OutdatedServer`: `0x1212c9b`, `0x121d659`
- `35 (0x23)` `OutdatedClient`: `0x1212c53`, `0x121d616`
- `37 (0x25)` `MultiplayerDisabled`: `0x1200fdf`
- `41 (0x29)` `Disconnected`: `0x12e5557`, `0x12f1173`
- `43 (0x2b)` `LoggedInOtherLocation`: `0x121723e`, `0x121740a`, `0x121b695`, `0x121b830`
- `44 (0x2c)` `ServerIdConflict`: `0x1213470`, `0x121889d`
- `46 (0x2e)` `NotAuthenticated`: `0x1213784`
- `47 (0x2f)` `InvalidTenant`: `0x120f738`
- `48 (0x30)` `UnknownPacket`: `0x120e671`
- `49 (0x31)` `UnexpectedPacket`: `0x11fdab3`, `0x120e8c2`, `0x12174c5`, `0x1225f0e`
- `50 (0x32)` `InvalidCommandRequestPacket`: `0x12013dd`
- `52 (0x34)` `LoginPacketNoRequest`: `0x1212ce3`
- `54 (0x36)` `MissingClient`: `0x1215aeb`, `0x1218ed5`, `0x1219886`, `0x121d9fa`, `0x121fb3b`, `0x121fea4`
- `55 (0x37)` `Kicked`: `0x11fb82a`
- `56 (0x38)` `KickedForExploit`: `0x120815f` (`onPacketViolation`), `0x12032fe`, `0x12046b8`, `0x120ad29`, `0x122a8b9..0x122ae92`, `0x122da8d`
- `90 (0x5a)` `BadPacket`: `0x12048fd`, `0x12189f1`
- `116 (0x74)` `SubClientLoginDisabled`: `0x12188df`, `0x12199f6`
- `118 (0x76)` `AsyncJoinTaskDenied`: `0x121254e`
- `120 (0x78)` `GuestWithoutHost`: `0x121b368`
- `135 (0x87)` `DenyListed`: `0x1218e52`
- `141 (0x8d)` `EditorJoinIntentPolicyFailure`: `0x1213b8b`, `0x1226e4d`
- `150 (0x96)` `SubClientLoginNotBound`: `0x1218efb`

| ID | Hex | Enum Name | `string_view` RVA |
| ---: | --- | --- | --- |
| 0 | `0x00` | `Unknown` | `0x0b8a7768` |
| 1 | `0x01` | `CantConnectNoInternet` | `0x0b8a7790` |
| 2 | `0x02` | `NoPermissions` | `0x0b8a77b0` |
| 3 | `0x03` | `UnrecoverableError` | `0x0b8a77d8` |
| 4 | `0x04` | `ThirdPartyBlocked` | `0x0b8a7800` |
| 5 | `0x05` | `ThirdPartyNoInternet` | `0x0b8a7828` |
| 6 | `0x06` | `ThirdPartyBadIP` | `0x0b8a7848` |
| 7 | `0x07` | `ThirdPartyNoServerOrServerLocked` | `0x0b8a7880` |
| 8 | `0x08` | `VersionMismatch` | `0x0b8a78a0` |
| 9 | `0x09` | `SkinIssue` | `0x0b8a78c0` |
| 10 | `0x0a` | `InviteSessionNotFound` | `0x0b8a78e8` |
| 11 | `0x0b` | `EduLevelSettingsMissing` | `0x0b8a7910` |
| 12 | `0x0c` | `LocalServerNotFound` | `0x0b8a7938` |
| 13 | `0x0d` | `LegacyDisconnect` | `0x0b8a7960` |
| 14 | `0x0e` | `INTERNAL_UserLeaveGameAttempted` | `0x0b8a7990` |
| 15 | `0x0f` | `PlatformLockedSkinsError` | `0x0b8a79c0` |
| 16 | `0x10` | `RealmsWorldUnassigned` | `0x0b8a79e8` |
| 17 | `0x11` | `RealmsServerCantConnect` | `0x0b8a7a10` |
| 18 | `0x12` | `RealmsServerHidden` | `0x0b8a7a38` |
| 19 | `0x13` | `RealmsServerDisabledBeta` | `0x0b8a7a68` |
| 20 | `0x14` | `RealmsServerDisabled` | `0x0b8a7a90` |
| 21 | `0x15` | `CrossPlatformDisabled` | `0x0b8a7ab8` |
| 22 | `0x16` | `TESTONLY_CantConnect` | `0x0b8a7ae0` |
| 23 | `0x17` | `SessionNotFound` | `0x0b8a7b00` |
| 24 | `0x18` | `ClientSettingsIncompatibleWithServer` | `0x0b8a7b38` |
| 25 | `0x19` | `ServerFull` | `0x0b8a7b58` |
| 26 | `0x1a` | `InvalidPlatformSkin` | `0x0b8a7b80` |
| 27 | `0x1b` | `EditionVersionMismatch` | `0x0b8a7ba8` |
| 28 | `0x1c` | `EditionMismatch` | `0x0b8a7bc8` |
| 29 | `0x1d` | `LevelNewerThanExeVersion` | `0x0b8a7bf8` |
| 30 | `0x1e` | `INTERNAL_NoFailOccurred` | `0x0b8a7c20` |
| 31 | `0x1f` | `BannedSkin` | `0x0b8a7c40` |
| 32 | `0x20` | `Timeout` | `0x0b8a7c58` |
| 33 | `0x21` | `ServerNotFound` | `0x0b8a7c78` |
| 34 | `0x22` | `OutdatedServer` | `0x0b8a7c98` |
| 35 | `0x23` | `OutdatedClient` | `0x0b8a7cb8` |
| 36 | `0x24` | `NoPremiumPlatform` | `0x0b8a7ce0` |
| 37 | `0x25` | `MultiplayerDisabled` | `0x0b8a7d08` |
| 38 | `0x26` | `NoWiFi` | `0x0b8a7d20` |
| 39 | `0x27` | `WorldCorruption` | `0x0b8a7d40` |
| 40 | `0x28` | `NoReason` | `0x0b8a7d60` |
| 41 | `0x29` | `Disconnected` | `0x0b8a7d80` |
| 42 | `0x2a` | `InvalidPlayer` | `0x0b8a7da0` |
| 43 | `0x2b` | `LoggedInOtherLocation` | `0x0b8a7dc8` |
| 44 | `0x2c` | `ServerIdConflict` | `0x0b8a7df0` |
| 45 | `0x2d` | `NotAllowed` | `0x0b8a7e10` |
| 46 | `0x2e` | `NotAuthenticated` | `0x0b8a7e38` |
| 47 | `0x2f` | `InvalidTenant` | `0x0b8a7e58` |
| 48 | `0x30` | `UnknownPacket` | `0x0b8a7e78` |
| 49 | `0x31` | `UnexpectedPacket` | `0x0b8a7ea0` |
| 50 | `0x32` | `InvalidCommandRequestPacket` | `0x0b8a7ed0` |
| 51 | `0x33` | `HostSuspended` | `0x0b8a7ef0` |
| 52 | `0x34` | `LoginPacketNoRequest` | `0x0b8a7f18` |
| 53 | `0x35` | `LoginPacketNoCert` | `0x0b8a7f40` |
| 54 | `0x36` | `MissingClient` | `0x0b8a7f60` |
| 55 | `0x37` | `Kicked` | `0x0b8a7f78` |
| 56 | `0x38` | `KickedForExploit` | `0x0b8a7fa0` |
| 57 | `0x39` | `KickedForIdle` | `0x0b8a7fc0` |
| 58 | `0x3a` | `ResourcePackProblem` | `0x0b8a7fe8` |
| 59 | `0x3b` | `IncompatiblePack` | `0x0b8a8010` |
| 60 | `0x3c` | `OutOfStorage` | `0x0b8a8030` |
| 61 | `0x3d` | `InvalidLevel` | `0x0b8a8050` |
| 62 | `0x3e` | `DisconnectPacket` | `0x0b8a8078` |
| 63 | `0x3f` | `BlockMismatch` | `0x0b8a8098` |
| 64 | `0x40` | `InvalidHeights` | `0x0b8a80b8` |
| 65 | `0x41` | `InvalidWidths` | `0x0b8a80d8` |
| 66 | `0x42` | `ConnectionLost` | `0x0b8a80f8` |
| 67 | `0x43` | `ZombieConnection` | `0x0b8a8120` |
| 68 | `0x44` | `Shutdown` | `0x0b8a8140` |
| 69 | `0x45` | `ReasonNotSet` | `0x0b8a8160` |
| 70 | `0x46` | `LoadingStateTimeout` | `0x0b8a8188` |
| 71 | `0x47` | `ResourcePackLoadingFailed` | `0x0b8a81b8` |
| 72 | `0x48` | `SearchingForSessionLoadingScreenFailed` | `0x0b8a81f0` |
| 73 | `0x49` | `NetherNetProtocolVersion` | `0x0b8a8220` |
| 74 | `0x4a` | `SubsystemStatusError` | `0x0b8a8248` |
| 75 | `0x4b` | `EmptyAuthFromDiscovery` | `0x0b8a8270` |
| 76 | `0x4c` | `EmptyUrlFromDiscovery` | `0x0b8a8298` |
| 77 | `0x4d` | `ExpiredAuthFromDiscovery` | `0x0b8a82c8` |
| 78 | `0x4e` | `UnknownSignalServiceSignInFailure` | `0x0b8a8300` |
| 79 | `0x4f` | `XBLJoinLobbyFailure` | `0x0b8a8328` |
| 80 | `0x50` | `UnspecifiedClientInstanceDisconnection` | `0x0b8a8360` |
| 81 | `0x51` | `NetherNetSessionNotFound` | `0x0b8a8390` |
| 82 | `0x52` | `NetherNetCreatePeerConnection` | `0x0b8a83c0` |
| 83 | `0x53` | `NetherNetICE` | `0x0b8a83e0` |
| 84 | `0x54` | `NetherNetConnectRequest` | `0x0b8a8408` |
| 85 | `0x55` | `NetherNetConnectResponse` | `0x0b8a8438` |
| 86 | `0x56` | `NetherNetNegotiationTimeout` | `0x0b8a8468` |
| 87 | `0x57` | `NetherNetInactivityTimeout` | `0x0b8a8498` |
| 88 | `0x58` | `StaleConnectionBeingReplaced` | `0x0b8a84c8` |
| 89 | `0x59` | `RealmsSessionNotFound` | `0x0b8a84f0` |
| 90 | `0x5a` | `BadPacket` | `0x0b8a8510` |
| 91 | `0x5b` | `NetherNetFailedToCreateOffer` | `0x0b8a8540` |
| 92 | `0x5c` | `NetherNetFailedToCreateAnswer` | `0x0b8a8570` |
| 93 | `0x5d` | `NetherNetFailedToSetLocalDescription` | `0x0b8a85a8` |
| 94 | `0x5e` | `NetherNetFailedToSetRemoteDescription` | `0x0b8a85e0` |
| 95 | `0x5f` | `NetherNetNegotiationTimeoutWaitingForResponse` | `0x0b8a8620` |
| 96 | `0x60` | `NetherNetNegotiationTimeoutWaitingForAccept` | `0x0b8a8660` |
| 97 | `0x61` | `NetherNetIncomingConnectionIgnored` | `0x0b8a8698` |
| 98 | `0x62` | `NetherNetSignalingParsingFailure` | `0x0b8a86d0` |
| 99 | `0x63` | `NetherNetSignalingUnknownError` | `0x0b8a8700` |
| 100 | `0x64` | `NetherNetSignalingUnicastDeliveryFailed` | `0x0b8a8738` |
| 101 | `0x65` | `NetherNetSignalingBroadcastDeliveryFailed` | `0x0b8a8778` |
| 102 | `0x66` | `NetherNetSignalingGenericDeliveryFailed` | `0x0b8a87b0` |
| 103 | `0x67` | `EditorMismatchEditorWorld` | `0x0b8a87e0` |
| 104 | `0x68` | `EditorMismatchVanillaWorld` | `0x0b8a8810` |
| 105 | `0x69` | `WorldTransferNotPrimaryClient` | `0x0b8a8840` |
| 106 | `0x6a` | `INTERNAL_RequestServerShutdown` | `0x0b8a8870` |
| 107 | `0x6b` | `ClientGameSetupCancelled` | `0x0b8a88a0` |
| 108 | `0x6c` | `ClientGameSetupFailed` | `0x0b8a88c8` |
| 109 | `0x6d` | `NoVenue` | `0x0b8a88e0` |
| 110 | `0x6e` | `NetherNetSignalingSigninFailed` | `0x0b8a8910` |
| 111 | `0x6f` | `SessionAccessDenied` | `0x0b8a8938` |
| 112 | `0x70` | `ServiceSigninIssue` | `0x0b8a8960` |
| 113 | `0x71` | `NetherNetNoSignalingChannel` | `0x0b8a8990` |
| 114 | `0x72` | `NetherNetNotLoggedIn` | `0x0b8a89b8` |
| 115 | `0x73` | `NetherNetClientSignalingError` | `0x0b8a89e8` |
| 116 | `0x74` | `SubClientLoginDisabled` | `0x0b8a8a10` |
| 117 | `0x75` | `DeepLinkTryingToOpenDemoWorldWhileSignedIn` | `0x0b8a8a50` |
| 118 | `0x76` | `AsyncJoinTaskDenied` | `0x0b8a8a78` |
| 119 | `0x77` | `RealmsTimelineRequired` | `0x0b8a8aa0` |
| 120 | `0x78` | `GuestWithoutHost` | `0x0b8a8ac8` |
| 121 | `0x79` | `FailedToJoinExperience` | `0x0b8a8af0` |
| 122 | `0x7a` | `NetherNetDataChannelClosed` | `0x0b8a8b20` |
| 123 | `0x7b` | `DiscoveryEnvironmentMismatch` | `0x0b8a8b50` |
| 124 | `0x7c` | `HostWithoutKeys` | `0x0b8a8b70` |
| 125 | `0x7d` | `HostSignedOut` | `0x0b8a8b90` |
| 126 | `0x7e` | `ScriptWatchdogException` | `0x0b8a8bb8` |
| 127 | `0x7f` | `ScriptMemoryLimitExceeded` | `0x0b8a8be8` |
| 128 | `0x80` | `StorageLowDuringGameplay` | `0x0b8a8c18` |
| 129 | `0x81` | `StorageFullDuringGameplay` | `0x0b8a8c48` |
| 130 | `0x82` | `LevelStorageCorruption` | `0x0b8a8c70` |
| 131 | `0x83` | `EditionMismatchVanillaToEdu` | `0x0b8a8ca0` |
| 132 | `0x84` | `EditionMismatchEduToVanilla` | `0x0b8a8cd0` |
| 133 | `0x85` | `EditorMismatchEditorToVanilla` | `0x0b8a8d00` |
| 134 | `0x86` | `EditorMismatchVanillaToEditor` | `0x0b8a8d30` |
| 135 | `0x87` | `DenyListed` | `0x0b8a8d50` |
| 136 | `0x88` | `NonceMissing` | `0x0b8a8d70` |
| 137 | `0x89` | `NonceNotFound` | `0x0b8a8d90` |
| 138 | `0x8a` | `NonceExpired` | `0x0b8a8db0` |
| 139 | `0x8b` | `NonceNotValid` | `0x0b8a8dd0` |
| 140 | `0x8c` | `HostDisconnected` | `0x0b8a8df8` |
| 141 | `0x8d` | `EditorJoinIntentPolicyFailure` | `0x0b8a8e28` |
| 142 | `0x8e` | `NetherNetIdentityNotAllowed` | `0x0b8a8e58` |
| 143 | `0x8f` | `InvalidName` | `0x0b8a8e78` |
| 144 | `0x90` | `ExpiredToken` | `0x0b8a8e98` |
| 145 | `0x91` | `HostAcceptsNoTypeOfAuth` | `0x0b8a8ec0` |
| 146 | `0x92` | `NotAuthenticatedFastFail` | `0x0b8a8ef0` |
| 147 | `0x93` | `EditorNotAllowed` | `0x0b8a8f18` |
| 148 | `0x94` | `MissingStructureData` | `0x0b8a8f40` |
| 149 | `0x95` | `UnsupportedTransport` | `0x0b8a8f68` |
| 150 | `0x96` | `SubClientLoginNotBound` | `0x0b8a8f90` |
| 151 | `0x97` | `SessionRuntimeError` | `0x0b8a8fb8` |
| 152 | `0x98` | `SessionInvalidResponse` | `0x0b8a8fe0` |
| 153 | `0x99` | `SessionNetworkError` | `0x0b8a9008` |
| 154 | `0x9a` | `SessionServiceError` | `0x0b8a9030` |
| 155 | `0x9b` | `SessionServiceUnavailable` | `0x0b8a9060` |
| 156 | `0x9c` | `SessionThrottled` | `0x0b8a9088` |
| 157 | `0x9d` | `SessionRequestRejected` | `0x0b8a90b0` |
| 158 | `0x9e` | `SessionUnknownError` | `0x0b8a90d8` |
| 159 | `0x9f` | `BrokenData` | `0x0b8a90f8` |

---

## 6. Repeatable Locators

| Artifact | Locator |
| --- | --- |
| `NetworkConnection::ctor` | `0x12e5370` (callers `0x12f42a1`, `0x12f4be6`) |
| `PacketViolationHandler` wrapper | vtable `0x0b8f63d0`, ctor `0x170cc30`, factories `0x171e570` / `0x171e660` / `0x171e830` / `0x171e9b0` |
| Inner malformed-packet scorer | vtable `0x0b8f6450`, `slot[0]` `0x170d9f0`, constants `0x0b8f6370..0x0b8f6384`, `expf` IAT `0x0bf44610` |
| `PacketSecurityController` | vtable `0x0b8a4190`, `slot[0]` `0x1308dc0`, factory `0x170ce00`, error `"Packet limit reached"` `0xbc44b9a` |
| `allowIncomingPacketId` caller | `0x12f111f..0x12f1213` (silent drop `0x12f11a2`, disconnect `0x12f3450` reason `0x29`) |
| `TextPacket` `512`-byte cap | `0x11fdb10`, `0x11fdb20`, `0x11fdb83` (`cmp qword [rax+0x10], 0x201`) |
| `SerializedSkin::isValid` | `0x16f7020..0x16f7131` |
| `SkinImage` base64 validator | `0x16f8640..0x16f8961` (`0xa00001`, `0x4000000`, `0x1001`) |
| ClientData JSON & anim cap | `0x133d2d0` (depth `0x40` @ `0x133d449`/`0x133d5d7`, anims `0x3e7` @ `0x133db09`) |
| Geometry hash table | `0x16e63c0` -> `0x0b8bca40` (stride `0x48`, span `0x390a0`) |
| `PurchaseReceiptPacket (92)` | factory `0x12fe260`, vtable `0x0b9425d0`, payload `"PurchaseReceiptPacketPayload"` `0xbc47515` (`0x1290` handler) |
| `DisconnectFailReason` table | Cereal enum registration `0x13459c0..0x1363a7d` (`160` entries `0..159`) |
