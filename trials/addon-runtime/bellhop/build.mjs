import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'lab'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|lab]');
const lab = mode === 'lab';
const name = lab ? 'BellhopLab' : 'Bellhop';
const version = [1, 0, 0];
const uuid = index => '8d594b71-cc4e-4bde-9dff-b8d201778a' + (lab ? '3' : '2') + index;
const header = (role, index) => ({
  name: name + ' ' + role, uuid: uuid(index), version, min_engine_version: [1, 26, 70],
  description: lab ? 'Disposable test worlds only.' : 'Step on a landing. Jump up or sneak down. Apply a block or use shears.',
});
const bp = {
  'manifest.json': {
    format_version: 2, header: header('BP', 0),
    modules: [
      { type: 'data', uuid: uuid(1), version },
      { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: uuid(2), version },
    ],
    dependencies: [{ uuid: uuid(3), version }, { module_name: '@minecraft/server', version: '2.12.0' }],
  },
};
const rp = {
  'manifest.json': {
    format_version: 2, header: header('RP', 3), modules: [{ type: 'resources', uuid: uuid(4), version }],
  },
};
for (const file of ['route.js', 'main.js', ...(lab ? ['lab.js'] : [])]) {
  bp['scripts/' + file] = readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
}
if (lab) bp['scripts/main.js'] += "\nimport './lab.js';\n";

const material = texture => ({ texture, render_method: 'opaque' });
const block = (id, title, components) => ({
  format_version: '1.26.70',
  'minecraft:block': {
    description: { identifier: 'bellhop:' + id, menu_category: { category: 'construction' } },
    components: {
      'minecraft:display_name': title, 'minecraft:destructible_by_mining': { base_time_to_destroy: 0.65 },
      'minecraft:destructible_by_explosion': { explosion_resistance: 6 },
      ...components,
    },
  },
});
bp['blocks/pad.json'] = block('pad', 'Bellhop Landing', {
  'minecraft:geometry': 'geometry.bellhop.pad', 'minecraft:material_instances': { '*': material('iron_block') },
  'minecraft:light_dampening': 0, 'minecraft:collision_box': true, 'minecraft:selection_box': true,
  'minecraft:movable': { movement_type: 'immovable' },
  'bellhop:landing': {},
});
bp['blocks/tile.json'] = block('tile', 'Bellhop Tile', {
  'minecraft:geometry': 'minecraft:geometry.full_block',
  'minecraft:material_instances': { '*': material('lapis_block'), up: material('gold_block'), down: material('iron_block') },
});
for (const [id, list] of [
  ['pad', ['ender_pearl', 'iron_ingot', 'redstone']],
  ['tile', ['lapis_lazuli', 'clay_ball']],
]) {
  const ingredients = list.map(item => ({ item: 'minecraft:' + item }));
  bp['recipes/' + id + '.json'] = {
    format_version: '1.26.70',
    'minecraft:recipe_shapeless': {
      description: { identifier: 'bellhop:' + id }, tags: ['crafting_table'],
      ingredients, unlock: [ingredients[0]], result: { item: 'bellhop:' + id, count: 2 },
    },
  };
}

rp['models/blocks/landing.geo.json'] = {
  format_version: '1.21.0',
  'minecraft:geometry': [{
    description: { identifier: 'geometry.bellhop.pad', texture_width: 16, texture_height: 16 },
    bones: [{ name: 'platform', pivot: [0, 0, 0], cubes: [
      { origin: [-7.8, 0.2, -7.8], size: [15.6, 15.6, 15.6], uv: {
        ...Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(side =>
          [side, { uv: [0, 0], uv_size: [16, 16] }])),
      } },
    ] }],
  }],
};
function heldModel(id, height) {
  return {
    format_version: '1.12.0',
    'minecraft:geometry': [{
      description: {
        identifier: 'geometry.bellhop.' + id, texture_width: 16, texture_height: 16,
        visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 0.5, 0],
      },
      bones: [
        { name: 'rightArm', pivot: [0, 8, 0], rotation: [0, id === 'face' ? 90 : 0, 0] },
        { name: 'rightItem', parent: 'rightArm', pivot: [4, height, -4], rotation: [-20, 135, 0] },
        { name: 'pin', pivot: [0, 8, 0], cubes: [{ origin: [-0.5, 7.5, -0.5], size: [1, 1, 1], uv: [0, 0] }] },
      ],
    }],
  };
}
function display(id, scale, properties) {
  rp['models/entity/' + id + '.geo.json'] = heldModel(id, id === 'probe' ? 10 : 9);
  const identifier = 'bellhop:' + id;
  bp['entities/' + id + '.json'] = {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: { identifier, is_spawnable: false, is_summonable: true, properties },
      components: {
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.05, height: 0.05 },
        'minecraft:persistent': {},
        'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: 'no' } },
        'minecraft:equipment': { slot_drop_chance: [{ slot: 'slot.weapon.mainhand', drop_chance: 0 }] },
      },
    },
  };
  rp['entity/' + id + '.entity.json'] = {
    format_version: '1.26.0',
    'minecraft:client_entity': {
      description: {
        identifier, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/blocks/iron_block' },
        geometry: { default: 'geometry.bellhop.' + id }, render_controllers: ['controller.render.default'],
        enable_attachables: true, held_item_scale: scale,
      },
    },
  };
}
display('face', 2.678);
if (lab) display('probe', "q.property('bellhop:zoom') * 2.678", {
  'bellhop:zoom': { type: 'float', range: [-0.5, 1.5], default: 0.5, client_sync: true },
});

const zip = files => zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) });
const archive = {};
mkdirSync(out);
for (const [kind, tag, files] of [['behavior_packs', 'BP', bp], ['resource_packs', 'RP', rp]]) {
  const header = files['manifest.json'].header;
  const pack = {};
  for (const [file, content] of Object.entries(files)) {
    const target = join(out, kind, name + tag, file);
    const bytes = Buffer.from(typeof content === 'string' ? content : JSON.stringify(content, null, 2));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
    pack[file] = bytes;
  }
  writeFileSync(join(out, 'world_' + kind + '.json'), JSON.stringify([{ pack_id: header.uuid, version }]));
  archive[name + tag + '.mcpack'] = zip(pack);
}
if (!lab) writeFileSync(join(out, name + '.mcaddon'), zip(archive));
