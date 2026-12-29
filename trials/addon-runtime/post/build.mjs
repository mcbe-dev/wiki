import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const preset = settings => ({ presets: [settings] });
const braced = preset({ push_mode: 'default', push_scale_self: 0, push_scale_other: 1, strength_multiplier: 0.4 });

export const rows = {
  // Entity push-through value, pushable_by_entity settings. Omit a key for undefined.
  plain: [], zero: [0], one: [1],
  loose: [undefined, {}], slide0: [0, {}], slide5: [0.5, {}], slide1: [1, {}], slide2: [2, {}],
  none: [0, preset({ push_mode: 'none' })],
  brace0: [0, braced], brace5: [0.5, braced], brace1: [1, braced],
};

export function entity(name, [value, push]) {
  return { format_version: '1.26.70', 'minecraft:entity': {
    description: { identifier: 'post:' + name, is_spawnable: false, is_summonable: true },
    components: {
      'minecraft:health': { value: 20, max: 20 },
      'minecraft:collision_box': { width: 1, height: 2 },
      'minecraft:physics': { has_gravity: true, has_collision: true },
      'minecraft:persistent': {},
      ...(value !== undefined && { 'minecraft:push_through': { value } }),
      ...(push && { 'minecraft:pushable_by_entity': push }),
    },
  } };
}

export const roadblock = { format_version: '1.26.70', 'minecraft:block': {
  description: { identifier: 'post:stop' },
  components: {
    'minecraft:collision_box': true,
    'minecraft:geometry': 'minecraft:geometry.full_block',
    'minecraft:material_instances': { '*': { texture: 'post_stop', render_method: 'opaque' } },
  },
} };

function stripe() {
  const word = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const chunk = (name, body) => {
    const data = Buffer.concat([Buffer.from(name), body]);
    return Buffer.concat([word(body.length), data, word(crc32(data))]);
  };
  const buf = Buffer.alloc(65 * 16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const a = Math.min(x, 15 - x), b = Math.min(y, 15 - y);
    const color = a === 0 || b === 0 ? 0x13293b : a === 2 && b === 2 ? 0xb4f8ea :
      b === 1 ? 0x39888f : b < 5 || a === 1 ? 0x215465 : (x + b) % 8 < 4 ? 0xffba40 : 0x102232;
    buf.writeUInt32BE(color * 256 + 255, 65 * y + 4 * x + 1);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(16), word(16), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(buf)), chunk('IEND', Buffer.alloc(0))]);
}

const version = [1, 0, 0];
function manifest(name, uuid, modules) {
  return { format_version: 2, header: { name: 'Checkpoint ' + name, description: 'Block or actor in a one-block lane',
    uuid, version, min_engine_version: [1, 26, 70] }, modules: modules.map(m => ({ ...m, version })) };
}

export function build(stage, destination) {
  if (!['demo', 'block'].includes(stage)) throw Error('Choose demo or block');
  mkdirSync(destination);
  const files = {};
  function write(file, data) {
    const path = join(destination, file);
    mkdirSync(dirname(path), { recursive: true });
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    writeFileSync(path, bytes);
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/post/' + file, data); };
  const rp = (file, data) => { files['RP/' + file] = write('resource_packs/post/' + file, data); };
  const resource = manifest('RP', '3192b63d-8679-4cbb-b6cb-cc2b2cd9181c', [
    { type: 'resources', uuid: '1f634987-2584-4568-b472-3304d4bf8643' },
  ]);
  const behavior = manifest('BP', 'e7116c27-48ba-4438-a979-962c62083aeb', [
    { type: 'data', uuid: '2c140a27-9038-42d6-a438-ee8e799145ae' },
  ]);
  behavior.dependencies = [{ uuid: resource.header.uuid, version }];
  bp('blocks/stop.json', roadblock);
  rp('textures/terrain_texture.json', { resource_pack_name: 'post', texture_name: 'atlas.terrain',
    texture_data: { post_stop: { textures: 'textures/blocks/post_stop' } } });
  rp('textures/blocks/post_stop.png', stripe());
  rp('blocks.json', { format_version: '1.19.30', 'post:stop': { sound: 'metal' } });
  rp('texts/languages.json', ['en_US', 'ko_KR']);
  rp('texts/en_US.lang', 'tile.post:stop.name=Checkpoint barrier\n');
  rp('texts/ko_KR.lang', 'tile.post:stop.name=검문소 차단대\n');
  if (stage === 'demo') {
    behavior.modules.push({ type: 'script', language: 'javascript', entry: 'scripts/main.js',
      uuid: '496a1269-8c32-40b8-bc23-3cce39f3d89d', version });
    behavior.dependencies.push({ module_name: '@minecraft/server', version: '2.12.0' });
    bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
    bp('scripts/cases.js', 'export const names = ' + JSON.stringify(Object.keys(rows)) + ';\n');
    const uv = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(face =>
      [face, { uv: [0, 0], uv_size: [16, 16] }]));
    rp('models/entity/marker.geo.json', { format_version: '1.12.0', 'minecraft:geometry': [{
      description: { identifier: 'geometry.post.marker', texture_width: 16, texture_height: 16,
        visible_bounds_width: 3, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] },
      bones: [{ name: 'root', cubes: [0, 16].map(y => ({ origin: [-8, y, -8], size: [16, 16, 16], uv })) }],
    }] });
    for (const [name, row] of Object.entries(rows)) {
      bp('entities/' + name + '.json', entity(name, row));
      rp('entity/' + name + '.entity.json', { format_version: '1.10.0', 'minecraft:client_entity': {
        description: { identifier: 'post:' + name, materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/blocks/post_stop' }, geometry: { default: 'geometry.post.marker' },
          render_controllers: ['controller.render.default'] },
      } });
    }
  }
  bp('manifest.json', behavior);
  rp('manifest.json', resource);
  for (const [name, pack] of [['behavior', behavior], ['resource', resource]]) {
    write('world_' + name + '_packs.json', [{ pack_id: pack.header.uuid, version }]);
  }
  write('checkpoint-' + stage + '.mcaddon', zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <demo|block> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
