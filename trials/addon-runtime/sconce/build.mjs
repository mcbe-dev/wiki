import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

const ids = {
  a: ['ab63db90-e3a1-492e-b51b-132a89ccfb91', 'fa805afa-8891-46d2-b9d0-a3ae51bc4378', '7ae2e287-370a-4d94-b95d-a598c3ada152'],
  b: ['606ad29f-876e-4db3-bfa7-f23dae150a2d', 'abfcc3d4-e0e7-46de-936d-33265f20985c', '9bbcc2b6-e6c2-4bbd-aeb7-157e284fb6c2'],
  guide: ['2afa0920-f219-4912-87dc-b542fcc6fed4', '867171bf-623a-4890-8b40-18a5bc41239f', '8c59bc6b-7c9e-40d8-8ffe-09c0772fb7c2'],
};
const version = [1, 0, 0];

export function build(mode, directory) {
  if (!Object.hasOwn(ids, mode)) throw Error('Unknown mode');
  const [uuid, data, script] = ids[mode];
  const files = {};
  const put = (file, obj) => {
    files[file] = Buffer.isBuffer(obj) ? obj : Buffer.from(JSON.stringify(obj, null, 2) + '\n');
  };
  put('manifest.json', {
    format_version: 2,
    header: { name: 'Sconce ' + mode, description: 'Compare block and sky light', uuid, version, min_engine_version: [1, 26, 70] },
    modules: [
      { type: 'data', uuid: data, version },
      { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: script, version },
    ],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
  });
  put('scripts/main.js', readFileSync(new URL(mode === 'guide' ? 'guide.js' : 'lab.js', import.meta.url)));
  if (mode !== 'guide') {
    const pair = mode === 'a' ? ['', 'other/'] : ['other/', ''];
    for (const [folder, name, light, format] of [
      [pair[0], 'one', 15, '1.26.20'], [pair[1], 'two', 15, '1.26.20'],
      ['other/lamps/', 'deep', 15, '1.26.20'], ['other/', 'seven', 7, '1.26.20'],
      ['other/', 'off', 0, '1.26.20'], ['other/', 'newer', 15, '1.26.70'],
    ]) {
      put('blocks/' + folder + name + '.json', {
        format_version: format,
        'minecraft:block': {
          description: { identifier: 'sconce:' + name, menu_category: { category: 'construction' } },
          components: {
            'minecraft:destructible_by_mining': false, 'minecraft:destructible_by_explosion': false,
            'minecraft:light_emission': light,
          },
        },
      });
    }
  }
  mkdirSync(directory);
  for (const [name, bytes] of Object.entries(files)) {
    const dest = join(directory, 'behavior_packs', 'sconce', name);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, bytes, { flag: 'wx' });
  }
  writeFileSync(join(directory, 'world_behavior_packs.json'), JSON.stringify([{ pack_id: uuid, version }]));
  writeFileSync(join(directory, 'world_resource_packs.json'), '[]');
  if (mode === 'guide') writeFileSync(join(directory, 'Sconce.mcpack'), zipSync(files));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('node build.mjs a|b|guide new-folder');
  build(process.argv[2], process.argv[3]);
}
