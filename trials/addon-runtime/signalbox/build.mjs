import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
const index = ['demo', 'lab', 'gate'].indexOf(mode);
if (!out || index === -1) throw Error('Use NEW_DIRECTORY [demo|lab|gate]');
const lab = mode !== 'demo';
const name = ['Signalbox', 'SignalboxLab', 'SignalboxGate'][index];
const uuid = i => 'ca119a91-10bd-49fb-a080-0ad9d6d56f' + index + i;
const version = [1, 0, 0];
const json = v => Buffer.from(JSON.stringify(v, null, 2));
const files = {};
files['manifest.json'] = json({
  format_version: 2, header: {
    name, uuid: uuid(0), version, min_engine_version: [1, 26, 70],
    description: lab ? 'Test worlds only' : 'Power the box to swap its two end slots.',
  },
  modules: [
    { type: 'data', uuid: uuid(1), version },
    { type: 'script', uuid: uuid(2), version, language: 'javascript', entry: 'scripts/main.js' },
  ],
  dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
});
function make(id, title, visible) {
  const relay = id === 'relay';
  const container = { slot_count: 9, title };
  if (visible !== undefined) container.show_ui_on_interaction = visible;
  files['blocks/' + id + '.json'] = json({
    format_version: '1.26.70',
    'minecraft:block': {
      description: {
        identifier: 'signalbox:' + id, menu_category: { category: 'construction' },
        ...(lab ? { states: { 'signalbox:lamp': [false, true] } } : {}),
      },
      components: {
        'minecraft:display_name': title,
        'minecraft:geometry': 'minecraft:geometry.full_block',
        'minecraft:material_instances': {
          '*': { texture: relay ? 'lapis_block' : 'iron_block', render_method: 'opaque' },
          up: { texture: 'redstone_block', render_method: 'opaque' },
        },
        'minecraft:movable': { movement_type: 'immovable' },
        'minecraft:destructible_by_mining': { base_time_to_destroy: 1.5 },
        'minecraft:block_entity': { dynamic_properties: true, container },
        'minecraft:redstone_consumer': { min_power: 0, propagates_power: false },
        ...(relay ? { 'signalbox:route': {} } : {}),
        ...(lab ? { 'signalbox:watch': {} } : {}),
      },
      ...(lab ? { permutations: [
        { condition: "q.block_state('signalbox:lamp') == true", components: { 'minecraft:light_emission': 12 } },
      ] } : {}),
    },
  });
}
make('relay', 'Signal Box');
if (lab) make('control', 'Signal Control');
if (mode === 'gate') {
  make('visible', 'Shown', true);
  make('hidden', 'Hidden', false);
}
files['recipes/relay.json'] = json({
  format_version: '1.26.70',
  'minecraft:recipe_shapeless': {
    description: { identifier: 'signalbox:relay' }, tags: ['crafting_table'],
    ingredients: [{ item: 'minecraft:chest' }, { item: 'minecraft:repeater' }],
    unlock: [{ item: 'minecraft:chest' }], result: { item: 'signalbox:relay', count: 1 },
  },
});
for (const file of ['main.js', ...(lab ? ['lab.js'] : [])]) {
  let source = readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  if (file === 'main.js' && lab) source += "\nimport './lab.js';\n";
  if (file === 'lab.js') source = source.replace('SB_PROBE', 'SB_' + mode.toUpperCase());
  files['scripts/' + file] = Buffer.from(source);
}
mkdirSync(dirname(out), { recursive: true });
mkdirSync(out);
for (const [path, content] of Object.entries(files)) {
  const full = join(out, 'behavior_packs', name, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}
writeFileSync(join(out, 'world_behavior_packs.json'), json([{ pack_id: uuid(0), version }]));
writeFileSync(join(out, 'world_resource_packs.json'), '[]');
if (!lab) writeFileSync(join(out, 'Signalbox.mcpack'), zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) }));
