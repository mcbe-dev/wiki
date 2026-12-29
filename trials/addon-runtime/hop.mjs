import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

export function hopFiles(mode = 'demo') {
  if (!['lab', 'demo'].includes(mode)) throw Error('Choose lab or demo');
  const files = new Map();
  const root = 'behavior_packs/hop/';
  const version = [1, 0, 0];
  const ids = [
    'b94f8250-6597-4334-80f3-73afc515d0e4',
    'ff3fcdf7-c234-452b-85ff-44e138feccdd',
    '79e55b26-ab03-450c-b5d6-5157d7b77733',
  ];
  const put = (key, data) =>
    files.set(key, Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n'));
  put(root + 'manifest.json', {
    format_version: 2,
    header: {
      name: mode === 'lab' ? 'Hop Lab' : 'Skylark',
      description: 'Second jump or a forward air dash',
      uuid: ids[0],
      version,
      min_engine_version: [1, 26, 70],
    },
    modules: [
      { type: 'data', uuid: ids[1], version },
      { type: 'script', uuid: ids[2], version, language: 'javascript', entry: 'scripts/main.js' },
    ],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
  });
  put('world_behavior_packs.json', [{ pack_id: ids[0], version }]);
  put('world_resource_packs.json', []);
  const script = (name) =>
    readFileSync(new URL('./hop-' + name + '.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  put(root + 'scripts/core.js', script('core'));
  put(root + 'scripts/main.js', script(mode));
  if (mode === 'demo') {
    for (const name of ['jump', 'dash', 'off']) {
      const rows = ['tag @s remove aw:hop_jump', 'tag @s remove aw:hop_dash'];
      if (name !== 'off') rows.push('tag @s add aw:hop_' + name);
      rows.push('titleraw @s actionbar ' + JSON.stringify({ rawtext: [{ text: 'Skylark  |  ' + name }] }));
      put(root + 'functions/hop/' + name + '.mcfunction', rows.join('\n') + '\n');
    }
  }
  return files;
}
export function writeHop(out, mode = 'demo') {
  const files = hopFiles(mode);
  if (out.endsWith('.mcpack')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files)
      if (name.startsWith('behavior_packs/hop/')) parts[name.slice('behavior_packs/hop/'.length)] = bytes;
    writeFileSync(out, zipSync(parts), { flag: 'wx' });
    return;
  }
  mkdirSync(out);
  for (const [name, bytes] of files) {
    const path = join(out, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: 'wx' });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2]) throw Error('Usage: node hop.mjs <new folder or .mcpack> [lab|demo]');
  writeHop(process.argv[2], process.argv[3]);
}
