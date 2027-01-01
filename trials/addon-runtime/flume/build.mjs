import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'lab'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|lab]');
const lab = mode === 'lab';
const name = lab ? 'FlumeLab' : 'Flume';
const uuid = i => '64026bee-aa6b-48c8-bd51-1725cb3b8e' + (lab ? '1' : '0') + i;
const version = [1, 0, 0];
const files = {};
const json = obj => Buffer.from(JSON.stringify(obj, null, 2));
files['manifest.json'] = json({
  format_version: 2,
  header: {
    name, description: lab ? 'Use in disposable flat worlds.' : 'Craft a hopper crate with a chest and a copper ingot.',
    version, uuid: uuid(0), min_engine_version: [1, 26, 70],
  },
  modules: [
    { type: 'data', version, uuid: uuid(1) },
    { type: 'script', version, uuid: uuid(2), language: 'javascript', entry: 'scripts/main.js' },
  ],
  dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
});
const material = texture => ({ texture, render_method: 'opaque' });

function crate(id, title, bridge) {
  files['blocks/' + id + '.json'] = json({
    format_version: '1.26.70',
    'minecraft:block': {
      description: { identifier: 'flume:' + id, menu_category: { category: 'construction' } },
      components: {
        'minecraft:display_name': title,
        'minecraft:geometry': 'minecraft:geometry.full_block',
        'minecraft:material_instances': {
          '*': material('iron_block'), up: material('gold_block'), down: material('lapis_block'),
        },
        'minecraft:movable': { movement_type: 'immovable' },
        'minecraft:destructible_by_mining': { base_time_to_destroy: 1.5 },
        'minecraft:block_entity': { container: { slot_count: 9, title } },
        ...(bridge ? {
          'minecraft:tick': { interval_range: [8, 8], looping: true },
          'flume:route': {},
        } : {}),
      },
    },
  });
}
crate('crate', 'Flume Crate', true);
if (lab) crate('plain', 'Plain Crate', false);
files['recipes/crate.json'] = json({
  format_version: '1.26.70',
  'minecraft:recipe_shapeless': {
    description: { identifier: 'flume:crate' }, tags: ['crafting_table'],
    ingredients: [{ item: 'minecraft:chest' }, { item: 'minecraft:copper_ingot' }],
    unlock: [{ item: 'minecraft:chest' }], result: { item: 'flume:crate', count: 1 },
  },
});

for (const file of ['main.js', 'route.js', ...(lab ? ['lab.js'] : [])]) {
  const script = readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  files['scripts/' + file] = Buffer.from(script + (file === 'main.js' && lab ? "\nimport './lab.js';\n" : ''));
}
mkdirSync(out);
for (const [path, content] of Object.entries(files)) {
  const full = join(out, 'behavior_packs', name, path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
}
writeFileSync(join(out, 'world_behavior_packs.json'), json([{ pack_id: uuid(0), version }]));
writeFileSync(join(out, 'world_resource_packs.json'), '[]');
if (!lab) writeFileSync(join(out, 'Flume.mcpack'), zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) }));
