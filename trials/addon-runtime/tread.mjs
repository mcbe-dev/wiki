import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { crc32, deflateSync } from 'node:zlib';

const paint = [
  0x192436ff, 0x344664ff, 0x16677eff, 0x19adadff, 0x48e5ceff, 0xf5f3d9ff, 0xf9a02fff, 0xd14c23ff, 0x6bc8e5ff,
  0x70869dff, 0x232734ff, 0x70473dff, 0x24ff77ff, 0xff2645ff, 0xffde26ff, 0x8547fdff,
];

function atlas() {
  const u = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const data = Buffer.alloc(32 * (32 * 4 + 1));
  for (let y = 0; y < 32; y++)
    for (let x = 0; x < 32; x++) data.writeUInt32BE(paint[(y >> 3) * 4 + (x >> 3)], 129 * y + 1 + x * 4);
  const chunk = (k, b) => {
    const body = Buffer.concat([Buffer.from(k), b]);
    return Buffer.concat([u(b.length), body, u(crc32(body))]);
  };
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u(32), u(32), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Model front is -Z. Each arrow lamp has its own bone for render-controller visibility.
function model(lab) {
  const cube = (x, y, z, w, h, d, c, props) => ({
    origin: [x, y, z],
    size: [w, h, d],
    uv: Object.fromEntries(
      ['north', 'south', 'east', 'west', 'up', 'down'].map((face) => [
        face,
        { uv: [8 * (c % 4) + 2, 8 * Math.floor(c / 4) + 2], uv_size: [4, 4] },
      ]),
    ),
    ...props,
  });
  const bones = [{ name: 'body', pivot: [0, 0, 0], cubes: [] }];
  const part = (...args) => bones[0].cubes.push(cube(...args));
  part(-11, 4, -17, 22, 5, 34, 0);
  part(-10, 9, -17, 20, 2, 34, 2);
  part(-10, 11, -17, 20, 1, 33, 3);
  part(-10, 12, -17, 20, 5, 9, 3);
  part(-9, 17, -16, 18, 1, 8, 4);
  part(-10, 12, 9, 20, 3, 8, 3);
  part(-9, 15, 9, 18, 1, 8, 4);
  part(-7, 12, 0, 14, 2, 8, 11);
  part(-7, 14, 7, 14, 7, 2, 11);
  part(-6, 21, 7, 12, 1, 2, 6);
  part(-6, 13, -17.5, 12, 3, 1, 0);
  for (let j = -5; j <= 5; j += 2) part(j, 13, -18, 1, 3, 0.5, 9);
  for (const s of [-1, 1]) {
    part(s < 0 ? -10 : 7, 13, -17.75, 3, 3, 0.75, 5);
    part(s < 0 ? -10 : 7, 12, 17, 3, 2, 1, 7);
    part(s < 0 ? -11 : 10, 10, -17, 1, 2, 33, 6);
    part(s < 0 ? -11 : 10, 12, -7, 1, 3, 16, 2);
    part(s < 0 ? -10 : 9, 14, -8, 1, 7, 1, 0);
    part(s < 0 ? -10 : 9, 21, -8, 1, 1, 1, 6);
    part(s < 0 ? -12 : 10, 8, -18, 2, 2, 2, 0);
  }
  part(-9, 20, -8, 18, 1, 1, 9);
  part(-12, 6, -19, 24, 2, 2, 9);
  part(-12, 6, 17, 24, 2, 2, 9);
  for (const x of [-12.5, 12.5])
    for (const z of [-10, 10]) {
      const name = (x < 0 ? 'a' : 'b') + (z < 0 ? '1' : '2');
      const hub = x < 0 ? x - 2.8 : x + 2.1;
      bones.push({
        name,
        parent: 'body',
        pivot: [x, 6, z],
        cubes: [
          cube(x - 2, 0, z - 3, 4, 12, 6, 10),
          cube(x - 2.01, 3, z - 6, 4.02, 6, 12, 10),
          cube(hub, 2, z - 2, 0.7, 8, 4, 9),
          cube(hub - 0.01, 4, z - 4, 0.72, 4, 8, 9),
          cube(x < 0 ? hub - 0.36 : hub + 0.7, 4, z - 2, 0.36, 4, 4, 0),
          cube(x < 0 ? hub - 0.48 : hub + 0.75, 5, z - 1, 0.42, 2, 2, 6),
          cube(x < 0 ? hub - 0.28 : hub + 0.7, 8, z - 1, 0.28, 2, 2, 14),
        ],
      });
    }
  const lamps = lab ? ['delta', 'normal', 'history', 'speed'] : ['travel'];
  const lampsY = lab ? 43 : 37;
  const width = lab ? 32 : 20;
  part(-1, 15, 13, 2, lampsY - 15, 2, 0);
  part(-width / 2 - 1, lampsY - 1, 11, width + 2, 2, 6, 0);
  for (const [i, p] of lamps.entries()) {
    const x = -width / 2 + (i * width) / lamps.length;
    for (const [kind, c] of [
      ['forward', 12],
      ['reverse', 13],
      ['still', 14],
    ]) {
      bones.push({
        name: p + '_' + kind,
        parent: 'body',
        pivot: [0, 0, 0],
        cubes: [cube(x + 0.5, lampsY + 1, 11, width / lamps.length - 1, lab ? 6 : 2, 6, c)],
      });
    }
  }
  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.aw_tread',
          texture_width: 32,
          texture_height: 32,
          visible_bounds_width: 5,
          visible_bounds_height: 5,
          visible_bounds_offset: [0, 1.5, 0],
        },
        bones,
      },
    ],
  };
}
// Coordinate differences are sampled in the rendering context. Latch the last sign briefly between updates.
const common = [
  'v.sin_a = math.sin(q.body_y_rotation);',
  'v.cos_a = math.cos(q.body_y_rotation);',
  'v.delta = q.position_delta(2) * v.cos_a - q.position_delta(0) * v.sin_a;',
  'v.dx = q.position(0) - (v.px ?? q.position(0));',
  'v.dz = q.position(2) - (v.pz ?? q.position(2));',
  'v.px = q.position(0);',
  'v.pz = q.position(2);',
  'v.step = v.dz * v.cos_a - v.dx * v.sin_a;',
  'v.roll = math.abs(v.step) > 1.5 ? 0.0 : v.step;',
  'v.history = math.abs(v.roll) > 0.005 ? v.roll : ((v.keep ?? 0) > 0 ? (v.history ?? 0) : 0);',
  'v.keep = math.abs(v.roll) > 0.005 ? 0.1 : math.max((v.keep ?? 0) - q.delta_time, 0);',
  'v.spin = math.mod((v.spin ?? 0) + v.roll * 152.78875, 360.0);',
];
const gauges = [
  'v.normal = q.movement_direction(2) * v.cos_a - q.movement_direction(0) * v.sin_a;',
  'v.speed = q.ground_speed;',
];
const names = ['delta', 'normal', 'history', 'speed'];
// In the bench only, keep the strongest signed sample until the probe is reset.
for (const name of names) {
  const v = 'v.' + name,
    peak = 'v.peak_' + name;
  gauges.push(
    peak +
      " = q.property('aw:record') ? (math.abs(" +
      v +
      ') > math.abs(' +
      peak +
      ' ?? 0) ? ' +
      v +
      ' : (' +
      peak +
      ' ?? 0)) : 0;',
  );
}
function controller(lab) {
  const lights = lab ? names : ['travel'];
  return {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.tread': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
        part_visibility: lights.flatMap((name) => {
          const x = (lab ? 'v.peak_' : 'v.') + name;
          const cutoff = name === 'normal' ? 0.1 : name === 'speed' ? 0.08 : 0.005;
          return [
            { [name + '_forward']: x + ' > ' + cutoff },
            { [name + '_reverse']: x + ' < -' + cutoff },
            { [name + '_still']: 'math.abs(' + x + ') <= ' + cutoff },
          ];
        }),
      },
    },
  };
}

export function treadFiles(mode = 'demo') {
  if (!['lab', 'demo'].includes(mode)) throw Error('Choose lab or demo');
  const lab = mode === 'lab',
    files = new Map();
  const bp = 'behavior_packs/tread/',
    rp = 'resource_packs/tread/';
  const version = [1, 0, 0];
  const ids = [
    'd43c864a-ed7a-42f9-9bbf-54dc92a5cc92',
    'e29c2fd1-0cb7-451f-b340-229c39892f78',
    'c0ea2928-def4-4ec4-9d5a-43a1a70274df',
    '54da3f96-c142-4982-8655-33d34e577ea5',
    '4e53adb1-aec2-4d37-9841-969b2e012d6d',
  ];
  const header = (k, uuid) => ({
    name: (lab ? 'Tread Lab ' : 'Yard Tractor ') + k,
    description: 'Read the direction of wheel travel',
    uuid,
    version,
    min_engine_version: [1, 26, 70],
  });
  const put = (key, v) =>
    files.set(key, Buffer.isBuffer(v) ? v : Buffer.from(JSON.stringify(v, null, 2) + '\n'));
  const scripts = lab
    ? [{ type: 'script', uuid: ids[2], version, language: 'javascript', entry: 'scripts/main.js' }]
    : [];
  put(bp + 'manifest.json', {
    format_version: 2,
    header: header('BP', ids[0]),
    modules: [{ type: 'data', uuid: ids[1], version }, ...scripts],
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
  if (lab)
    put(
      bp + 'scripts/main.js',
      Buffer.from(readFileSync(new URL('./tread-lab.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n')),
    );
  const identifier = 'aw:tread';
  const components = {
    'minecraft:type_family': { family: ['tread'] },
    'minecraft:health': { value: lab ? 40 : 20, max: lab ? 40 : 20 },
    'minecraft:collision_box': { width: 1.6, height: 1.15 },
    'minecraft:physics': { has_gravity: true, has_collision: true },
    'minecraft:persistent': {},
    'minecraft:movement': { value: 0.23 },
    'minecraft:movement.basic': {},
    'minecraft:input_ground_controlled': {},
    'minecraft:rideable': {
      seat_count: 1,
      controlling_seat: 0,
      family_types: ['player'],
      seats: [{ position: [0, 0.92, 0] }],
      interact_text: 'action.interact.ride',
    },
  };
  put(bp + 'entities/tread.json', {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: {
        identifier,
        is_spawnable: true,
        is_summonable: true,
        ...(lab ? { properties: { 'aw:record': { type: 'bool', default: false, client_sync: true } } } : {}),
      },
      components,
    },
  });
  const name = 'animation.tread.wheels';
  put(rp + 'entity/tread.entity.json', {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/tread' },
        geometry: { default: 'geometry.aw_tread' },
        animations: { roll: name },
        scripts: {
          pre_animation: [
            ...(lab ? common : common.filter((s) => !s.startsWith('v.delta ='))),
            ...(lab ? gauges : ['v.travel = v.history;']),
          ],
          animate: ['roll'],
        },
        render_controllers: ['controller.render.tread'],
        spawn_egg: { base_color: '#198D94', overlay_color: '#FFAF32' },
      },
    },
  });
  put(rp + 'animations/tread.animation.json', {
    format_version: '1.8.0',
    animations: {
      [name]: {
        loop: true,
        bones: Object.fromEntries(['a1', 'a2', 'b1', 'b2'].map((k) => [k, { rotation: ['v.spin', 0, 0] }])),
      },
    },
  });
  put(rp + 'render_controllers/tread.render_controllers.json', controller(lab));
  put(rp + 'models/entity/tread.geo.json', model(lab));
  put(rp + 'textures/entity/tread.png', atlas());
  put(rp + 'texts/languages.json', ['en_US', 'ko_KR']);
  for (const [locale, n] of [
    ['en_US', lab ? 'Switchyard' : 'Yard Tractor'],
    ['ko_KR', '차고 견인차'],
  ])
    put(
      rp + 'texts/' + locale + '.lang',
      Buffer.from('entity.aw:tread.name=' + n + '\nitem.spawn_egg.entity.aw:tread.name=' + n + '\n'),
    );
  return files;
}
export function writeTread(out, mode = 'demo') {
  const files = treadFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[name.replace('behavior_packs/tread/', 'TreadBP/').replace('resource_packs/tread/', 'TreadRP/')] =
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
  if (!process.argv[2]) throw Error('Usage: node tread.mjs <new folder or .mcaddon> [lab|demo]');
  writeTread(process.argv[2], process.argv[3]);
}
