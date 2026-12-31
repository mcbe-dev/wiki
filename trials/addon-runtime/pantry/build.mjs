import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';
import { contest } from './contest.mjs';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'lab', 'a', 'b', 'c', 'd'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|lab|a|b|c|d]');
const lab = mode !== 'demo';
const name = lab ? 'PantryLab' : 'Pantry';
const uuid = ({
  a: 'adce257a-a754-496f-9d00-405e99629d94', b: 'ba1f31e2-8fbb-47b5-b14b-49f25aa7b7d6',
  c: 'eb74f380-4af2-4ba5-9eed-9499a025d1e1', d: '4ba7b369-220f-440a-ae3d-09a71ee09222',
})[mode]
  ?? (lab ? 'cfcf3cf5-d72a-4635-aa47-593a420f080b' : '5716fffd-7caf-4707-b116-2ef1d5b1bd32');
const version = [1, 0, 0];
const manifest = {
  format_version: 2,
  header: {
    name, uuid, version, min_engine_version: [1, 26, 70],
    description: lab ? 'Replaces blocks in a disposable flat world.' : 'Use a book on a crafter to preview the first result.',
  },
  modules: [
    { type: 'data', uuid: lab ? 'c222497d-380c-4366-b37f-034b572f9f61' : '1ab36366-9cf3-427b-890c-8af8b2143986', version },
    { type: 'script', language: 'javascript', uuid: lab ? '6f23c792-6af6-4aa0-ae03-62d48c51973e' : 'fb6d6f1b-947d-4d9f-899f-c55942d201d1',
      version, entry: lab ? 'scripts/lab.js' : 'scripts/main.js' },
  ],
  dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
};
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const files = { 'scripts/main.js': read('main.js'), 'manifest.json': JSON.stringify(manifest, null, 2) };
if (mode === 'lab') {
  files['scripts/lab.js'] = read('lab.js');
  files['scripts/sample.js'] = read('sample.js');
  files['recipes/press.json'] = read('../press/press.json');
  files['recipes/twin.json'] = read('../press/twin.json');
  files['items/ticket.json'] = JSON.stringify({
    format_version: '1.26.70',
    'minecraft:item': {
      description: { identifier: 'pantry:ticket' },
      components: { 'minecraft:icon': 'paper', 'minecraft:display_name': { value: 'Pantry Ticket' } },
    },
  });
  for (const [key, a, b, result, count] of [
    ['stamp', 'minecraft:paper', 'minecraft:bowl', 'pantry:ticket', 2],
    ['redeem', 'pantry:ticket', 'minecraft:bowl', 'minecraft:cookie', 3],
  ]) {
    files['recipes/' + key + '.json'] = JSON.stringify({
      format_version: '1.20.10',
      'minecraft:recipe_shapeless': {
        description: { identifier: 'pantry:' + key }, tags: ['crafting_table'],
        unlock: { context: 'AlwaysUnlocked' }, ingredients: [{ item: a }, { item: b }], result: { item: result, count },
      },
    });
  }
} else if (lab) {
  contest(files, read, mode);
}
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
if (!lab) writeFileSync(join(out, 'Pantry.mcpack'), zipSync(pack, { level: 9 }));
