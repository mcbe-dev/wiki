# 바이너리 분석 원자료 (`native-notes/`)

위키 사이트(`docs/`)에 싣지 않는 네이티브 클라이언트·BDS 분석의 세부를 모아 둔 폴더다. 함수와 클래스 이름, 주소, 구조체와 vtable 오프셋, 코드를 찾는 데만 쓰인 해시처럼 결론을 재확인하거나 다음 판에서 다시 찾을 때만 필요한 정보가 여기에 있다. 결론과 실용적인 의미는 사이트 페이지에 있고, 각 항목은 짝이 되는 페이지나 시험 팩을 가리킨다.

## 기초

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [pack-access-strategies.md](./pack-access-strategies.md) | `docs/basics/pack-delivery-and-encryption.mdx`, `docs/ore-ui/modifying-pages.mdx`, ALT-11 |

## JSON UI

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [json-ui-engine.md](./json-ui-engine.md) | `docs/internals/json-ui-engine-findings.mdx` |
| [ui-input-names.md](./ui-input-names.md) | `docs/design/pack-ui-patterns.mdx` UI 입력 이름 설치본 대조 (Windows 1.26.71.1 · Preview 1.27.0.22, 2026-12-22) |
| [field-suite.md](./field-suite.md) | `docs/design/json-ui-performance/field-suite.mdx` UI 실측실 시작 순서와 네이티브 분기표 (`scripts/build-ui-field-kit.mjs`가 번들에 포함) |
| [catalog-lab-checks.md](./catalog-lab-checks.md) | `docs/design/json-ui-performance/catalog-lab.mdx`, `docs/server-ui/hud-and-titles.mdx` 실측 계획 |
| [motion-lab-checks.md](./motion-lab-checks.md) | `docs/design/json-ui-performance/motion-lab.mdx`, `addons/motion-lab/` 게임 실측표 |

## Ore UI·DDUI

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [play-menu-1-26-71.md](./play-menu-1-26-71.md) | `docs/ore-ui/play-menu.mdx` |
| [ore-ui-engine.md](./ore-ui-engine.md) | `docs/internals/ore-ui-engine-findings.mdx` |
| [ore-ui-overview.md](./ore-ui-overview.md) | `docs/ore-ui/overview.mdx` |
| [ore-ui-loading-paths.md](./ore-ui-loading-paths.md) | `docs/ore-ui/loading-paths.mdx` |
| [ore-ui-geo-item.md](./ore-ui-geo-item.md) | `docs/ore-ui/geo-item-and-containers.mdx` |
| [ore-ui-ddui-server-guide.md](./ore-ui-ddui-server-guide.md) | `docs/ore-ui/ddui-server-guide.mdx` |

## 서버 화면

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [radar-lab-checks.md](./radar-lab-checks.md) | `docs/design/json-ui-performance/radar-lab.mdx`, `addons/radar-lab/` 실측 순서와 판정 |
| [slot-dock-checks.md](./slot-dock-checks.md) | `docs/design/invui/slot-dock.mdx`, `addons/slot-dock/` 실측과 네이티브 확인 분기 |
| [structure-renderer.md](./structure-renderer.md) | `docs/json-ui/renderers/other.mdx#속성-전체` (`docs/design/structure-renderer.mdx` `<RuleAnchor id="2-속성-전체" />`에서 연결) |

## 애드온 콘텐츠

`bds-1-26-70-*.md`의 대상은 Windows BDS 1.26.70.3이다.

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [addon-runtime/](./addon-runtime/README.md) | 동적 속성 소유자와 용량, 블록 훅과 드롭, 구독과 취소, 서버 폼, 아이콘, 피처 룰과 청크 처리 ([인게임 대조](../trials/addon-runtime/README.md), Windows 1.26.71.1) |
| [death-hurt-animation/](./death-hurt-animation/findings.md) | `docs/content/entities.mdx` "사망 기울기, 사망 후 제거, 피격 신호", `docs/rendering/render-controllers.mdx` "색과 틴트" |
| [rider-link/](./rider-link/README.md) | `docs/content/entities.mdx` "탑승자를 탈것 애니메이션에 맞추기", 시험 팩 `addons/rider-link-kit/` |
| [bds-1-26-70-block-geometry.md](./bds-1-26-70-block-geometry.md) | 블록 `minecraft:geometry` BP 키 인식과 정적 비교 치수 |
| [bds-1-26-70-dimension-bounds.md](./bds-1-26-70-dimension-bounds.md) | `minecraft:dimension_bounds` 컴포넌트 이름 전달과 타입 테이블 |
| [bds-1-26-70-fill.md](./bds-1-26-70-fill.md) | `/fill` 등록·실행 함수와 32,768(`0x8001` 비교) 볼륨 분기 |
| [bds-1-26-70-molang-property.md](./bds-1-26-70-molang-property.md) | `query.property` 등록과 누락 프로퍼티 진단(`query.has_property` 안내) |
| [bds-1-26-70-molang-time.md](./bds-1-26-70-molang-time.md) | `query.time_of_day` 등록과 콜백 경로 |
| [bds-1-26-70-named-tick.md](./bds-1-26-70-named-tick.md) | named tick 등록 주소와 래퍼 매핑 표 |
| [bds-1-26-70-neighbor-change.md](./bds-1-26-70-neighbor-change.md) | `minecraft:neighbor_change` 컴포넌트 이름 레코드 참조 |
| [bds-1-26-70-player-experience.md](./bds-1-26-70-player-experience.md) | `Player.addExperience` 등록·부호 변환(`cvttsd2si`) 및 음수 전달 경로, `Player.getTotalXp` 등록·래퍼와 vtable 오프셋 |
| [bds-1-26-70-queue-command-target.md](./bds-1-26-70-queue-command-target.md) | `queue_command` 스키마의 `target`·`other` 등록 |

## 렌더링

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [render-masks/](./render-masks/README.md) | `docs/rendering/render-masks.mdx`, `docs/rendering/depth-and-stencil.mdx`, `docs/design/portal-clipping.mdx`, `docs/rendering/materials-and-shaders.mdx` 스텐실·깊이 절, 시험 팩 `addons/entity-clip-plane/` |
| [block-ghost.md](./block-ghost.md) | 블록을 반투명하거나 물들여 그리는 방법의 실측 기록 (Windows 1.26.71.1), 시험 팩 `addons/block-ghost/` |
| [bds-client-1-26-71-worldgen-and-blend.md](./bds-client-1-26-71-worldgen-and-blend.md) | Windows BDS·클라이언트 1.26.71.1 — `docs/rendering/molang.mdx`, `docs/content/worldgen-and-features.mdx`, `docs/rendering/materials-and-shaders.mdx` (`q.noise` 시드 `2345` 패리티, `ScatterParams`, 후처리 3×3 청크 경계, `material-blend` 7바이트 리팩터링 및 `alphaSrc`/`alphaDst` 무시) |
| [item-atlas.md](./item-atlas.md) | `docs/rendering/item-atlas.mdx`, `atlas.items`와 아이템 ID로 아이콘 그리기 (Windows 1.26.71.1) |
| [s22-mobile.md](./s22-mobile.md) | Galaxy S22에서 다시 잰 렌더링, 터치 UI, 소리, 사망, 탑승 항목의 실측 기록 (Android 1.26.71.1) |
| [custom-fluid.md](./custom-fluid.md) | `docs/content/custom-fluids.mdx`, 애드온 `addons/custom-fluid/` (Windows 1.26.71.1, 헤엄치기는 1.26.65) |
| [client-1-26-71-attachables-and-hand-transforms.md](./client-1-26-71-attachables-and-hand-transforms.md) | Windows 클라이언트 1.26.71.1 — `docs/rendering/attachables-and-items.mdx` (`ItemInHandRenderer` 1P 변환 스택·왼손 미러링, `ModelPart::translateToMatrix` Z→Y→X 오일러 순서, `ItemDisplayContext` 10항목 기본 변환 표, 3P `rightitem`/`leftitem` 폴백, `q.item_slot_to_bone_name` FNV-1 매핑, `.rdata` 히트박스 상수) |
| [vanilla-1-26-71-attachables-reference-table.md](./vanilla-1-26-71-attachables-reference-table.md) | Windows 클라이언트 1.26.71.1 — `docs/rendering/attachables-and-items.mdx` (바닐라 어태처블 86종 + `offhand_parity` 5종 목록, 스티브·알렉스 17본 큐브 지오메트리 및 그립 좌표, 활·석궁·방패·삼지창·망원경·창·겉날개·갑옷·`player_firstperson` 정확한 변환값, AI 빠른 참조표) |
| [vanilla-1-26-71-armor-geometry-table.md](./vanilla-1-26-71-armor-geometry-table.md) | Windows 클라이언트 1.26.71.1 — `docs/rendering/attachables-and-items.mdx` (`geometry.player.armor.*` / `humanoid.armor.*` 11개 추가 본 차이, `vanilla_1.19.80` 레깅스 `inflate` `0.5 → 0.49` Z-fighting 수정, `geometry.elytra` 날개, `armor_offset.*` 페르소나 로케이터, `parent_setup` 레이어 숨김 변수) |
| [attachables-wiki-gap-audit.md](./attachables-wiki-gap-audit.md) | `docs/rendering/attachables-and-items.mdx` 공백 점검 (기존 문서와 바닐라·Blockbench·커뮤니티 규칙 대조, 본 대소문자 규칙, AI 실패 유형 및 보완 절 권고) |

## 서버·프로토콜

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [block-item-definition-nbt.md](./block-item-definition-nbt.md) | `docs/server/custom-items-and-blocks.mdx` "블록·아이템 정의 NBT에서 실측한 것" |
| [bds-1-26-71-chunks-and-limits.md](./bds-1-26-71-chunks-and-limits.md) | Windows BDS 1.26.71.1 — `docs/server/protocol-basics.mdx`, `docs/server/fake-blocks-and-chunks.mdx`, `docs/server/performance.mdx`, `docs/server/server-software.mdx` (청크 패킷 18종 상한·`CerealOnly`, `isValid()`, 팔레트 비트 폭, 틱당 전송 예산, `ClientBlobCache`, `packetlimitconfig.json`) |
| [bds-1-26-71-join-and-network.md](./bds-1-26-71-join-and-network.md) | Windows BDS 1.26.71.1 — `docs/server/performance.mdx`, `docs/server/resource-pack-delivery.mdx`, `docs/server/server-software.mdx`, `docs/server/protocol-basics.mdx` (`server.properties` 파서 기본값·클램프, `zlib 1.3.1` `level=7`/`snappy`, `cdn_config.json` SSO 리터럴·폴백, `NetworkSettingsPacket`) |
| [bds-1-26-71-knockback-and-combat.md](./bds-1-26-71-knockback-and-combat.md) | Windows BDS 1.26.71.1 — `docs/server/knockback-and-combat.mdx` (`Mob::knockback`, 공격자 `0.6f` 감속, 저항·추가 넉백, 투사체·폭발·`SetActorMotionPacket`, `invulnerableTime=10`, 치명타·메이스, 클라이언트 `1.26.71.1` 대조) |
| [bds-1-26-71-movement-and-elytra.md](./bds-1-26-71-movement-and-elytra.md) | Windows BDS 1.26.71.1 — `docs/server/movement-and-fluid-physics.mdx` (중력·항력·비-몹 엔티티, 점프·자동 스텝, 마찰·가속도, 낙하 피해·착지 블록, 겉날개 `GlideMoveSystem`·폭죽 로켓) |
| [bds-1-26-71-swimming-and-fluids.md](./bds-1-26-71-swimming-and-fluids.md) | Windows BDS 1.26.71.1 — `docs/server/movement-and-fluid-physics.mdx` (`SwimTrigger`/`SwimControl`/`CurrentSwimAmount`, Depth Strider, `DolphinBoostSystem`, 물·용암 흐름·거품 기둥, `BreathableSystem`, 급류) |
| [bds-1-26-71-server-auth-movement.md](./bds-1-26-71-server-auth-movement.md) | Windows BDS 1.26.71.1 — `docs/server/movement-and-fluid-physics.mdx`, `docs/server/protocol-basics.mdx` (`PropertiesSettings` 숨겨진/제거된 키, `PlayerAuthInput`/`CorrectPlayerMovePrediction`, `ReplayStatePolicy`, `getPickRange`) |
| [bds-1-26-71-packet-limits-and-violations.md](./bds-1-26-71-packet-limits-and-violations.md) | Windows BDS 1.26.71.1 — `docs/server/packet-lifecycle-and-limits.mdx` (패킷 244종 vtable·`getMaxSize()`, `CommandRequest 550 B`, `CerealOnly(91)`/`isValid(16)`, `enable-packet-rate-limiter`, `BucketPacketLimitAlgorithm`, `PacketViolationWarning`, `fmt::vformat` 불일치 버그) |
| [bds-1-26-71-packet-violations-deep.md](./bds-1-26-71-packet-violations-deep.md) | Windows BDS 1.26.71.1 — `docs/server/packet-lifecycle-and-limits.mdx` (`[conn+0x1a0]` `PacketViolationHandler`·`PacketSecurityController`, 핸들러별 제한 `Text`/`ItemStackRequest`/`PlayerSkin`/`PurchaseReceipt`, `SubClientId != 0`, `IncomingPacketEvent` 기준선 정정, `DisconnectFailReason` `0..159` 전체 160종) |
| [bds-1-26-71-physics-combat-gaps.md](./bds-1-26-71-physics-combat-gaps.md) | Windows BDS 1.26.71.1 — `docs/server/knockback-and-combat.mdx`, `docs/server/movement-and-fluid-physics.mdx` (`ProjectileComponent`·바닐라 투사체 JSON, `WindBurstOnHitSubcomponent`, `FishingHook::pullInEntity`, `Explosion::getSeenPercent`, `Player::isBlocking`, `LevitateSystem`, `SneakingSystem`, `ItemUseSlowdownSystem=0.35f`, `onFallOn`/`slot[126]`, `ElytraFlightTimeTicksComponent`, `LiquidBlock`, `ReplayStatePolicy`) |
| [bds-1-26-71-packet-lifecycle.md](./bds-1-26-71-packet-lifecycle.md) | Windows BDS 1.26.71.1 — `docs/server/packet-lifecycle-and-limits.mdx` (`243`/`244` 패킷 방향 `C2S`/`S2C`/`Bidirectional`/`Unhandled`, `NetEventCallback` 정렬, `allowIncomingPacketId`, Phase 1–4 접속 순서, `_sendLevelData`/`_sendAdditionalLevelData`) |
| [bds-1-26-71-causal-chains-combat.md](./bds-1-26-71-causal-chains-combat.md) | Windows BDS 1.26.71.1 — `docs/server/knockback-and-combat.mdx` (`Player::_hurt` `0x1750d30` 정정, i-frame 고피해 교체·델타 넉백, 13단계 피해 파이프라인·저항 `11`·0피해 KB 게이트, 방패 `100`틱 도끼 무력화, 후속 항력·감속) |
| [bds-1-26-71-causal-chains-physics.md](./bds-1-26-71-causal-chains-physics.md) | Windows BDS 1.26.71.1 — `docs/server/movement-and-fluid-physics.mdx` (틱별 ECS 실행 순서, `Soul Speed` `op=0`, `Weaving (33)` 거미줄, 낙하 피해 초기화 12요인·물 `fd=0`, 용암 항력 `0.5f`, 유체 흐름 선행 순서, 수중×공중 채굴 `0.04×`·친수성 우회, 거북 등딱지 `200`틱) |
| [bds-client-1-26-71-causal-chains-net-wg.md](./bds-client-1-26-71-causal-chains-net-wg.md) | Windows BDS·클라이언트 1.26.71.1 — `docs/server/packet-lifecycle-and-limits.mdx`, `docs/server/protocol-basics.mdx`, `docs/content/worldgen-and-features.mdx`, `docs/rendering/molang.mdx`, `docs/rendering/materials-and-shaders.mdx` (`PacketViolationWarning(156)` `dec r8d`/`type=0`, `64 MiB` 압축 해제 상한·`1 ms` 드레인 예산, `PropertiesSettings` `+0x248..+0x28c`, `early_out` 비소속, `q.noise` 오버플로/양자화, `states` 비트마스크·`DisableDepthTest`·`writeMask`) |
| [bedrock-join-speed-architecture-survey.md](./bedrock-join-speed-architecture-survey.md) | `docs/server/join-loading-optimization.mdx` 4.5절 (4계층 아키텍처 서베이: 바닐라 BDS·패키징/CDN/플러그인·프록시 WaterdogPE/gophertunnel·커스텀 서버 Dragonfly/PMMP, NetherNet Full ICE/MTU) |
| [bedrock-block-permutation-optimization-survey.md](./bedrock-block-permutation-optimization-survey.md) | `docs/server/join-loading-optimization.mdx` 2.4절 (커스텀 블록 `65,536` 퍼뮤테이션 캡·트레이트·`bone_visibility`·`flipbook_textures.json`·엔티티 오프로딩·프록시/서버 해시·`.brarchive` 서베이) |

## 빌드별 클라이언트 분석

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [client-1-26-65-findings.md](./client-1-26-65-findings.md) | Windows 1.26.65.1 — `docs/json-ui/files-and-definitions.mdx` 1.11절, `docs/ore-ui/overview.mdx`, `docs/scripting/versions-and-beta.mdx`, `docs/basics/manifest.mdx`, `docs/content/functions-and-commands.mdx` 7절, `docs/rendering/` 머티리얼과 Molang 절 |
| [client-1-26-70-findings.md](./client-1-26-70-findings.md) | Windows 1.26.70.3 — `docs/content/entities.mdx` 기본값 차이 표·커스텀 블록 위 스폰·엔더 드래곤·`damage_sensor`·`trail`, `docs/json-ui/input-buttons-toggles.mdx` 상자 칸과 폼 슬라이더, `docs/rendering/attachables-and-items.mdx` 장비 칸과 지도, `docs/rendering/sounds.mdx` 볼륨 채널, `docs/server/server-software.mdx` |
| [client-1-26-71-findings.md](./client-1-26-71-findings.md) | Windows 1.26.71.1 — `docs/design/invui/player-inventory-slot-count.mdx` 등 정적 판독 (파티클 수명·충돌 이벤트, 슬롯 수 확인) |
| [client-1-26-71-join-loading-bottlenecks.md](./client-1-26-71-join-loading-bottlenecks.md) | Windows 1.26.71.1 — `docs/server/join-loading-optimization.mdx` (`StartGame` 동기 `O(B log B + P)` 체크섬, 퍼뮤테이션 JSON 파서, `AES-256-CFB8`/`TextureAtlas`, `50/100 MiB` 확인 창, `min(mChunkCount, 100)` 버스트, `cdn_config.json`) |
| [client-1-26-71-join-blocks-and-atlas.md](./client-1-26-71-join-blocks-and-atlas.md) | Windows 1.26.71.1 — `docs/server/join-loading-optimization.mdx` (`"BlockNetworkIds Are Hashes"` Cereal 바인딩 `StartGamePacket+0x688`, `ResourceLoadManager` 36-노드 DAG 기준선 정정, 무조건 FNV-1a-32, `65,536` 퍼뮤테이션 경고, `num_mip_levels: 0→1` 클램프, 초대형 타일 절반 축소, 직렬 빌드·GPU 업로드 클로저) |
| [client-bds-1-26-71-join-packs-net-deep.md](./client-bds-1-26-71-join-packs-net-deep.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx`, `docs/server/resource-pack-delivery.mdx`, `docs/server/performance.mdx` (`ResourcePack` 핸들러·`BRPAK/1`, 지연 `contents.json`, `ClientNetworkHandler` `0x104840f0`, `dcsctp` `SCTP` 테이블, `client-throttle-*` `+0x1f4` 복사 버그, `5 ms` `BlobCache`, `LoadingStateComponent`/`DimensionStateComponent`, `clearRecipes=0`/빈 `BiomeDefinitionList`) |
| [client-bds-1-26-71-pack-formats-and-cdn.md](./client-bds-1-26-71-pack-formats-and-cdn.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx`, `docs/server/resource-pack-delivery.mdx`, `docs/basics/pack-delivery-and-encryption.mdx` (`brarchive` `0x267052a0b125277d`·`MCB`·`format_version: 2`, `"BRPAK/1"` 무콜론·`PackOptimizerConfigPath`, `contents.json` 선택적 비암호화 불가, `cdn_config.json` `reloadconfig`, `server-build-radius-ratio` `ClientSideGeneration=false` 강제) |
| [client-1-26-71-join-dag-and-assets.md](./client-1-26-71-join-dag-and-assets.md) | Windows 클라이언트 1.26.71.1 — `docs/server/join-loading-optimization.mdx`, `docs/server/resource-pack-delivery.mdx` (36+2 `ResourceLoadManager` DAG 의존성 정정, `textures_list.json` 디렉터리 스캔 생략, 텍스처·오디오 탐색 순서, `FMOD_CREATECOMPRESSEDSAMPLE` `0x08000A01`, `ResourcePackStackPacket` 4조건 리로드 스킵 게이트 `0x79f269e..0x79f2741`) |
| [client-bds-1-26-71-join-audit-addendum.md](./client-bds-1-26-71-join-audit-addendum.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx`, `docs/server/resource-pack-delivery.mdx` (`0x153980CF8` `+0x60` 항상 `1`/`100 MiB`, HTTP CDN 재시도 코드 `{408,412,429,498,500,502,503,504}`·`Retry-After` `10 s` 폴백·`resource_pack_download_cache`, `max-threads` 저장소·로더 확정, `0x55`/`0x77`/`0x91` 패킷 vtable) |
| [client-bds-1-26-71-next-level-join-levers.md](./client-bds-1-26-71-next-level-join-levers.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx` 4.5절 (숨겨진 `server.properties` 키 `enable-script`/`server-wakeup-frequency`/`raknet-joinflood-protection`/`minecraft-services-timeout`/`allow-unconnected-pings`, 상위 5개 조인 버스트 패킷 게이트 `FeatureRegistry`/`BiomeDefinitionList`/`JigsawStructureData`, `88` WebRTC 필드 트라이얼, `disable-emote-chat`) |
| [client-bds-1-26-71-remaining-re-closure.md](./client-bds-1-26-71-remaining-re-closure.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx` (`TextureAtlas` 전체 면적 오버플로 자동 `mipLevels--`·패딩 절반·재패킹 `0x4a29880..0x4a2a0a9`, BDS `max-threads` `+0xc0` `"Streaming Pool"` 산정식 `0xd3d330` 및 나머지 하드코딩 풀, `ResourceLoadManager` `[this+0x28]` 큐 등록·`0x3350940`·`BlockPermutation` 확장/FMOD 브리지 잔여 범위 정리) |
| [client-bds-1-26-71-block-permutation-scaling.md](./client-bds-1-26-71-block-permutation-scaling.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx` 2.4절 (`BlockType::createBlockPermutations` `BDS 0x01fcce00` `16`-비트 하드 캡·`0x130 B`/퍼뮤테이션·밀집 `nullptr` 슬롯, 무조건 이중 해시 `0x2521e00`+`0x3279780`, 트레이트 동일 확장, `bone_visibility` 무비용, 프록시 상태 제거 불가) |
| [client-bds-1-26-71-perm-wire-and-serialization.md](./client-bds-1-26-71-perm-wire-and-serialization.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx` 2.1·2.5절 (`CompoundTag::toString()` `"{} entries"` `9 B` SSO 정정, `flag_198`/`flag_186` 스킵 가드, `ServerBlockProperty` NBT 스키마·`"events"` 미전송, `Client 0x0a2caac0` 동기 Molang 재파싱, `1.19.70` `format_version` 게이트) |
| [client-bds-1-26-71-perm-bitpacking-and-bake.md](./client-bds-1-26-71-perm-bitpacking-and-bake.md) | Windows 클라이언트·BDS 1.26.71.1 — `docs/server/join-loading-optimization.mdx` 2.5절 (`BlockType::addState` `BDS 0x01fd2370` 비트 폭 `ceil(log2(max(count,1)))`·`[1..4]=2`비트·무패딩, `0x130 B` `Block` 오프셋, `bone_visibility` `Client 0x05f943f0` `mActor=nullptr`/`mBlockSource=nullptr` 제약) |
| [server-join-and-chunks-client-1-26-71.md](./server-join-and-chunks-client-1-26-71.md) | Windows 1.26.71.1 — `docs/server/protocol-basics.mdx`, `docs/server/performance.mdx`, `docs/server/resource-pack-delivery.mdx`, `docs/server/fake-blocks-and-chunks.mdx` (리소스팩 병렬 다운로드·확인 창 임계값, `SetLocalPlayerAsInitializedPacket` 게이트, `ClientCacheBlobStatusPacket`, `savedChunks` 상한) |

## 실측 기록과 시험 키트

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [re10-probes-1-26-70.md](./re10-probes-1-26-70.md) | 시험 팩 `addons/re10-probes/README.md` 결과표 (V-01 NPC 대화, V-02 `hasitem`, V-03 책 한도, V-04 `/controlscheme`) |
| [re11-probes-1-26-70.md](./re11-probes-1-26-70.md) | 시험 팩 `addons/re11-probes/README.md` RE11 앵커·크기 바인딩과 실측 대조 |
| [re12-probes-1-26-70.md](./re12-probes-1-26-70.md) | 시험 팩 `addons/re12-probes/README.md` RE12 문자열 식 평가기 코드 대조 |
| [r101-160/](./r101-160/README.md) | `trials/r101-160` 실측 키트의 네이티브 질문 정적 판독 (Windows 1.26.70.3 → 1.26.71.1 매핑) |
| [r161-190/](./r161-190/README.md) | `trials/r161-190` Vibrant Visuals 실측 키트의 네이티브 질문 정적 판독 |
| [runtime-trials-1-26-71/](./runtime-trials-1-26-71/README.md) | `trials/r101-160`, `trials/r161-190` 키트의 Windows 1.26.71.1 PC 실측 결과와 기록표 CSV 사본 |
| [verification-gaps-code/](./verification-gaps-code/README.md) | `main 4d188a18` 검증 공백 중 코드 근거·원자료 대조가 비어 있던 규칙과 시험 항목 판독 |
| [pack-sample-follow-up.md](./pack-sample-follow-up.md) | 공개 페이지에 반영된 팩 코드 관찰과 이후 게임 시험·네이티브 확인 분리 기록 |

## 참고 자료

| 파일 | 짝이 되는 사이트 페이지 |
| --- | --- |
| [netease-guide/](./netease-guide/README.md) | 넷이즈 중국판 개발 가이드 대조: 리버싱·실측 과제, 식별자 목록, BDS 1.26.70.3 실측 원자료 (`bds-1-26-70/`, `measure-packs/`) |
