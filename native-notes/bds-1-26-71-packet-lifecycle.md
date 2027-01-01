# Windows BDS `1.26.71.1` Packet Direction, Pre-Login Gating, and Session Lifecycle (Static Analysis)

- **Target BDS binary**: Official Windows BDS `1.26.71.1` (`bedrock_server.exe`)
  - Size: `244,324,208` bytes | SHA-256: `B291C6AD67F821E3FEDEF46A0B6F11A18C9168DE7B4F321C7DB8D69AD3680CD0`
  - `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C5807` | `SizeOfImage`: `0x0EB88000`
- **Cross-check Client binary** (read-only): Windows GDK Client `1.26.71.1` (`Minecraft.Windows.exe`)
  - Size: `342,161,224` bytes | SHA-256: `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`
  - `ImageBase`: `0x140000000` | `TimeDateStamp`: `0x6B1C57C1` | `SizeOfImage`: `0x149EE000`
- **Method**: Static read-only PE64 / Capstone disassembly (`bedrock_server.exe` and `Minecraft.Windows.exe` were never executed or modified). All addresses below are **RVAs** (add `0x140000000` for PE VA).
- **Paired wiki page**: `docs/server/packet-lifecycle-and-limits.mdx` (cross-links: `docs/server/protocol-basics.mdx`, `docs/server/resource-pack-delivery.mdx`, `docs/server/performance.mdx`)
- **Verification note**: All items below are static code findings (`{code}`). Items not disassembled or not verified against live traffic are listed explicitly in **Section 5 (Unlocated / unverified)**.

---

## 1. Packet Universe & Direction Classification (BDS vs Client)

Both binaries are compiled without MSVC RTTI for Minecraft classes (`538` COLs in BDS, `528` COLs in Client — CRT/WinRT/OpenSSL only). Packet enumeration and direction classification were therefore extracted directly from:

1. **Packet vtables** (both binaries share the identical 244-packet set, `min ID = 1`, `max ID = 367`, `0` diff):
   - `slot[1]` (`+0x08`): `getId()` (`mov eax, <id>; ret`)
   - `slot[2]` (`+0x10`): `getName()` (`lea rcx, "<Name>Packet"`)
   - `slot[3]` (`+0x18`): `getMaxSize()` (returns `0xa00000` for verified packets)
   - `slot[10]` (`+0x50`): `disallowBatching()` — returns `1` (`0xbb1b0`) **only** for **`LoginPacket (1)`** and **`SubClientLoginPacket (94)`**; all other `242` packets return `0` (`0x5ab80`).
2. **`MinecraftPackets::createPacket(MinecraftPacketIds)`** (BDS RVA `0x12e8120..0x12e8d87`, jump table RVA `0xb8a5a00`, `0x171` = `369` entries for IDs `0..368`, null case `0x12e8142`):
   - Maps **`243`** non-null packet IDs to factory stubs (`0x12f5000..0x1310000`).
   - **`243 / 243`** factories initialize `[pkt + 0x30]` with a static `PacketHandlerDispatcherInstance<T>` singleton in `.data` (`0xdf56a70..0xdf571f8`, `242` singletons).
   - **`1` packet vtable is absent from BDS `createPacket`**: **`324 (0x144) PlayerVideoCapturePacket`** (BDS vtable `0xb9424b0`; present as a vtable in both BDS and Client, omitted from BDS `createPacket`).
3. **`NetEventCallback` vtable alignment** (`243 / 243` unique offsets, `0` duplicate offsets, **`186 / 186`** independent BDS-vs-Client factory offset matches with `0` disagreements):
   - BDS `ServerNetworkHandler` `NetEventCallback` base: RVA **`0xb89faa0`** (vtable span `0xb89fa70..0xb8a03f0`, `305` slots).
   - Client `ClientNetworkHandler` `NetEventCallback` base: RVA **`0x104840f0`** (vtable span `0x104840f0..0x10484950`, `269` slots).
   - Verified anchor check: `RequestNetworkSettingsPacket (193)` -> off `0x208` -> BDS slot `0xb89fca8` = `0x121d400`; `ClientCacheMissResponsePacket (136)` -> off `0x5f0` -> CLI slot `0x104846e0` = `0x3f1e6d0`; `SubChunkPacket (174)` -> off `0x608` -> CLI slot `0x104846f8` = `0x7a14030`.

### Shared No-Op Stubs Excluded from "Handled"

Inspecting repeated slot targets avoids misclassifying base-class stubs as real handlers:

| Binary | Stub RVA | Body | Count | Affected packets |
| --- | --- | --- | ---: | --- |
| BDS | `0x00001290` | `ret` | 195 slots | Standard unhandled `NetEventCallback::handle` |
| BDS | `0x01238910` | `std::shared_ptr` release (`lock dec [rsi+8]; ...; ret`) | 5 | `21 UpdateBlock`, `29 UpdateAttributes`, `58 LevelChunk`, `110 UpdateBlockSynced`, `136 ClientCacheMissResponse` (true **S2C**) |
| Client | `0x00001290` | `ret` | 65 slots | Standard unhandled `NetEventCallback::handle` |
| Client | `0x00e67aa0` | `std::shared_ptr` release (`lock dec [rsi+8]; ...; ret`) | 4 | `1 Login`, `94 SubClientLogin`, `360 ServerboundRegisterAudioContent`, `362 ServerboundRequestOnlineMusicPlayback` (true **C2S**) |
| Client | `0x00080fa0` | `xor eax, eax; ret` | 1 (in table) | `8 ResourcePackClientResponse` (`getResourcePackResponseHandler` returns `nullptr`) |

Special delegation — **`ResourcePackClientResponsePacket (8)`**:
- Dispatcher `slot[1]` (`0x131d990`) calls `NetEventCallback::+0x80` (`getResourcePackResponseHandler()`). If non-null, it swaps `this` (`rdi`) to the returned handler and invokes **`vtable[+0x7f0]`**.
- On BDS, `0xb89fb20` (`+0x80`) = `0x1238900` (`mov rax, [rcx + 0x4c0]; ret`), returning `mResourcePackHandler`. On Client, `0x10484170` (`+0x80`) = `0x80fa0` (returns `nullptr`) and Client `+0x7f0` (`0x104848e0`) = `0x1290` (no-op). Classified as **C2S**.

After removing these no-op stubs, **0** repeated real handler targets remain on either BDS or Client.

### Exact Direction Counts (`createPacket` `0..368`)

| Direction | Meaning | Count |
| --- | --- | ---: |
| **C2S** | BDS handles (`ServerNetworkHandler`), Client does not | **52** |
| **S2C** | Client handles (`ClientNetworkHandler`), BDS does not | **151** |
| **Bidirectional** | Both BDS and Client have distinct real handlers | **31** |
| **Unhandled / Internal** | Neither SNH nor CNH handles (`0x1290` on both) | **9** |
| **Total in `createPacket`** | Non-null entries in BDS `0xb8a5a00` (`0..368`) | **243** |
| *Vtable-only (excluded above)* | `324 PlayerVideoCapturePacket` (not in BDS `createPacket`) | *+1* |

### Complete C2S List (52)

| ID | Hex | Packet Name | BDS handler RVA | Notes |
| ---: | --- | --- | --- | --- |
| 1 | `0x001` | `LoginPacket` | `0x120eed0` | `disallowBatching=1`; CLI stub `0xe67aa0` |
| 4 | `0x004` | `ClientToServerHandshakePacket` | `0x121d900` | Encryption completion |
| 8 | `0x008` | `ResourcePackClientResponsePacket` | `0x1238900` | Delegates `+0x80` -> `[this+0x4c0]` vtable `+0x7f0` |
| 33 | `0x021` | `InteractPacket` | `0x1229e70` | |
| 34 | `0x022` | `BlockPickRequestPacket` | `0x1207c10` | |
| 35 | `0x023` | `ActorPickRequestPacket` | `0x1207c70` | |
| 66 | `0x042` | `SpawnExperienceOrbPacket` | `0x1203050` | |
| 68 | `0x044` | `MapInfoRequestPacket` | `0x12035f0` | |
| 69 | `0x045` | `RequestChunkRadiusPacket` | `0x1203140` | |
| 77 | `0x04d` | `CommandRequestPacket` | `0x12012d0` | |
| 78 | `0x04e` | `CommandBlockUpdatePacket` | `0x1201470` | |
| 84 | `0x054` | `ResourcePackChunkRequestPacket` | `0x1204630` | |
| 90 | `0x05a` | `StructureBlockUpdatePacket` | `0x1206990` | |
| 94 | `0x05e` | `SubClientLoginPacket` | `0x1218620` | `disallowBatching=1`; CLI stub `0xe67aa0` |
| 97 | `0x061` | `BookEditPacket` | `0x122f730` | |
| 98 | `0x062` | `NpcRequestPacket` | `0x1231590` | |
| 101 | `0x065` | `ModalFormResponsePacket` | `0x12093e0` | |
| 113 | `0x071` | `SetLocalPlayerAsInitializedPacket` | `0x120a4f0` | Spawn completion gate |
| 125 | `0x07d` | `LecternUpdatePacket` | `0x122f3f0` | |
| 129 | `0x081` | `ClientCacheStatusPacket` | `0x121c590` | |
| 131 | `0x083` | `MapCreateLockedCopyPacket` | `0x1203180` | |
| 132 | `0x084` | `StructureTemplateDataRequestPacket` | `0x120a9d0` | |
| 135 | `0x087` | `ClientCacheBlobStatusPacket` | `0x121c980` | |
| 140 | `0x08c` | `SettingsCommandPacket` | `0x120b360` | |
| 141 | `0x08d` | `AnvilDamagePacket` | `0x1231960` | |
| 144 | `0x090` | `PlayerAuthInputPacket` | `0x122ce70` | |
| 147 | `0x093` | `ItemStackRequestPacket` | `0x122b850` | |
| 154 | `0x09a` | `PositionTrackingDBClientRequestPacket` | `0x122f690` | |
| 175 | `0x0af` | `SubChunkRequestPacket` | `0x1231b70` | |
| 178 | `0x0b2` | `CodeBuilderSourcePacket` | `0x1233130` | |
| 184 | `0x0b8` | `RequestAbilityPacket` | `0x1233620` | |
| 185 | `0x0b9` | `RequestPermissionsPacket` | `0x1233b00` | |
| 193 | `0x0c1` | `RequestNetworkSettingsPacket` | `0x121d400` | Phase 1 entry |
| 194 | `0x0c2` | `GameTestRequestPacket` | `0x1209240` | |
| 306 | `0x132` | `PlayerToggleCrafterSlotRequestPacket` | `0x122f230` | |
| 312 | `0x138` | `ServerboundLoadingScreenPacket` | `0x1202600` | |
| 315 | `0x13b` | `ServerboundDiagnosticsPacket` | `0x12026a0` | |
| 321 | `0x141` | `ClientCameraAimAssistPacket` | `0x1205e50` | |
| 322 | `0x142` | `ClientMovementPredictionSyncPacket` | `0x121d1a0` | |
| 323 | `0x143` | `UpdateClientOptionsPacket` | `0x1202eb0` | |
| 329 | `0x149` | `ServerboundPackSettingChangePacket` | `0x1202f50` | |
| 332 | `0x14c` | `ServerboundDataStorePacket` | `0x12023f0` | |
| 340 | `0x154` | `ResourcePacksReadyForValidationPacket` | `0x1205b10` | |
| 342 | `0x156` | `PartyChangedPacket` | `0x121c670` | |
| 343 | `0x157` | `ServerboundDataDrivenScreenClosedPacket` | `0x1202440` | |
| 350 | `0x15e` | `PartyDestinationCookieResponsePacket` | `0x1204020` | |
| 354 | `0x162` | `ServerboundStonecutterSetRecipePacket` | `0x12345e0` | |
| 356 | `0x164` | `ServerboundMatchmakingCancelPacket` | `0x1202d20` | |
| 358 | `0x166` | `ServerboundCursorItemDragPacket` | `0x122a780` | |
| 360 | `0x168` | `ServerboundRegisterAudioContentPacket` | `0x122dfd0` | CLI stub `0xe67aa0` |
| 362 | `0x16a` | `ServerboundRequestOnlineMusicPlaybackPacket` | `0x122e3f0` | CLI stub `0xe67aa0` |
| 364 | `0x16c` | `PlayerToggleArmorVisibilityRequestPacket` | `0x122f160` | |

### Complete Bidirectional List (31)

| ID | Hex | Packet Name | BDS handler RVA | CLI handler RVA |
| ---: | --- | --- | --- | --- |
| 5 | `0x005` | `DisconnectPacket` | `0x121c0e0` | `0x3f07d40` |
| 9 | `0x009` | `TextPacket` | `0x11fda40` | `0x79f6d20` |
| 27 | `0x01b` | `ActorEventPacket` | `0x122a5c0` | `0x79fa0d0` |
| 30 | `0x01e` | `InventoryTransactionPacket` | `0x122ba80` | `0x3f1c1a0` |
| 31 | `0x01f` | `MobEquipmentPacket` | `0x1229a90` | `0x3f181d0` |
| 36 | `0x024` | `PlayerActionPacket` | `0x122a7e0` | `0x7a1f190` |
| 44 | `0x02c` | `AnimatePacket` | `0x122a460` | `0x3f18da0` |
| 45 | `0x02d` | `RespawnPacket` | `0x120c0d0` | `0x79fa8c0` |
| 47 | `0x02f` | `ContainerClosePacket` | `0x122b980` | `0x3f197f0` |
| 48 | `0x030` | `PlayerHotbarPacket` | `0x122bda0` | `0x3f1c370` |
| 56 | `0x038` | `BlockActorDataPacket` | `0x122be10` | `0x3f17b10` |
| 60 | `0x03c` | `SetDifficultyPacket` | `0x1207d70` | `0x3f10f90` |
| 62 | `0x03e` | `SetPlayerGameTypePacket` | `0x122d490` | `0x79ff410` |
| 64 | `0x040` | `SimpleEventPacket` | `0x122dde0` | `0x79fa830` |
| 74 | `0x04a` | `BossEventPacket` | `0x1205b30` | `0x7a0f020` |
| 75 | `0x04b` | `ShowCreditsPacket` | `0x1204430` | `0x7a0f640` |
| 93 | `0x05d` | `PlayerSkinPacket` | `0x122e520` | `0x3f20720` |
| 105 | `0x069` | `SetDefaultGameTypePacket` | `0x122d570` | `0x3f1c550` |
| 109 | `0x06d` | `LabTablePacket` | `0x12317e0` | `0x7a18bd0` |
| 115 | `0x073` | `NetworkStackLatencyPacket` | `0x120a4c0` | `0x3f20f00` |
| 123 | `0x07b` | `LevelSoundEventPacket` | `0x122d9b0` | `0x79faa00` |
| 138 | `0x08a` | `EmotePacket` | `0x120b9a0` | `0x79fc3f0` |
| 139 | `0x08b` | `MultiplayerSettingsPacket` | `0x1200b20` | `0x7a1c270` |
| 151 | `0x097` | `UpdatePlayerGameTypePacket` | `0x122d550` | `0x79ff530` |
| 152 | `0x098` | `EmoteListPacket` | `0x120b5b0` | `0x79fbd50` |
| 177 | `0x0b1` | `ScriptMessagePacket` | `0x1203a40` | `0x7a15800` |
| 190 | `0x0be` | `EditorNetworkPacket` | `0x1208540` | `0x7a1ecb0` |
| 307 | `0x133` | `SetPlayerInventoryOptionsPacket` | `0x1209340` | `0x79fde10` |
| 351 | `0x15f` | `SetPlayerFurnaceOptionsPacket` | `0x1209380` | `0x79fde50` |
| 361 | `0x169` | `ChatPacket` | `0x11ffb10` | `0x79f8630` |
| 367 | `0x16f` | `VirtualContainerClosePacket` | `0x122ba30` | `0x7a11610` |

### Complete Unhandled / Internal List (9)

Both BDS `ServerNetworkHandler` and Client `ClientNetworkHandler` point to `0x1290` (`ret`):

- `89 (0x059) AddBehaviorTreePacket`
- `92 (0x05c) PurchaseReceiptPacket`
- `102 (0x066) ServerSettingsRequestPacket`
- `155 (0x09b) DebugInfoPacket`
- `156 (0x09c) PacketViolationWarningPacket`
- `164 (0x0a4) ClientboundDebugRendererPacket`
- `171 (0x0ab) CreatePhotoPacket`
- `182 (0x0b6) ChangeMobPropertyPacket`
- `195 (0x0c3) GameTestResultsPacket`

*(Note: some of these may still be serialized/logged or handled outside `ServerNetworkHandler`/`ClientNetworkHandler`, e.g. `PacketViolationWarningPacket` emitted internally or handled at transport layer.)*

### S2C List Summary (151)

All 151 packets below have `0x1290` (or `0x1238910` `shared_ptr` no-op for IDs `21, 29, 58, 110, 136`) in BDS `ServerNetworkHandler` and a unique real handler in Client `ClientNetworkHandler`:

- **Session / Auth / Pack Delivery (7)**: `2 PlayStatus`, `3 ServerToClientHandshake`, `6 ResourcePacksInfo`, `7 ResourcePackStack`, `82 ResourcePackDataInfo`, `83 ResourcePackChunkData`, `143 NetworkSettings`
- **World Init / Registries / Rules (22)**: `11 StartGame`, `52 CraftingData`, `59 SetCommandsEnabled`, `63 PlayerList`, `72 GameRulesChanged`, `76 AvailableCommands`, `114 UpdateSoftEnum`, `119 AvailableActorIdentifiers`, `122 BiomeDefinitionList`, `137 EducationSettings`, `145 CreativeContent`, `150 CodeBuilder`, `160 PlayerFog`, `162 ItemRegistry`, `168 SimulationType`, `180 DimensionData`, `191 FeatureRegistry`, `199 UnlockedRecipes`, `302 TrimData`, `313 JigsawStructureData`, `337 VoxelShapes`, `344 SyncWorldClocks`
- **World / Chunks / Environment (16)**: `10 SetTime`, `21 UpdateBlock`, `25 LevelEvent`, `26 BlockEvent`, `43 SetSpawnPosition`, `58 LevelChunk`, `61 ChangeDimension`, `70 ChunkRadiusUpdated`, `110 UpdateBlockSynced`, `121 NetworkChunkPublisherUpdate`, `124 LevelEventGeneric`, `136 ClientCacheMissResponse`, `172 UpdateSubChunkBlocks`, `174 SubChunk`, `179 TickingAreasLoadStatus`, `314 CurrentStructureFeature`
- **Entities / Movement / Combat / Effects (29)**: `12 AddPlayer`, `13 AddActor`, `14 RemoveActor`, `15 AddItemActor`, `16 ServerPlayerPostMovePosition`, `17 TakeItemActor`, `18 MoveActorAbsolute`, `19 MovePlayer`, `22 AddPainting`, `28 MobEffect`, `29 UpdateAttributes`, `32 MobArmorEquipment`, `38 HurtArmor`, `39 SetActorData`, `40 SetActorMotion`, `41 SetActorLink`, `42 SetHealth`, `96 SetLastHurtBy`, `111 MoveActorDelta`, `118 SpawnParticleEffect`, `149 PlayerArmorDamage`, `157 MotionPredictionHints`, `158 AnimateEntity`, `161 CorrectPlayerMovePrediction`, `165 SyncActorProperty`, `318 MovementEffect`, `325 PlayerUpdateEntityOverrides`, `326 PlayerLocation`, `357 SetPassengerOfBlock`
- **Inventory / Containers / Crafting (14)**: `46 ContainerOpen`, `49 InventoryContent`, `50 InventorySlot`, `51 ContainerSetData`, `54 GuiDataPickItem`, `80 UpdateTrade`, `81 UpdateEquip`, `142 CompletedUsingItem`, `146 PlayerEnchantOptions`, `148 ItemStackResponse`, `176 PlayerStartItemCooldown`, `317 ContainerRegistryCleanup`, `355 ClientboundStonecutterSetRecipe`, `366 VirtualContainerOpen`
- **Camera / Input / UI / Forms / HUD / Scoreboard (47)**: `67 ClientboundMapItemData`, `73 Camera`, `79 CommandOutput`, `88 SetTitle`, `91 ShowStoreOffer`, `99 PhotoTransfer`, `100 ModalFormRequest`, `103 ServerSettingsResponse`, `104 ShowProfile`, `106 RemoveObjective`, `107 SetDisplayObjective`, `108 SetScore`, `112 SetScoreboardIdentity`, `130 OnScreenTextureAnimation`, `133 StructureTemplateDataResponse`, `153 PositionTrackingDBServerBroadcast`, `159 CameraShake`, `169 NpcDialogue`, `170 EduUriResource`, `181 AgentActionEvent`, `183 LessonProgress`, `186 ToastRequest`, `187 UpdateAbilities`, `188 UpdateAdventureSettings`, `189 DeathInfo`, `196 UpdateClientInputLocks`, `198 CameraPresets`, `300 CameraInstruction`, `303 OpenSign`, `304 AgentAnimation`, `308 SetHud`, `309 AwardAchievement`, `310 ClientboundCloseForm`, `316 CameraAimAssist`, `320 CameraAimAssistPresets`, `327 ClientboundControlSchemeSet`, `328 PrimitiveShapes`, `330 ClientboundDataStore`, `331 GraphicsOverrideParameter`, `333 ClientboundDataDrivenUIShowScreen`, `334 ClientboundDataDrivenUICloseScreen`, `335 ClientboundDataDrivenUIReload`, `336 ClientboundTextureShift`, `338 CameraSpline`, `339 CameraAimAssistActorPriority`, `341 LocatorBar`, `345 ClientboundAttributeLayerSync`
- **Audio / Transfer / Platform / Matchmaking / Telemetry (16)**: `65 LegacyTelemetryEvent`, `85 Transfer`, `86 PlaySound`, `87 StopSound`, `95 AutomationClientConnect`, `192 ServerStats`, `305 RefreshEntitlements`, `346 ServerStoreInfo`, `347 ServerPresenceInfo`, `348 ClientboundUpdateSoundData`, `349 SendPartyDestinationCookie`, `352 RecordStarted`, `353 ClientboundMatchmakingState`, `359 ClientboundPlayAudioContent`, `363 ClientboundOnlineMusicPlaybackResponse`, `365 ClientboundMusicPlaybackFailure`

*(Check sum: `7 + 22 + 16 + 29 + 14 + 47 + 16 = 151`.)*

---

## 2. Pre-Login & Connection-State Gating (`0x120e5f0`)

BDS `1.26.71.1` enforces per-packet state gating in **`ServerNetworkHandler::allowIncomingPacketId`** at RVA **`0x120e5f0..0x120e9ba`** (stored at secondary vtable `0xb89fae8`, offset `+0x78` of `0xb89fa70`).

### Return Values & Violation Action

- Returns **`0`**: packet allowed -> proceed to dispatch.
- Returns **`1`**: cancelled by an `IncomingPacketEvent` listener (`call 0x1811070` at `0x120e77e`, `0x120e820`) -> packet rejected/dropped without disconnect.
- Returns **`2`**: hard rejection -> calls **`ServerNetworkHandler::disconnectClientWithMessage`** (`0x11fcf40`) and terminates the connection:
  - `packetId >= 0x170 (368)` (`0x120e61d..0x120e67c`): reason code **`0x30 (48)`**.
  - Disallowed packet for the client's current authentication/handshake state (`0x120e87b..0x120e8c8`): reason code **`0x31 (49)`**.

*(Note: `.rdata` `DisconnectFailReason` strings include `UnknownPacket` @ `0xb8a7e68` and `UnexpectedPacket` @ `0xb8a7e88`, alongside `OutdatedServer` @ `0xb8a7c88` and `OutdatedClient` @ `0xb8a7ca8`; numeric enum index mapping was not extracted in this pass.)*

### Exact Per-State Allowed Packet Table

The gate uses the bitmask **`0x112`** (`0b1_0001_0010` = IDs **`{1, 4, 8}`**), plus `0x54 (84)` and `0xc1 (193)`:

| Connection state (in `0x120e5f0`) | Condition | Exact allowed packet IDs | Action on other IDs |
| --- | --- | --- | --- |
| **Any state** | `packetId >= 368` (`0x170`) | *None* | Disconnect reason `0x30 (48)`, return `2` |
| **Unauthenticated / Pre-login** (`0x120e94c`) | No `ServerPlayer` **and** no pending client entry (`r12 == r13`) | **`1`** (`LoginPacket`), **`5`** (`DisconnectPacket`), **`115`** (`NetworkStackLatencyPacket`), **`193`** (`RequestNetworkSettingsPacket`) | Disconnect reason `0x31 (49)`, return `2` |
| **Pending, `state == 0`** (`0x120e941`) | Pending client entry exists, `[client+0x1e8] == 0` (encryption handshake) | Always: **`5`**, **`115`**, **`129`** (`ClientCacheStatusPacket`) + **`4`** (`ClientToServerHandshakePacket`) | Disconnect reason `0x31 (49)`, return `2` |
| **Pending, `state == 1`** (`0x120e982`) | Pending client entry exists, `[client+0x1e8] == 1` (resource pack negotiation) | Always: **`5`**, **`115`**, **`129`** + **`8`** (`ResourcePackClientResponsePacket`), **`84`** (`ResourcePackChunkRequestPacket`) | Disconnect reason `0x31 (49)`, return `2` |
| **Pending, `state == 2`** (`0x120e999`) | Pending client entry exists, `[client+0x1e8] == 2` (authenticated / spawning) | All valid IDs `< 368` **EXCEPT** `{1, 4, 8, 84, 193}` | Disconnect reason `0x31 (49)`, return `2` |
| **Pending, `state > 2`** (`0x120e93b`) | Invalid pending state | Only **`5`**, **`115`**, **`129`** | Disconnect reason `0x31 (49)`, return `2` |
| **Active play** (`0x120e85d`) | `ServerPlayer` exists for `(netId, subClientId)` (`rax != 0`) | All valid IDs `< 368` **EXCEPT** `{1, 4, 8, 84, 193}` (note: **`94 SubClientLoginPacket`** is permitted here) | Disconnect reason `0x31 (49)`, return `2` |

---

## 3. Phase-by-Phase Packet Lifecycle Matrix

### Phase 1: Transport & `NetworkSettings`

- Entry handler: **`ServerNetworkHandler::handle(RequestNetworkSettingsPacket)`** @ RVA **`0x121d400..0x121d7f8`** (vtable `0xb89fca8`).
- Protocol version check (`0x121d43b..0x121d44f`): compares `[pkt + 0x30]` against **`0x8d3` (`2259`)**.
  - On mismatch (`ebx != 0x8d3`):
    - Sends **`PlayStatusPacket (2)`** (`0x121d5aa..0x121d5d0`) with status `1` (`ebx < 0x8d3`) or `2` (`ebx > 0x8d3`).
    - Calls `disconnectClientWithMessage` (`0x11fcf40`) with reason **`0x23 (35)`** when `ebx <= 0x8d2` (`0x121d610`) or **`0x22 (34)`** when `ebx > 0x8d3` (`0x121d653`).
  - On match (`ebx == 0x8d3`):
    1. Reads compression threshold (`+0x22c`), compression algorithm (`+0x22e`), client throttle enabled (`+0x230`), threshold (`+0x231`), scalar (`+0x234`), and SCTP recovery profile (`+0x23a`) from `[this + 0xc0]`.
    2. Sends **`NetworkSettingsPacket (143)`** (`0x121d4cd..0x121d510`) via `mPacketSender` vtable `+0x28` **before** enabling compression.
    3. Queues a deferred compression-activation lambda (`vtable 0xb8a0780`, fn `0x124f2b0`) onto the connection peer (`[conn + 0x118]` vtable `+0x20` @ `0x121d79d`) so subsequent packets use the negotiated threshold/algorithm.

### Phase 2: Authentication & Encryption Handshake

- Entry handler: **`ServerNetworkHandler::handle(LoginPacket)`** @ RVA **`0x120eed0`** (secondary vtable `0xb89fa90` -> shared-ptr helper `0x1215570`).
  - `LoginPacket (1)` has **`disallowBatching() = 1`**.
  - Inside `0x1215570..0x12168bf`: constructs and sends **`ServerToClientHandshakePacket (3)`** (vtable `0xb8a0ac0` @ `0x1216326`, `0x12166b5`, `0x1216dfc`) when encryption is enabled.
- Completion handler: **`ServerNetworkHandler::handle(ClientToServerHandshakePacket)`** @ RVA **`0x121d900`**.
  - Looks up pending connection in `[rbx + 0x50..0x78]` (`state == 0` required by `0x120e941`).
  - Calls **`ServerNetworkHandler::_onClientAuthenticated`** (`0x1217090`) @ `0x121d9a1` (also called directly from `0x1215570` @ `0x1215a9b` when encryption is skipped).
- **`_onClientAuthenticated` (`0x1217090`)**:
  - Sends **`PlayStatusPacket (2)`** with status **`0` (`LoginSuccess`)** (`0x1217508..0x1217540`).
  - Transitions into Phase 3 by checking CDN values and sending `ResourcePacksInfoPacket (6)` (detailed in `bds-1-26-71-join-and-network.md`).

### Phase 3: Resource Packs & Optional Cache

- **`ResourcePacksInfoPacket (6)`** sent from `_onClientAuthenticated` (`0x1217e5b..0x1217e8a`; see `bds-1-26-71-join-and-network.md` Section 3 for CDN fallback & console platform skip).
- Client responds with **`ResourcePackClientResponsePacket (8)`** (allowed in pending `state == 1` alongside **`ResourcePackChunkRequestPacket (84)`**).
  - Dispatch delegates via `NetEventCallback::+0x80` (`0x1238900`) to `mResourcePackHandler` (`[this + 0x4c0]`) vtable `+0x7f0`.
- **`ResourcePackStackPacket (7)`** is constructed and sent in `0x121f010..0x121f477` (`0x121f442`), and `ResourcePacksInfoPacket (6)` resend path appears at `0x121edba` (`0x121eda0..0x121eed0`).
- **`ClientCacheStatusPacket (129)`** (C2S handler `0x121c590`) is permitted in **every** pending sub-state (`0, 1, 2`) as well as active play (`0x120e918`).

### Phase 4: World Init & Spawn Burst (Exact Static Order)

Both **`0x121fd50`** and **`0x1235660`** invoke the exact same 3-stage sequence:
1. `call 0x121ff40` (**`_sendLevelData`**)
2. `call 0x1223620` (**`_sendAdditionalLevelData`**)
3. Construct and send **`AvailableCommandsPacket (76)`** (vtable `0xb882750` @ `0x121fdee`, `0x12371c7`)

#### Stage 4A — `_sendLevelData` (`0x121ff40..0x1222b8c`)

Static instruction-address order of packet vtable references & packet-building callees inside `0x121ff40`:

| Order | Site RVA | Packet (ID) | Notes |
| ---: | --- | --- | --- |
| 1 | `0x1220354` / `0x1220388` | `DimensionDataPacket (180)` | Built via `0x2b3dfc0` |
| 2 | `0x1220460` / `0x122048f` | `JigsawStructureDataPacket (313)` | Built via `0x32b2560` |
| 3 | `0x1220541` / `0x1220575` | `VoxelShapesPacket (337)` | Built via `0x3eca4f0` (matches docstring: before `StartGamePacket`) |
| 4 | `0x1220a60` / `0x1222b14` | `StartGamePacket (11)` | Built via `0x2584280`; `0x1222b14` is dtor/teardown vtable restore |
| 5 | `0x1220de7` / `0x1220e21` | `SyncActorPropertyPacket (165)` | Built via `0x19dd800` |
| 6 | `0x1220f96` / `0x1221043` | `ItemRegistryPacket (162)` | |
| 7 | `0x12210a8` | `SetSpawnPositionPacket (43)` | |
| 8 | `0x1221182` | `SyncWorldClocksPacket (344)` | Built via `0x1e6c810` |
| 9 | `0x1221279` | `SetDifficultyPacket (60)` | |
| 10 | `0x1221345` | `SetCommandsEnabledPacket (59)` | |
| 11 | `0x1221444` / `0x1221526` | `LevelEventPacket (25)` | Also at `0x1221c11` |
| 12 | `0x1221602` | `UpdateAdventureSettingsPacket (188)` | |
| 13 | `0x1221688` | `UpdateAbilitiesPacket (187)` | Built via `0x1a0b3a0` |
| 14 | `0x122170e` | `GameRulesChangedPacket (72)` | Built via `0xe08ee0` |
| 15 | `0x122176a` / `0x1222a1d` | `PlayerListPacket (63)` | |
| 16 | `0x1221f5d` | `BiomeDefinitionListPacket (122)` | |
| 17 | `0x1222214` / `0x122223a` | `AvailableActorIdentifiersPacket (119)` | Built via `0x2d3d1b0` |
| 18 | `0x12224de` / `0x1222578` | `PlayerFogPacket (160)` | |
| 19 | `0x1222600` / `0x1222636` | `FeatureRegistryPacket (191)` | Built via `0x2b55f10` |
| 20 | `0x12227c0` / `0x12227e8` | `CameraPresetsPacket (198)` | Built via `0x6183910` |
| 21 | `0x12229a9` | `CameraAimAssistPresetsPacket (320)` | Built via `0x2a2fea0` |
| 22 | `0x12229ff` | `CameraSplinePacket (338)` | Built via `0x2a3aff0` |

#### Stage 4B — `_sendAdditionalLevelData` (`0x1223620..0x1225586`)

| Order | Site RVA | Packet (ID) | Notes |
| ---: | --- | --- | --- |
| 1 | `0x122378a` | `OnScreenTextureAnimationPacket (130)` | Built via `0x17b2090` |
| 2 | `0x1223945` / `0x1223984` | `UpdateAttributesPacket (29)` | Built via `0x1a11540` |
| 3 | `0x1223b51` / `0x1223b8b` | `CreativeContentPacket (145)` | Built via `0x2b32300` |
| 4 | `0x1223e62` / `0x1223ea1` | `TrimDataPacket (302)` | Built via `0x1a075f0` |
| 5 | `0x122415c` | `CraftingDataPacket (52)` | Built via `0x3be9120` |
| 6 | `0x12251a2` / `0x12251fc` | `EducationSettingsPacket (137)` | |
| 7 | `0x12252d8` | `CodeBuilderPacket (150)` | |

#### Stage 4C — Post-Level Data & Spawn Completion

- **`AvailableCommandsPacket (76)`**: sent at `0x121fde7` (in `0x121fd50`) and `0x12371c0` (in `0x1235660`, passing `SubClientId` from `[rbp + 0x3e0]`).
- **`NetworkChunkPublisherUpdatePacket (121)`** & chunk streaming: handled by `NetworkChunkPublisher` (`0xd45620..0xd46f10`; see `bds-1-26-71-chunks-and-limits.md`).
- **`PlayStatusPacket (2)` with status `3` (`PlayerSpawn`)**: constructed and sent in `ServerPlayer` @ **`0x185cd80..0x185ce4b`** (`movabs rax, 0x100000003` @ `0x185ce26`, sent via `ServerPlayer` vtable `+0x720`).
- **`ServerboundLoadingScreenPacket (312)`** (C2S handler `0x1202600`) and **`SetLocalPlayerAsInitializedPacket (113)`** (C2S handler `0x120a4f0`):
  - `0x120a4f0` looks up `ServerPlayer` by `(netId, pkt.subClientId)` (`[r8 + 0x10]`), sets **`byte [player + 0xe1f] = 1`** (`0x120a538`), and updates initialized ECS state.

### Phase 5: Active Play Domains (Representative Grouping)

- **Movement & Input**: `144 PlayerAuthInput` (C2S), `322 ClientMovementPredictionSync` (C2S), `161 CorrectPlayerMovePrediction` (S2C), `18 MoveActorAbsolute` (S2C), `19 MovePlayer` (S2C), `111 MoveActorDelta` (S2C), `16 ServerPlayerPostMovePosition` (S2C), `196 UpdateClientInputLocks` (S2C), `318 MovementEffect` (S2C), `327 ClientboundControlSchemeSet` (S2C).
- **Combat & Entities**: `33 Interact` (C2S), `35 ActorPickRequest` (C2S), `27 ActorEvent` (Bidi), `44 Animate` (Bidi), `45 Respawn` (Bidi), `12 AddPlayer` / `13 AddActor` / `14 RemoveActor` / `15 AddItemActor` / `28 MobEffect` / `29 UpdateAttributes` / `38 HurtArmor` / `39 SetActorData` / `40 SetActorMotion` / `41 SetActorLink` / `42 SetHealth` / `96 SetLastHurtBy` / `149 PlayerArmorDamage` / `157 MotionPredictionHints` / `158 AnimateEntity` / `189 DeathInfo` (S2C).
- **World & Chunks**: `34 BlockPickRequest` (C2S), `69 RequestChunkRadius` (C2S), `129 ClientCacheStatus` (C2S), `135 ClientCacheBlobStatus` (C2S), `175 SubChunkRequest` (C2S), `36 PlayerAction` (Bidi), `56 BlockActorData` (Bidi), `21 UpdateBlock` / `25 LevelEvent` / `26 BlockEvent` / `58 LevelChunk` / `61 ChangeDimension` / `70 ChunkRadiusUpdated` / `110 UpdateBlockSynced` / `121 NetworkChunkPublisherUpdate` / `136 ClientCacheMissResponse` / `172 UpdateSubChunkBlocks` / `174 SubChunk` / `179 TickingAreasLoadStatus` (S2C).
- **Inventory & Containers**: `141 AnvilDamage` (C2S), `147 ItemStackRequest` (C2S), `306 PlayerToggleCrafterSlotRequest` (C2S), `354 ServerboundStonecutterSetRecipe` (C2S), `358 ServerboundCursorItemDrag` (C2S), `364 PlayerToggleArmorVisibilityRequest` (C2S), `30 InventoryTransaction` (Bidi), `31 MobEquipment` (Bidi), `47 ContainerClose` (Bidi), `48 PlayerHotbar` (Bidi), `307 SetPlayerInventoryOptions` (Bidi), `351 SetPlayerFurnaceOptions` (Bidi), `367 VirtualContainerClose` (Bidi), `46 ContainerOpen` / `49 InventoryContent` / `50 InventorySlot` / `51 ContainerSetData` / `80 UpdateTrade` / `81 UpdateEquip` / `146 PlayerEnchantOptions` / `148 ItemStackResponse` / `176 PlayerStartItemCooldown` / `317 ContainerRegistryCleanup` / `366 VirtualContainerOpen` (S2C).
- **Forms & UI**: `97 BookEdit` (C2S), `98 NpcRequest` (C2S), `101 ModalFormResponse` (C2S), `125 LecternUpdate` (C2S), `323 UpdateClientOptions` (C2S), `329 ServerboundPackSettingChange` (C2S), `332 ServerboundDataStore` (C2S), `343 ServerboundDataDrivenScreenClosed` (C2S), `74 BossEvent` (Bidi), `75 ShowCredits` (Bidi), `93 PlayerSkin` (Bidi), `138 Emote` / `152 EmoteList` (Bidi), `88 SetTitle` / `100 ModalFormRequest` / `103 ServerSettingsResponse` / `106-108,112 Scoreboard` / `169 NpcDialogue` / `186 ToastRequest` / `303 OpenSign` / `308 SetHud` / `310 ClientboundCloseForm` / `330 ClientboundDataStore` / `333-335 ClientboundDataDrivenUI*` (S2C).
- **Chat & Commands**: `77 CommandRequest` (C2S), `78 CommandBlockUpdate` (C2S), `140 SettingsCommand` (C2S), `9 Text` (Bidi), `361 Chat` (Bidi), `177 ScriptMessage` (Bidi), `190 EditorNetwork` (Bidi), `76 AvailableCommands` / `79 CommandOutput` / `114 UpdateSoftEnum` (S2C).
- **Diagnostics, Audio & Telemetry**: `315 ServerboundDiagnostics` (C2S), `342 PartyChanged` (C2S), `350 PartyDestinationCookieResponse` (C2S), `356 ServerboundMatchmakingCancel` (C2S), `360 ServerboundRegisterAudioContent` (C2S), `362 ServerboundRequestOnlineMusicPlayback` (C2S), `115 NetworkStackLatency` (Bidi), `123 LevelSoundEvent` (Bidi), `65 LegacyTelemetryEvent` / `85 Transfer` / `86 PlaySound` / `87 StopSound` / `192 ServerStats` / `346-349,352-353,359,363,365` (S2C).

### Phase 6: SubClient (`SubClientLoginPacket` & `SubClientId != 0`)

- **`SubClientLoginPacket (94)`**:
  - `disallowBatching() = 1` (same as `LoginPacket (1)`).
  - **Not** in the blocked set `{1, 4, 8, 84, 193}` in `0x120e5f0` — permitted when the primary client is in `state == 2` or active play.
  - BDS handler: **`0x1218620..0x1219328`** (`ServerNetworkHandler::handle(SubClientLoginPacket)`).
  - Copies `0xb0`-byte `NetworkIdentifier` (`0x121867b`), reads `subClientId` byte from `[pkt + 0x10]` (`0x1218696`), invokes `0x124db00` (sub-client binding/auth context check; strings `"join"`, `"auth"`, `"uuid"` at `0x121877a`, `0x1218ae6`, `0x1218d0b`).
- **Routing by `subClientId`**:
  - `allowIncomingPacketId` (`0x120e5f0`) passes `r8d = byte [netId + 0xb0]` (sender sub-client ID) when fetching `ServerPlayer` (`[rdi]` vtable `+0x28` @ `0x120e69f`).
  - Individual packet handlers (e.g., `SetLocalPlayerAsInitializedPacket` `0x120a51c`, `VirtualContainerClosePacket` `0x122ba3f`) extract `r8d = byte [pkt + 0x10]` (`mSenderSubId`) and resolve the target `ServerPlayer` via `ServerNetworkHandler::_getServerPlayer` (`vtable +0x28`).
  - `0x1235660` sends `AvailableCommandsPacket` with `r9b = [rbp + 0x3e0]` (`targetSubClientId` @ `0x12371b8`).
  - `.rdata` disconnect strings include `SubClientLoginDisabled` (`0xb8a89f8`) and `SubClientLoginNotBound` (`0xb8a8f78`).

---

## 4. Repeatable Locators

| Target | Locator |
| --- | --- |
| `MinecraftPackets::createPacket` | BDS jump table `0xb8a5a00` (len `0x171`), fn `0x12e8120..0x12e8d87` |
| `PacketHandlerDispatcherInstance` singletons | BDS `.data` `0xdf56a70..0xdf571f8` (`242` singletons), `slot[1]` handlers `0x131d750..0x131fb50` |
| `ServerNetworkHandler` `NetEventCallback` base | BDS `.rdata` `0xb89faa0` (vtable `0xb89fa70..0xb8a03f0`) |
| `ClientNetworkHandler` `NetEventCallback` base | Client `.rdata` `0x104840f0` (vtable `0x104840f0..0x10484950`) |
| `allowIncomingPacketId` | BDS `0xb89fae8` -> `0x120e5f0` (bitmask `0x112`, IDs `0x54`, `0x73`, `0x81`, `0xc1`, limit `0x170`) |
| `handle(RequestNetworkSettingsPacket)` | BDS `0xb89fca8` -> `0x121d400` (`cmp ebx, 0x8d3`) |
| `handle(LoginPacket)` | BDS `0xb89fa90` -> `0x1215570` / `0x120eed0` |
| `handle(ClientToServerHandshakePacket)` | BDS `0x121d900` |
| `_onClientAuthenticated` | BDS `0x1217090` (`PlayStatus(0)` @ `0x121750f`) |
| `_sendLevelData` / `_sendAdditionalLevelData` | BDS `0x121ff40` / `0x1223620` (called by `0x121fd50` and `0x1235660`) |
| `PlayStatus(PlayerSpawn = 3)` | BDS `ServerPlayer` `0x185cd80` (`0x185ce26`) |
| `handle(SubClientLoginPacket)` | BDS `0x1218620..0x1219328` |

---

## 5. Unlocated / Unverified

1. **Concrete `mResourcePackHandler` vtable (`[this + 0x4c0]`)**: `ResourcePackClientResponsePacket (8)` delegates via `+0x80` -> `mResourcePackHandler` `+0x7f0`, which was not resolved to its concrete handler function in this pass. The `Refused (0)` / `SendPacks (1)` / `HaveAllPacks (2)` / `Completed (3)` switch and `texturepack-required` refusal disconnect path are covered in `client-bds-1-26-71-join-packs-net-deep.md` Section 1.1.
2. **Caller handling of `allowIncomingPacketId` return value `1` (event cancelled)**: `0x120e5f0` returns `0` (allow), `1` (cancelled by a listener via `0x1811070`), or `2` (disconnect already initiated via `0x11fcf40`). The indirect caller site consuming return value `1` was not disassembled in this pass.
3. **Numeric mapping of `DisconnectFailReason` values `0x22 (34)`, `0x23 (35)`, `0x30 (48)`, `0x31 (49)`**: Strings (`OutdatedServer`, `OutdatedClient`, `UnknownPacket`, `UnexpectedPacket`) are confirmed in `.rdata` (`0xb8a7c88..0xb8a7e88`), but the integer-to-string switch mapping was not extracted in this pass.
4. **Protocol version `0x8d3` (`2259`)**: Verified statically in `0x121d449` (`cmp ebx, 0x8d3`); **unverified at runtime** on wire.
5. **Phase 4 dynamic conditions & batching boundaries**: Table 4A/4B lists static instruction order in `_sendLevelData` and `_sendAdditionalLevelData`; runtime branches, skipped optional packets, and flush boundaries between packets are **unverified at runtime**.
6. **Complete `SubClientId != 0` gameplay restrictions**: Only `allowIncomingPacketId`, `SubClientLoginPacket` entry, and representative `mSenderSubId` player lookups were read; any per-packet sub-client permission denials (e.g., pack download, `CommandRequest`, `SettingsCommand`, `RequestPermissions`) were not exhaustively audited.
7. **`PlayerVideoCapturePacket (324)`**: Present as a Packet vtable in both BDS and Client, absent from BDS `MinecraftPackets::createPacket` (`0xb8a5a00`). Whether Client `createPacket` includes it was not checked in this pass.
