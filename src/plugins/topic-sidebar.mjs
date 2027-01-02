// Reorganize only the navigation tree. Keep doc IDs, translations and permalinks stable.
const topics = [
  ['basics/packs', '팩 구성과 배포', 1.5, [
    'guides/pack-delivery-debugging',
    'basics/pack-structure',
    'basics/manifest',
    'basics/subpacks-and-capabilities',
    'basics/pack-delivery-and-encryption',
    'basics/loading-and-debugging',
  ]],
  ['json-ui/screens', '화면 수정과 입력', 2.5, [
    'guides/modify-vanilla-screen',
    'json-ui/modifying-vanilla',
    'json-ui/screen-hosts-and-data',
    'json-ui/input-buttons-toggles',
    'json-ui/chat-images-and-buttons',
    'guides/swipe-gesture',
    'design/pack-ui-traces',
    'design/pack-ui-patterns',
    'design/ui-framework',
  ]],
  ['json-ui/lists', '목록과 그리기 비용', 6, [
    'json-ui/collections-and-factory',
    'json-ui/factory-synthesis',
    'design/json-ui-performance/index',
    'design/json-ui-performance/grid-button-list',
    'design/json-ui-performance/collection-view-order',
    'design/json-ui-performance/shared-grid',
    'design/json-ui-performance/binding-expression-caching',
    'design/json-ui-performance/catalog-lab',
  ]],
  ['json-ui/motion', '이미지와 화면 전환', 8, [
    'guides/tile-motion',
    'json-ui/images-and-animation',
    'design/json-ui-performance/motion-lab',
  ]],
  ['json-ui/validation', '검증과 회귀 검사', 13, [
    'json-ui/debugging-and-versions',
    'json-ui/checklist',
    'json-ui/conflicts',
    'design/json-ui-claims',
    'design/ui-control-measurements',
    'design/json-ui-performance/field-suite',
  ]],
  ['server-ui/forms', '폼과 재스킨', 2, [
    'guides/reskin-server-form',
    'server-ui/modal-forms',
    'server-ui/multiselect',
    'server-ui/reskinning-server-forms',
    'design/server-form-research-screen',
    'design/structure-renderer',
  ]],
  ['server-ui/inventory', '상자와 인벤토리 입력', 3, [
    'guides/chest-and-inventory-menus',
    'server-ui/chest-ui',
    'server-ui/inventory-menus',
    'design/invui/slot-dock',
    'design/invui/inventory-buttons',
    'design/invui/block-buttons',
    'design/invui/container-button-scope',
    'design/invui/player-inventory-slot-count',
    'design/invui/inventory-extension-ideas',
    'design/invui/entity-inventory-ui',
    'design/invui/input-interception',
    'design/invui/menu-press-probes',
    'design/invui/hotbar-swap-buttons',
    'design/invui/virtual-container-ui',
  ]],
  ['server-ui/hud', 'HUD와 미니맵', 4, [
    'guides/hud-server-data',
    'server-ui/hud-and-titles',
    'design/hud-item-icons',
    'design/trail-journal',
    'design/hud-routing',
    'design/json-ui-performance/hud-queue',
    'design/json-ui-performance/hud-sampling',
    'design/json-ui-performance/radar-lab',
  ]],
  ['ore-ui/forms', '페이지 수정과 DDUI', 3, [
    'guides/ore-ui-ddui',
    'ore-ui/play-menu',
    'ore-ui/modifying-pages',
    'ore-ui/customizer-tool',
    'ore-ui/ddui-server-guide',
    'ore-ui/server-case',
  ]],
  ['content/blocks-group', '블록 정의와 표시', 2, [
    'guides/custom-block-addon',
    'guides/connected-glass',
    'content/blocks',
    'content/custom-fluids',
    'content/blocks-reports-definition',
    'content/blocks-reports-rendering',
  ]],
  ['content/items-group', '아이템과 3D 표시', 3, [
    'guides/custom-items-3d',
    'content/items',
    'design/item-aux-id',
  ]],
  ['content/entities-group', '엔티티와 속성', 4, [
    'guides/custom-entity',
    'guides/motion-kart',
    'guides/rider-animation',
    'guides/motion-monster',
    'guides/motion-pet',
    'guides/motion-press',
    'guides/motion-blade',
    'guides/motion-spell',
    'content/entities',
    'content/entity-death-and-hurt',
    'content/entities-items-appendix',
    'design/pack-definition-survey',
  ]],
  ['content/world', '월드 생성과 차원', 5, [
    'guides/worldgen-features',
    'content/worldgen-and-features',
    'content/worldgen-reports-features',
    'content/biomes-and-dimensions',
    'content/biomes-reports-dimensions',
  ]],
  ['scripting/runtime', '스크립트 실행과 진단', 2, [
    'guides/script-api-events',
    'guides/surface-search',
    'scripting/overview-and-modules',
    'scripting/events',
    'scripting/debugging-and-tooling',
    'scripting/pitfalls',
    'design/pack-runtime-traces',
  ]],
  ['server/custom', '커스텀 콘텐츠 전달', 3, [
    'guides/server-custom-blocks-items',
    'server/custom-items-and-blocks',
    'server/resource-pack-delivery',
    'server/crafting-data',
    'server/fake-blocks-and-chunks',
  ]],
  ['tools/ai', 'AI 작업과 MCP 검증', 2, [
    'guides/ai-addon-workflow',
    'tools/ai-task-prompts',
    'tools/mcp-evidence',
  ]],
  ['rendering/appearance', '모델과 표시 조건', 2, [
    'rendering/models-and-geometry',
    'rendering/animations-and-controllers',
    'rendering/render-controllers',
    'design/pack-art',
    'design/particle-contact',
    'design/render-layers',
    'design/clockwork-bird',
    'rendering/attachables-and-items',
    'rendering/block-rendering',
    'design/content-rendering-claims',
  ]],
];

export default async function topicSidebar(args) {
  const {defaultSidebarItemsGenerator, categoriesMetadata, docs} = args;
  if (args.item.dirName !== '.') return defaultSidebarItemsGenerator(args);

  const categories = {...categoriesMetadata};
  const placement = new Map();
  for (const [dir, label, position, ids] of topics) {
    categories[dir] = {label, position};
    ids.forEach((id, i) => {
      if (placement.has(id)) throw new Error('Duplicate topic placement: ' + id);
      placement.set(id, {sourceDirName: dir, sidebarPosition: i + 1});
    });
  }

  const folders = {
    'design/invui/ddui': 'server-ui/inventory/ddui',
    'design/hidden-elements': 'json-ui/hidden-elements',
  };
  for (const [from, to] of Object.entries(folders)) {
    categories[to] = {...categories[from], position: 11};
  }
  const paths = new Set();
  const arranged = docs.map(doc => {
    const target = placement.get(doc.id);
    placement.delete(doc.id);
    const sourceDirName = target?.sourceDirName ?? folders[doc.sourceDirName] ?? doc.sourceDirName;
    const path = sourceDirName + '/' + doc.id.split('/').pop();
    if (paths.has(path)) throw new Error('Duplicate topic path: ' + path);
    paths.add(path);
    return {...doc, sourceDirName, ...target};
  });
  if (placement.size) throw new Error('Unknown topic pages: ' + [...placement.keys()].join(', '));
  const tree = await defaultSidebarItemsGenerator({...args, docs: arranged, categoriesMetadata: categories});
  return tree.map(item => item.type === 'category' && item.link?.id === 'guides/index' && !item.items.length
    ? {type: 'doc', id: item.link.id}
    : item);
}
