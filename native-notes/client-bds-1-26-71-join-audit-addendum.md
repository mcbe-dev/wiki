# Client & BDS `1.26.71.1` Join-Optimization Static RE Addendum

Focused follow-up closing the highest-value static reverse-engineering gaps left open in `client-bds-1-26-71-join-packs-net-deep.md`.

- **Client target**: `Minecraft.Windows.exe` `1.26.71.1` (`SHA-256`: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`, `ImageBase`: `0x140000000`)
- **BDS target**: `bedrock_server.exe` `1.26.71.1` (`SHA-256`: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`)
- **Notation**: All addresses are RVAs unless prefixed with `VA`. Evidence tags: `{code}` (directly verified in disassembly/data), `{inferred}` (derived from verified code structure), `{recommendation}` (actionable optimization guidance).

---

## 1. Modal Download Threshold Service `0x153980CF8` (`50 MiB` vs `100 MiB`) — SOLVED

**Result**: On Windows Client `1.26.71.1`, the `vtable + 0x60` check **unconditionally returns `1`**, so the auto-accept download threshold is **always `100 MiB` (`0x6400000` B)**; the `50 MiB` (`0x3200000` B) branch is unreachable on this build. `{code}`

| Layer | Constructor / Writer | Vtable Installed | `vtable + 0x60` Target | Behavior |
| --- | --- | --- | --- | --- |
| Call site | `0x683724b..0x68373bc` (`VA 0x14683724b`) | — | calls `[rax + 0x60]` with `dl = 1` (`0x68372fd..0x6837303`) | `dil == 0` → `0x3200000` (50 MiB), `dil != 0` → `0x6400000` (100 MiB) via `cmovne rcx, rax` (`0x68373b5`) `{code}` |
| Base class (singleton writer) | `0xb3db00..0xb3f314` (`0xb3ea29: mov [0x13980cf8], rdi`) | `0x10298df0` (`0xb3db3e`) | `0x100f0a90` (`jmp [0x10cf5c50]`) | Base interface / pure-call trap `{code}` |
| Intermediate derived class | `0xf67830..0xf685d3` (sole caller: `0x8d8582`) | `0x102971b0` (`0xf678a3`) | `0x21e410` | `mov al, 1; ret` (`b0 01 c3`) `{code}` |
| Final Windows derived class | `0x8d8450..0x8da41d` (`0x8d8588`) | `0x10295490` (`0x8d8596`) | `0x21e410` | `mov al, 1; ret` (`b0 01 c3`) `{code}` |

- Note on neighboring slots of `0x102971b0`: `+0x50` = `0x1290` (`ret`), `+0x58` = `0xb4bf20`, `+0x60` = `0x21e410` (`return true`), `+0x68` = `0xb48880`, `+0x70`/`+0x78`/`+0x80` = `0x21e410`. `{code}`
- Exact RTTI/class name strings are absent at `vtable - 8` (stripped), so the concrete C++ class name remains unexposed; however, the runtime semantics on Windows desktop are fully resolved: the `50 MiB` branch exists as a virtual platform/device capability hook (likely for mobile/metered/low-memory targets). `{inferred}`
- **Caller implication**: On Windows desktop clients, packs/stacks totaling `< 100 MiB` bypass the `50 MiB` threshold entirely whenever `byte[rsi + 0xF1A] == 1`. `{code}`

---

## 2. Client HTTP CDN Client: Retry, Backoff, Concurrency & Local Cache

### 2.1 Retryable HTTP Status Codes & `Retry-After` Backoff `{code}`

Verified in `Minecraft.Windows.exe` functions referencing `"Retry-After"` (`0x108743a3`):

- **`0x2940eb0..0x2940ff2`** (retry eligibility & `Retry-After` header extraction):
  - Reads HTTP status code from `dword[r8 + 0x50]`.
  - Range 1 (`0x2940ecb..0x2940ee0`): `(status - 0x1f2) <= 6` and bitmask `0x75` (`0b1110101`) → **`498, 500, 502, 503, 504`**.
  - Range 2 (`0x2940ee2..0x2940ef8`): `(status - 0x198) <= 0x15` and bitmask `0x200011` → **`408, 412, 429`**.
  - Combined retryable status set: **`{408, 412, 429, 498, 500, 502, 503, 504}`**.
  - Decrements retry budget counter at `dword[rcx + 8]` (`dec dword ptr [rcx + 8]; jle 0x2940fc9`).
  - Looks up `"Retry-After"` via `0x63dcbd0` and parses integer seconds via `0xa08370`.
- **`0x293c780..0x293cb6b`** (integer `Retry-After` parser & fallback delay):
  - Parses ASCII decimal digits (`0x293c984..0x293c9b4`) with overflow guard `cmp r9d, 0x19999999`.
  - If `"Retry-After"` is missing, empty, non-numeric, or overflows, falls back to **`10` seconds (`0xa`)** (`0x293c9f4: mov r14d, 0xa`, `0x293ca36: mov ecx, 0xa`).
- **`0x24ab5d0..0x24abb91`**: Duplicate integer-seconds `"Retry-After"` parser helper using the same `0x19999999` overflow guard and lookup table `0x1029a4d0`.
- `{recommendation}` CDN edges serving Bedrock resource packs should avoid returning `429`/`503` without an explicit short `Retry-After` header, because missing/unparseable headers trigger a flat **10 s** client retry wait.

### 2.2 Local Resource Pack Download Cache Path `{code}`

- String `"resource_pack_download_cache"` (`0x10903a30`, length `0x1c` = `28`) is referenced at **`0x1a40db3`**.
- The code joins the base path stored at `[rcx + 0x1d0]` with `'/'` (`r9b = 0x2f`) and `"resource_pack_download_cache"` (`r8d = 2` path components).
- No hardcoded cache-size cap or LRU eviction constant was found in the inspected slice around `0x1a40db3`.

### 2.3 Remaining Unresolved HTTP Defaults

- Direct RIP-relative `.text` xrefs and `.rdata`/`.data` pointer references to `maxConcurrentRequests` (`0x10846c22`), `maxConcurrentConnections` (`0x10853d4e`), `max_concurrent_requests` (`0x10846b5c`), `"Maximum concurrent HTTP requests exceeded."` (`0x10b9e33e`), `"Maximum concurrent web socket connections exceeded."` (`0x10b9e369`), `HttpClient::getTimeout` (`0x10821914`), and `HttpClient.cpp` (`0x10884455`) all returned `0` hits using standard `lea`/`mov` and 64-bit pointer scans.
- Exact numeric defaults for `maxConcurrentRequests`, `maxConcurrentConnections`, initial retry count (`dword[rcx + 8]`), and request timeout seconds remain **unresolved statically** (likely initialized dynamically from config/options or via indirect/inlined string construction; callers of `0x2940eb0` and `0x293c780` also showed no direct `call rel32` hits, consistent with virtual/function-pointer dispatch).

---

## 3. BDS `max-threads` (`PropertiesSettings +0xc0`) Worker Pool Sizing

- **Parser store confirmed `{code}`**: `"max-threads"` (`0xbbcf4e2`) has a single `.text` xref at `0x818bbc` inside `0x816fb0..0x81b4f4`. It calls `0x81d350` and stores the `int32` result to `dword[rsi + 0xc0]` (`0x818bdc`).
- **Loader caller confirmed `{code}`**: `0x816fb0` has a single `.text` caller at `0x7e04fb` inside `0x7dced0..0x7e3161` (`PropertiesSettingsLoader::loadPropertiesSettingsFromFile`, string `0xbc28f54`).
- **Disambiguated false positives `{code}`**:
  - Three small `mov eax, [rcx+0xc0]; ret` getters exist in BDS (`0x33d254`, `0x272fc30`, `0x48a1681`), each with `0` direct `call`/`jmp rel32` xrefs.
  - `[reg + 0xc0]` reads in `DedicatedServer::start` (`0x7ed280`: `0x7f7dcc`, `0x7f882e`, `0x7fa413`) and `0x7dced0` (`0x7e011d`) belong to unrelated structs (e.g. loop counters compared against `[rcx+4]` and incremented by `1`, or pointer fields).
  - Log strings `"max threads: %u"` (`0xbba375e`, xref `0x63db91`), `"min threads: %u"` (`0xbba376e`), `"max lanes: %u"` (`0xbba3742`), and `"requested %u threads, available: %u"` (`0xbba385e`) belong to the low-level transport/library layer (`0x63xxxx`), not `PropertiesSettingsLoader`.
- **Status**: The exact BDS worker-pool creation formula that reads `PropertiesSettings +0xc0` beyond the previously documented chunk-send budget (`workerThreadCount < 4 ? 20 : 40`) remains **unresolved statically** in this pass.

---

## 4. Client Packet Handlers: `TransferPacket` (`0x55`), `AvailableActorIdentifiersPacket` (`0x77`), `CreativeContentPacket` (`0x91`)

### 4.1 Verified Packet Vtables & Metadata `{code}`

All three packets share a `10 MiB` (`0xa00000`) `getMaxSize()` cap (`vt[+0x18] = 0x1f04b50`) and the standard virtual dispatch trampoline (`vt[+0x38] = 0x1f04300`):

| Packet | ID | Vtable RVA | `getId()` (`+0x08`) | `getName()` (`+0x10`) | `vt[+0x28]` (write/serialize) | `vt[+0x30]` | `vt[+0x48]` (`_read`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TransferPacket` | `85` (`0x55`) | `0x1052b280` | `0x60abb10` | `0x60abb20` | `0x60abb60` | `0x60ac1b0` | `0x60abd10` |
| `AvailableActorIdentifiersPacket` | `119` (`0x77`) | `0x104b06a0` | `0x45c23a0` | `0x45c23b0` | `0x45c23d0` | `0x45c2980` | `0x45c24e0` |
| `CreativeContentPacket` | `145` (`0x91`) | `0x105cec30` | `0x89dcfe0` | `0x89dcff0` | `0x89dd010` | `0x89dd870` | `0x89dd3d0` |

- `TransferPacket` payload initializer (`0x60ab6f0`) copies a `std::string` address (`+0x00..+0x1f`) and `uint16_t` port (`+0x20`). `{code}`
- `AvailableActorIdentifiersPacket` carries Cereal validation string `"AvailableActorIdentifiersPacketAnon::IdentifierListAsCompoundTagConstraint]"` (`0x10953ebb`). `{code}`
- Notice `vt[+0x48]` for all three packets uses the uniform Cereal `_read` wrapper prologue (`call [rax+0x80]` → check `byte[rbp+0x88]` → EOF/overflow guard on `[rdi+0x30] == [rdi+0x38]`). `{code}`

### 4.2 `ClientNetworkHandler` Slot Mapping Boundary `{code}`

- Against `ClientNetworkHandler` vtable base `0x104840f0` (verified via `PlayStatusPacket` dispatcher `0x2bbb400` reading `[rax + 0x7d8]` = `0x79f59c0`):
  - `153` slots are directly claimed by the standard `PacketHandlerDispatcherInstance` table (`0x2b9682d..`).
  - `89` non-empty slots in `0..279` (excluding empty `ret` stub `0x1290`) remain unclaimed by that dispatcher table, corresponding to `78` unmapped packet IDs (including `0x06`, `0x07`, `0x55`, `0x77`, `0x91`).
  - Slots `84` (`+0x2a0`) and `85` (`+0x2a8`) on `ClientNetworkHandler` (`0x104840f0`) are indeed empty `0x1290` (`ret`) stubs; slots `80` (`0x3f1b060`, `ItemRegistryPacket`), `94` (`0x7a19e80`, `BiomeDefinitionListPacket`), `100` (`0x3f082f0`, `NetworkSettingsPacket`), and others are active.
- **Status**: Because `0x55`, `0x77`, and `0x91` bypass the standard `0x2b9682d..` static dispatcher template, their exact `ClientNetworkHandler` / `NetEventCallback` slot indices and empty-payload join tolerance remain **unresolved statically** in this pass and should be verified via live packet probes or targeted handler-body signature tracing.

---

## 5. Summary Matrix (Closed vs Still Open)

| Item | Status | Verdict |
| --- | --- | --- |
| `0x153980CF8` `50 MiB` vs `100 MiB` condition | **CLOSED `{code}`** | Windows derived vtables (`0x102971b0`, `0x10295490`) both return `1` (`0x21e410`) → always **`100 MiB`**. |
| HTTP retryable status codes & `Retry-After` fallback | **CLOSED `{code}`** | `{408, 412, 429, 498, 500, 502, 503, 504}`; missing/invalid `Retry-After` → **`10 s`** fallback. |
| Local CDN pack cache directory name | **CLOSED `{code}`** | `<base_path>/resource_pack_download_cache` (`0x1a40db3`). |
| HTTP numeric concurrency/timeout/retry-count defaults & cache eviction | **OPEN** | No direct RIP-rel or pointer xrefs to `maxConcurrentRequests` / `maxConcurrentConnections` / `getTimeout`. |
| BDS `max-threads` (`+0xc0`) worker pool creation formula | **OPEN** | Parser store (`0x818bdc`) & loader caller (`0x7e04fb`) verified; consumer outside chunk-send budget unlocated. |
| `0x77`, `0x91`, `0x55` exact CNH slots & empty-payload tolerance | **OPEN** | Packet vtables (`0x104b06a0`, `0x105cec30`, `0x1052b280`) & `0xa00000` cap verified; handler slots unmapped outside `0x2b9682d..`. |
