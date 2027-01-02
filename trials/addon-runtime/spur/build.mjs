import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
const lab = mode === 'lab';
if (!out || (!lab && mode !== 'demo')) throw Error('Use NEW_DIRECTORY [demo|lab]');
const name = lab ? 'SpurLab' : 'Spur';
const uuid = i => '97bd61b3-2d49-42cb-aee9-74e8328700' + Number(lab) + i;
const version = [1, 0, 0];
const json = v => Buffer.from(JSON.stringify(v, null, 2));
const files = {};
files['manifest.json'] = json({
  format_version: 2, header: {
    name, uuid: uuid(0), version, min_engine_version: [1, 26, 70],
    description: lab ? 'Disposable test worlds only' : 'Use the selector with an empty hand to turn its output.',
  },
  modules: [
    { type: 'data', uuid: uuid(1), version },
    { type: 'script', uuid: uuid(2), version, language: 'javascript', entry: 'scripts/main.js' },
  ],
  dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
});
const producer = (power, face = 'east', strong = face, relative = false) => ({
  'minecraft:redstone_producer': {
    power, connected_faces: Array.isArray(face) ? face : [face],
    ...(strong ? { strongly_powered_face: strong } : {}), transform_relative: relative,
  },
});
const material = texture => ({ texture, render_method: 'opaque' });
function make(id, component, variants = [], texture = 'lapis_block') {
  files['blocks/' + id + '.json'] = json({
    format_version: '1.26.70',
    'minecraft:block': {
      description: {
        identifier: 'spur:' + id, menu_category: { category: 'construction' },
        ...(variants.length ? { states: { 'spur:step': [0, ...variants.map((v, i) => i + 1)] } } : {}),
      },
      components: {
        'minecraft:display_name': 'Spur ' + id,
        'minecraft:geometry': 'minecraft:geometry.full_block',
        'minecraft:material_instances': { '*': material(texture) },
        'minecraft:destructible_by_mining': { base_time_to_destroy: 1.5 },
        ...component,
      },
      ...(variants.length ? { permutations: variants.map((v, i) => ({
        condition: "q.block_state('spur:step') == " + (i + 1), components: v,
      })) } : {}),
    },
  });
}
const sides = ['east', 'south', 'west', 'north'];
const metals = ['redstone_block', 'gold_block', 'emerald_block', 'diamond_block'];
make('selector', {
  ...producer(0, sides, null),
  'minecraft:display_name': 'Spur Selector',
  'minecraft:loot': 'loot_tables/blocks/selector.json',
  'spur:select': {},
}, sides.map((side, i) => ({
  ...producer(15, side),
  'minecraft:material_instances': {
    '*': material('lapis_block'), up: material(metals[i]), [side]: material('glowstone'),
  },
  'minecraft:light_emission': 8,
})));
files['loot_tables/blocks/selector.json'] = json({ pools: [
  { rolls: 1, entries: [{ type: 'item', name: 'spur:selector', weight: 1 }] },
] });
files['recipes/selector.json'] = json({
  format_version: '1.26.70',
  'minecraft:recipe_shapeless': {
    description: { identifier: 'spur:selector' },
    tags: ['crafting_table'],
    unlock: [{ item: 'minecraft:lever' }],
    ingredients: ['lever', 'redstone_block', 'iron_ingot'].map(id => ({ item: 'minecraft:' + id })),
    result: { item: 'spur:selector', count: 1 },
  },
});
if (lab) {
  const consumer = propagates_power => ({
    'minecraft:redstone_consumer': { min_power: 0, propagates_power }, 'spur:input': {},
  });
  const conductor = redstone_conductor => ({ 'minecraft:redstone_conductivity': { redstone_conductor } });
  const rotation = { 'minecraft:transformation': { rotation: [0, 90, 0] } };
  make('plain', {});
  make('input', consumer(false));
  make('pass', consumer(true));
  make('solid', conductor(true));
  make('opaque', { ...consumer(false), ...conductor(true) });
  make('both', { ...consumer(true), ...conductor(true) });
  make('insulated', { ...consumer(false), ...conductor(false) });
  make('off', producer(0));
  make('east', producer(15));
  make('west', producer(15, 'west'));
  make('weak', producer(9, 'east', null));
  make('split', producer(8, 'east', 'north'));
  make('cross', producer(10, ['east', 'west'], 'east'));
  make('turn', { ...producer(11, 'east', 'east', true), ...rotation });
  make('fixed', { ...producer(11), ...rotation });
  make('pivot', producer(15), [producer(15, 'west'), producer(0, 'west'), producer(7, 'west'), producer(3)]);
  make('spin', producer(15, 'east', 'east', true), [{ ...producer(15, 'east', 'east', true), ...rotation }]);
}
files['scripts/main.js'] = readFileSync(new URL('./main.js', import.meta.url));
if (lab) {
  files['scripts/lab.js'] = readFileSync(new URL('./lab.js', import.meta.url));
  files['scripts/main.js'] = Buffer.concat([files['scripts/main.js'], Buffer.from("\nimport './lab.js';\n")]);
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
if (!lab) writeFileSync(join(out, 'Spur.mcpack'), zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) }));
