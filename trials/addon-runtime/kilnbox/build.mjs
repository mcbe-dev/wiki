import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { panel } from '../brass-gauge.mjs';
import { png } from '../../r161-190/art.mjs';

const colors = [[41,35,40],[76,71,78],[133,122,115],[189,96,48],[246,169,71],[255,237,145],[73,192,188],[24,22,32]];
function texture(hot) {
  return png(16, 16, (x, y) => {
    const u = Math.min(x, 15-x);
    const i = u <= 1 ? 1 : y === 1 || y === 14 ? 3 : y === 0 || y === 15 ? 0 :
      u >= 4 && y >= 5 && y <= 11 ? (hot && y >= 12 - (x * 7 % 5) ? 4 + y%2 : 7) :
      u >= 3 && y >= 4 && y <= 12 ? 0 : y % 3 === 0 || (x + Math.floor(y/3)*3)%6 === 0 ? 1 : 2;
    return [...colors[i], 255];
  });
}
function model() {
  const box = (origin, size, uv, uv_size) => ({
    origin, size, uv: Object.fromEntries(['north','south','east','west','up','down'].map(side =>
      [side, { uv, uv_size }])),
  });
  return {
    format_version: '1.12.0', 'minecraft:geometry': [{
      description: { identifier: 'geometry.kilnbox', texture_width: 16, texture_height: 16,
        visible_bounds_width: 2, visible_bounds_height: 3, visible_bounds_offset: [0,1,0] },
      bones: [{ name: 'body', pivot: [0,0,0], cubes: [
        box([-8,0,-8], [16,16,16], [0,0], [16,16]),
        box([-8.4,15,-8.4], [16.8,2,16.8], [0,0], [16,2]),
        box([-7,17,1], [6,5,6], [0,2], [4,6]),
        box([-7.5,22,0.5], [7,2,7], [0,0], [16,2]),
        box([-6.5,24,1.5], [5,0.1,5], [0,0], [1,1]),
      ] }],
    }],
  };
}
function gauge(slot, title, y, expected) {
  const p = structuredClone(panel(slot));
  p.offset = [180, y];
  const parts = p.controls[0].brass_slot.controls;
  parts[1].caption.text = title;
  if (expected) {
    // A regular tool in this real slot must not report its own wear as progress.
    // Equal maxima are still indistinguishable here. The server checks the item ID.
    const match = '(#item_durability_total_amount = ' + expected + ')';
    for (const field of [parts[2].amount, parts[3].no_wear, parts[4].bar]) {
      const visibility = field.bindings.find(b => b.target_property_name === '#visible');
      visibility.source_property_name = field === parts[3].no_wear ? '(not ' + match + ')' : match;
    }
  }
  return { ...p, ignored: "(not ($kiln_title = 'Kilnbox'))" };
}
function layout(filtered) {
  return {
    namespace: 'chest',
    small_chest_panel: { '$kiln_title': '$container_title' },
    small_chest_panel_top_half: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: [
      { kiln_work: gauge(7, 'WORK', 0, filtered && 20) }, { kiln_heat: gauge(8, 'HEAT', 49, filtered && 30) },
    ] }] },
  };
}

export function files(filtered = true) {
  const uuid = i => '12ae67a4-003c-49e1-acf9-83fdde5398' + (filtered ? '6' : '5') + i;
  const version = [1,0,0];
  const header = n => ({ name: 'Kilnbox ' + (n ? 'RP' : 'BP'), version, uuid: uuid(n),
    description: '1 Clay or sand   2 Stick   3 Product', min_engine_version: [1,26,70] });
  const script = name => readFileSync(new URL(name, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const identifier = 'aw:kilnbox';
  const bp = {
    'manifest.json': { format_version: 2, header: header(0), modules: [
      { type: 'data', uuid: uuid(1), version },
      { type: 'script', uuid: uuid(2), version, language: 'javascript', entry: 'scripts/main.js' },
    ], dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }, { uuid: uuid(3), version }] },
    'scripts/main.js': script('main.js'), 'scripts/step.js': script('step.js'),
    'entities/kiln.json': { format_version: '1.26.70', 'minecraft:entity': {
      description: { identifier, is_spawnable: false, is_summonable: true,
        properties: { 'aw:lit': { type: 'bool', client_sync: true, default: false } } },
      components: {
        'minecraft:inventory': { inventory_size: 27, container_type: 'container', private: false,
          restrict_to_owner: false, can_be_siphoned_from: false },
        'minecraft:collision_box': { width: 1, height: 1.2 },
        'minecraft:physics': { has_gravity: true, has_collision: true },
        'minecraft:health': { value: 20, max: 20 }, 'minecraft:persistent': {},
        'minecraft:type_family': { family: ['aw_kilnbox'] },
        'minecraft:nameable': { always_show: false, allow_name_tag_renaming: false },
      },
    } },
  };
  const rp = {
    'manifest.json': { format_version: 2, header: header(3), modules: [{ type: 'resources', uuid: uuid(4), version }] },
    'entity/kiln.entity.json': { format_version: '1.10.0', 'minecraft:client_entity': { description: {
      identifier, materials: { default: 'entity_alphatest' },
      textures: { default: 'textures/entity/kiln', hot: 'textures/entity/kiln_hot' },
      geometry: { default: 'geometry.kilnbox' }, render_controllers: ['controller.render.kilnbox'],
    } } },
    'models/entity/kiln.geo.json': model(),
    'texts/languages.json': ['en_US','ko_KR'],
    'texts/en_US.lang': 'entity.aw:kilnbox.name=Kilnbox\n',
    'texts/ko_KR.lang': 'entity.aw:kilnbox.name=Kilnbox\n',
    'render_controllers/kiln.json': { format_version: '1.8.0', render_controllers: {
      'controller.render.kilnbox': { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
        textures: ["q.property('aw:lit') ? Texture.hot : Texture.default"] },
    } },
    'textures/entity/kiln.png': texture(false), 'textures/entity/kiln_hot.png': texture(true),
    'ui/chest_screen.json': JSON.parse(JSON.stringify(layout(filtered)).replaceAll('textures/aw_brass/', 'textures/aw_kiln/')),
    'textures/aw_kiln/plate.png': png(92,48,(x,y) => [...(Math.min(x,91-x,y,47-y)<1 ? colors[3] : colors[7]),255]),
    'textures/aw_kiln/bar.png': png(72,4,() => [...colors[6],255]),
    'textures/item_texture.json': { resource_pack_name: 'aw_kiln', texture_name: 'atlas.items', texture_data: {} },
  };
  for (const [name, limit, color] of [['work',20,6],['heat',30,4]]) {
    const id = 'kiln_' + name;
    bp['items/' + name + '.json'] = { format_version: '1.26.0', 'minecraft:item': {
      description: { identifier: 'aw:' + id }, components: {
        'minecraft:icon': id, 'minecraft:max_stack_size': 1, 'minecraft:display_name': { value: 'Kiln ' + name },
        'minecraft:durability': { max_durability: limit },
      },
    } };
    rp['textures/item_texture.json'].texture_data[id] = { textures: 'textures/aw_kiln/' + id };
    rp['textures/aw_kiln/' + id + '.png'] = png(16, 16, (x,y) => {
      const r = Math.hypot(x-7.5,y-7.5);
      if (r>7) return [0,0,0,0];
      return [...colors[r>5 ? color : y===7 || (x===7 && y<7) ? 5 : 0],255];
    });
  }
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(out, filtered = true) {
  mkdirSync(out);
  const addon = {};
  for (const [kind, tree] of Object.entries(files(filtered))) {
    const folder = join(out, kind, 'kilnbox');
    const kit = {};
    for (const [name, value] of Object.entries(tree)) {
      mkdirSync(dirname(join(folder, name)), { recursive: true });
      kit[name] = Buffer.isBuffer(value) ? value : Buffer.from(typeof value === 'string' ? value : JSON.stringify(value));
      writeFileSync(join(folder, name), kit[name]);
    }
    const { uuid: pack_id, version } = tree['manifest.json'].header;
    writeFileSync(join(out, 'world_' + kind + '.json'), JSON.stringify([{ pack_id, version }]));
    addon[kind + '.mcpack'] = zipSync(kit);
  }
  writeFileSync(join(out, 'Kilnbox.mcaddon'), zipSync(addon));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  build(process.argv[2], process.argv[3] !== '--unfiltered');
}
