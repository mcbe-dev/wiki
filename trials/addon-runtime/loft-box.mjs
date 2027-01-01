import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'LoftBox ' + side, description: 'Test an elevated passenger locker.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const palette = [0x172533, 0x536478, 0xd4bf95, 0x00efff, 0xff8b03, 0x66ff13, 0xfd355c, 0xffffff];

function paint() {
  const word = x => { const b = Buffer.alloc(4); b.writeUInt32BE(x); return b; };
  const chunk = (name, data) => {
    const part = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([word(data.length), part, word(crc32(part))]);
  };
  const w = 128, h = 32 * palette.length;
  const scan = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) scan.writeUInt32BE(palette[y >> 5] * 256 + 255, 1 + y * (4 * w + 1) + 4 * x);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(w), word(h), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scan)), chunk('IEND', Buffer.alloc(0))]);
}


export const tower = [0, 5.3, 2.3];
export const shift = 3;
export const shapes = {
  fixed: {}, raised: { y: shift }, lift: { lift: true }, pod: { pod: true },
  big: { width: 6, height: 8 }, boat: { storage: 'chest_boat' }, mine: { storage: 'minecart_chest' },
  horse: { storage: 'horse' }, seat: { seat: true }
};
export const offsets = { zero: [0,0,0], base: [0,0.4,0], low: [0,1,0], far: tower,
  moved: [0,2.3,2.3], flat: [0,0.4,5.4], drops: [0,-2,0] };
for (const n of [0,1,2,2.5,3,3.25,3.38,3.4,3.5,3.75,3.9,3.99,4,4.01,4.1,4.2,4.25,4.3,4.35,4.38,4.39,4.4,4.41,4.45,
  4.5,4.6,4.7,4.75,4.8,4.85,4.9,4.95,4.99,5,5.01,5.05,5.1,5.2,5.25,5.3,5.35,5.38,5.39,5.4,5.41,5.45,5.5,5.6,5.7,5.75,
  5.8,5.85,5.9,5.95,5.99,6,6.01,6.05,6.1,6.2,6.25,6.3,6.38,6.39,6.4,6.41,6.5,6.6,6.75,6.9,6.99,7,7.01,7.5,7.99,8,8.01,9,
  ...Array.from({ length:201 },(_,i) => (400+i)/100)]) {
  const id = Math.round(n * 100);
  offsets['x' + id] = [n, 0.4, 0];
  offsets['y' + id] = [0, n + 0.4, 0];
  offsets['z' + id] = [0, 0.4, n];
  offsets['d' + id] = [0, n, 2.3];
  offsets['r' + id] = [n * 0.6, n * 0.8 + 0.4, 0];
}
const ride = (position, lift = false) => ({
  family_types: [lift ? 'aw_pod' : 'player'], seat_count: 1,
  rider_can_interact: false, seats: [{ position }]
});
export function actor(kind) {
  const { y = 0, width = 1.2, height = 1.1, lift, pod, seat, storage = 'container' } = shapes[kind];
  const c = {
    'minecraft:type_family': { family: [pod ? 'aw_pod' : 'aw_tower'] },
    'minecraft:persistent': {},
    'minecraft:physics': { has_gravity: false, has_collision: false },
    'minecraft:collision_box': { width, height },
    'minecraft:rideable': ride(pod || seat ? [0,0,0] : [tower[0],tower[1]-y,tower[2]], lift)
  };
  if (pod) c['minecraft:rotation_locked_to_vehicle'] = {};
  if (!lift) c['minecraft:inventory'] = {
    container_type: storage, inventory_size: 27, private: false, can_be_siphoned_from: false
  };
  const bp = { description: { identifier: 'aw:loft_' + kind, is_spawnable: false, is_summonable: true }, components: c };
  if (seat) {
    bp.component_groups = {};
    bp.events = {};
    for (const [key, v] of Object.entries(offsets)) {
      bp.component_groups['aw:' + key] = { 'minecraft:rideable': ride(v) };
      bp.events['aw:' + key] = { add: { component_groups: ['aw:' + key] } };
    }
  }
  return { format_version: '1.26.70', 'minecraft:entity': bp };
}
export function model(kind) {
  const { y = 0, pod, seat } = shapes[kind];
  const cubes = [];
  const box = (x,h,z,w,l,d,i) => cubes.push({ origin: [x, h - y*16, z], size: [w,l,d], uv: [0, i * 32] });
  if (pod) {
    box(10,0,-5,6,7,10,4);
    box(10,3,-6,6,2,12,0);
  } else {
    box(-12,0,-12,24,4,24,1);
    box(-9,4,-9,18,12,18,2);
    box(-10,12,-10,20,2,20,0);
    if (!seat) {
      for (const x of [-7,3]) {
        for (let n=0;n<4;n++) box(x,16+n*15,-2,4,15,4,1);
        for (let n=0;n<3;n++) box(x-1,27+n*15,-3,6,3,6,4);
      }
      for (const z of [-51,-31,-11]) {
        box(-14,74,z,28,4,20,0);
        box(-13,78,z,26,2,20,2);
      }
      box(-9,80,-45,18,5,16,3);
      box(-9,85,-31,18,12,3,3);
      box(-6,90,-32,12,4,1,7);
      box(-8,76,-52,16,2,1,4);
    }
  }
  return { format_version: '1.16.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_loft.' + kind, texture_width: 128, texture_height: 256,
      visible_bounds_width: 12, visible_bounds_height: 12, visible_bounds_offset: [0,3-y,0] },
    bones: [{ name: 'root', pivot: [0,0,0], cubes }]
  }] };
}
export function visual(kind) {
  return { format_version: '1.10.0', 'minecraft:client_entity': { description: {
    identifier: 'aw:loft_' + kind, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/aw/loft' },
    geometry: { default: 'geometry.aw_loft.' + kind }, render_controllers: ['controller.render.aw_loft']
  } } };
}

export function files(lab) {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  file(bp + 'manifest.json', { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: lab ? 'scripts/loft-box-lab.js' : 'scripts/loft-box.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  for (const script of lab ? ['loft-box.js', 'loft-box-lab.js'] : ['loft-box.js']) {
    file(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  }
  file(rp + 'textures/aw/loft.png', paint());
  file(rp + 'render_controllers/loft.json', { format_version: '1.8.0', render_controllers: {
    'controller.render.aw_loft': { geometry: 'Geometry.default', textures: ['Texture.default'],
      materials: [{ '*': 'Material.default' }] }
  } });
  const kinds = lab ? Object.keys(shapes) : ['fixed', 'raised', 'lift', 'pod'];
  file(rp + 'texts/languages.json', ['en_US','ko_KR']);
  for (const [locale, label, hint] of [
    ['en_US','Sky locker','Sneak to leave the seat.'],
    ['ko_KR','전망대 보관함','웅크리면 자리에서 내립니다.']
  ]) {
    const lines = kinds.flatMap(kind => ['action.hint.exit.aw:loft_' + kind + '=' + hint, 'entity.aw:loft_' + kind + '.name=' + label]);
    file(rp + 'texts/' + locale + '.lang', Buffer.from(lines.join('\n') + '\n'));
  }
  for (const kind of kinds) {
    file(bp + 'entities/' + kind + '.json', actor(kind));
    file(rp + 'entity/' + kind + '.entity.json', visual(kind));
    file(rp + 'models/entity/' + kind + '.geo.json', model(kind));
  }

  return entries;
}

export function generate(out, demo = false) {
  const entries = files(!demo);
  if (demo) {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive['LoftBox-' + name + '.mcpack'] = zipSync(pack);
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
  generate(process.argv[2], process.argv[3] === '--demo');
}
