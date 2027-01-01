import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'StrideHold ' + side, description: 'Hold a walking pose, then continue.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const palette = [0x172533, 0x536478, 0xd4bf95, 0x00efff, 0xff7b03, 0x80c6be, 0xff13df, 0xffffff, 0xffff08, 0x66ff13];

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

const flag = value => ({ type: 'bool', default: value, client_sync: true });
const allKinds = ['clock','memo','saved','weight','gate','distance','speed'];
export function actor(kind) {
  const properties = { 'aw:held': flag(false), 'aw:hidden': flag(false), 'aw:march': flag(true) };
  const events = {};
  for (const [name, prop, value] of [
    ['hold','held',true], ['resume','held',false], ['hide','hidden',true], ['show','hidden',false],
    ['march','march',true], ['track','march',false]
  ]) events['aw:' + name] = { set_property: { ['aw:' + prop]: value } };
  if (kind === 'saved') properties['aw:step'] = { type: 'int', range: [0,79], default: 0, client_sync: true };
  const components = {
    'minecraft:type_family': { family: ['aw_walker'] },
    'minecraft:health': { value: 10, max: 10 },
    'minecraft:collision_box': { width: 0.75, height: 2.1 },
    'minecraft:physics': { has_gravity: true, has_collision: true },
    'minecraft:persistent': {}
  };
  if (['clock','distance','speed'].includes(kind)) Object.assign(components, {
    'minecraft:movement': { value: 0.12 }, 'minecraft:movement.basic': {},
    'minecraft:navigation.walk': { can_walk: true, avoid_water: true },
    'minecraft:jump.static': {},
    'minecraft:behavior.tempt': { priority: 1, speed_multiplier: 0.75, items: ['minecraft:stick'], within_radius: 14 }
  });
  return { format_version: '1.26.70', 'minecraft:entity': {
    description: { identifier: 'aw:stride_' + kind, is_summonable: true, is_spawnable: false, properties },
    components, events
  } };
}

function model() {
  const box = (origin, size, band) => ({ origin, size, uv: [0, band * 32] });
  const shell = [
    box([-6,14,-5], [12,10,10], 1), box([-7,15,-4], [14,5,8], 0),
    box([-7.5,16,-2], [15,3,4], 2), box([-4,24,-3], [8,2,6], 0),
    box([-6,26,-7], [12,7,13], 2), box([-6.5,27,-7.5], [13,4,10], 0),
    box([-7,28,-5], [14,2,2], 5), box([-4,33,-4], [8,1,8], 1),
    box([-1,27,7], [2,9,2], 1), box([-2,36,-14], [4,2,28], 0)
  ];
  for (const z of [-12,-6,0,6,12]) shell.push(box([-2.5,36,z - 0.5],[5,3,1],7));
  const bones = [{ name: 'root', pivot: [0,0,0], cubes: shell }];
  for (const [name, x, color] of [['near',-5,3],['far',1,4]]) {
    bones.push({ name, parent: 'root', pivot: [x + 2,15,0], cubes: [
      box([x,3,-2], [4,12,4], 1), box([x - 0.5,8,-2.5], [5,2,5], 0),
      box([x - 0.5,0,-4], [5,4,7], color), box([x - 0.5,0,-4.5], [5,1,8], 0)
    ] });
  }
  bones.push({ name: 'marker', parent: 'root', pivot: [0,41,0], cubes: [box([-2,40,-1],[4,3,2],6)] },
    { name: 'pulse', parent: 'root', pivot: [0,29,10], cubes: [box([-2,27.5,9],[4,3,3],8)] },
    { name: 'lamp', parent: 'root', pivot: [0,22,0], cubes: [box([-7,20,-2],[14,3,4],9)] });
  return { format_version: '1.16.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_stride', texture_width: 128, texture_height: 32 * palette.length,
      visible_bounds_width: 5, visible_bounds_height: 5, visible_bounds_offset: [0,1.5,0] }, bones
  }] };
}

const held = "q.property('aw:held')";
const hide = "q.property('aw:hidden')";
const advance = "q.property('aw:march') || q.modified_move_speed > 0.01";
export function stride(kind) {
  const keys = sign => Object.fromEntries([-42,0,42,0,-42].map((x,i) => [i + '.0', [x === 0 ? 0 : x * sign, 0, 0]]));
  const clip = { loop: true, animation_length: 4, bones: {
    near: { rotation: keys(1) }, far: { rotation: keys(-1) },
    marker: { position: [0,0,'q.anim_time * 6 - 12'] }
  } };
  if (kind === 'clock') clip.anim_time_update = held + ' || !(' + advance + ') ? q.anim_time : q.anim_time + q.delta_time';
  if (kind === 'memo') clip.anim_time_update = 'v.walk';
  if (kind === 'saved') clip.anim_time_update = "q.property('aw:step') * 0.05";
  if (kind === 'weight') clip.blend_weight = held + ' ? 0 : 1';
  if (kind === 'distance' || kind === 'speed') clip.anim_time_update = 'q.modified_distance_moved * 0.8';
  return clip;
}

function visual(kind) {
  const scripts = { animate: ['drive', 'status'] };
  if (kind === 'memo') {
    scripts.initialize = ['v.walk = 0;'];
    scripts.pre_animation = ['v.walk = ' + held + ' ? v.walk : math.mod(v.walk + q.delta_time, 4);'];
  }
  return { format_version: '1.10.0', 'minecraft:client_entity': { description: {
    identifier: 'aw:stride_' + kind, materials: { default: 'entity_alphatest' },
    textures: { default: 'textures/aw/stride' }, geometry: { default: 'geometry.aw_stride' },
    render_controllers: ['controller.render.aw_stride'], scripts,
    animations: { drive: 'controller.animation.aw_stride.' + kind, step: 'animation.aw_stride.' + kind,
      status: 'animation.aw_stride.status' }
  } } };
}
export function controller(kind) {
  const condition = kind === 'gate' ? held : kind === 'speed' ? 'q.modified_move_speed <= 0.01' : hide;
  return { initial_state: 'walking', states: {
    walking: { animations: ['step'], transitions: [{ off: condition }] },
    off: { transitions: [{ walking: '!(' + condition + ')' }] }
  } };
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
    { type: 'script', language: 'javascript', entry: lab ? 'scripts/stride-hold-lab.js' : 'scripts/stride-hold.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  for (const script of lab ? ['stride-hold.js', 'stride-hold-lab.js'] : ['stride-hold.js']) {
    file(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  }
  file(rp + 'textures/aw/stride.png', paint());
  file(rp + 'models/entity/stride.geo.json', model());
  file(rp + 'render_controllers/stride.json', { format_version: '1.8.0', render_controllers: {
    'controller.render.aw_stride': { geometry: 'Geometry.default', textures: ['Texture.default'],
      materials: [{ '*': 'Material.default' }] }
  } });
  const animations = { 'animation.aw_stride.status': { loop: true, bones: {
    pulse: { position: [0, 'math.sin(q.life_time * 210) * 3.4', 0] },
    lamp: { scale: held + ' ? 1 : 0' }
  } } };
  const controllers = {};
  for (const kind of lab ? allKinds : ['clock','saved']) {
    file(bp + 'entities/' + kind + '.json', actor(kind));
    file(rp + 'entity/' + kind + '.entity.json', visual(kind));
    animations['animation.aw_stride.' + kind] = stride(kind);
    controllers['controller.animation.aw_stride.' + kind] = controller(kind);
  }
  file(rp + 'animations/stride.animation.json', { format_version: '1.10.0', animations });
  file(rp + 'animation_controllers/stride.json', { format_version: '1.10.0', animation_controllers: controllers });

  return entries;
}

export function generate(out, demo = false) {
  const entries = files(!demo);
  if (demo) {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive['StrideHold-' + name + '.mcpack'] = zipSync(pack);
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
