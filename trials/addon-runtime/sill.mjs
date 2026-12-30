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
  // A flat deck with the wheel bottoms exactly at the entity origin.
  put(-7, 2, -7, 14, 2, 14, 1);
  put(-7.4, 4, -7.4, 14.8, 1, 14.8, 0);
  put(-6, 5, -6, 12, 4, 12, 2);
  put(-6.5, 9, -6.5, 13, 1, 13, 3);
  for (const x of [-7, 5])
    for (const z of [-6, 3]) {
      put(x, 0, z, 2, 3, 3, 0);
      put(x - 0.1, 1, z + 1, 2.2, 1, 1, 3);
    }
  for (const s of [-6.15, 5.65]) put(-4, 6, s, 8, 1, 0.5, 3);
  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.aw_sill',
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
  wagon: {},
  loose: { rail: false },
  light: { gravity: false },
  regular: { runtime: true },
  low: { height: 0.25 },
  tall: { height: 1.8 },
  sensor: { sensor: true },
  paint: { sensor: true, gravity: false },
  runner: { sensor: true, gravity: false, hit: true },
};
const rails = ['rail', 'golden_rail', 'activator_rail', 'detector_rail'].map(
  (id) => 'minecraft:' + id,
);
const blocks = rails.map((value) => ({ test: 'in_block', subject: 'self', value }));
const sensorTriggers = [true, false].map((on) => ({
  filters: {
    all_of: [
      { test: 'bool_property', domain: 'aw:latched', value: !on },
      on ? { any_of: blocks } : { none_of: blocks },
    ],
  },
  event: on ? 'aw:on' : 'aw:off',
}));
function definition(
  k,
  { rail = true, gravity = true, runtime = false, height = 0.7, sensor = false, hit = false },
) {
  return {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: {
        identifier: 'aw:sill_' + k,
        is_spawnable: false,
        is_summonable: true,
        is_experimental: false,
        ...(sensor
          ? { properties: { 'aw:latched': { type: 'bool', default: !gravity, client_sync: true } } }
          : {}),
        ...(runtime ? { runtime_identifier: 'minecraft:minecart' } : {}),
      },
      ...(sensor
        ? {
            component_groups: {
              'aw:coast': {
                'minecraft:physics': { has_gravity: false, has_collision: true },
                ...(hit
                  ? {
                      'minecraft:custom_hit_test': {
                        hitboxes: [{ width: 0.98, height: 0.7, pivot: [0, 0, 0] }],
                      },
                    }
                  : {}),
              },
              'aw:drop': { 'minecraft:physics': { has_gravity: true, has_collision: true } },
            },
            events: {
              ...(!gravity
                ? { 'minecraft:entity_spawned': { add: { component_groups: ['aw:coast'] } } }
                : {}),
              'aw:on': {
                remove: { component_groups: ['aw:drop'] },
                add: { component_groups: ['aw:coast'] },
                set_property: { 'aw:latched': true },
              },
              'aw:off': {
                remove: { component_groups: ['aw:coast'] },
                add: { component_groups: ['aw:drop'] },
                set_property: { 'aw:latched': false },
              },
            },
          }
        : {}),
      components: {
        ...(sensor ? { 'minecraft:environment_sensor': { triggers: sensorTriggers } } : {}),
        'minecraft:type_family': { family: ['aw_sill'] },
        'minecraft:collision_box': { width: 0.98, height },
        'minecraft:health': { value: 50, max: 50 },
        'minecraft:physics': { has_gravity: gravity, has_collision: true },
        ...(rail ? { 'minecraft:rail_movement': { max_speed: 0.4 } } : {}),
        'minecraft:persistent': {},
      },
    },
  };
}

export function sillFiles(mode = 'demo') {
  if (!['lab', 'aim', 'demo'].includes(mode)) throw Error('Choose lab, aim or demo');
  const lab = mode !== 'demo',
    files = new Map();
  const bp = 'behavior_packs/sill/',
    rp = 'resource_packs/sill/';
  const version = [1, 2, 0];
  const ids = [
    'd6922486-9504-4f6c-b845-61c565ea2427',
    '14757e6f-1cfe-4e6b-b32c-55b8d738d4eb',
    '74433e89-1a3b-4feb-982d-6d7215c0eb71',
    'ece8ce9a-21cc-4315-ab1f-704cae2c98ec',
    '1183d4c2-5dd0-4362-938d-f1ea097c7338',
  ];
  const header = (k, uuid) => ({
    name: (lab ? 'Sill Lab ' : 'Sill Cart ') + k,
    description: 'Measure a cart on flat rails',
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
      ...(lab
        ? [
            {
              type: 'script',
              uuid: ids[2],
              version,
              language: 'javascript',
              entry: 'scripts/main.js',
            },
          ]
        : []),
    ],
    dependencies: [
      ...(lab ? [{ module_name: '@minecraft/server', version: '2.12.0' }] : []),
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
    Buffer.from(
      readFileSync(new URL('./' + name, import.meta.url), 'utf8').replaceAll('\r\n', '\n'),
    );
  if (lab) put(bp + 'scripts/main.js', script(mode === 'aim' ? 'sill-aim.js' : 'sill-lab.js'));
  put(rp + 'models/entity/sill.geo.json', shape());
  put(rp + 'animations/settle.animation.json', {
    format_version: '1.8.0',
    animations: {
      'animation.sill.settle': {
        loop: true,
        bones: { core: { position: [0, "q.property('aw:latched') ? -5.6 : 0", 0] } },
      },
    },
  });
  put(rp + 'render_controllers/sill.render_controllers.json', {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.sill': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  });
  for (const [i, [k, c]] of Object.entries(types).entries()) {
    if (!lab && k !== 'runner') continue;
    let id = 'aw:sill_' + k;
    put(bp + 'entities/' + k + '.json', definition(k, c));
    put(rp + 'entity/' + k + '.entity.json', {
      format_version: '1.10.0',
      'minecraft:client_entity': {
        description: {
          identifier: id,
          ...(c.sensor
            ? { animations: { settle: 'animation.sill.settle' }, scripts: { animate: ['settle'] } }
            : {}),
          materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/entity/' + k + '_sill' },
          geometry: { default: 'geometry.aw_sill' },
          render_controllers: ['controller.render.sill'],
        },
      },
    });
    put(rp + 'textures/entity/' + k + '_sill.png', gem(c.hit ? 0 : c.sensor ? 2 : i));
  }
  return files;
}
export function writeSill(out, mode = 'demo') {
  const files = sillFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[
        name.replace('behavior_packs/sill/', 'SillBP/').replace('resource_packs/sill/', 'SillRP/')
      ] = bytes;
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
  if (!process.argv[2]) throw Error('Usage: node sill.mjs <new folder or .mcaddon> [lab|aim|demo]');
  writeSill(process.argv[2], process.argv[3]);
}
