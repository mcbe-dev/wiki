# Windows BDS 1.26.71.1 Packet Limits, VTables, Violations, and Rate-Limiting Algorithms

Static read-only PE64 verification on Windows Dedicated Server `1.26.71.1` (neither binary was executed or modified).

- **Target binary**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`)
- **File size**: `244,324,208` bytes
- **SHA-256**: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
- **PE layout**: PE32+ (`0x020b`), `Machine = 0x8664`, `ImageBase = 0x140000000`, `TimeDateStamp = 0x6b1c5807`, `SizeOfImage = 0x0eb88000`
  - `.text`: RVA `0x00001000`, size `0x0b6bf800`, raw `0x00000400`
  - `.rdata`: RVA `0x0b6c1000`, size `0x02877200`, raw `0x0b6bfc00`
  - `.data`: RVA `0x0df39000`, size `0x00031000`, raw `0x0df36e00`
  - `.pdata`: RVA `0x0e1ef000`, size `0x008e9000`, raw `0x0df67e00`
- **Method**: Static read-only PE/Capstone disassembly (all addresses below are **RVAs** unless prefixed `0x140...`).
- **Paired wiki page**: `docs/server/packet-lifecycle-and-limits.mdx`
- **Related notes**: `native-notes/bds-1-26-71-chunks-and-limits.md` (Section 7 covers shipped `packetlimitconfig.json` defaults and chunk-specific `isValid()` checks); `native-notes/bds-1-26-71-join-and-network.md` (compression pipeline and `server.properties` defaults).
- **Evidence note**: All claims below are static code findings (`{code}`) unless explicitly placed in **Section 6 (Unlocated / unverified)** or cross-referenced to the `#20` live BDS trial.

---

## 1. Complete `Packet` VTable Enumeration (`244` Concrete Subclasses)

### 1.1 RTTI Absence and Enumeration Method

Game classes in Windows BDS `1.26.71.1` are compiled **without RTTI** (`/GR-`): `slot[-1]` behind `Packet` vtables is `0`, and `.?AV` TypeDescriptor strings in `.data` only cover third-party libraries (`JsonCpp`, `fmt`, `TaskQueue`).

Instead, `Packet` vtables were enumerated via two independent methods and cross-checked:

1. **`.rdata` structural vtable scan**: matched all vtables sharing base `Packet` method pointers (`slot[4] == 0x01307830`, `slot[7] == 0x00c39f50`, `slot[8] == 0x01307aa0`) or the common `getMaxSize()` leaf (`slot[3] == 0x00c3a7a0`), returning a valid `getId()` (`mov eax, imm32; ret`) and `getName()` C-string literal. This yielded **`244`** concrete `Packet` vtables (plus the abstract base `Packet` vtable at **`0x0b892870`**, whose `slot[0]` is `ud2` and pure-virtual slots point to `__purecall` `0x0b6c0180`).
2. **`MinecraftPackets::createPacket(int)` factory cross-check**: RVA **`0x12e8120`**, jump table @ **`0x0b8a5a00`**, bounds check `cmp edx, 0x170; ja return nullptr` (IDs `0..368`).
   - Non-null factory cases: **`243`** (max ID `367`).
   - In `createPacket` but missing from vtable scan: **`0`** (`[]`).
   - In vtable scan but omitted from `createPacket`: **`1`** — **`PlayerVideoCapturePacket (324)`** (vtable `0x0b9424b0`).

### 1.2 `Packet` Base Struct and 17-Slot VTable Layout

Observed in `CommandRequestPacket` ctor (`0x3bcfd5f..0x3bcfd88`) and `std::_Ref_count_obj2<PacketViolationWarningPacket>` (`0x1301420..0x13014a6`, total ref-counted allocation `0x78` = `0x10` control block + `0x68` packet):

| Offset | Field (inferred) | Observed ctor init |
| --- | --- | --- |
| `+0x00` | `vtable*` | subclass vtable |
| `+0x08` | `uint32 mPriority` | `2` |
| `+0x0c` | `uint32 mReliability` | `1` |
| `+0x10` | `uint8 mClientSubId` | `0` (overwritten on receive at `0x12f1440`) |
| `+0x11` | `uint8 mIsHandled` | `0` |
| `+0x18` | `shared_ptr<PacketHandlerDispatcherInstance>` | zeroed (populated at `0x12f1339`) |
| `+0x28` | `uint32 mCompressible` (enum/flag) | `0` |

| Slot | Offset | Role | Base / shared RVA |
| ---: | --- | --- | --- |
| 0 | `+0x00` | Deleting destructor | per-class |
| 1 | `+0x08` | `getId()` | per-class (`mov eax, id; ret`) |
| 2 | `+0x10` | `getName()` | per-class (returns C-string literal) |
| 3 | `+0x18` | `getMaxSize()` | `0x00c3a7a0` (`10 MiB`, 243 pkts) or `0x03bd0ba0` (`550`, 1 pkt) |
| 4 | `+0x20` | `checkIncomingSize(size, enforce)` | `0x01307830` (244/244) |
| 5 | `+0x28` | `write(BinaryStream&, ...)` | per-class (mode dispatch check) |
| 6 | `+0x30` | `write(BinaryStream&)` / Cereal helper | per-class |
| 7 | `+0x38` | `read(ReadOnlyBinaryStream&)` wrapper | `0x00c39f50` (244/244) |
| 8 | `+0x40` | `readNoHeader(...)` wrapper | `0x01307aa0` (244/244) |
| 9 | `+0x48` | `_read(ReadOnlyBinaryStream&, ...)` | per-class |
| 10 | `+0x50` | `disallowBatching()` | `0x0005ab80` (`false`, 242 pkts) or `0x000bb1b0` (`true`, 2 pkts) |
| 11 | `+0x58` | `isValid()` | `0x000bb1b0` (`true`, 228 pkts) or custom (16 pkts) |
| 12 | `+0x60` | `getSerializationMode()` | per-payload-offset (`39` unique leaves) |
| 13 | `+0x68` | `setSerializationMode(mode)` | per-payload-offset (`39` unique leaves) |
| 14 | `+0x70` | `writeWithSerializationMode(...)` / Cereal | per-class |
| 15 | `+0x78` | `readWithSerializationMode(...)` / Cereal | per-class |
| 16 | `+0x80` | Cereal serializer helper | per-class |

### 1.3 Tier Summary Across All `244` Packet VTables

| Property | Value | Count | Notes |
| --- | --- | ---: | --- |
| **`getMaxSize()`** | `10,485,760` B (`0xa00000` = `10 MiB`) | **243** | Shared leaf `0x00c3a7a0` (`b8 00 00 a0 00 c3`) |
| **`getMaxSize()`** | **`550` B (`0x226`)** | **1** | `CommandRequestPacket (77)` (`0x03bd0ba0`: `b8 26 02 00 00 c3`) |
| **`disallowBatching()`** | `false` (`0`) | **242** | Shared leaf `0x0005ab80` (`xor eax, eax; ret`) |
| **`disallowBatching()`** | **`true` (`1`)** | **2** | `LoginPacket (1)` (`0x0b8f69e0`), `SubClientLoginPacket (94)` (`0x0b904ab0`) |
| **`SerializationMode`** | Dual (`3/4/5` Cereal, else BinaryStream) | **149** | `write()` has both `cmp eax, 2; jb` and `cmp r14d/r15d, 5; jne` |
| **`SerializationMode`** | Dual (empty payload) | **4** | `write()` checks `add r15d, -3; cmp r15d, 2; ja ret` (IDs `4, 102, 305, 310`) |
| **`SerializationMode`** | **`CerealOnly (5)`** | **91** | `write()` checks `cmp r15d, 5; jne` with no Dual branch |
| **`SerializationMode`** | Pure BinaryStream-only | **0** | All 244 packets carry a Cereal mode check |
| **`isValid()`** | Always `true` | **228** | Shared leaf `0x000bb1b0` (`mov al, 1; ret`) |
| **`isValid()`** | Custom validator | **16** | Listed in Section 1.6 |

### 1.4 Non-Default `getMaxSize()` and `disallowBatching()` Packets

| Packet | ID | vtable RVA | `getMaxSize()` | `disallowBatching()` | Mode |
| --- | ---: | --- | --- | --- | --- |
| `LoginPacket` | 1 | `0x0b8f69e0` | `10,485,760` (`0xa00000`) | **`true`** (`0x000bb1b0`) | Dual |
| `CommandRequestPacket` | 77 | `0x0b882870` | **`550` (`0x226`)** (`0x03bd0ba0`) | `false` (`0x0005ab80`) | `CerealOnly (5)` |
| `SubClientLoginPacket` | 94 | `0x0b904ab0` | `10,485,760` (`0xa00000`) | **`true`** (`0x000bb1b0`) | Dual |

**`getMaxSize()` enforcement site (`Packet::slot[4]` @ `0x01307830`, called from `0x12f1395`)**:
- Byte signature @ `0x1307859`: `40 84 ed 74 05 48 39 c3 77 2d 0f 57`.
- Only enforced when `r9b != 0` (returned by `0x12f50e0`, which checks a flag on `[NetworkSystem+0x100]` and invokes virtual `+0x78` on that object).
- If `payloadSize > maxSize`, builds a `Bedrock::Error` with error code **`0x73` (`115`)** and formats **`"Server-bound packet too large! Type={} Size={}"`** (`0x0bb92f70`) via `fmt::vformat` (`0x0000e6d0`).

### 1.5 Complete List of `4` Dual (Empty-Payload) and `91` `CerealOnly (5)` Packets

**Dual (empty-payload) (`4`)** — `add r15d, -3; cmp r15d, 2; ja <ret>`:

| Packet | ID | vtable RVA | `write()` RVA | `_read()` RVA |
| --- | ---: | --- | --- | --- |
| `ClientToServerHandshakePacket` | 4 | `0x0ba45e20` | `0x61afe20` | `0x61b01f0` |
| `ServerSettingsRequestPacket` | 102 | `0x0b9cc950` | `0x441e3d0` | `0x441e7a0` |
| `RefreshEntitlementsPacket` | 305 | `0x0b9426f0` | `0x27086a0` | `0x2708a70` |
| `ClientboundCloseFormPacket` | 310 | `0x0ba45eb0` | `0x61b8660` | `0x61b8a30` |

**`CerealOnly (5)` (`91`)** — `cmp r15d, 5; jne` with no Dual branch (double-checked across all 91 entries):

| Packet | ID | vtable RVA | `write()` RVA | `_read()` RVA |
| --- | ---: | --- | --- | --- |
| `DisconnectPacket` | 5 | `0x0b8a1600` | `0x2b440a0` | `0x2b44460` |
| `ResourcePacksInfoPacket` | 6 | `0x0b8a0a30` | `0x2736c60` | `0x2737020` |
| `ResourcePackClientResponsePacket` | 8 | `0x0b8f6950` | `0x2724680` | `0x2724a40` |
| `TextPacket` | 9 | `0x0b88eeb0` | `0x19f22d0` | `0x19f2690` |
| `StartGamePacket` | 11 | `0x0b8a0be0` | `0x2584770` | `0x2584b30` |
| `AddPlayerPacket` | 12 | `0x0b96fa20` | `0x2d1f240` | `0x2d1f600` |
| `AddActorPacket` | 13 | `0x0b96f7e0` | `0x2d0f780` | `0x2d0fb40` |
| `AddItemActorPacket` | 15 | `0x0b96f900` | `0x2d17d20` | `0x2d180e0` |
| `MovePlayerPacket` | 19 | `0x0b9c7450` | `0x4271e40` | `0x4272200` |
| `InventoryTransactionPacket` | 30 | `0x0b8f7cf0` | `0x2b87160` | `0x2b87520` |
| `MobEquipmentPacket` | 31 | `0x0b8f7ff0` | `0x3305e50` | `0x3306210` |
| `InteractPacket` | 33 | `0x0b9420b0` | `0x2b78cf0` | `0x2b790b0` |
| `SetActorDataPacket` | 39 | `0x0b8f9250` | `0x4453820` | `0x4453be0` |
| `AnimatePacket` | 44 | `0x0b96fbd0` | `0x2d33bb0` | `0x2d33f70` |
| `InventorySlotPacket` | 50 | `0x0b8010d0` | `0x2b83930` | `0x2b83cf0` |
| `CraftingDataPacket` | 52 | `0x0b9af490` | `0x3be9360` | `0x3be9720` |
| `LevelChunkPacket` | 58 | `0x0b9874a0` | `0x32db4c0` | `0x32db880` |
| `PlayerListPacket` | 63 | `0x0b8a1b10` | `0x42dfd40` | `0x42e0100` |
| `LegacyTelemetryEventPacket` | 65 | `0x0b8051e0` | `0x32bdb30` | `0x32bdef0` |
| `ClientboundMapItemDataPacket` | 67 | `0x0b8a1330` | `0x3b97320` | `0x3b976e0` |
| `GameRulesChangedPacket` | 72 | `0x0b965d00` | `0x2b58d90` | `0x2b59150` |
| `CameraPacket` | 73 | `0x0ba459a0` | `0x6181300` | `0x61816c0` |
| `BossEventPacket` | 74 | `0x0b8f6d70` | `0x6170170` | `0x6170530` |
| `AvailableCommandsPacket` | 76 | `0x0b882750` | `0x2d41fc0` | `0x2d42380` |
| `CommandRequestPacket` | 77 | `0x0b882870` | `0x3bcffb0` | `0x3bd0370` |
| `CommandOutputPacket` | 79 | `0x0b8827e0` | `0x3bcd730` | `0x3bcdaf0` |
| `StructureBlockUpdatePacket` | 90 | `0x0b8a0c70` | `0x19c6c80` | `0x19c7040` |
| `ShowStoreOfferPacket` | 91 | `0x0b93cd10` | `0x2573cb0` | `0x2574070` |
| `PlayerSkinPacket` | 93 | `0x0b8a0910` | `0x26d9930` | `0x26d9cf0` |
| `BookEditPacket` | 97 | `0x0b8a10f0` | `0x6168730` | `0x6168af0` |
| `SetScorePacket` | 108 | `0x0b7f7820` | `0x2551770` | `0x2551b30` |
| `MoveActorDeltaPacket` | 111 | `0x0b987890` | `0x3317530` | `0x33178f0` |
| `SetScoreboardIdentityPacket` | 112 | `0x0b7f78b0` | `0x2558bc0` | `0x2558f80` |
| `PlayerAuthInputPacket` | 144 | `0x0b942260` | `0x42bc490` | `0x42bc850` |
| `CreativeContentPacket` | 145 | `0x0b8a14e0` | `0x2b32440` | `0x2b32800` |
| `PlayerEnchantOptionsPacket` | 146 | `0x0b9c7a80` | `0x42d6b20` | `0x42d6ee0` |
| `ItemStackRequestPacket` | 147 | `0x0b92a2a0` | `0x32a9560` | `0x32a9920` |
| `ItemStackResponsePacket` | 148 | `0x0b92a330` | `0x32ada50` | `0x32ade10` |
| `PlayerArmorDamagePacket` | 149 | `0x0b9003f0` | `0x42b8780` | `0x42b8b40` |
| `CameraShakePacket` | 159 | `0x0ba45a30` | `0x6185ff0` | `0x61863b0` |
| `ClientboundDebugRendererPacket` | 164 | `0x0b8ba120` | `0x3b925d0` | `0x3b92990` |
| `SubChunkPacket` | 174 | `0x0b8a0d00` | `0x19cf5a0` | `0x19cf960` |
| `SubChunkRequestPacket` | 175 | `0x0b904a20` | `0x19d79e0` | `0x19d7da0` |
| `EditorNetworkPacket` | 190 | `0x0b965c70` | `0x2b47300` | `0x2b476c0` |
| `CameraPresetsPacket` | 198 | `0x0b8a1180` | `0x61839d0` | `0x6183d90` |
| `CameraInstructionPacket` | 300 | `0x0b90ea60` | `0x617ece0` | `0x617f0a0` |
| `CameraAimAssistPacket` | 316 | `0x0b90e9d0` | `0x6176d20` | `0x61770e0` |
| `CameraAimAssistPresetsPacket` | 320 | `0x0b95d9e0` | `0x617b1c0` | `0x617b580` |
| `ClientCameraAimAssistPacket` | 321 | `0x0b90eaf0` | `0x61a7ba0` | `0x61a7f60` |
| `PlayerVideoCapturePacket` | 324 | `0x0b9424b0` | `0x26ebee0` | `0x26ec2a0` |
| `PlayerUpdateEntityOverridesPacket` | 325 | `0x0b942420` | `0x26e5770` | `0x26e5b30` |
| `PlayerLocationPacket` | 326 | `0x0b9c7ba0` | `0x42e67e0` | `0x42e6ba0` |
| `ClientboundControlSchemeSetPacket` | 327 | `0x0ba45f40` | `0x61ba140` | `0x61ba500` |
| `PrimitiveShapesPacket` | 328 | `0x0b89eac0` | `0x26f73d0` | `0x26f7790` |
| `ServerboundPackSettingChangePacket` | 329 | `0x0b9ccdd0` | `0x4445f90` | `0x4446350` |
| `ClientboundDataStorePacket` | 330 | `0x0b89eb50` | `0x3b8f4a0` | `0x3b8f860` |
| `GraphicsOverrideParameterPacket` | 331 | `0x0b965e20` | `0x2b63770` | `0x2b63b30` |
| `ServerboundDataStorePacket` | 332 | `0x0b89dcf0` | `0x442fbb0` | `0x442ff70` |
| `ClientboundDataDrivenUIShowScreenPacket` | 333 | `0x0b898490` | `0x3b8be60` | `0x3b8c220` |
| `ClientboundDataDrivenUICloseScreenPacket` | 334 | `0x0ba45fd0` | `0x61bc770` | `0x61bcb30` |
| `ClientboundDataDrivenUIReloadPacket` | 335 | `0x0b9aee60` | `0x3b898b0` | `0x3b89c70` |
| `VoxelShapesPacket` | 337 | `0x0b8a0f40` | `0x3eca740` | `0x3ecab00` |
| `CameraSplinePacket` | 338 | `0x0b95da70` | `0x6188d20` | `0x61890e0` |
| `CameraAimAssistActorPriorityPacket` | 339 | `0x0ba45910` | `0x6174490` | `0x6174850` |
| `ResourcePacksReadyForValidationPacket` | 340 | `0x0b942ae0` | `0x273ba50` | `0x273be10` |
| `LocatorBarPacket` | 341 | `0x0b8f6130` | `0x32eb5e0` | `0x32eb9a0` |
| `PartyChangedPacket` | 342 | `0x0b9c77b0` | `0x429f660` | `0x429fa20` |
| `ServerboundDataDrivenScreenClosedPacket` | 343 | `0x0b9ccb90` | `0x442d590` | `0x442d950` |
| `SyncWorldClocksPacket` | 344 | `0x0b9099f0` | `0x19e0f70` | `0x19e1330` |
| `ClientboundAttributeLayerSyncPacket` | 345 | `0x0b9c5c70` | `0x61b1900` | `0x61b1cc0` |
| `ServerStoreInfoPacket` | 346 | `0x0b992fb0` | `0x4424a50` | `0x4424e10` |
| `ServerPresenceInfoPacket` | 347 | `0x0b992f00` | `0x441bdc0` | `0x441c180` |
| `ClientboundUpdateSoundDataPacket` | 348 | `0x0b9af0a0` | `0x3bb6e60` | `0x3bb7220` |
| `SendPartyDestinationCookiePacket` | 349 | `0x0b9cc830` | `0x4415560` | `0x4415920` |
| `PartyDestinationCookieResponsePacket` | 350 | `0x0b9c7840` | `0x42a1c70` | `0x42a2030` |
| `SetPlayerFurnaceOptionsPacket` | 351 | `0x0b93c890` | `0x2548890` | `0x2548c50` |
| `RecordStartedPacket` | 352 | `0x0b942660` | `0x2706050` | `0x2706410` |
| `ClientboundMatchmakingStatePacket` | 353 | `0x0b992e70` | `0x3b9cb30` | `0x3b9cef0` |
| `ServerboundStonecutterSetRecipePacket` | 354 | `0x0b9ccf80` | `0x4450c10` | `0x4450fd0` |
| `ClientboundStonecutterSetRecipePacket` | 355 | `0x0b9aef80` | `0x3bae050` | `0x3bae410` |
| `ServerboundMatchmakingCancelPacket` | 356 | `0x0b9ccd40` | `0x44438f0` | `0x4443cb0` |
| `ServerboundCursorItemDragPacket` | 358 | `0x0b9ccb00` | `0x4429bc0` | `0x4429f80` |
| `ClientboundPlayAudioContentPacket` | 359 | `0x0b892990` | `0x3baa8c0` | `0x3baac80` |
| `ServerboundRegisterAudioContentPacket` | 360 | `0x0b9cce60` | `0x4449530` | `0x44498f0` |
| `ChatPacket` | 361 | `0x0b8a1210` | `0x6198610` | `0x61989d0` |
| `ServerboundRequestOnlineMusicPlaybackPacket` | 362 | `0x0b9ccef0` | `0x444d8b0` | `0x444dc70` |
| `ClientboundOnlineMusicPlaybackResponsePacket` | 363 | `0x0b892900` | `0x3ba6df0` | `0x3ba71b0` |
| `PlayerToggleArmorVisibilityRequestPacket` | 364 | `0x0b942300` | `0x26df5a0` | `0x26df960` |
| `ClientboundMusicPlaybackFailurePacket` | 365 | `0x0b9aeef0` | `0x3ba2cb0` | `0x3ba3070` |
| `VirtualContainerOpenPacket` | 366 | `0x0b9001b0` | `0x3ec58a0` | `0x3ec5c60` |
| `VirtualContainerClosePacket` | 367 | `0x0b9ba400` | `0x3ec13b0` | `0x3ec1770` |

### 1.6 All `16` Custom `isValid()` Overrides (`slot[11] != 0x000bb1b0`)

| Packet | ID | `isValid()` RVA | Verified checks |
| --- | ---: | --- | --- |
| `LoginPacket` | 1 | `0x32f00f0` | Requires `[rcx+0x38] != nullptr`, calls `0x133d2d0` (ClientData JSON check: `AnimatedImageData`, `ImageHeight`, `ImageWidth`, `Image`, `Type`, `AnimationExpression`, `PieceType`; rejects reserved prefixes `"~local_player"` and `"server_"`). |
| `ResourcePacksInfoPacket` | 6 | `0x2737850` | World-template / CDN flag consistency (`[rcx+0x38..0x40]`, `[rcx+0x4e]`, pack list stride `0xb8`, `[rcx+0x32]`). |
| `ResourcePackStackPacket` | 7 | `0x27306e0` | `stack.size() <= 0xffff (65,535)`; each entry (stride `0x50`) has non-zero id and `[entry+0x16] != 0`; `[rcx+0xb8] <= 3`; `[rcx+0x88] == 7`. |
| `ResourcePackClientResponsePacket` | 8 | `0x2725270` | If `response == 1` (`SendPacks`), requires `downloadingPacks.size() < 0x10000 (65,536)`. |
| `MovePlayerPacket` | 19 | `0x4272a30` | `\|mPos.{x,y,z}\| < 33,554,432.0f (2^25)` and not NaN (`"Validate MovePlayerPacket::mPos"`); `mRot.{x,y}` finite (`\|bits\| <= 0x7f7fffff`, `"Validate MovePlayerPacket::mRot"`). |
| `InventoryTransactionPacket` | 30 | `0x2b87d50` | `mTransaction != nullptr` (`[rcx+0x170] != 0`). |
| `LevelChunkPacket` | 58 | `0x32dc0b0` | Rejects `dimension == 3`; request-mode => `subChunksCount == 0`; `cacheEnabled` => `blobIds >= subChunksCount + 1`, else empty. |
| `ClientboundMapItemDataPacket` | 67 | `0x3b97f10` | Bitflag (`0x2`, `0x4`, `0x8`) vs vector-emptiness consistency. |
| `SetScorePacket` | 108 | `0x2552360` | Entry type `<= 3` (stride `0x60`) and valid scoreboard/actor IDs. |
| `SetScoreboardIdentityPacket` | 112 | `0x25597b0` | Action `0` or `1` (stride `0x20`) and valid identity fields. |
| `ClientCacheBlobStatusPacket` | 135 | `0x619def0` | `missing <= 4095`, `found <= 4095`, and `missing + found < 4096`. |
| `PlayerAuthInputPacket` | 144 | `0x42bd080` | `mRot`, `mVehicleRot`, `mAnalogMoveVector`, `mMove`, `mInteractRotation`, `mRawMoveVector`, `mCameraOrientation` finite; `\|mPos.{x,y,z}\| < 2^25`; `\|mYHeadRot\| <= 2^25`; **`\|mPosDelta.{x,y,z}\| <= 500.0f`** (`0x43fa0000` @ `0xb950af8`); `InputData` bit consistency (`0x22`, `0x23`, `0x24`, `0x2d`). |
| `CreativeContentPacket` | 145 | `0x2b33110` | Group index (`stride 0x50`) `< groups.size()` or `0xffffffff`. |
| `ItemStackResponsePacket` | 148 | `0x32ae700` | `status <= 0x43 (67)`; `clientRequestId` satisfies `(~id & 0x80000001) == 0`; container/slot emptiness rules for `status == 0` vs `!= 0`. |
| `SubChunkPacket` | 174 | `0x19d0190` | Entry stride `0x248`; main heightmap `0..3`, render heightmap `0..4`; `SuccessAllAir (6)` empty payload & no blob; `Success (1)` empty payload requires blob + cache. |
| `PlayerLocationPacket` | 326 | `0x42e73d0` | When `[rcx+0x48] == 0` (Coordinates mode), `x, y, z` finite (`\|bits\| <= 0x7f7fffff`). |

---

## 2. `PacketViolationWarningPacket (156)` and Violation Dispatch

### 2.1 Enums and Cereal Schema

Registered in `0x429d020..0x429eb0c`:

- **`PacketViolationType`** (`0xbc21de4`, registered @ `0x429d082`):
  - `"Unknown"` (`0xbbe6ff7`)
  - `"PacketMalformed"` (`0xbc41e1c`)
- **`PacketViolationSeverity`** (`0xbb99aee`, registered @ `0x429d737`):
  - `"Unknown"` (`0xbbe6ff7`) — dispatch checks `== 0` at `0x12f19f4`
  - `"Warning"` (`0xbc0e80c`)
  - `"FinalWarning"` (`0xbc0e7ee`)
  - `"TerminatingConnection"` (`0xbbeeae9`) — dispatch checks `== 3` at `0x12080f6` and `0x12f1ff1`
- **`PacketViolationWarningPacketPayload`** (`0xbc47f42`, registered @ `0x429e41f`):
  - `"Violation Type"` (`0xbc229cf`)
  - `"Violation Severity"` (`0xbb99b06`)
  - `"Violation PacketId"` (`0xbc4b805`)
  - `"Violation Context"` (`0xbba3f3b`)
- Telemetry event `"PacketViolationDetected"` (`0xbc3f287`, serializer `0x170d850`) emits `"ReadResult"`, `"ReadResultContext"`, `"PacketViolationResponse"`, `"ViolatingPacketId"`, `"NetId"`.
- `PacketViolationWarningPacket (156)` vtable: `0x0b8a19f0` (Dual, `getMaxSize() = 10 MiB`, `disallowBatching() = false`, `isValid() = true`). Fields in `0x13013d0`: `+0x30` `type` (`-1` default), `+0x34` `severity` (`-1`), `+0x38` `packetId` (`0x170`), `+0x40` `std::string context`, `+0x60` `serializationMode` (`1`).

### 2.2 Enforcement Flow in `NetworkSystem::_sortAndPacketizeEvents` (`0x12f00c0..0x12f2cc4`)

1. **Packet creation & header checks**: `MinecraftPackets::createPacket(packetId)` (`0x12e8120`) called at `0x12f1227`. Receive timestamp (`steady_clock::now()` in ns) saved at `[conn+0x128]` (`0x12f1321`).
2. **Incoming size check**: `0x12f138f` calls `0x12f50e0` (returns enforce bool from `[NetworkSystem+0x100]` vtable `+0x78`), then calls `packet->slot[4]` (`0x1307830`). Failure logs error code `0x73` `"Server-bound packet too large! Type={} Size={}"` (`0xbb92f70`).
3. **Deserialization (`slot[9]`)**: called at `0x12f1431`. Result boolean stored at `[rbp+0x260]` (`0x12f184c`, `1` = deserialized OK, `0` = error).
4. **Packet `156` special branch**: `cmp dword ptr [rbp+0x4b0], 0x9c` (`0x12f194e`) handles incoming `PacketViolationWarningPacket`.
5. **Violation handler dispatch (`0x12f19a3..0x12f1a2e`)**:
   - Loads `[rbp+0x350]` from `[conn+0x1a0]` (ref-counted control block at `[conn+0x1a8]`, acquired at `0x12f048e..0x12f0517`).
   - Calls `handler->vtable[1]` (`+0x08`) with `(packetId, subClientId, readResult&, bool& outIsRateLimitViolation @ [rbp+0x4bf])`. Return value stored as `severity` (`[rbp+0x4a4]`).
   - If `severity == 0` (`Unknown`/no violation): proceeds normally to `NetEventCallback` (`[rbp+0x340]`).
   - If `severity != 0` and deserialization failed (`[rbp+0x260] == 0`): jumps to `0x12f1bb1`, collects error context strings, and calls **`NetEventCallback::onPacketViolationWarning`** (`[rdx]+0x68` -> **`0x1208350`**), which sends `PacketViolationWarningPacket (156)` back to the client (`0x12d4e40`).
6. **Packet limit violation logging (`0x12f1d0c..0x12f1f92`)**:
   - If `outIsRateLimitViolation ([rbp+0x4bf]) == 1` and `[rbp+0x260] == 1`: formats `"Packet Limit Violation on packet id {:d} for connection {}"` (`0xbb938a7`) at error level `8` (`0x12f1f30..0x12f1f48`).
7. **Server violation callback (`0x12f1f92..0x12f2003`)**:
   - Calls **`ServerNetworkHandler::onPacketViolation`** (`0x0b89fb00` -> **`0x12080c0`**).
   - Inside `0x12080c0`: if `severity (r9d) == 3` (`TerminatingConnection`), immediately calls `ServerNetworkHandler::disconnectClient` (`[r14]+0x40`) with `DisconnectFailReason = 0x38 (56)` and `DisconnectPacketReason = 4` (`0x120815f..0x120816b`). Also forwards violation metadata to virtual `[rax+0x368]` (`0x1208290..0x12082d3`).
   - Back in `_sortAndPacketizeEvents` (`0x12f1ff1`): if `severity == 3`, sets `esi = 3, edi = 0` (**terminates connection**); otherwise sets `esi = 0, dil = 1` (**drops packet and continues**).

### 2.3 Root Cause of Truncated `[ERROR] Failed to load packet limit config: s` (`#20` Live Trial)

The `#20` live BDS trial observed `[ERROR] Failed to load packet limit config: s` on all four out-of-range `reloadpacketlimitconfig` tests (`drainRatePerSec: -1`, `10001`; `maxBucketSize: 0`, `10001`). Static disassembly reveals a **`printf`-vs-`fmt::vformat` format-string mismatch**:

1. `0x0000e6d0` wraps **`fmt::vformat`** (v11): its fast path at `0x0000e8f9..0x0000e908` checks `size == 2 && *(uint16_t*)str == 0x7d7b` (`"{}"`). It does **not** interpret `%s`, `%u`, or `%f`.
2. **`reloadpacketlimitconfig::execute`** (`0x824799..0x8247c1`) passes **`"Failed to load packet limit config: %s"`** (`0xbbd1b03`, length `0x26`) and `errorStr.c_str()` to `fmt::vformat` (`0x0000e6d0`). Because there is no `{}` placeholder, `fmt::vformat` ignores the error argument and outputs the literal string `"Failed to load packet limit config: %s"`.
3. It then passes that string to **`CommandOutput::addMessage`** (`0x0a9e7a0`) at `0x824808` with an **empty** parameter vector (`[rbp+0x60]`). The downstream command/output `%` substitution strips `%` from `%s`, emitting literal `s` (exact console output stripping site not traced; see Section 6).
4. By contrast, the **startup loader** (`0x7e18d5..0x7e1932`) correctly uses **`"Failed to load packet limit config: {}"`** (`0xbb9539e`, length `0x26`) with `BedrockLog` (`0x96d6f0`).
5. The exact same `printf`-vs-`fmt::vformat` bug exists in **three additional** packet-limit error builders:
   - `0x1340d40` (`0xbc1316a`): `"Invalid 'drainRatePerSec' value for BucketPacketLimitAlgorithm. Must be in the range [%f, %f], instead got %f"` -> `0x0000e6d0`
   - `0x1341060` (`0xbba36a5`): `"Invalid 'maxBucketSize' value for BucketPacketLimitAlgorithm. Must be in the range [%u, %u], instead got %u"` -> `0x0000e6d0`
   - `0x0d4c29b` (`0xbbd1bf3`): `"Unknown algorithm name: %s"` -> `0x0000e6d0`

---

## 3. `IPacketLimitAlgorithm` Subclasses, Config Gate, and Bucket Math

### 3.1 `enable-packet-rate-limiter` Gate

- `server.properties` key: **`"enable-packet-rate-limiter"`** (`0xbbd9702`), parsed into `[PropertiesSettings+0xf4]` at **`0x817e66..0x817e86`** (`88 86 f4 00 00 00`).
- Constructor default (`0x7ec111`): **`false` (`0`)** (`66 c7 87 f4 00 00 00 00`, zeroing `+0xf4..+0xf5`).
- Shipped `1.26.71.1` `server.properties`: key is **absent** (defaults to `false`).
- In `ServerInstance::createNetworkToggles` (`0x873135..0x8731ea`): reads `[PropertiesSettings+0xf4]`; when `true`, logs **`"Packet rate limiting enabled"`** (`0xbc43926`) and copies the bool to the network toggle struct (`[rbp+0xe4]`).

### 3.2 Only One Algorithm Implementation: `BucketPacketLimitAlgorithm`

Algorithm JSON dispatcher **`0x0d4c0c0`** validates that `"algorithm"` is an object with `"name"` (`0xbc273d9`) and `"params"` (`0xbbc6021`), then performs a single 26-byte SIMD compare (`0x0d4c212..0x0d4c24e`) against:

- `0x0b88ce70` (bytes `0..15`): `b"BucketPacketLimi"`
- `0x0b88ce60` (bytes `10..25`): `b"etLimitAlgorithm"`
- Combined (`0x1a` bytes): **`"BucketPacketLimitAlgorithm"`**

**No other `IPacketLimitAlgorithm` implementation exists in `1.26.71.1`.** Any other name returns `"Unknown algorithm name: %s"` (`0x0d4c29b`).

### 3.3 `BucketPacketLimitAlgorithm` VTable and Exact Refill/Overflow Math

- **Vtable**: **`0x0b88ede0`** (object size **`0x60`** bytes, factory **`0x13402d0`**):
  - `slot[0]`: `0x00d71360` — deleting destructor
  - `slot[1]`: `0x01340490` — `clone()` (constructs fresh instance with same `drainRatePerSec` & `maxBucketSize`, `mBucket = 0.0f`, `mLastTime = now()`)
  - `slot[2]`: **`0x01340550`** — `checkPacket()` (returns `bool`: `1` = limit exceeded, `0` = allowed)
- **Fields**:
  - `+0x40`: `std::function<int64_t()>` clock (nanoseconds via `QueryPerformanceCounter`, `0x00f76380`)
  - `+0x48`: `float mBucket` (initialized to **`0.0f`**)
  - `+0x50`: `int64_t mLastTime` (nanoseconds)
  - `+0x58`: `float mDrainRatePerSec` (validated **`[0.0f, 10000.0f]`** at `0x13406cb..0x13406db`)
  - `+0x5c`: `uint32_t mMaxBucketSize` (validated **`[1, 10000]`** at `0x1340727..0x1340735`)
- **Constants**: `0x0b7f2370` = `1000000000.0f` (`0x4e6e6b28`), `0x0b6c1090` = `1.0f` (`0x3f800000`).
- **Byte signature** @ `0x134058e`: `48 2b 4e 50 f3 48 0f 2a c1 f3 0f 5e 05 d1 1d 4b 0a f3 0f 59 46 58 f3 0f`.

Equivalent C++ reconstructed from `0x1340550..0x13405fa`:

```cpp
bool BucketPacketLimitAlgorithm::checkPacket() {
    int64_t now = mClock(); // steady_clock::now() in nanoseconds
    float dtSec = static_cast<float>(now - mLastTime) / 1000000000.0f;
    float drained = std::min(mBucket, dtSec * mDrainRatePerSec);
    mBucket = (mBucket - drained) + 1.0f;
    mLastTime = now; // updated even when rejected
    float maxCap = static_cast<float>(mMaxBucketSize);
    if (mBucket > maxCap) { // ucomiss; jbe -> exact equality is ALLOWED
        mBucket = maxCap;   // clamped; never grows unbounded
        return true;        // 1 = LIMIT EXCEEDED
    }
    return false;           // 0 = ALLOWED
}
```

Key behavioral details:
- It is a **leaky bucket (fill-up + drain)** starting at **`0.0f`**: an instant burst of `maxBucketSize` packets is allowed (`mBucket == maxBucketSize` passes because of `jbe`); packet `maxBucketSize + 1` returns `1` and clamps `mBucket` to `maxBucketSize`.
- **`mLastTime` is updated on rejected packets too**, though continuous overflow still drains proportionally to actual elapsed time.
- With `drainRatePerSec == 0.0f`, `drained` is always `0.0f`, so after `maxBucketSize` packets the bucket remains permanently full for the connection lifetime (until reload).
- Elapsed nanoseconds `now - mLastTime` are converted to **single-precision `float`** (`cvtsi2ss`) before dividing by `1e9f`.
- Shipped `packetlimitconfig.json` defaults (`[193,4]`, `[9,97]`, `[93]`, `[154]`, `[356]`) and loader/parser RVAs (`0xd49e50`, `0xd49f80`, `0x1719dc0`) are documented in `native-notes/bds-1-26-71-chunks-and-limits.md` Section 7.

---

## 4. Hardcoded Per-Packet Limits Outside `packetlimitconfig.json`

| Packet / Stage | RVA / Locator | Verified hardcoded limit |
| --- | --- | --- |
| **`CommandRequestPacket (77)`** | `0x03bd0ba0` (`slot[3]`) | **`getMaxSize() = 550` B (`0x226`)** — the only packet in all 244 not using `10 MiB`. |
| **`LoginPacket (1)`** | `0x0b8f69e0` (`slot[10]`, `slot[11]`), `0x133d2d0` | `disallowBatching() = true`; ClientData JSON validation (`AnimatedImageData`, `ImageHeight`, `ImageWidth`, `Image`, `Type`, `AnimationExpression`, `PieceType`); rejects reserved name prefixes `"~local_player"` and `"server_"`. |
| **`SubClientLoginPacket (94)`** | `0x0b904ab0` (`slot[10]`) | `disallowBatching() = true`. |
| **`BookEditPacket (97)` / Book validation** | `0x48d95d0..0x48d968c` | Max pages = **`50` (`0x32`)** (`0xbe21cda`); max title length = **`16` (`0x10`)** (`0xbe21e44`); max page text length = **`256` (`0x100`)** (`0xbe21e87`). |
| **`ModalFormResponsePacket (101)`** | `0x12093e0` (`0xbbe9c58`) | Logs warning when neither JSON response (`[rsi+0x48]==1`) nor cancel reason (`[rsi+0x51]==1`) is present (`"ModalFormResponsePacket with form ID {:d} responded without JSON or cancellation reason"`). |
| **`MovePlayerPacket (19)`** | `0x4272a30` | `\|mPos.{x,y,z}\| < 33,554,432.0f (2^25)`, non-NaN; `mRot.{x,y}` finite. |
| **`PlayerAuthInputPacket (144)`** | `0x42bd080` | `\|mPos.{x,y,z}\| < 2^25`; `\|mYHeadRot\| <= 2^25`; **`\|mPosDelta.{x,y,z}\| <= 500.0f`**; all float vectors finite; `InputData` flag consistency (`0x22`, `0x23`, `0x24`, `0x2d`). |
| **`SubChunkRequestPacket (175)`** | `0x1232055..0x123208f` | `(uint16_t)(subChunkY + 2047) <= 4094` (`subChunkY in [-2047, 2047]`) and `minHeight <= (subChunkY << 4) < maxHeight` (`[dimension+0xc8..0xca]`). |
| **`ClientCacheBlobStatusPacket (135)`** | `0x619def0` | `missing <= 4095`, `found <= 4095`, `missing + found < 4096`. |
| **`ResourcePackStackPacket (7)`** | `0x27306e0` | `stack.size() <= 65,535 (0xffff)`. |
| **`ResourcePackClientResponsePacket (8)`** | `0x2725270` | If `SendPacks (1)`, `downloadingPacks.size() < 65,536 (0x10000)`. |
| **`ItemStackResponsePacket (148)`** | `0x32ae700` | `status <= 67 (0x43)` and `clientRequestId` bit mask check. |
| **`PlayerLocationPacket (326)`** | `0x42e73d0` | Finite `x, y, z` when Coordinates mode (`[rcx+0x48] == 0`). |
| **Outbound packet fragmentation** | `0x169c63e..0x169c6a4` | Max fragments = **`255`** (`total <= maxFrag * 255`, `(rcx << 8) - rcx`); logs `"Packet too large! Sending in {} fragments"` (`0xbbbba51`). |

---

## 5. Repeatable Locators

| Artifact | Locator |
| --- | --- |
| `MinecraftPackets::createPacket` | `0x12e8120` (jump table `0x0b8a5a00`, `cmp edx, 0x170`) |
| `Packet::getMaxSize()` default (`10 MiB`) | Leaf `b8 00 00 a0 00 c3` (`0x00c3a7a0`) |
| `CommandRequestPacket::getMaxSize()` (`550`) | Leaf `b8 26 02 00 00 c3` (`0x03bd0ba0`) |
| `Packet::slot[4]` size gate | String `"Server-bound packet too large! Type={} Size={}"` (`0xbb92f70`) -> `0x1307830` |
| `enable-packet-rate-limiter` | String `"enable-packet-rate-limiter"` (`0xbbd9702`) -> `0x817e66`; `"Packet rate limiting enabled"` (`0xbc43926`) -> `0x87317a` |
| `BucketPacketLimitAlgorithm` | SIMD constants `0x0b88ce70`/`0x0b88ce60` in `0x0d4c0c0`; vtable `0x0b88ede0`; validator `0x1340610` |
| `NetworkSystem::_sortAndPacketizeEvents` | String `"Packet Limit Violation on packet id {:d} for connection {}"` (`0xbb938a7`) -> `0x12f1ed5` |
| `ServerNetworkHandler::onPacketViolation` | `0x12080c0` (`0x0b89fb00`); warning sender `0x1208350` (`0x0b89fb08`) |
| Book limits (`50` / `16` / `256`) | Strings `0xbe21cda`, `0xbe21e44`, `0xbe21e87` -> `0x48d95d0` |
| `reloadpacketlimitconfig` `%s` bug | String `"Failed to load packet limit config: %s"` (`0xbbd1b03`) -> `0x824799` -> `fmt::vformat` `0x0000e6d0` |

---

## 6. Unlocated / Unverified

- **Concrete `PacketViolationHandler` (`[conn+0x1a0]`) implementation**: **not located in this static pass**. Violation score weights/penalties, decay interval/rate, escalation thresholds (`Warning` -> `FinalWarning` -> `TerminatingConnection`), and the exact runtime action when `BucketPacketLimitAlgorithm::checkPacket()` returns `1` (drop vs warning vs disconnect) could not be read without locating the concrete class assigned to `[conn+0x1a0]`.
- **Exact enum integer values for `PacketViolationType::PacketMalformed` and `PacketViolationSeverity::{Warning, FinalWarning}`**: only `Unknown == 0` (`0x12f19f4`) and `TerminatingConnection == 3` (`0x12080f6`, `0x12f1ff1`) were directly verified at dispatch checks; the FNV-hashed reflection registration in `0x429d020..0x429e400` did not expose inline `1`/`2` literals in the scanned slice.
- **Exact `%` stripping site for `CommandOutput::addMessage` (`0x0a9e7a0`)**: the `fmt::vformat` mismatch producing literal `"Failed to load packet limit config: %s"` is verified (`0x824799..0x8247c1`); the downstream console formatter stripping `%` so `%s` renders as `s` was not traced.
- **`Packet+0x28` (`mCompressible`) overrides**: only the ctor default (`0`) was verified; per-packet overrides across the 244 subclasses were not enumerated.
- **Additional handler-level limits**: `TextPacket (9)`, `ItemStackRequestPacket (147)`, `PlayerSkinPacket (93)`, and `PurchaseReceiptPacket (92)` were not fully disassembled beyond vtable/mode/`isValid()` metadata (note: `cmp ecx, 0x3fffe` @ `0x122e624` inside `PlayerSkinPacket::handle` was confirmed to be an EnTT sparse-set check, not a skin size limit).
- **Runtime verification**: `enable-packet-rate-limiter=true`, `BucketPacketLimitAlgorithm` overflow behavior, and `CommandRequestPacket` > `550` B rejection were not executed live (static pass only).
