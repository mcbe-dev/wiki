import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
const lab = mode === 'lab';
if (!out || (!lab && mode !== 'demo')) throw Error('Use NEW_DIRECTORY [demo|lab]');
const name = lab ? 'VitrineLab' : 'Vitrine';
const uuid = i => 'f1ccfa5c-4ddf-44aa-91ed-f76fc70078' + Number(lab) + i;
const version = [1, 0, 0];
const json = v => Buffer.from(JSON.stringify(v, null, 2));
const files = {};
files['manifest.json'] = json({
  format_version: 2, header: {
    name, uuid: uuid(0), version, min_engine_version: [1, 26, 70],
    description: lab ? 'Disposable test worlds only' : 'Place display glass. Use an iron nugget to reclaim your own panels.',
  },
  modules: [
    { type: 'data', uuid: uuid(1), version },
    { type: 'script', uuid: uuid(2), version, language: 'javascript', entry: 'scripts/main.js' },
  ],
  dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
});
files['blocks/case.json'] = json({
  format_version: '1.26.70',
  'minecraft:block': {
    description: { identifier: 'vitrine:case', menu_category: { category: 'construction' } },
    components: {
      'minecraft:display_name': 'Display Glass',
      'minecraft:geometry': 'minecraft:geometry.full_block',
      'minecraft:material_instances': { '*': { texture: 'glass', render_method: 'alpha_test' } },
      'minecraft:light_dampening': 0,
      'minecraft:destructible_by_mining': false,
      'minecraft:destructible_by_explosion': false,
      'minecraft:movable': { movement_type: 'immovable' },
      'minecraft:block_entity': { dynamic_properties: true },
      'vitrine:unlock': {},
    },
  },
});
files['recipes/case.json'] = json({
  format_version: '1.26.70',
  'minecraft:recipe_shapeless': {
    description: { identifier: 'vitrine:case' },
    tags: ['crafting_table'],
    unlock: [{ item: 'minecraft:glass' }],
    ingredients: [{ item: 'minecraft:glass' }, { item: 'minecraft:iron_nugget' }],
    result: { item: 'vitrine:case', count: 1 },
  },
});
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
if (!lab) writeFileSync(join(out, 'Vitrine.mcpack'), zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) }));
