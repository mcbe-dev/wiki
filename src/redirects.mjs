// Old page paths and where their content lives now. Both languages use this list.
// When a page moves or merges into another, add its old path here. `npm run check` fails if one is missing.
export const REDIRECTS = [
  { from: '/cases/asajs', to: '/json-ui/expressions#techniques-learned-from-asajss-expression-compiler-asj' },
  { from: '/cases/bedrock-core', to: '/basics/pack-delivery-and-encryption#compiler-output-and-pack-paths-bedrock-core-case' },
  { from: '/cases/bedrock-json-ui-editor', to: '/tools/json-ui-builders#bedrock-json-ui-editor' },
  { from: '/cases/bedrockadvancements', to: '/server-ui/reskinning-server-forms#9-fixed-width-record-protocol-bedrockadvancements' },
  { from: '/cases/chest-ui', to: '/server-ui/chest-ui' },
  { from: ['/cases/cinnabar', '/cases/json-ui-examples'], to: '/tools/json-ui-builders' },
  { from: '/cases/mcbejsonuimasterai', to: '/tools/json-ui-builders#mcbejsonuimasterais-tool-layer' },
  { from: '/cases/starlibv2', to: '/json-ui/factory-synthesis#starlibv2s-key-gates-and-2d-layout-slb' },
  { from: '/design/binding-expression-caching', to: '/design/json-ui-performance/binding-expression-caching' },
  { from: '/design/entity-inventory-ui', to: '/design/invui/entity-inventory-ui' },
  { from: '/design/inventory-ui-ddui', to: '/design/invui/ddui' },
  { from: ['/design/inventory-ui-basic-components', '/design/inventory-ui-ddui/basic-components'], to: '/design/invui/ddui/basic-components' },
  { from: ['/design/inventory-ui-enhanced-components', '/design/inventory-ui-ddui/enhanced-components'], to: '/design/invui/ddui/enhanced-components' },
  { from: ['/design/inventory-ui-slider', '/design/inventory-ui-ddui/slider'], to: '/design/invui/ddui/slider' },
  { from: ['/design/portal-clipping-attempts', '/design/portal-clipping-compact'], to: '/design/portal-clipping' },
  { from: '/design/render-mask-measurements', to: '/rendering/render-masks' },
  { from: '/guides/ai-addon-authoring', to: '/guides/ai-addon-workflow' },
  { from: '/json-ui/performance', to: '/design/json-ui-performance' },
  { from: '/projects', to: '/showcase' },
  { from: '/projects/pocket-2048', to: '/showcase/pocket-2048' },
  { from: '/projects/starwell', to: '/showcase/starwell' },
];

// Pages removed with no page that replaces them. They return the 404 page.
export const RETIRED = [
  '/cases',
  '/cases/advancementpack',
  '/cases/bedrock-wiki',
  '/cases/cermada',
  '/cases/damage-indicator',
  '/cases/netease',
  '/cases/small-packs',
  '/cases/survey-index',
  '/cases/upgrader',
  '/cases/web-tutorials',
];
