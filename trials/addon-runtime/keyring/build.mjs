import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';
import { unlockList } from './expand.mjs';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'lab', 'grants'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|grants|lab]');
const lab = mode === 'lab';
const grants = mode === 'grants';
const name = lab ? 'KeyringLab' : grants ? 'KeyringLimited' : 'Keyring';
const uuid = lab ? '0b8d967d-0c0b-474b-960f-0f416416d70e' :
  grants ? '1d48b717-c3d4-4cf6-9585-283faeffb7e5' : '4e0c348c-e4d2-4640-8af8-213f2d38165e';
const version = [1, 0, 0];
const manifest = {
  format_version: 2,
  header: {
    name, uuid, version, min_engine_version: [1, 26, 70],
    description: lab ? 'Disposable worlds only. Tests recipe status.' :
      grants ? 'For recipesUnlock and doLimitedCrafting both enabled. Use only one Keyring pack.' :
        'Learn a name tag recipe from a trail token or shelf. Use only one Keyring pack.',
  },
  modules: [
    { type: 'data', uuid: lab ? '7e145705-36ee-43d7-aec4-1224a75ca37f' :
      grants ? 'd2e4bc19-c23f-4976-92b6-3475deb48a69' : 'e34d0e31-b3ae-4450-b674-bcd2b1653a86', version },
  ],
};
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const files = {};
const tag = 'keyring:trail';
const group = [];
for (const [key, icon] of [['amber', 'gold_nugget'], ['blue', 'diamond']]) {
  const item = {
    format_version: '1.26.70',
    'minecraft:item': {
      description: { identifier: 'keyring:' + key },
      components: {
        'minecraft:icon': icon, 'minecraft:display_name': { value: 'Trail token • ' + key },
        'minecraft:tags': { tags: [tag] },
      },
    },
  };
  group.push(item);
  files['items/' + key + '.json'] = JSON.stringify(item);
}
const block = {
  format_version: '1.26.70',
  'minecraft:block': {
    description: { identifier: 'keyring:post' },
    components: {
      'minecraft:tags': [tag], 'minecraft:geometry': 'minecraft:geometry.full_block',
      'minecraft:display_name': 'Trail shelf',
      'minecraft:material_instances': { '*': { texture: 'bookshelf', render_method: 'opaque' } },
    },
  },
};
group.push(block);
files['blocks/post.json'] = JSON.stringify(block);
const items = (...ids) => ids.map(item => ({ item }));
const always = { context: 'AlwaysUnlocked' };
function recipe(id, ingredients, result, unlock, version = '1.26.70') {
  files['recipes/' + id + '.json'] = JSON.stringify({
    format_version: version,
    'minecraft:recipe_shapeless': {
      description: { identifier: 'keyring:' + id }, tags: ['crafting_table'],
      ingredients, unlock, result: { item: result },
    },
  });
}
recipe('label', items('minecraft:paper', 'minecraft:string'), 'minecraft:name_tag', unlockList(group, tag));
if (lab) {
  manifest.modules.push({ type: 'script', language: 'javascript', version,
    uuid: '9d1cb9ac-afad-4bc6-a6dc-bbf48f8fb37d', entry: 'scripts/lab.js' });
  manifest.dependencies = [{ module_name: '@minecraft/server', version: '2.12.0' }];
  files['scripts/lab.js'] = read('lab.js');
  for (const [id, second, result, unlock, version] of [
    ['tag', 'stick', 'cookie', [{ tag }]],
    ['old', 'bone', 'apple', [{ tag }], '1.20.10'],
    ['specific', 'coal', 'gold_ingot', items('keyring:amber')],
    ['block', 'brick', 'iron_ingot', items('keyring:post')],
    ['planks', 'flint', 'emerald', [{ tag: 'minecraft:planks' }]],
    ['oak', 'leather', 'bread', items('minecraft:oak_planks')],
    ['always', 'sugar', 'diamond', always],
    ['never', 'clay_ball', 'rabbit_hide', items('minecraft:nether_star')],
  ]) recipe(id, items('minecraft:paper', 'minecraft:' + second), 'minecraft:' + result, unlock, version);
  recipe('material', [{ tag }, { item: 'minecraft:feather' }], 'minecraft:compass', always);
  recipe('boards', [{ tag: 'minecraft:planks' }, { item: 'minecraft:feather' }], 'minecraft:clock', always);
} else {
  recipe('post', items('minecraft:stick', 'minecraft:brick'), 'keyring:post', items('minecraft:brick'));
  recipe('journal', items('minecraft:paper', 'minecraft:leather'), 'minecraft:book', [{ tag }]);
  for (const [id, ore] of [['amber', 'gold_nugget'], ['blue', 'lapis_lazuli']]) {
    recipe(id, items('minecraft:stick', 'minecraft:' + ore), 'keyring:' + id, items('minecraft:' + ore));
  }
}
if (grants) {
  manifest.modules.push({ type: 'script', language: 'javascript', version,
    uuid: '0759b4c0-3586-4ee5-b4b2-4826da062bf8', entry: 'scripts/grant.js' });
  manifest.dependencies = [{ module_name: '@minecraft/server', version: '2.12.0' }];
  files['scripts/grant.js'] = read('grant.js');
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
if (!lab) writeFileSync(join(out, name + '.mcpack'), zipSync(pack, { level: 9, mtime: new Date(2026, 0, 1) }));
