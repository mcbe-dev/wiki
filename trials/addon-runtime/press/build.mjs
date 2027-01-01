import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'lab'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|lab]');
const lab = mode === 'lab';
const name = lab ? 'CrumbLab' : 'Crumb';
const uuid = lab ? '2e84d9e1-45dc-457d-a94c-9a973b21a1a2' : '41cae04d-808d-4504-818b-c3a923dea722';
const version = [1, 0, 0];
const manifest = {
  format_version: 2,
  header: {
    name, uuid, version, min_engine_version: [1, 26, 70],
    description: lab ? 'Lab only, replaces inventory and test blocks.' : 'Cookies with returned bowls and bottles',
  },
  modules: [
    { type: 'data', uuid: lab ? '09049658-b284-497a-a2c8-7f58e7f05a8d' : 'd03b5c94-a534-4d2d-b7eb-aac0a234508c', version },
  ],
};
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const files = {
  'recipes/press.json': read('press.json'),
  'recipes/twin.json': read('twin.json'),
};
if (lab) {
  manifest.modules.push({
    type: 'script', language: 'javascript', uuid: '5bc10b19-7a06-47e6-b55f-20298233c548', version, entry: 'scripts/lab.js',
  });
  manifest.dependencies = [{ module_name: '@minecraft/server', version: '2.12.0' }];
  files['scripts/lab.js'] = read('lab.js');
  const press = JSON.parse(files['recipes/press.json'])['minecraft:recipe_shaped'];
  const { tags, unlock, pattern, key, result } = press;
  files['recipes/single.json'] = JSON.stringify({
    format_version: '1.20.10',
    'minecraft:recipe_shaped': {
      description: { identifier: 'crumb:single' }, tags, unlock, pattern,
      key: { ...key, C: { item: 'minecraft:sugar' } }, result: result[0],
    },
  });
  files['recipes/loose.json'] = JSON.stringify({
    format_version: '1.20.10',
    'minecraft:recipe_shapeless': {
      description: { identifier: 'crumb:loose' }, tags, unlock,
      ingredients: [key.B, { item: 'minecraft:sweet_berries' }, key.W, key.H], result,
    },
  });
}
files['manifest.json'] = JSON.stringify(manifest, null, 2);
mkdirSync(out);
const root = join(out, 'behavior_packs', name);
const pack = {};
for (const [file, content] of Object.entries(files)) {
  const dest = join(root, file);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
  pack[file] = Buffer.from(content);
}
writeFileSync(join(out, 'world_behavior_packs.json'), JSON.stringify([{ pack_id: uuid, version }]));
writeFileSync(join(out, 'world_resource_packs.json'), '[]');
if (!lab) writeFileSync(join(out, 'Crumb.mcpack'), zipSync(pack, { level: 9 }));
