import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['lab', 'demo'].includes(mode)) throw Error('Use NEW_DIRECTORY [lab|demo]');
const lab = mode === 'lab';
const version = [1, 0, 0];
const name = lab ? 'SiftLab' : 'Sift';
const uuid = lab ? '9d9124ed-66af-479e-b37d-f74cce7d301b' : 'cd14058f-2e8b-4c05-a6ef-72bf7935194e';
const manifest = {
  format_version: 2,
  header: {
    name, description: lab ? 'Inventory reset test. Disposable single-player world only.' : 'Run /sift:filter to leave selected item types on the ground.',
    uuid, version, min_engine_version: [1, 26, 70],
  },
  modules: [
    { type: 'data', uuid: lab ? 'caad59c4-be11-4070-a041-ad1fc7b93fca' : '68076409-93f1-4019-97b1-b4f4499a8cf9', version },
    {
      type: 'script', language: 'javascript', entry: 'scripts/main.js',
      uuid: lab ? '46594363-f587-45a4-9c76-f5ed2cc65179' : '1d20dfb2-f1f8-4db6-ae7a-72ea4ad30803', version,
    },
  ],
  dependencies: [
    { module_name: '@minecraft/server', version: '2.12.0' },
    { module_name: '@minecraft/server-ui', version: '2.4.0' },
  ],
};
const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const files = {
  'manifest.json': JSON.stringify(manifest, null, 2),
  'scripts/main.js': read('main.js') + (lab ? "\nimport './lab.js';\n" : ''),
};
if (lab) files['scripts/lab.js'] = read('lab.js');
mkdirSync(out);
const root = join(out, 'behavior_packs', name);
mkdirSync(join(root, 'scripts'), { recursive: true });
const archive = {};
for (const [file, data] of Object.entries(files)) {
  const buffer = Buffer.from(data);
  writeFileSync(join(root, file), buffer);
  archive[file] = buffer;
}
writeFileSync(join(out, 'world_behavior_packs.json'), JSON.stringify([{ pack_id: uuid, version }]));
writeFileSync(join(out, 'world_resource_packs.json'), '[]');
if (!lab) writeFileSync(join(out, 'Sift.mcpack'), zipSync(archive, { level: 9 }));
