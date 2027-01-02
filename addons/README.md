# 예제 및 검증 애드온 (`addons/`)

문서와 함께 배포되는 예제 애드온, 공용 UI 도구, RE 검증 팩 모음이다. 각 애드온의 사용법과 실측 조건은 짝이 되는 문서나 폴더 안의 `README.md`·`GUIDE.ko.md`를 본다. 전체 주제별 색인은 [docs/design/index.mdx](../docs/design/index.mdx)에 있다.

| 폴더 | 짝이 되는 문서 / 내용 |
| --- | --- |
| [_shared/](./_shared/README.md) | 공용 Ore UI 팔레트·부품 (`ore-ui.mjs`, `palette.json`) |
| [actor-portrait/](./actor-portrait/) | `docs/design/json-ui-performance/field-suite.mdx` · `docs/design/hidden-elements/actor-portrait-renderer.mdx` |
| [block-buttons/](./block-buttons/) | `docs/design/invui/block-buttons.mdx` |
| [block-ghost/](./block-ghost/README.md) | `native-notes/block-ghost.md` |
| [catalog-lab/](./catalog-lab/) | `docs/design/json-ui-performance/catalog-lab.mdx` |
| [clockwork-bird/](./clockwork-bird/) | `docs/design/clockwork-bird.mdx` |
| [collection-view-order/](./collection-view-order/) | `docs/design/json-ui-performance/collection-view-order.mdx` |
| [combat-overlay/](./combat-overlay/README.md) | `docs/rendering/entity-overlay.mdx` |
| [container-button-probes/](./container-button-probes/) | `docs/design/invui/container-button-scope.mdx` |
| [custom-fluid/](./custom-fluid/README.md) | `docs/content/custom-fluids.mdx` · `native-notes/custom-fluid.md` |
| [entity-2048/](./entity-2048/) | `docs/design/invui/entity-inventory-ui.mdx` |
| [entity-clip-plane/](./entity-clip-plane/README.md) | `docs/rendering/render-masks.mdx` · `native-notes/render-masks/findings.md` |
| [entity-matchmaking/](./entity-matchmaking/) | `docs/design/invui/entity-inventory-ui.mdx` |
| [entity-matchmaking-figures/](./entity-matchmaking-figures/) | `docs/design/invui/entity-inventory-ui.mdx` |
| [entity-menu-lab/](./entity-menu-lab/) | `docs/design/invui/entity-inventory-ui.mdx` |
| [entity-research-screen/](./entity-research-screen/) | `docs/design/invui/entity-inventory-ui.mdx` |
| [hotbar-swap-buttons/](./hotbar-swap-buttons/) | `docs/design/invui/hotbar-swap-buttons.mdx` |
| [hud-bus/](./hud-bus/) | `docs/design/json-ui-performance/field-suite.mdx` |
| [hud-expression-cost/](./hud-expression-cost/) | `docs/design/json-ui-performance/binding-expression-caching.mdx` |
| [hud-queue/](./hud-queue/) | `docs/design/json-ui-performance/hud-queue.mdx` |
| [trail-journal/](./trail-journal/GUIDE.ko.md) | `docs/design/trail-journal.mdx` |
| [hud-quickstart/](./hud-quickstart/GUIDE.ko.md) | `docs/server-ui/hud-and-titles.mdx` 10절 |
| [hud-sampling/](./hud-sampling/) | `docs/design/json-ui-performance/hud-sampling.mdx` |
| [inventory-buttons/](./inventory-buttons/) | `docs/design/invui/inventory-buttons.mdx` |
| [inventory-ui-basic-components/](./inventory-ui-basic-components/) | `docs/design/invui/ddui/basic-components.mdx` |
| [inventory-ui-enhanced-components/](./inventory-ui-enhanced-components/) | `docs/design/invui/ddui/enhanced-components.mdx` |
| [inventory-ui-slider/](./inventory-ui-slider/) | `docs/design/invui/ddui/slider.mdx` |
| [item-aux-probe/](./item-aux-probe/) | `docs/design/item-aux-id.mdx` |
| [item-aux-probe-extra/](./item-aux-probe-extra/) | `docs/design/item-aux-id.mdx` |
| [item-icon-slots/](./item-icon-slots/) | `docs/design/item-aux-id.mdx` · `docs/design/hud-item-icons.mdx` |
| [json-ui-claims/](./json-ui-claims/) | `docs/design/json-ui-claims.mdx` · `docs/design/content-rendering-claims.mdx` · `docs/design/invui/input-interception.mdx` |
| [ui-tool-claims-lab/](./ui-tool-claims-lab/) | `docs/design/ui-control-measurements.mdx` |
| [json-ui-performance/](./json-ui-performance/) | `docs/design/json-ui-performance/grid-button-list.mdx` |
| [map-hud/](./map-hud/) | `docs/rendering/attachables-and-items.mdx` |
| [menu-press-probes/](./menu-press-probes/) | `docs/design/invui/menu-press-probes.mdx` |
| [virtual-container-lab/](./virtual-container-lab/) | `docs/design/invui/virtual-container-ui.mdx` |
| [motion-blade/](./motion-blade/) | `docs/guides/motion-blade.mdx` |
| [motion-kart/](./motion-kart/) | `docs/guides/motion-kart.mdx` |
| [motion-lab/](./motion-lab/) | `docs/design/json-ui-performance/motion-lab.mdx` |
| [motion-monster/](./motion-monster/) | `docs/guides/motion-monster.mdx` |
| [motion-pet/](./motion-pet/) | `docs/guides/motion-pet.mdx` |
| [motion-press/](./motion-press/) | `docs/guides/motion-press.mdx` |
| [motion-reset/](./motion-reset/) | `docs/design/json-ui-performance/motion-lab.mdx` |
| [motion-spell/](./motion-spell/) | `docs/guides/motion-spell.mdx` |
| [polish-lab/](./polish-lab/) | `docs/design/json-ui-performance/field-suite.mdx` |
| [radar-lab/](./radar-lab/) | `docs/design/json-ui-performance/radar-lab.mdx` |
| [radar-plus/](./radar-plus/) | `docs/design/json-ui-performance/field-suite.mdx` |
| [re4-probes/](./re4-probes/) | RE4 검증용 BP/RP 프로브 팩 모음 (`bp-admin-*`, `bp-client-*`, `bp-mod-*`, `rp-line`, `rp-main` 등) |
| [re6-probes/](./re6-probes/) | RE6 검증용 BP/RP 프로브 팩 모음 (`bp-alpha`, `bp-cs-*`, `bp-ents`, `bp-srv`, `rp-cs-*`, `rp-main`, `rp-ui`) |
| [re7-probes/](./re7-probes/) | RE7 검증용 BP/RP 프로브 팩 (`bp-dec`, `bp-main`, `rp-main`) |
| [re8-probes/](./re8-probes/) | RE8 검증용 BP/RP 프로브 팩 (`bp-main`, `rp-main`) |
| [re9-probes/](./re9-probes/) | `docs/design/json-ui-claims.mdx` · `docs/json-ui/images-and-animation.mdx` (`bp-main`, `rp-main`) |
| [re10-probes/](./re10-probes/README.md) | `native-notes/re10-probes-1-26-70.md` (V-01~V-06 검증 팩) |
| [re11-probes/](./re11-probes/README.md) | `native-notes/re11-probes-1-26-70.md` (RE11 동작 검증) |
| [re12-probes/](./re12-probes/README.md) | `native-notes/re12-probes-1-26-70.md` (RE12 명령·JSON UI 대조) |
| [rider-link-kit/](./rider-link-kit/README.md) | `docs/content/entities.mdx` · `native-notes/rider-link/findings.md` |
| [screen-signal/](./screen-signal/) | `docs/design/invui/inventory-buttons.mdx` |
| [server-form-research-screen/](./server-form-research-screen/) | `docs/design/server-form-research-screen.mdx` |
| [server-form-research-screen-texture/](./server-form-research-screen-texture/) | `docs/design/server-form-research-screen.mdx` |
| [shared-grid/](./shared-grid/) | `docs/design/json-ui-performance/shared-grid.mdx` |
| [slot-dock/](./slot-dock/) | `docs/design/invui/slot-dock.mdx` |
| [slot-poll/](./slot-poll/) | `docs/design/pack-ui-patterns.mdx` |
| [slot-signal/](./slot-signal/) | `docs/design/json-ui-performance/field-suite.mdx` |
| [touch-probes/](./touch-probes/GUIDE.ko.md) | `docs/design/invui/input-interception.mdx` |
| [ui-cost-lab/](./ui-cost-lab/) | `docs/design/json-ui-performance/index.mdx` |
| [virtual-list/](./virtual-list/) | `docs/design/json-ui-performance/field-suite.mdx` |
| [window-lab/](./window-lab/) | `docs/design/json-ui-performance/field-suite.mdx` |
