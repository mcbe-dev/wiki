import { dirname, join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

const json = data => Buffer.from(JSON.stringify(data, null, 2) + '\n');
const source = file => readFileSync(new URL('./heart-desk/' + file, import.meta.url));
const uuid = id => 'd5a45fb4-e2c0-46d1-9b12-1cb2ccbc100' + id;
const version = [1, 0, 0];

function item(identifier, icon, name) {
  return json({
    format_version: '1.21.90',
    'minecraft:item': {
      description: { identifier, ...(identifier === 'aw:heart_book' ? { menu_category: { category: 'items' } } : {}) },
      components: {
        'minecraft:icon': icon,
        'minecraft:display_name': { value: name },
        'minecraft:max_stack_size': 1,
        'minecraft:glint': true,
      },
    },
  });
}

function files(lab) {
  const base = lab ? 4 : 1;
  const pack = {
    'manifest.json': json({
      format_version: 2,
      header: {
        name: lab ? 'Heart Desk Lab' : 'Heart Desk',
        description: 'Use the Heart Book to withdraw a token or read the recipe.',
        uuid: uuid(base), version, min_engine_version: [1, 26, 70],
      },
      modules: [
        { type: 'data', uuid: uuid(base + 1), version },
        { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: uuid(base + 2), version },
      ],
      dependencies: [
        { module_name: '@minecraft/server', version: '2.12.0' },
        { module_name: '@minecraft/server-ui', version: '2.4.0' },
      ],
    }),
    'items/book.json': item('aw:heart_book', 'book_normal', '하트 보관함 / Heart Book'),
    'items/token.json': item('aw:heart_token', 'heart_of_the_sea', '하트 토큰 / Heart Token'),
    'recipes/name_tag.json': json({
      format_version: '1.21.90',
      'minecraft:recipe_shapeless': {
        description: { identifier: 'aw:heart_name_tag' },
        tags: ['crafting_table'],
        unlock: [{ item: 'aw:heart_token' }],
        ingredients: [{ item: 'aw:heart_token' }, { item: 'minecraft:paper' }],
        result: { item: 'minecraft:name_tag', count: 1 },
      },
    }),
    'scripts/main.js': lab ? source('lab.js') : Buffer.from('import { install } from "./desk.js";\ninstall();\n'),
    'scripts/desk.js': source('desk.js'),
    'scripts/withdraw.js': source('withdraw.js'),
  };
  return pack;
}

export function build(output) {
  mkdirSync(output);
  writeFileSync(join(output, 'HeartDesk.mcpack'), zipSync(files(false)), { flag: 'wx' });
  for (const name of ['desk', 'desklab']) {
    const folder = join(output, name);
    const pack = files(name === 'desklab');
    for (const [file, data] of Object.entries(pack)) {
      const dest = join(folder, 'behavior_packs', 'heartdesk', file);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, data, { flag: 'wx' });
    }
    const { header } = JSON.parse(pack['manifest.json']);
    writeFileSync(join(folder, 'world_behavior_packs.json'), json([{ pack_id: header.uuid, version }]));
    writeFileSync(join(folder, 'world_resource_packs.json'), json([]));
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || process.argv.length !== 3) throw Error('Usage: node heart-desk.mjs <new-output-folder>');
  build(process.argv[2]);
}
