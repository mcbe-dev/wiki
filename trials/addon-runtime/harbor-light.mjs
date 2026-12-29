import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const left = { anchor_from: 'top_left', anchor_to: 'top_left' };
const current = name => ({ binding_name: name, binding_condition: 'always' });
const read = (binding_collection_name, binding_name) => ({
  binding_collection_name, binding_type: 'collection', ...current(binding_name),
});
const view = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name,
});
const panel = (collection_name, size, controls) => ({ type: 'collection_panel', collection_name, size, controls });
const append = value => ({ modifications: [{ array_name: 'controls', operation: 'insert_back', value }] });

export const fill = {
  type: 'image', texture: 'textures/aw_light/fill', size: [64, 4], offset: [2, 2], ...left,
  collection_index: 0, clip_direction: 'left', clip_pixelperfect: true, layer: 2,
  bindings: [
    read('scoreboard_scores', '#player_score_sidebar'),
    view('(1 - ((#player_score_sidebar - 0) * .01))', '#clip_ratio'),
  ],
};

export const gauge = {
  type: 'panel', size: [68, 8], layer: 3, collection_index: 0,
  anchor_from: 'top_right', anchor_to: 'top_right',
  bindings: [
    current('#objective_sidebar_name'), current('#scoreboard_sidebar_size'),
    read('scoreboard_players', '#player_name_sidebar'),
    view("(((#objective_sidebar_name = 'Harbor Light') and (#scoreboard_sidebar_size = 1)) and (#player_name_sidebar = 'Charge'))", '#visible'),
  ],
  controls: [
    { rim: { type: 'image', texture: 'textures/aw_light/rim', size: [68, 8] } },
    { lamp: panel('scoreboard_scores', [68, 8], [{ aw_light_fill: fill }]) },
  ],
};

export const sidebar = {
  namespace: 'scoreboard',
  'scoreboard_sidebar/main': append([{ aw_light: {
    ...panel('scoreboard_players', [0, 0], [{ aw_light_gauge: gauge }]),
    anchor_from: 'bottom_right', anchor_to: 'top_right', offset: [-1, 1],
    bindings: [
      current('#objective_sidebar_name'), current('#scoreboard_sidebar_size'),
      view("((#objective_sidebar_name = 'Harbor Light') and (#scoreboard_sidebar_size = 1))", '#visible'),
    ],
  } }]),
};

function probe(name, title, y) {
  return {
    type: 'label', localize: false, ...left, offset: [11, y], shadow: true, layer: 41,
    text: '#text', property_bag: { '#sample': 'none' },
    bindings: [{ ...current(name), binding_name_override: '#sample' }, view("('" + title + "' + #sample)", '#text')],
  };
}

export const debugHud = {
  namespace: 'hud',
  hud_content: append([
    { aw_lamp_raw: probe('#aw_lamp_value', 'Property  ', 68) },
    { aw_lamp_name: probe('#objective_sidebar_name', 'Sidebar  ', 80) },
  ]),
  boss_health_panel: append([{ aw_buoy_raw: {
    type: 'panel', size: [68, 8], layer: 20,
    anchor_from: 'right_middle', anchor_to: 'left_middle', offset: [4, 0],
    bindings: [read('boss_bars', '#bossName'), view("(#bossName = 'Test Buoy')", '#visible')],
    controls: [
      { rim: { type: 'image', texture: 'textures/aw_light/rim' } },
      { aw_buoy_fill: {
        type: 'image', texture: 'textures/aw_light/fill', size: [64, 4], offset: [2, 2], ...left,
        clip_direction: 'left', clip_pixelperfect: true, layer: 2,
        bindings: [{ ...read('boss_bars', '#progress_percentage'), binding_name_override: '#clip_ratio' }],
      } },
    ],
  } }]),
};

const buoy = {
  format_version: '1.26.0',
  'minecraft:entity': {
    description: { identifier: 'aw:lamp_buoy', is_spawnable: false, is_summonable: true },
    components: {
      'minecraft:boss': { name: 'Test Buoy', hud_range: 12, should_darken_sky: false },
      'minecraft:health': { value: 100, max: 100 },
      'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:collision_box': { width: 0.5, height: 1 },
      'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
      'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: 'no' } },
    },
  },
};

const buoyClient = {
  format_version: '1.10.0',
  'minecraft:client_entity': { description: {
    identifier: 'aw:lamp_buoy', materials: { default: 'entity_alphatest' },
    textures: { default: 'textures/aw_light/buoy' }, geometry: { default: 'geometry.aw_lamp_buoy' },
    render_controllers: ['controller.render.default'],
  } },
};

const buoyModel = {
  format_version: '1.12.0',
  'minecraft:geometry': [{
    description: {
      identifier: 'geometry.aw_lamp_buoy', texture_width: 32, texture_height: 32,
      visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0],
    },
    bones: [{ name: 'buoy', pivot: [0, 0, 0], cubes: [
      { origin: [-4, 0, -4], size: [8, 3, 8], uv: [0, 0] },
      { origin: [-2, 3, -2], size: [4, 6, 4], uv: [0, 11] },
      { origin: [-3, 9, -3], size: [6, 4, 6], uv: [0, 21] },
    ] }],
  }],
};

const version = [1, 0, 0];
const uuid = n => '209964ed-bdda-4d66-8c49-d01e41c091' + String(n).padStart(2, '0');
const source = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n',
);

function packs(folder) {
  const probe = folder === 'watch', raw = folder === 'raw';
  const index = probe ? 10 : raw ? 20 : 0;
  const header = n => ({
    name: 'Harbor Light' + (index ? ' / ' + folder : ''),
    description: 'A shared charge meter. Operators can run /scriptevent aw:lamp demo.',
    uuid: uuid(index + n), version, min_engine_version: [1, 26, 70],
  });
  const icon = png(96, 96, (x, y) => {
    x = Math.floor(x / 4); y = Math.floor(y / 4);
    const d = Math.abs(x - 11.5);
    if (y >= 17 && y <= 19 && (x + y) % 5 !== 0) return [43, 208, 204];
    if (y >= 10 && y <= 15 && d < 2 + (y - 10) * 0.42) return [245, 238, 201];
    if ((y === 9 && d < 5) || (y >= 2 && y <= 5 && d <= y - 1)) return [249, 122, 71];
    if (y >= 6 && y <= 8 && (d < 3 || (y === 7 && d > 4 && d < 10))) return [255, 218, 76];
    return [8, 27, 46];
  });
  const behavior = {
    'manifest.json': {
      format_version: 2, header: header(0),
      modules: [
        { type: 'data', uuid: uuid(index + 1), version },
        { type: 'script', language: 'javascript', uuid: uuid(index + 2), version, entry: 'scripts/main.js' },
      ],
      dependencies: [
        { module_name: '@minecraft/server', version: '2.12.0' },
        ...(!raw ? [{ uuid: uuid(index + 3), version }] : []),
      ],
    },
    'pack_icon.png': icon,
    'scripts/main.js': (probe ? "import './buoy.js';\n" : '') +
      source('harbor-light.js').replace('const diagnostic = false;', 'const diagnostic = ' + Boolean(index) + ';'),
    ...(probe ? { 'scripts/buoy.js': source('harbor-buoy.js'), 'entities/buoy.json': buoy } : {}),
  };
  const resources = raw ? undefined : {
    'manifest.json': {
      format_version: 2, header: header(3), capabilities: ['pbr'],
      modules: [{ type: 'resources', uuid: uuid(index + 4), version }],
    },
    'pack_icon.png': icon,
    'ui/scoreboards.json': sidebar,
    'textures/aw_light/rim.png': png(68, 8, (x, y) =>
      x === 0 || x === 67 || y === 0 || y === 7 ? [8, 24, 41] : [40, 67, 79]),
    'textures/aw_light/fill.png': png(64, 4, (x, y) => {
      if (x % 8 === 7) return [21, 114, 126];
      return y === 0 ? [193, 255, 219] : [46, 228, 185];
    }),
    ...(probe ? {
      'ui/hud_screen.json': debugHud,
      'entity/buoy.entity.json': buoyClient,
      'models/entity/buoy.geo.json': buoyModel,
      'textures/aw_light/buoy.png': png(32, 32, (x, y) => y < 11
        ? [26, 83, 98] : y < 21 ? [246, 238, 203] : y === 28 ? [249, 133, 67] : [249, 208, 78]),
    } : {}),
  };
  return { behavior_packs: behavior, resource_packs: resources };
}

export function build(out) {
  mkdirSync(out);
  for (const folder of ['light', 'watch', 'raw']) {
    const kit = {};
    for (const [type, files] of Object.entries(packs(folder))) {
      for (const [key, body] of Object.entries(files ?? {})) {
        const path = join(out, folder, type, folder, key);
        mkdirSync(dirname(path), { recursive: true });
        const bytes = encode(body);
        writeFileSync(path, bytes, { flag: 'wx' });
        kit[(type === 'behavior_packs' ? 'LightBP/' : 'LightRP/') + key] = bytes;
      }
      const list = files ? [{ pack_id: files['manifest.json'].header.uuid, version }] : [];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag: 'wx' });
    }
    if (folder === 'light') writeFileSync(join(out, 'HarborLight.mcaddon'), zipSync(kit), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node harbor-light.mjs <new-folder>');
  build(process.argv[2]);
}
