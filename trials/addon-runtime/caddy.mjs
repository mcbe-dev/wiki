import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { crc32, deflateSync } from 'node:zlib';

function texture(alt = false) {
  const colors = [
    0x432d2eff,
    0x9f512aff,
    0xc87935ff,
    0x343142ff,
    alt ? 0xad384dff : 0x176162ff,
    alt ? 0xf45547ff : 0x33a99aff,
    0xf9c24fff,
    0xffe7a7ff,
  ];
  const size = 16,
    pixels = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      pixels.writeUInt32BE(colors[(x >> 2) + 4 * ((y >> 2) % 2)], y * (size * 4 + 1) + 1 + 4 * x);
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

function model() {
  const cubes = [];
  const box = (origin, size, col) => {
    const uv = Object.fromEntries(
      ['north', 'south', 'east', 'west', 'up', 'down'].map((s) => [
        s,
        { uv: [(col % 4) * 4 + 1, Math.floor(col / 4) * 4 + 1], uv_size: [2, 2] },
      ]),
    );
    cubes.push({ origin, size, uv });
  };
  box([-7, 1, -7], [14, 10, 14], 0);
  for (const z of [-7.1, 6.9])
    for (let y = 2; y < 11; y += 3) box([-7, y, z], [14, 2.55, 0.2], y === 8 ? 2 : 1);
  for (const x of [-7.1, 6.9]) for (let y = 2; y < 11; y += 3) box([x, y, -7], [0.2, 2.55, 14], 2);
  for (const x of [-7.6, 5.6]) for (const z of [-7.6, 5.6]) box([x, 0, z], [2, 11, 2], 3);
  box([-7.65, 11, -7.65], [15.3, 1.5, 15.3], 4);
  box([-7.5, 12.5, -7.5], [15, 1.25, 15], 5);
  for (const x of [-5.5, 3.5]) box([x, 13.75, -7.5], [2, 0.5, 15], 3);
  for (const z of [-7.95, 7.45]) {
    box([-2, 8, z], [4, 4, 0.5], 0);
    box([-1.5, 8.5, z - 0.04], [3, 3, 0.58], 6);
    box([-0.5, 9, z - 0.1], [1, 1.5, 0.7], 3);
  }
  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.aw_caddy',
          texture_width: 16,
          texture_height: 16,
          visible_bounds_width: 2,
          visible_bounds_height: 2,
          visible_bounds_offset: [0, 0.5, 0],
        },
        bones: [{ name: 'box', pivot: [0, 0, 0], cubes }],
      },
    ],
  };
}
const variants = {
  signal: { private: false, restrict_to_owner: false, can_be_siphoned_from: false },
  original: { can_be_siphoned_from: true },
  absent: {},
  plain: { private: false, restrict_to_owner: false, can_be_siphoned_from: false },
  private: { private: true },
  owner: { restrict_to_owner: true },
  both: { private: true, restrict_to_owner: true, can_be_siphoned_from: true },
  inventory: { container_type: 'inventory' },
  minecart: { container_type: 'minecart_chest' },
  chested: {},
  offer: {},
  tame: {},
  lock: { restrict_to_owner: true },
};
const worldVersion = [1, 1, 0];
function definition(key, overrides) {
  const inventory = { inventory_size: 27, container_type: 'container', ...overrides };
  const offer = key === 'offer',
    signal = key === 'signal';
  return {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: {
        identifier: 'aw:caddy_' + key,
        is_summonable: true,
        is_spawnable: false,
        ...(signal
          ? { properties: { 'aw:marked': { type: 'bool', default: false, client_sync: true } } }
          : {}),
      },
      components: {
        'minecraft:inventory': inventory,
        'minecraft:collision_box': { width: 1, height: 0.9 },
        'minecraft:physics': { has_gravity: true, has_collision: true },
        'minecraft:health': { value: 20, max: 20 },
        'minecraft:persistent': {},
        'minecraft:type_family': { family: ['aw_caddy'] },
        ...(key === 'chested' ? { 'minecraft:is_chested': {} } : {}),
        ...(['tame', 'lock'].includes(key)
          ? {
              'minecraft:tameable': {
                probability: 1,
                tame_items: ['minecraft:wheat'],
                tame_event: { event: 'aw:friend', target: 'self' },
              },
            }
          : {}),
        ...(signal
          ? {
              'minecraft:interact': {
                interactions: [
                  {
                    on_interact: {
                      filters: {
                        test: 'has_equipment',
                        subject: 'other',
                        domain: 'interaction_hand',
                        value: 'minecraft:stick',
                      },
                      event: 'aw:mark',
                      target: 'self',
                    },
                    use_item: false,
                    swing: true,
                    interact_text: 'action.interact.use',
                  },
                ],
              },
            }
          : {}),
        ...(offer
          ? {
              'minecraft:interact': {
                interactions: [
                  {
                    on_interact: { event: 'aw:talk', target: 'self' },
                    interact_text: 'action.interact.opencontainer',
                  },
                ],
              },
            }
          : {}),
      },
      ...(['tame', 'lock'].includes(key)
        ? {
            component_groups: { 'aw:friend': { 'minecraft:is_tamed': {} } },
            events: { 'aw:friend': { add: { component_groups: ['aw:friend'] } } },
          }
        : {}),
      ...(signal
        ? { events: { 'aw:mark': { set_property: { 'aw:marked': "!q.property('aw:marked')" } } } }
        : {}),
      ...(offer
        ? { events: { 'aw:talk': { queue_command: { command: 'tag @s add aw_opened' } } } }
        : {}),
    },
  };
}
export function caddyFiles(mode = 'demo') {
  if (!['lab', 'bench', 'untitled', 'demo'].includes(mode))
    throw Error('Choose lab, bench, untitled or demo');
  const lab = mode === 'lab' || mode === 'bench',
    files = new Map();
  const bp = 'behavior_packs/caddy/',
    rp = 'resource_packs/caddy/';
  const version = mode === 'demo' ? [1, 2, 0] : worldVersion;
  const ids = [
    '1c51bd70-9bb5-418d-b7ba-a74c3b51f444',
    '22b1964e-33cd-4faa-a6bb-20127fef7861',
    '5278aaf9-901e-430f-a13a-4f814f604aac',
    '8aab522c-f08f-42da-bdbd-cfd0026c5453',
    '4b317b8e-a7b8-41a9-a92d-3e774aa7c8fd',
  ];
  const header = (k, uuid) => ({
    name: (lab ? 'Caddy Lab ' : 'Caddy Crate ') + k,
    description: 'A 27-slot storage crate',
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
  if (lab) put(bp + 'scripts/main.js', script(mode === 'bench' ? 'caddy-bench.js' : 'caddy.js'));
  put(rp + 'models/entity/caddy.geo.json', model());
  put(rp + 'textures/entity/aw_caddy.png', texture());
  put(rp + 'textures/entity/aw_caddy_red.png', texture(true));
  put(rp + 'render_controllers/caddy.render_controllers.json', {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.caddy': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ["q.property('aw:marked') ? Texture.marked : Texture.default"],
      },
    },
  });
  put(rp + 'texts/languages.json', ['en_US', 'ko_KR']);
  const names = [];
  const tests =
    mode === 'bench'
      ? {
          free: { can_be_siphoned_from: true, private: false, restrict_to_owner: false },
          privatepull: { private: true, can_be_siphoned_from: true },
          ownerpull: { restrict_to_owner: true, can_be_siphoned_from: true },
          bothdry: { private: true, restrict_to_owner: true, can_be_siphoned_from: false },
        }
      : {};
  for (const [key, defs] of Object.entries({ ...variants, ...tests })) {
    if (!lab && key !== 'plain' && key !== 'signal') continue;
    names.push(key);
    const actor = definition(key, defs);
    if (mode === 'demo')
      actor['minecraft:entity'].components['minecraft:nameable'] = {
        always_show: false,
        allow_name_tag_renaming: true,
      };
    put(bp + 'entities/' + key + '.json', actor);
    put(rp + 'entity/' + key + '.entity.json', {
      format_version: '1.10.0',
      'minecraft:client_entity': {
        description: {
          identifier: 'aw:caddy_' + key,
          materials: { default: 'entity_alphatest' },
          textures: {
            default: 'textures/entity/aw_caddy',
            ...(key === 'signal' ? { marked: 'textures/entity/aw_caddy_red' } : {}),
          },
          geometry: { default: 'geometry.aw_caddy' },
          render_controllers: [
            key === 'signal' ? 'controller.render.caddy' : 'controller.render.default',
          ],
        },
      },
    });
  }
  for (const [locale, title] of [
    ['en_US', 'Storage crate'],
    ['ko_KR', '보관 상자'],
  ]) {
    put(
      rp + 'texts/' + locale + '.lang',
      Buffer.from(
        names
          .map(
            (key) =>
              'entity.aw:caddy_' +
              key +
              '.name=' +
              title +
              (key === 'plain'
                ? ''
                : key === 'signal'
                  ? locale === 'en_US'
                    ? ' (marker)'
                    : ' (표식)'
                  : ' · ' + key),
          )
          .join('\n') + '\n',
      ),
    );
  }
  return files;
}
export function writeCaddy(out, mode = 'demo') {
  const files = caddyFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[
        name
          .replace('behavior_packs/caddy/', 'CaddyBP/')
          .replace('resource_packs/caddy/', 'CaddyRP/')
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
  if (!process.argv[2])
    throw Error('Usage: node caddy.mjs <new folder or .mcaddon> [lab|bench|untitled|demo]');
  writeCaddy(process.argv[2], process.argv[3]);
}
