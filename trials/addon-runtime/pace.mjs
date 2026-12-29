import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { crc32, deflateSync } from 'node:zlib';

function icon() {
  const grid = [
    '......++++......',
    '.....+YYYY+.....',
    '....+Y+CC+Y+....',
    '...+Y++CC++Y+...',
    '..+Y+.+CC+.+Y+..',
    '.+Y+..+CC+..+Y+.',
    '+Y+..+CCCC+..+Y+',
    '+Y..+CCCCCC+..Y+',
    '+Y.++CCYYCC++.Y+',
    '+Y++CC+YY+CC++Y+',
    '.+YE++YYYY++EY+.',
    '..+Y+.++++.+Y+..',
    '...+Y+....+Y+...',
    '....+Y++++Y+....',
    '.....+YYYY+.....',
    '......++++......',
  ];
  const raw = Buffer.alloc(16 * 65);
  for (const [y, row] of grid.entries()) {
    if (row.length !== 16) throw Error('row ' + y);
    for (const [x, s] of [...row].entries())
      if (s !== '.')
        raw.writeUInt32BE(
          { '+': 0x193553ff, C: 0x66fff2ff, Y: 0xffc54fff, E: 0xff7f53ff }[s],
          y * 65 + 1 + x * 4,
        );
  }
  const u = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const chunk = (k, b) => {
    const body = Buffer.concat([Buffer.from(k), b]);
    return Buffer.concat([u(b.length), body, u(crc32(body))]);
  };
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u(16), u(16), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
export function paceFiles(mode = 'demo') {
  if (!['lab', 'demo'].includes(mode)) throw Error('Choose lab or demo');
  const lab = mode === 'lab',
    files = new Map();
  const bp = 'behavior_packs/pace/',
    rp = 'resource_packs/pace/';
  const version = [1, 0, 0];
  const ids = [
    '01a2c18f-4a40-71e8-aa77-93a52dfc9bea',
    '01a2c18f-4a4e-7233-9850-1f28866ea5e1',
    '01a2c18f-4a50-7a37-a7eb-390117a66d63',
    '01a2c18f-4a53-7d19-900b-bf3816842cce',
    '01a2c18f-4a54-7320-bb5a-b37c3ce3dbe7',
  ];
  const header = (k, uuid) => ({
    name: (lab ? 'Pace Lab ' : 'Compass Step ') + k,
    description: 'Step in the direction of movement',
    uuid,
    version,
    min_engine_version: [1, 26, 70],
  });
  const put = (key, v) =>
    files.set(key, Buffer.isBuffer(v) ? v : Buffer.from(JSON.stringify(v, null, 2) + '\n'));
  put(bp + 'manifest.json', {
    format_version: 2,
    header: header('BP', ids[0]),
    modules: [
      { type: 'data', uuid: ids[1], version },
      { type: 'script', uuid: ids[2], version, language: 'javascript', entry: 'scripts/main.js' },
    ],
    dependencies: [
      { module_name: '@minecraft/server', version: '2.12.0' },
      { uuid: ids[3], version },
    ],
  });
  put(rp + 'manifest.json', {
    format_version: 2,
    header: header('RP', ids[3]),
    modules: [{ type: 'resources', uuid: ids[4], version }],
  });
  put('world_behavior_packs.json', [{ pack_id: ids[0], version }]);
  put('world_resource_packs.json', [{ pack_id: ids[3], version }]);
  const script = (s) =>
    Buffer.from(
      readFileSync(new URL('./pace-' + s + '.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'),
    );
  put(bp + 'scripts/step.js', script('step'));
  put(bp + 'scripts/main.js', script(mode));
  put(bp + 'items/pace.json', {
    format_version: '1.26.70',
    'minecraft:item': {
      description: { identifier: 'aw:pace', menu_category: { category: 'equipment' } },
      components: {
        'minecraft:max_stack_size': 1,
        'minecraft:icon': 'aw_pace',
        'minecraft:display_name': { value: 'Compass Step' },
        'minecraft:interact_button': true,
        'minecraft:cooldown': { category: 'aw_pace', duration: 1 },
        'aw:pace_step': {},
      },
    },
  });
  put(rp + 'textures/item_texture.json', {
    resource_pack_name: 'aw_pace',
    texture_name: 'atlas.items',
    texture_data: { aw_pace: { textures: 'textures/items/aw_pace' } },
  });
  put(rp + 'textures/items/aw_pace.png', icon());

  return files;
}
export function writePace(out, mode = 'demo') {
  const files = paceFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[name.replace('behavior_packs/pace/', 'PaceBP/').replace('resource_packs/pace/', 'PaceRP/')] =
        bytes;
    }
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
  if (!process.argv[2]) throw Error('Usage: node pace.mjs <new folder or .mcaddon> [lab|demo]');
  writePace(process.argv[2], process.argv[3]);
}
