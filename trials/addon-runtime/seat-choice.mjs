import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'SeatChoice ' + side, description: 'Board the colored chair you choose.',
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

const colors = ['seat_aqua','seat_gold','seat_rose'];
const deck = ['shuttle','bench','board'];
const order = [-1.6, 0, 1.6];
export function actor(kind) {
  const isDeck = deck.includes(kind);
  const c = {
    'minecraft:type_family': { family: [isDeck ? 'aw_coach' : kind === 'seat_guest' ? 'aw_guest' : 'aw_chair'] },
    'minecraft:health': { value: 20, max: 20 },
    'minecraft:physics': { has_gravity: isDeck, has_collision: isDeck },
    'minecraft:persistent': {},
    'minecraft:collision_box': kind === 'bench' ? { width: 4.6, height: 1.4 } :
      isDeck ? { width: 0.8, height: 0.35 } : { width: 1.12, height: 1.02 }
  };
  if (colors.includes(kind)) c['minecraft:rotation_locked_to_vehicle'] = {};
  if (kind !== 'seat_guest') {
    const nested = ['shuttle','board'].includes(kind);
    const row = kind === 'board' ? [0] : order;
    c['minecraft:rideable'] = {
      seat_count: isDeck ? row.length : 1,
      family_types: nested ? ['aw_chair'] : ['player','aw_guest'],
      rider_can_interact: kind !== 'seat_plain',
      seats: isDeck ? row.map(x => ({ position: [x, nested ? 0.375 : 0.85, 0] })) : [{ position: [0, 0.475, 0] }]
    };
  }
  return { format_version: '1.26.70', 'minecraft:entity': { description: {
    identifier: 'aw:' + kind, is_spawnable: false, is_summonable: true
  }, components: c } };
}

export function model(kind) {
  const cubes = [];
  const box = (origin,size,i) => cubes.push({ origin, size, uv: [0, i * 32] });
  const chair = (x,y,i) => {
    box([x-8,y,-7],[16,4,14],0);
    box([x-8,y+4,-7],[16,3,14],i);
    box([x-8,y+5,5],[16,11,3],i);
    box([x-6,y+9,4],[12,4,1],7);
    for (const dx of [-9,7]) {
      box([x+dx,y+2,-4],[2,7,10],1);
      box([x+dx,y+9,-4],[2,1,10],2);
    }
  };
  if (deck.includes(kind)) {
    for (const x of [-26,0,26]) {
      box([x-13,2,-12],[26,4,24],2);
      box([x-13,1,-12],[26,2,24],1);
      box([x-8,3,-12.5],[16,1,1],0);
    }
    for (const x of [-33,25]) {
      box([x,0,-11],[8,2,22],0);
      box([x+1,3,-13],[6,2,1],7);
    }
    if (kind === 'bench') order.forEach((x,i) => chair(x*16,6,[3,4,6][i]));
  } else if (kind === 'seat_guest') {
    box([-5,0,-4],[10,10,8],1);
    box([-6,10,-5],[12,9,10],2);
    box([-6,12,-5.5],[12,5,1],0);
    for (const x of [-4,2]) box([x,13,-6],[2,2,1],5);
    box([-1,19,-1],[2,3,2],0);
    box([-2,22,-2],[4,3,4],5);
  } else chair(0,0,kind === 'seat_plain' ? 5 : [3,4,6][colors.indexOf(kind)]);
  return { format_version: '1.16.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_seat.' + kind, texture_width: 128, texture_height: 256,
      visible_bounds_width: 7, visible_bounds_height: 4, visible_bounds_offset: [0,1,0] },
    bones: [{ name: 'root', pivot: [0,0,0], cubes }]
  }] };
}
export function visual(kind) {
  return { format_version: '1.10.0', 'minecraft:client_entity': { description: {
    identifier: 'aw:' + kind, materials: { default: 'entity_alphatest' },
    textures: { default: 'textures/aw/seat' }, geometry: { default: 'geometry.aw_seat.' + kind },
    render_controllers: ['controller.render.aw_seat']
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
    { type: 'script', language: 'javascript', entry: lab ? 'scripts/seat-choice-lab.js' : 'scripts/seat-choice.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  for (const script of lab ? ['seat-choice.js', 'seat-choice-lab.js'] : ['seat-choice.js']) {
    file(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  }
  file(rp + 'textures/aw/seat.png', paint());
  file(rp + 'render_controllers/seat.json', { format_version: '1.8.0', render_controllers: {
    'controller.render.aw_seat': { geometry: 'Geometry.default', textures: ['Texture.default'],
      materials: [{ '*': 'Material.default' }] }
  } });
  file(rp + 'texts/languages.json', ['en_US','ko_KR']);
  for (const [locale, hint] of [['en_US','Sneak to leave the seat.'],['ko_KR','웅크리면 자리에서 내립니다.']]) {
    const lines = colors.map(kind => 'action.hint.exit.aw:' + kind + '=' + hint);
    file(rp + 'texts/' + locale + '.lang', Buffer.from(lines.join('\n') + '\n'));
  }
  const kinds = ['shuttle', ...colors];
  if (lab) kinds.push('bench', 'board', 'seat_plain', 'seat_guest');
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
      archive['SeatChoice-' + name + '.mcpack'] = zipSync(pack);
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
