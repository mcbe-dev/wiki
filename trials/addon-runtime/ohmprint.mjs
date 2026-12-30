import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const glyphs = [
  '75557', '26227', '71747', '71717', '55711',
  '74717', '74757', '71111', '75757', '75717'
];
const version = [1, 0, 0];
const rp = 'resource_packs/probe/';
const bp = 'behavior_packs/probe/';
export const colors = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
  'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'];

function png(size, paint) {
  const word = n => { const buf = Buffer.alloc(4); buf.writeUInt32BE(n); return buf; };
  const chunk = (type, bytes) => {
    const data = Buffer.concat([Buffer.from(type), bytes]);
    return Buffer.concat([word(bytes.length), data, word(crc32(data))]);
  };
  const span = size * 4 + 1;
  const rows = Buffer.alloc(span * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const rgba = paint(x, y);
    if (rgba) rows.writeUInt32BE(rgba, span * y + x * 4 + 1);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(size), word(size), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

export function tile(n, kind) {
  const text = String(n);
  return png(32, (x, y) => {
    const u = Math.floor((x - (text.length > 1 ? 6 : 12)) / 3);
    const v = Math.floor((y - 8) / 3);
    const c = text[Math.floor(u / 4)];
    const glyph = c && v >= 0 && v < 5 && (Number(glyphs[c][v]) & (4 >> (u % 4)));
    if (kind === 'wool') return glyph ? 0xf3fcffff : x < 2 || y < 2 ? 0x283650ff : 0x122139ff;
    const dx = Math.abs(x - 15.5), dy = Math.abs(y - 15.5);
    if (dx < 13 && dy < 11) return glyph ? 0x0a0a0aff : 0xffffffff;
    if (dx < 3 || (kind === 'cross' && dy < 3)) return 0xffffffff;
    return 0;
  });
}

export function band(kind) {
  return png(32, (x, y) => {
    const dx = Math.abs(x - 15.5), dy = Math.abs(y - 15.5);
    if (kind === 'cross' && (dx >= 12 || dy >= 12)) {
      return dx < 3 || dy < 3 ? 0xffffffff : 0;
    }
    if (dx < 7 && dy < (kind === 'cross' ? 7 : 3)) return 0x00ff00ff;
    if (dx < 8 && dy < (kind === 'cross' ? 8 : 4)) return 0x000000ff;
    return 0xffffffff;
  });
}

function manifest(type) {
  return { format_version: 2, header: { name: 'Ohmprint ' + type, description: 'Measure redstone dust levels.',
    uuid: randomUUID(), version, min_engine_version: [1, 26, 70] },
    modules: [{ type, uuid: randomUUID(), version }] };
}

function sheet() {
  return png(128, (x, y) => {
    const n = Math.floor(y / 32) * 4 + Math.floor(x / 32);
    const text = String(n);
    x %= 32;
    y %= 32;
    const dx = Math.abs(x - 15.5), dy = Math.abs(y - 15.5);
    if (dx >= 15 || dy >= 13 || dx + dy > 24) return 0;
    const accent = n === 0 ? 0x9cb2d4ff : n < 6 ? 0x5edee7ff : n < 12 ? 0xffd06bff : 0xff754dff;
    if (dy >= 11 || dx >= 13 || dx + dy > 21) return accent;
    const u = Math.floor((x - (n < 10 ? 12 : 6)) / 3);
    const v = Math.floor((y - 8) / 3);
    const digit = text[Math.floor(u / 4)];
    if (digit && v >= 0 && v < 5 && (Number(glyphs[digit][v]) & (4 >> (u % 4)))) return 0xffffffff;
    return 0x11192fff;
  });
}

function meter(put, lab) {
  const r = manifest('resources'), b = manifest('data');
  const main = lab ? 'ohmprint-lab.js' : 'ohmprint.js';
  b.modules.push({ type: 'script', language: 'javascript', entry: 'scripts/' + main, uuid: randomUUID(), version });
  b.dependencies = [{ module_name: '@minecraft/server', version: '2.12.0' }, { uuid: r.header.uuid, version }];
  put(rp + 'manifest.json', r);
  put(bp + 'manifest.json', b);
  put('world_resource_packs.json', [{ pack_id: r.header.uuid, version }]);
  put('world_behavior_packs.json', [{ pack_id: b.header.uuid, version }]);
  for (const script of new Set(['ohmprint-probe.js', 'ohmprint.js', main]))
    put(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  put(bp + 'items/ohmprint.json', { format_version: '1.26.70', 'minecraft:item': {
    description: { identifier: 'aw:ohmprint' },
    components: { 'minecraft:icon': { textures: { default: 'aw_ohmprint' } },
      'minecraft:display_name': { value: 'Ohmprint' }, 'minecraft:max_stack_size': 1 }
  } });
  put(rp + 'textures/item_texture.json', { resource_pack_name: 'ohmprint', texture_name: 'atlas.items',
    texture_data: { aw_ohmprint: { textures: 'textures/items/aw_ohmprint' } } });
  put(rp + 'textures/items/aw_ohmprint.png', png(16, (x, y) => {
    if (x < 2 || x > 13 || y < 1 || y > 14) return 0;
    if (y < 3 || y > 12 || x < 4 || x > 11) return 0x253955ff;
    if (y > 9) return x < 7 ? 0xff6743ff : 0x81b5daff;
    if (y === 9 || y === 3) return 0x111a28ff;
    return x % 2 && y > 7 - (x - 4) / 2 ? 0x65ebd9ff : 0x09172aff;
  }));
  put(rp + 'textures/particle/aw_ohmprint.png', sheet());
  for (let n = 0; n < 16; n++) put(rp + 'particles/ohmprint_' + n + '.particle.json', {
    format_version: '1.10.0', particle_effect: {
      description: { identifier: 'aw:ohmprint_' + n, basic_render_parameters: {
        material: 'particles_alpha', texture: 'textures/particle/aw_ohmprint' } },
      components: {
        'minecraft:emitter_rate_instant': { num_particles: 1 },
        'minecraft:emitter_lifetime_once': { active_time: 0.1 },
        'minecraft:emitter_shape_point': {},
        'minecraft:particle_initial_speed': 0,
        'minecraft:particle_lifetime_expression': { max_lifetime: 0.32 },
        'minecraft:particle_appearance_billboard': { size: [0.42, 0.42], facing_camera_mode: 'rotate_xyz',
          uv: { texture_width: 128, texture_height: 128, uv: [(n % 4) * 32, Math.floor(n / 4) * 32], uv_size: [32, 32] } }
      }
    }
  });
}

export function files(mode = 'atlas') {
  if (!['atlas', 'reverse', 'remap', 'base', 'lab', 'demo', 'band'].includes(mode)) throw Error('unknown Ohmprint mode');
  const entries = {};
  const put = (name, data) => { entries[name] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n'); };
  if (mode === 'lab' || mode === 'demo') {
    meter(put, mode === 'lab');
    return entries;
  }
  const r = manifest('resources');
  const texture_data = {};
  const key = k => mode === 'remap' ? 'aw_ohmprint_' + k : 'redstone_dust_' + k;
  if (mode === 'band') {
    r.header.name = 'Ohmprint High Signal';
    r.header.description = 'A green center marks the strongest wire. Visibility depends on light.';
    for (const kind of ['line', 'cross']) {
      const path = 'textures/blocks/aw_ohmprint_band_' + kind;
      put(rp + path + '.png', band(kind));
      texture_data[key(kind)] = { textures: path };
    }
  }
  for (const kind of mode === 'band' ? [] : ['wool', ...(mode === 'base' ? [] : ['line', 'cross'])]) {
    const textures = [];
    for (let i = 0; i < 16; i++) {
      const path = 'textures/blocks/aw_ohmprint_' + kind + '_' + i;
      textures.push(path);
      put(rp + path + '.png', mode === 'remap' && kind !== 'wool' && !i ? band(kind) : tile(i, kind));
    }
    if (mode === 'reverse' && kind !== 'wool') textures.reverse();
    texture_data[kind === 'wool' ? 'wool' : key(kind)] = { textures };
  }
  if (mode === 'remap') put(rp + 'blocks.json', { format_version: [1, 1, 0],
    redstone_wire: { textures: { up: key('cross'), down: key('line'), side: key('line') } } });
  put(rp + 'textures/terrain_texture.json', { resource_pack_name: 'ohmprint', texture_name: 'atlas.terrain',
    padding: 8, num_mip_levels: 4, texture_data });
  put(rp + 'manifest.json', r);
  put('world_resource_packs.json', [{ pack_id: r.header.uuid, version }]);
  put('world_behavior_packs.json', []);
  return entries;
}

export function generate(out, mode) {
  const entries = files(mode);
  if (mode === 'band') {
    const pack = Object.fromEntries(Object.entries(entries).filter(([key]) => key.startsWith(rp))
      .map(([key, data]) => [key.slice(rp.length), data]));
    writeFileSync(out, zipSync(pack), { flag: 'wx' });
    return;
  }
  if (mode === 'demo') {
    const archive = {};
    for (const [side, prefix] of [['BP', bp], ['RP', rp]]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([key]) => key.startsWith(prefix))
        .map(([key, data]) => [key.slice(prefix.length), data]));
      archive['Ohmprint-' + side + '.mcpack'] = zipSync(pack);
    }
    writeFileSync(out, zipSync(archive), { flag: 'wx' });
    return;
  }
  mkdirSync(out);
  for (const [path, data] of Object.entries(entries)) {
    const dest = join(out, path);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, data, { flag: 'wx' });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || process.argv.length > 4)
    throw Error('Use ohmprint.mjs new-folder [atlas|reverse|remap|base|lab], pack.mcpack band or pack.mcaddon demo');
  generate(process.argv[2], process.argv[3]);
}
