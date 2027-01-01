import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { badge, texture, view } from './card.mjs';
import { gate } from './gate.mjs';

export const stages = ['demo', 'gate', 'invalid', 'older'];
export const tests = {
  dur: 'minecraft:durability', dmg: 'minecraft:damage', mod: 'lens:imprint',
  icon: 'minecraft:icon', tags: 'minecraft:tags', food: 'minecraft:food',
  bare: 'durability', title: 'minecraft:display_name', stack: 'minecraft:max_stack_size',
};
const tag = { 'minecraft:tags': { tags: ['lens:marked'] } };
const durable = { 'minecraft:durability': { max_durability: 23 } };
const attack = { 'minecraft:damage': 7 };
const signature = { 'lens:imprint': { rank: 3 } };
export const samples = {
  plain: {}, mark: tag, tool: durable, blade: attack, seal: signature,
  field: { ...tag, ...durable, ...attack, ...signature },
};
export const rows = [
  ['LENS'], ['ITEM'], ['EMPTY'], ['PLAIN', 'lens:plain'], ['TAG', 'lens:mark'],
  ['TOOL', 'lens:tool'], ['BLADE', 'lens:blade'], ['SEAL', 'lens:seal'], ['FIELD', 'lens:field'],
  ['OFF', null, 'lens:field'], ['MIXED', 'lens:mark', 'lens:field'],
  ['SWORD', 'minecraft:iron_sword'], ['APPLE', 'minecraft:apple'],
];

function subject(stage) {
  const properties = { 'lens:row': { type: 'int', range: [0, rows.length - 1], default: 0, client_sync: true } };
  const sequence = [];
  for (const [name, value] of Object.entries(tests)) {
    const key = 'lens:' + name;
    properties[key] = { type: 'bool', default: false, client_sync: true };
    sequence.push({ filters: { test: 'has_item_with_component', subject: 'self', value }, set_property: { [key]: true } });
  }
  for (const key of ['js_dur', 'js_dmg', 'js_mod', 'checked']) {
    properties['lens:' + key] = { type: 'bool', default: false, client_sync: true };
  }
  sequence.push({ set_property: { 'lens:checked': true } });
  const held = [...new Set(rows.flatMap(([, a, b]) => [a, b]).filter(Boolean))];
  return { format_version: stage === 'older' ? '1.21.120' : '1.21.130', 'minecraft:entity': {
    description: { identifier: 'lens:card', is_summonable: true, is_spawnable: false, properties },
    components: {
      'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:collision_box': { width: 0.1, height: 0.1 },
      'minecraft:equippable': { slots: [0, 1].map(slot => ({ slot, accepted_items: held })) },
    },
    events: { 'lens:check': { sequence } },
  } };
}

const version = [1, 0, 0];
function manifest(role, uuid, modules) {
  return { format_version: 2, header: {
    name: 'Hand Lens ' + role, description: 'Read equipment on a board', uuid, version, min_engine_version: [1, 26, 70],
  }, modules: modules.map(m => ({ ...m, version })) };
}
const resource = manifest('RP', '57e72fbc-3874-44d9-a196-89b4cc7f2f5d', [
  { type: 'resources', uuid: '811f5c74-9e25-43a7-893b-06f30e005b58' },
]);
const behavior = manifest('BP', '5613c097-396c-47ac-90f3-eba19f32232d', [
  { type: 'data', uuid: '2055beb5-b5b5-41f5-a233-30d7a9afc178' },
  { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: '8d830508-c30d-49e1-b679-949e4af49170' },
]);
behavior.dependencies = [{ uuid: resource.header.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }];
const gateResource = manifest('Lamp RP', '0e507c4b-d208-427a-b4cd-5e2d6b025ec6', [
  { type: 'resources', uuid: '994264eb-5ca8-4160-a942-58726cbad7b4' },
]);
const gateBehavior = manifest('Lamp BP', '489aa687-3b0b-42af-b61b-727d3db6d3e4', [
  { type: 'data', uuid: '42ecdd68-2ed7-4fc7-b92a-082c0dec992a' },
]);
gateBehavior.dependencies = [{ uuid: gateResource.header.uuid, version }];
for (const pack of [gateBehavior, gateResource]) pack.header.description = 'Data-driven item component check';

export function build(stage, out) {
  if (!stages.includes(stage)) throw Error('Use ' + stages.join(', '));
  mkdirSync(out);
  const files = {};
  function write(file, data) {
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    const target = join(out, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/lens/' + file, data); };
  const rp = (file, data) => { files['RP/' + file] = write('resource_packs/lens/' + file, data); };
  const behaviorPack = stage === 'gate' ? gateBehavior : behavior;
  const resourcePack = stage === 'gate' ? gateResource : resource;
  bp('manifest.json', behaviorPack);
  rp('manifest.json', resourcePack);
  for (const [name, pack] of [['behavior', behaviorPack], ['resource', resourcePack]]) {
    write('world_' + name + '_packs.json', [{ pack_id: pack.header.uuid, version }]);
  }
  if (stage === 'gate') {
    gate(bp, rp);
    write('hand-lens-lamp.mcaddon', zipSync(files));
    return;
  }
  const atlas = {};
  for (const [index, [name, fields]] of Object.entries(samples).entries()) {
    const key = 'lens_' + name;
    bp('items/' + name + '.json', { format_version: '1.26.70', 'minecraft:item': {
      description: { identifier: 'lens:' + name, menu_category: { category: 'items' } },
      components: {
        'minecraft:icon': key, 'minecraft:display_name': { value: 'Lens ' + name },
        'minecraft:allow_off_hand': true, 'minecraft:max_stack_size': 1, ...fields,
      },
    } });
    atlas[key] = { textures: 'textures/items/' + key };
    rp(atlas[key].textures + '.png', badge(index));
  }
  rp('textures/item_texture.json', { resource_pack_name: 'lens', texture_name: 'atlas.items', texture_data: atlas });
  bp('entities/card.json', subject(stage));
  bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
  bp('scripts/cases.js', 'export const { rows, tests, stage } = ' + JSON.stringify({ rows, tests, stage }, null, 2) + ';\n');
  const { geometry, controller, client } = view(rows, stage === 'invalid');
  rp('models/entity/card.geo.json', geometry);
  rp('entity/card.entity.json', client);
  rp('render_controllers/card.json', controller);
  rows.forEach(([label], i) => rp('textures/entity/lens_' + i + '.png', texture(label, i)));
  if (stage === 'demo') write('hand-lens.mcaddon', zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <demo|gate|invalid|older> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
