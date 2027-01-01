import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zipSync } from 'fflate';

const [, , mode, dir] = process.argv;
if (!['lab', 'guide'].includes(mode) || !dir) throw Error('Use lab|guide and a new folder.');
const lab = mode === 'lab';
const version = [1, 0, 0];
const [uuid, data, js] = lab
  ? ['45f15fa3-625a-420d-83ba-33c3092be66b', '1dccc3d6-a164-47c0-bb38-20543f6246f5', 'cd86d975-d82c-4c1e-8b6d-4dc15dec8403']
  : ['42bfda84-8bed-47b9-92df-b389d34c537a', '193be1b0-0766-4464-a9dd-b156bd72e7cf', '7063c089-29c6-416a-aa89-6701995f24c0'];
const files = {};
const json = value => Buffer.from(JSON.stringify(value, null, 2));
files['manifest.json'] = json({
  format_version: 2,
  header: { name: 'Parcel ' + mode, description: 'Block data and storage', uuid, version, min_engine_version: [1,26,70] },
  modules: [{ type: 'data', uuid: data, version }, { type: 'script', uuid: js, language: 'javascript', entry: 'scripts/main.js', version }],
  dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
});
const dataOnly = { dynamic_properties: true };
const container = { slot_count: 9, title: 'Parcel Depot' };
for (const [name, entity] of Object.entries({
  seal: dataOnly,
  depot: { ...dataOnly, container },
  mast: dataOnly,
  ...(lab ? {
    older: dataOnly, stable: dataOnly, plain: null, empty: {}, optout: { dynamic_properties: false }, storage: { container },
    untitled: { container: { slot_count: 9 } },
  } : {}),
})) {
  const mast = name === 'mast';
  const identifier = 'parcel:' + name;
  const description = {
    identifier, menu_category: { category: 'construction' },
    states: { 'parcel:on': [false,true] },
    ...(mast ? { traits: { 'minecraft:multi_block': { enabled_states: ['minecraft:multi_block_part'], parts: 2, direction: 'up' } } } : {}),
  };
  files['blocks/' + name + '.json'] = json({
    format_version: ({ older:'1.26.40', stable:'1.26.50' })[name] ?? '1.26.70',
    'minecraft:block': {
      description,
      components: {
        'minecraft:movable': { movement_type: 'immovable' },
        ...(entity ? { 'minecraft:block_entity': entity } : {}),
        ...(name === 'depot' && lab ? { 'parcel:power': {}, 'minecraft:redstone_consumer': { min_power: 0, propagates_power: false } } : {}),
        'parcel:watch': {},
      },
      permutations: [{ condition: "q.block_state('parcel:on') == true", components: { 'minecraft:light_emission': 15 } }],
    },
  });
}
files['scripts/main.js'] = readFileSync(new URL(mode + '.js', import.meta.url));
mkdirSync(dir);
for (const [path, bytes] of Object.entries(files)) {
  const full = join(dir, 'behavior_packs/parcel', path);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, bytes);
}
writeFileSync(join(dir, 'world_behavior_packs.json'), json([{ pack_id: uuid, version }]));
writeFileSync(join(dir, 'world_resource_packs.json'), '[]');
if (!lab) writeFileSync(join(dir, 'Parcel.mcpack'), zipSync(files));
