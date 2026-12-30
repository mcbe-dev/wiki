import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { crc32, deflateSync } from 'node:zlib';

const palette = [
  0x26b5a1ff, 0xfe8e2dff, 0xf6f2d0ff, 0xa55efaff, 0x37dcffff, 0xf64b68ff, 0xaac43aff, 0xffc63eff,
];

function gem(i) {
  const colors = [0x152238ff, 0x334575ff, palette[i % palette.length], 0xffffdaff];
  const size = 16,
    pixels = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      pixels.writeUInt32BE(colors[(x >> 3) + 2 * (y >> 3)], y * (size * 4 + 1) + 1 + 4 * x);
  const u = (n) => {
    let b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const chunk = (k, b) => {
    let body = Buffer.concat([Buffer.from(k), b]);
    return Buffer.concat([u(b.length), body, u(crc32(body))]);
  };
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u(size), u(size), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(pixels)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function shape() {
  const cubes = [];
  const put = (x, y, z, a, b, c, t) =>
    cubes.push({
      origin: [x, y, z],
      size: [a, b, c],
      uv: Object.fromEntries(
        ['north', 'south', 'east', 'west', 'up', 'down'].map((k) => [
          k,
          { uv: [2 + 8 * (t % 2), 2 + 8 * Math.floor(t / 2)], uv_size: [4, 4] },
        ]),
      ),
    });
  put(-1.5, 0.5, -1.5, 3, 3, 3, 2);
  for (const s of [-1, 1]) {
    const a = s > 0 ? 1.5 : -2;
    put(a, 1, -1, 0.5, 2, 2, 3);
    put(-1, 1, a, 2, 2, 0.5, 3);
    put(-1, a + 2, -1, 2, 0.5, 2, 3);
    const l = s > 0 ? 2.75 : -3.25;
    put(l, -1, -0.25, 0.5, 6, 0.5, 1);
    put(-3, 2 + l, -0.25, 6, 0.5, 0.5, 1);
    for (const r of [-3, 2]) put(l - 0.25, 2 + r, -0.5, 1, 1, 1, 2);
  }
  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.aw_fuse',
          texture_width: 16,
          texture_height: 16,
          visible_bounds_width: 1,
          visible_bounds_height: 1,
          visible_bounds_offset: [0, 0.125, 0],
        },
        bones: [{ name: 'core', pivot: [0, 2, 0], cubes }],
      },
    ],
  };
}

const types = {
  bare: {},
  short: { transient: true },
  clock: { timer: 3 },
  both: { transient: true, timer: 3 },
  classic: { legacy: true },
  keep: { persist: true },
  guard: { script: true },
  guided: { script: true, transient: true, timer: 6 },
};
function definition(k, config) {
  const id = 'aw:fuse_' + k;
  const c = {
    'minecraft:type_family': { family: ['aw_fuse'] },
    'minecraft:collision_box': { width: 0.18, height: 0.18 },
    'minecraft:health': { value: 4, max: 4 },
    'minecraft:physics': { has_gravity: false },
    'minecraft:projectile': {
      power: 1,
      gravity: 0,
      inertia: 1,
      uncertainty_base: 0,
      uncertainty_multiplier: 0,
      on_hit: { remove_on_hit: {} },
      should_bounce: 'no',
      ...(config.legacy ? { isolated_physics: false } : {}),
    },
  };
  const e = { description: { identifier: id, is_summonable: true, is_spawnable: false }, components: c };
  if (config.persist) c['minecraft:persistent'] = {};
  if (config.transient) c['minecraft:transient'] = {};
  if (config.timer) {
    c['minecraft:timer'] = {
      looping: false,
      time: { min: config.timer, max: config.timer },
      time_down_event: { event: 'aw:expire', target: 'self' },
    };
    e.component_groups = { 'aw:vanish': { 'minecraft:instant_despawn': {} } };
    e.events = { 'aw:expire': { add: { component_groups: ['aw:vanish'] } } };
  }
  return { format_version: '1.26.70', 'minecraft:entity': e };
}
export function fuseFiles(mode = 'demo') {
  if (!['pilot', 'lab', 'demo'].includes(mode)) throw Error('Choose pilot, lab or demo');
  const lab = mode !== 'demo',
    files = new Map();
  const bp = 'behavior_packs/fuse/',
    rp = 'resource_packs/fuse/';
  const version = [1, 0, 0];
  const ids = [
    'b3c595ad-cb90-4bd0-85d2-b64362961b44',
    'e5bd2c58-11e6-4639-8bcc-30f8ac560f6a',
    'ab229833-5c17-4fd7-a0be-08d589bcebaf',
    'ea0c0327-e2cd-4a19-9dfb-56e597388a08',
    '9a19ce04-93aa-4138-ac7d-ace7c24e6813',
  ];
  const header = (k, uuid) => ({
    name: (lab ? 'Fuse Lab ' : 'Signal Comet ') + k,
    description: 'Expire a custom projectile safely',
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
  const script = (name) =>
    Buffer.from(readFileSync(new URL('./' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
  put(bp + 'scripts/main.js', script(lab ? 'fuse-lab.js' : 'fuse-demo.js'));
  const source = script('fuse-core.js');
  // The first trial used the day clock. Keep all other files identical.
  put(
    bp + 'scripts/travel.js',
    mode === 'pilot'
      ? Buffer.from(source.toString().replaceAll('system.currentTick', 'world.getAbsoluteTime()'))
      : source,
  );
  put(rp + 'models/entity/fuse.geo.json', shape());
  put(rp + 'render_controllers/fuse.render_controllers.json', {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.fuse': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  });
  for (const [i, [k, c]] of Object.entries(types).entries()) {
    if (!lab && k !== 'guided') continue;
    let id = 'aw:fuse_' + k;
    put(bp + 'entities/' + k + '.json', definition(k, c));
    put(rp + 'entity/' + k + '.entity.json', {
      format_version: '1.10.0',
      'minecraft:client_entity': {
        description: {
          identifier: id,
          materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/entity/' + k + '_fuse' },
          geometry: { default: 'geometry.aw_fuse' },
          render_controllers: ['controller.render.fuse'],
        },
      },
    });
    put(rp + 'textures/entity/' + k + '_fuse.png', gem(i));
  }
  return files;
}
export function writeFuse(out, mode = 'demo') {
  const files = fuseFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[name.replace('behavior_packs/fuse/', 'FuseBP/').replace('resource_packs/fuse/', 'FuseRP/')] =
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
  if (!process.argv[2]) throw Error('Usage: node fuse.mjs <new folder or .mcaddon> [pilot|lab|demo]');
  writeFuse(process.argv[2], process.argv[3]);
}
