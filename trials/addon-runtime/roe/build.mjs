import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

export const sets = {
  // name, water depth, target, material above it, block to lay, allow from below
  basic: [
    ['beach', 0, 'sand', 'air', 'turtle_egg', false],
    ['pool', 1, 'sand', 'water', 'turtle_egg', false],
    ['below', 1, 'sand', 'water', 'turtle_egg', true],
    ['dry', 0, 'sand', 'water', 'turtle_egg', false],
    ['wet', 1, 'sand', 'air', 'turtle_egg', false],
    ['surface', 1, 'water', 'air', 'frog_spawn', true],
    ['marker', 0, 'sand', 'air', 'gold_block', true],
    ['source', 1, 'sand', 'water', 'gold_block', true],
    ['water', 2, 'water', 'water', 'gold_block', true],
  ],
  match: ['air', 'water', 'calcite'].flatMap(top =>
    ['air', 'water', 'lava'].map(above =>
      [top + '_' + above, 1, 'sand', above, 'gold_block', true, { top }])),
  swim: [
    ['one', 1, 'sand', 'water', 'turtle_egg', false, { wide: true }],
    ['one_below', 1, 'sand', 'water', 'turtle_egg', true, { wide: true }],
    ['one_air', 1, 'sand', 'air', 'turtle_egg', true, { wide: true }],
    ['two', 2, 'sand', 'water', 'turtle_egg', false, { wide: true }],
    ['two_below', 2, 'sand', 'water', 'turtle_egg', true, { wide: true }],
    ['rim', 2, 'sand', 'water', 'turtle_egg', true],
    ['surface_gold', 1, 'water', 'air', 'gold_block', true],
    ['surface_egg', 1, 'water', 'air', 'frog_spawn', true],
    ['inside', 1, 'water', 'air', 'frog_spawn', true, { inside: true }],
  ],
  pairs: [
    ['sand_air', 1, 'clay', 'water', 'gold_block', true, { top: 'air' }],
    ['sand_water', 1, 'clay', 'water', 'gold_block', true],
    ['calcite_water', 1, 'clay', 'water', 'gold_block', true, { floor: 'calcite' }],
    ['clay_air', 1, 'clay', 'water', 'gold_block', true, { floor: 'clay', top: 'air' }],
    ['clay_water', 1, 'clay', 'water', 'gold_block', true, { floor: 'clay' }],
    ['air_control', 1, 'clay', 'air', 'gold_block', true, { floor: 'clay' }],
    ['first', 1, ['clay', 'calcite'], ['air', 'water'], 'gold_block', true, { floor: 'clay' }],
    ['second', 1, ['clay', 'calcite'], ['air', 'water'], 'gold_block', true, { floor: 'calcite' }],
    ['missing', 1, ['clay', 'calcite'], ['air', 'water'], 'gold_block', true, { floor: 'glass' }],
  ],
  surface: [
    ['clay', 1, 'clay', 'air', 'gold_block', true, { top: 'clay', floor: 'glass' }],
    ['source', 1, 'water', 'air', 'gold_block', true, { floor: 'glass' }],
    ['flowing', 1, 'flowing_water', 'air', 'gold_block', true, { floor: 'glass' }],
    ['from_rim', 1, 'water', 'air', 'frog_spawn', false, { floor: 'glass' }],
    ['into_water', 2, 'water', 'water', 'gold_block', true, { floor: 'glass' }],
    ['full', 1, ['sand', 'water'], ['air', 'air'], 'frog_spawn', true, { floor: 'glass' }],
    ['high', 1, 'water', 'air', 'gold_block', true, { floor: 'glass', radius: 3 }],
    ['near', 1, 'water', 'air', 'frog_spawn', true, { floor: 'glass', wide: true }],
    ['nearby', 1, 'water', 'air', 'frog_spawn', true, { floor: 'glass', wide: true, radius: 3 }],
  ],
  guard: [
    ['source', 1, { wide: true }], ['deep', 2, { wide: true }], ['dry', 1, { top: 'air' }],
    ['shore', 1, {}], ['solid', 1, { wide: true, top: 'calcite' }],
    ['clay', 1, { wide: true, floor: 'clay' }], ['idle', 1, { wide: true, idle: true }],
    ['distant', 1, { wide: true, distant: true }], ['inside', 1, { inside: true }],
  ].map(([name, depth, options]) => [name, depth, null, null, null, null, options]),
};
const list = value => Array.isArray(value) ? value : [value];

export function goal([, , target, above, egg, below, options = {}]) {
  return {
    priority: 1, speed_multiplier: 1, search_range: 4, search_height: 4,
    goal_radius: options.radius ?? 1.7, lay_seconds: 0.5, use_default_animation: false,
    allow_laying_from_below: below, egg_type: 'minecraft:' + egg,
    target_blocks: list(target).map(id => 'minecraft:' + id),
    target_materials_above_block: list(above),
    on_lay: { event: 'roe:laid', target: 'self' },
  };
}

export function subject(rows, scripted = false) {
  const component_groups = {}, events = {};
  for (const row of rows) {
    const key = 'roe:' + row[0];
    component_groups[key] = { 'minecraft:is_pregnant': {} };
    if (!scripted) component_groups[key]['minecraft:behavior.lay_egg'] = goal(row);
    events[key] = { add: { component_groups: [key] } };
    if (scripted) events[key].set_property = { 'roe:ready': true };
  }
  events['roe:laid'] = {
    set_property: { 'roe:done': true, ...(scripted && { 'roe:ready': false }) },
    remove: { component_groups: Object.keys(component_groups) },
  };
  return { format_version: '1.26.70', 'minecraft:entity': {
    description: {
      identifier: 'roe:skipper', is_summonable: true, is_spawnable: false,
      properties: {
        'roe:done': { type: 'bool', default: false },
        ...(scripted && { 'roe:ready': { type: 'bool', default: false } }),
      },
    },
    component_groups, events,
    components: {
      'minecraft:health': { value: 10, max: 10 },
      'minecraft:breathable': { breathes_air: true, breathes_water: true },
      'minecraft:collision_box': { width: 0.5, height: 0.5 },
      'minecraft:movement': { value: 0.12 }, 'minecraft:movement.basic': {},
      'minecraft:navigation.generic': { can_swim: true, can_walk: true, is_amphibious: true },
      'minecraft:jump.static': {}, 'minecraft:physics': {}, 'minecraft:persistent': {},
    },
  } };
}

function skin() {
  const u = value => { const b = Buffer.alloc(4); b.writeUInt32BE(value); return b; };
  const chunk = (name, payload) => {
    const b = Buffer.concat([Buffer.from(name), payload]);
    return Buffer.concat([u(payload.length), b, u(crc32(b))]);
  };
  const bytes = Buffer.alloc(8 * 33);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const color = y === 2 && (x === 1 || x === 6) ? 0x222439ff
      : y >= 5 ? 0xffd68cff : (x + y) % 4 ? 0xf27948ff : 0xfe9f4dff;
    bytes.writeUInt32BE(color, y * 33 + 1 + x * 4);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u(8), u(8), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(bytes)), chunk('IEND', Buffer.alloc(0))]);
}

const version = [1, 0, 0];
function manifest(role, uuid, modules) {
  return { format_version: 2, header: {
    name: 'Tide pools ' + role, description: 'Egg target test', uuid, version, min_engine_version: [1, 26, 70],
  }, modules: modules.map(m => ({ ...m, version })) };
}

export function build(stage, out) {
  const rows = sets[stage];
  if (!Array.isArray(rows)) throw Error('Unknown stage');
  mkdirSync(out);
  const files = {};
  function write(file, data) {
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    const target = join(out, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/roe/' + file, data); };
  const rp = (file, data) => { files['RP/' + file] = write('resource_packs/roe/' + file, data); };
  const resource = manifest('RP', 'ae89b178-d209-4920-83c3-503a6bdff807', [
    { type: 'resources', uuid: '0f47c596-069f-4776-b149-7bc91e800b4b' },
  ]);
  const behavior = manifest('BP', 'e7b1d766-035e-4474-b2a5-3573b21f9e74', [
    { type: 'data', uuid: '5d51c6e8-9e2b-41a2-b281-78109378a8a1' },
    { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: '6166a647-7372-4d3b-8629-a5139b1d83b4' },
  ]);
  behavior.dependencies = [{ uuid: resource.header.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }];
  bp('manifest.json', behavior);
  rp('manifest.json', resource);
  for (const [name, pack] of [['behavior', behavior], ['resource', resource]]) {
    write('world_' + name + '_packs.json', [{ pack_id: pack.header.uuid, version }]);
  }
  bp('entities/skipper.json', subject(rows, stage === 'guard'));
  bp('scripts/nest.js', readFileSync(new URL('nest.js', import.meta.url)));
  bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
  bp('scripts/cases.js', 'export const { rows, stage } = ' + JSON.stringify({ rows, stage }, null, 2) + ';\n');
  rp('entity/skipper.entity.json', { format_version: '1.10.0', 'minecraft:client_entity': {
    description: {
      identifier: 'roe:skipper', materials: { default: 'entity_alphatest' },
      textures: { default: 'textures/entity/skipper' }, geometry: { default: 'geometry.roe.skipper' },
      render_controllers: ['controller.render.default'],
    },
  } });
  const uv = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(face =>
    [face, { uv: [0, 0], uv_size: [8, 8] }]));
  rp('textures/entity/skipper.png', skin());
  rp('models/entity/skipper.geo.json', { format_version: '1.12.0', 'minecraft:geometry': [{
    description: {
      identifier: 'geometry.roe.skipper', texture_width: 8, texture_height: 8,
      visible_bounds_width: 3, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0],
    },
    bones: [{ name: 'body', cubes: [
      { origin: [-4, 0, -4], size: [8, 7, 8], uv },
      ...[-6, 4].map(x => ({ origin: [x, 1, 0], size: [2, 2, 5], uv })),
    ] }],
  }] });
  write('tide-pools.mcaddon', zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <stage> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
