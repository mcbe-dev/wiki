import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'RoverSteer ' + side, description: 'Look around while steering a survey rover.',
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

export function actor(kind) {
  const c = {
    'minecraft:type_family': { family: ['aw_rover'] },
    'minecraft:health': { value:30, max:30 },
    'minecraft:persistent': {},
    'minecraft:physics': {},
    'minecraft:collision_box': { width: 1.43, height: 0.78 },
    'minecraft:body_rotation_always_follows_head': {},
    'minecraft:rideable': {
      seat_count:1, controlling_seat:0, family_types:['player'],
      seats:[{ position:[0,0.88,0] }]
    }
  };
  if (kind !== 'manual' && kind !== 'idle') {
    c['minecraft:movement'] = { value:0.18 };
    c['minecraft:movement.basic'] = {};
    const key = { ground:'input_ground_controlled', free:'free_camera_controlled', air:'input_air_controlled',
      old:'input_air_controlled' }[kind];
    c['minecraft:' + key] = {};
  }
  return { format_version:kind === 'old' ? '1.21.100' : '1.26.70', 'minecraft:entity': {
    description:{ identifier:'aw:rover_' + kind, is_spawnable:false, is_summonable:true },
    components:c
  } };
}
export function model() {
  const cubes = [];
  const box = (x,y,z,w,h,d,i) => cubes.push({ origin:[x,y,z], size:[w,h,d], uv:[0,i*32] });
  box(-10,3,-14,20,7,27,1);
  box(-8,8,-11,16,4,21,2);
  box(-6,11,-5,12,2,12,0);
  box(-7,11,7,14,9,3,1);
  box(-7,17,6,14,2,1,4);
  box(-9,7,12,18,5,3,4);
  box(-6,11,-16,12,2,2,3);
  box(-4,11,-18,8,2,2,3);
  box(-2,11,-20,4,2,2,3);
  box(-9,9,-14,18,4,3,3);
  box(-8,5,-15,16,2,2,0);
  for (const x of [-10,6]) {
    box(x,5,-15,4,3,2,7);
    box(x,10,-8,4,3,13,1);
    box(x,13,-8,4,1,9,3);
  }
  for (const x of [-13,9]) for (const z of [-11,4]) {
    box(x,0,z,4,8,8,0);
    box(x<0?x-1:x+4,2,z+2,1,4,4,2);
  }
  return { format_version:'1.16.0','minecraft:geometry':[{
    description:{ identifier:'geometry.aw_rover', texture_width:128, texture_height:256,
      visible_bounds_width:5, visible_bounds_height:4, visible_bounds_offset:[0,1,0] },
    bones:[{ name:'root',pivot:[0,0,0],cubes }]
  }] };
}
export function visual(kind) {
  return { format_version:'1.10.0','minecraft:client_entity':{ description:{
    identifier:'aw:rover_' + kind, materials:{default:'entity_alphatest'},
    textures:{ default:'textures/aw/rover' }, geometry:{default:'geometry.aw_rover'},
    render_controllers:['controller.render.aw_rover']
  } } };
}

export function files(lab, invalid = false) {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  file(bp + 'manifest.json', { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: lab ? 'scripts/rover-steer-lab.js' : 'scripts/rover-steer.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  for (const script of lab ? ['rover-steer.js', 'rover-steer-lab.js'] : ['rover-steer.js']) {
    file(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  }
  file(rp + 'textures/aw/rover.png', paint());
  file(rp + 'models/entity/rover.geo.json',model());
  file(rp + 'render_controllers/rover.json',{ format_version:'1.8.0', render_controllers:{
    'controller.render.aw_rover':{ geometry:'Geometry.default', textures:['Texture.default'],
      materials:[{ '*':'Material.default' }] }
  } });
  const kinds = lab ? ['manual','idle','ground','free',invalid ? 'air' : 'old'] : ['manual'];
  file(rp + 'texts/languages.json',['en_US','ko_KR']);
  for (const [locale,hint] of [
    ['en_US','Move forward or back, steer left or right and sneak to exit.'],
    ['ko_KR','앞뒤로 이동하고 좌우로 조향합니다. 웅크리면 내립니다.']
  ]) {
    const lines = kinds.map(k => 'action.hint.exit.aw:rover_' + k + '=' + hint);
    file(rp + 'texts/' + locale + '.lang', Buffer.from(lines.join('\n')+'\n'));
  }
  for (const kind of kinds) {
    file(bp+'entities/'+kind+'.json',actor(kind));
    file(rp+'entity/'+kind+'.entity.json',visual(kind));
  }

  return entries;
}

export function generate(out, demo = false, invalid = false) {
  const entries = files(!demo, invalid);
  if (demo) {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive['RoverSteer-' + name + '.mcpack'] = zipSync(pack);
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
  generate(process.argv[2], process.argv[3] === '--demo', process.argv[3] === '--invalid-air');
}
