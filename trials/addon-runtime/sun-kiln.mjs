import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { beam, icon, kilnFace, lid, strip, sun } from './sun-kiln-art.mjs';

const upper = { anchor_from: 'top_left', anchor_to: 'top_left' };
const collection = { binding_collection_name: 'container_items', binding_condition: 'always' };
const cell = name => ({ ...collection, binding_type: 'collection', binding_name: name });
const view = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name, binding_condition: 'always',
});
const image = (texture, size, offset, layer) => ({
  type: 'image', texture: 'textures/aw_kiln/' + texture, size, offset, layer, keep_ratio: false, ...upper,
});

export const beamBar = {
  ...image('beam', [100, 8], [22, 5], 8),
  clip_direction: 'left', clip_pixelperfect: false,
  bindings: [
    cell('#item_durability_current_amount'),
    view('(1 - ((#item_durability_current_amount - 1) * .01))', '#clip_ratio'),
  ],
};

export const plate = {
  type: 'panel', size: [162, 18], offset: [0, 36], ...upper,
  controls: [
    { backing: image('strip', [162, 18], [0, 0], 7) },
    { sun: image('sun', [16, 16], [2, 1], 8) },
    { progress: beamBar },
    { first_line: {
      type: 'panel', clips_children: true, size: [34, 9], offset: [127, 5], layer: 9, ...upper,
      controls: [{ readout: {
        type: 'label', text: '#text', color: [1, 1, 1], localize: false,
        size: [192, 96], anchor_from: 'top_middle', anchor_to: 'top_middle', text_alignment: 'center',
        bindings: [{ ...cell('#hover_text'), binding_name_override: '#text' }],
      } }],
    } },
  ],
};

const frame = {
  type: 'panel', size: [162, 54], ...upper, collection_index: 18,
  property_bag: { '#kiln_title': '$container_title' },
  bindings: [
    { binding_type: 'collection_details', binding_collection_name: 'container_items' },
    cell('#item_durability_total_amount'),
    cell('#item_durability_current_amount'),
    view("((#kiln_title = 'Sun Kiln') and (#item_durability_total_amount = 3107) and " +
      '(#item_durability_current_amount > 0) and ' +
      '(#item_durability_current_amount < 102))', '#visible'),
  ],
  controls: [
    { cargo: {
      type: 'grid', size: [162, 36], grid_dimensions: [9, 2], ...upper,
      grid_item_template: 'chest.chest_grid_item', collection_name: 'container_items',
    } },
    { meter: plate },
  ],
};

export const overlay = {
  namespace: 'aw_sun',
  panel: {
    type: 'panel', size: [162, 54], offset: [7, 9], ...upper,
    controls: [{ route: {
      type: 'collection_panel', size: ['100%', '100%'], collection_name: 'container_items',
      controls: [{ aw_kiln_frame: frame }],
    } }],
  },
};

const append = (array_name, control) => ({
  modifications: [{ array_name, operation: 'insert_back', value: [control] }],
});
export const patch = {
  namespace: 'chest',
  small_chest_panel_top_half: append('controls', { 'aw_kiln@aw_sun.panel': {} }),
  small_chest_grid: append('bindings', {
    ...view('(not #visible)', '#visible'), source_control_name: 'aw_kiln_frame',
  }),
};

export const entity = {
  format_version: '1.26.0',
  'minecraft:entity': {
    description: { identifier: 'aw:kiln_box', is_spawnable: false, is_summonable: true },
    components: {
      'minecraft:inventory': {
        container_type: 'container', inventory_size: 19, private: false, can_be_siphoned_from: false,
      },
      'minecraft:collision_box': { width: 1.15, height: 1.34 },
      'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
      'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: 'no' } },
      'minecraft:health': { value: 12, max: 12 },
      'minecraft:persistent': {},
    },
  },
};
const dial = {
  format_version: '1.26.0',
  'minecraft:item': {
    description: { identifier: 'aw:kiln_dial' },
    components: {
      'minecraft:max_stack_size': 1,
      'minecraft:icon': { textures: { default: 'aw_kiln_sun' } },
      'minecraft:durability': { max_durability: 3107 },
    },
  },
};
const kiln = {
  format_version: '1.26.0',
  'minecraft:block': {
    description: { identifier: 'aw:sun_kiln' },
    components: {
      'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
      'minecraft:material_instances': { '*': { texture: 'aw_kiln_face', render_method: 'opaque' } },
      'minecraft:destructible_by_mining': false,
      'minecraft:destructible_by_explosion': false,
      'minecraft:light_emission': 7,
    },
  },
};
const client = {
  format_version: '1.10.0',
  'minecraft:client_entity': { description: {
    identifier: 'aw:kiln_box',
    materials: { default: 'entity_alphatest' }, textures: { default: 'textures/aw_kiln/face' },
    geometry: { default: 'geometry.aw.kiln_lid' }, render_controllers: ['controller.render.default'],
  } },
};

const version = [1, 0, 0];
const code = suffix => readFileSync(new URL('sun-kiln' + suffix + '.js', import.meta.url), 'utf8')
  .replaceAll('\r\n', '\n');
const write = body => Buffer.isBuffer(body) ? body : Buffer.from(
  typeof body === 'string' ? body : JSON.stringify(body, null, 2) + '\n',
);

function packs(probe) {
  const uuid = i => '2ed61c91-45be-4aa6-bb91-3c4a99683a' + (probe ? '1' : '0') + i;
  const name = probe ? 'Sun Kiln • observations' : 'Sun Kiln';
  const emblem = icon();
  const header = i => ({
    name, uuid: uuid(i), version, min_engine_version: [1, 26, 70],
    description: 'Practice station. Use /scriptevent aw:kiln place on a flat surface.',
  });
  const bp = {
    'manifest.json': {
      format_version: 2, header: header(0),
      modules: [
        { type: 'data', uuid: uuid(1), version },
        { type: 'script', language: 'javascript', uuid: uuid(2), version,
          entry: probe ? 'scripts/probe.js' : 'scripts/kiln.js' },
      ],
      dependencies: [
        { module_name: '@minecraft/server', version: '2.12.0' },
        { uuid: uuid(3), version },
      ],
    },
    'pack_icon.png': emblem,
    'scripts/kiln.js': code(''),
    'entities/kiln_box.json': entity,
    'blocks/sun_kiln.json': kiln,
    'items/kiln_dial.json': dial,
  };
  if (probe) bp['scripts/probe.js'] = code('-probe');
  const atlas = (kind, key, path) => ({
    resource_pack_name: 'aw_sun', texture_name: 'atlas.' + kind,
    texture_data: { [key]: { textures: 'textures/aw_kiln/' + path } },
  });
  const rp = {
    'manifest.json': {
      format_version: 2, header: header(3),
      modules: [{ type: 'resources', uuid: uuid(4), version }], capabilities: ['pbr'],
    },
    'pack_icon.png': emblem,
    'ui/_ui_defs.json': { ui_defs: ['ui/aw_sun.json'] },
    'ui/aw_sun.json': overlay,
    'ui/chest_screen.json': patch,
    'entity/kiln_box.entity.json': client,
    'models/entity/kiln_box.geo.json': lid,
    'blocks.json': { format_version: '1.1.0', 'aw:sun_kiln': { sound: 'metal' } },
    'textures/terrain_texture.json': { ...atlas('terrain', 'aw_kiln_face', 'face'), padding: 8, num_mip_levels: 4 },
    'textures/item_texture.json': atlas('items', 'aw_kiln_sun', 'sun'),
    'textures/aw_kiln/face.png': kilnFace(),
    'textures/aw_kiln/sun.png': sun(),
    'textures/aw_kiln/strip.png': strip(),
    'textures/aw_kiln/beam.png': beam(),
    'texts/languages.json': ['en_US', 'ko_KR'],
    'texts/en_US.lang': 'entity.aw:kiln_box.name=Kiln lid\ntile.aw:sun_kiln.name=Sun Kiln\nitem.aw:kiln_dial=Display dial\n',
    'texts/ko_KR.lang': 'entity.aw:kiln_box.name=가마 뚜껑\ntile.aw:sun_kiln.name=햇빛 가마\nitem.aw:kiln_dial=표시용 눈금\n',
  };
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(out) {
  mkdirSync(out);
  for (const folder of ['kiln', 'burn']) {
    const kit = {};
    for (const [type, files] of Object.entries(packs(folder === 'burn'))) {
      for (const [key, body] of Object.entries(files)) {
        const path = join(out, folder, type, folder, key);
        mkdirSync(dirname(path), { recursive: true });
        const bytes = write(body);
        writeFileSync(path, bytes, { flag: 'wx' });
        kit[(type === 'behavior_packs' ? 'SunBP/' : 'SunRP/') + key] = bytes;
      }
      const list = [{ pack_id: files['manifest.json'].header.uuid, version }];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), write(list), { flag: 'wx' });
    }
    if (folder === 'kiln') writeFileSync(join(out, 'SunKiln.mcaddon'), zipSync(kit), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node sun-kiln.mjs <new-folder>');
  build(process.argv[2]);
}
