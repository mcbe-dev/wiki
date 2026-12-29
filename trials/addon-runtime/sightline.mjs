import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Sightline ' + side, description: 'A watch post and a two-part lookout.',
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

function model(name) {
  const box = (a, b, band) => ({ origin: a, size: b, uv: [0, band * 32] });
  const base = [box([-11, 0, -12], [22, 5, 24], 1), box([-8, 4, -9], [16, 4, 18], 0),
    box([-1, 2, -25], [2, 2, 16], 0), box([-2, 2, -28], [4, 3, 4], 3)];
  for (const x of [-13, 8]) {
    base.push(box([x, 0, -10], [5, 6, 20], 0));
    for (const z of [-9, -4, 1, 6]) base.push(box([x, 1, z], [5, 6, 3], 1));
  }
  const y = name === 'single' ? 8 : 0;
  const body = [box([-6, y, -5], [12, 5, 10], 2), box([-5, y + 4, -4], [10, 3, 8], 0),
    box([-1, y + 1, -18], [2, 2, 13], 2), box([-2, y + 1, -21], [4, 3, 4], 4)];
  const head = [box([-4, y + 7, -4], [8, 5, 8], 1), box([-3, y + 8, -5], [6, 3, 2], 0),
    box([-1, y + 8, -10], [2, 2, 6], 0), box([-2, y + 8, -13], [4, 3, 4], 5),
    box([-1, y + 12, -1], [2, 1, 2], 7)];
  const lamp = [box([-4, 0, -4], [8, 3, 8], 0), box([-2, 3, -2], [4, 10, 4], 1),
    box([-4, 12, -4], [8, 6, 8], 6), box([-2, 18, -2], [4, 2, 4], 6)];
  const cubes = name === 'lamp' ? lamp : name === 'single' ? [...base, ...body] : name === 'base' ? base : body;
  const bones = [{ name: 'root', pivot: [0, 0, 0], cubes }];
  if (name === 'single' || name === 'pilot') bones.push({
    name: 'head', parent: 'root', pivot: [0, y + 9, 0], cubes: head
  });
  return { format_version: '1.16.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_sight.' + name, texture_width: 128, texture_height: 256,
      visible_bounds_width: 6, visible_bounds_height: 5, visible_bounds_offset: [0, 1, 0] }, bones
  }] };
}

const flag = value => ({ type: 'bool', default: value, client_sync: true });
export function actor(kind) {
  const pilot = ['pilot', 'loose', 'reader'].includes(kind);
  const post = ['single', 'cart', 'open', 'raw'].includes(kind);
  const carrying = ['cart', 'open', 'raw'].includes(kind);
  const description = { identifier: 'aw:sight_' + kind, is_summonable: true, is_spawnable: false };
  const components = {
    'minecraft:type_family': { family: [pilot ? 'aw_pilot' : kind === 'lamp' ? 'aw_lamp' : 'aw_post'] },
    'minecraft:health': { value: 20, max: 20 },
    'minecraft:collision_box': { width: pilot || kind === 'lamp' ? 0.4 : 1.1, height: pilot ? 0.7 : 1 },
    'minecraft:physics': { has_gravity: true, has_collision: true },
    'minecraft:persistent': {}
  };
  const events = {}, groups = {};
  if (post || pilot) description.properties = {
    'aw:tracking': flag(false), 'aw:scan': flag(false), 'aw:moving': flag(false)
  };
  if (post) {
    components['minecraft:movement'] = { value: 0.2 };
    components['minecraft:follow_range'] = { value: 9 };
    components['minecraft:behavior.nearest_attackable_target'] = {
      priority: 1, must_see: true, must_see_forget_duration: 0.5, reselect_targets: true, scan_interval: 10,
      entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'aw_lamp' }, max_dist: 9 }]
    };
    components['minecraft:behavior.look_at_target'] = {
      priority: 2, probability: 1, look_distance: 9, look_time: { min: 12, max: 12 }
    };
    for (const [name, value] of [['acquired', true], ['escape', false]]) {
      components['minecraft:on_target_' + name] = { event: 'aw:' + name, target: 'self' };
      events['aw:' + name] = { set_property: { 'aw:tracking': value } };
    }
    events['aw:scan'] = { set_property: { 'aw:scan': true } };
    events['aw:rest'] = { set_property: { 'aw:scan': false } };
    groups['aw:fixed'] = { 'minecraft:body_rotation_blocked': {} };
    events['aw:anchor'] = { add: { component_groups: ['aw:fixed'] } };
    events['aw:release'] = { remove: { component_groups: ['aw:fixed'] } };
    if (kind === 'single') events['minecraft:entity_spawned'] = events['aw:anchor'];
  }
  if (kind === 'pilot' || kind === 'reader') components['minecraft:rotation_locked_to_vehicle'] = {};
  if (carrying || kind === 'seat') {
    components['minecraft:rideable'] = {
      seat_count: 1, family_types: [carrying ? 'aw_pilot' : 'player'], seats: [{ position: [0, 0.5, 0] }]
    };
  }
  if (carrying) components['minecraft:addrider'] = {
    riders: [{ entity_type: 'aw:sight_' + ({ cart: 'pilot', raw: 'reader', open: 'loose' }[kind]) }]
  };
  return { format_version: '1.26.70', 'minecraft:entity': {
    description, components, component_groups: groups, events
  } };
}

export function visual(kind) {
  const shape = ['pilot', 'loose', 'reader'].includes(kind) ? 'pilot' : kind === 'single' || kind === 'lamp' ? kind : 'base';
  const description = {
    identifier: 'aw:sight_' + kind, materials: { default: 'entity_alphatest' },
    textures: { default: 'textures/aw/sight' }, geometry: { default: 'geometry.aw_sight.' + shape },
    render_controllers: ['controller.render.aw_sight']
  };
  if (shape === 'single' || shape === 'pilot') {
    const target = shape === 'single' ? 'q.target_y_rotation' :
      kind === 'reader' ? 'math.min_angle(q.ride_head_y_rotation - q.ride_body_y_rotation)' : '0';
    description.animations = { aim: 'animation.aw_sight.head' };
    description.scripts = { pre_animation: [
      "v.focus = q.property('aw:tracking');",
      "v.travel = q.property('aw:moving');",
      "v.scan = q.property('aw:scan') ? 36 * math.sin(q.life_time * 96) : 0;",
      'v.desired = v.focus ? math.clamp(' + target + ', -85, 85) : (v.travel ? 0 : v.scan);',
      'v.aim = math.lerp(v.aim ?? 0, v.desired, math.min(1, q.delta_time * 14));'
    ], animate: ['aim'] };
  }
  return { format_version: '1.10.0', 'minecraft:client_entity': { description } };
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
    { type: 'script', language: 'javascript', entry: lab ? 'scripts/sightline-lab.js' : 'scripts/sightline.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] });
  file(rp + 'manifest.json', { format_version: 2, header: r, modules: [{ type: 'resources', uuid: randomUUID(), version }] });
  file('world_behavior_packs.json', [{ pack_id: b.uuid, version }]);
  file('world_resource_packs.json', [{ pack_id: r.uuid, version }]);
  for (const script of lab ? ['sightline.js', 'sightline-lab.js'] : ['sightline.js']) {
    file(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  }
  file(rp + 'textures/aw/sight.png', paint());
  for (const shape of ['base', 'pilot', 'single', 'lamp']) file(rp + 'models/entity/' + shape + '.geo.json', model(shape));
  file(rp + 'render_controllers/sight.json', { format_version: '1.8.0', render_controllers: {
    'controller.render.aw_sight': { geometry: 'Geometry.default', textures: ['Texture.default'],
      materials: [{ '*': 'Material.default' }] }
  } });
  file(rp + 'animations/sight.animation.json', { format_version: '1.10.0', animations: {
    'animation.aw_sight.head': { loop: true, bones: { head: { rotation: [0, 'v.aim', 0] } } }
  } });
  const kinds = ['single', 'cart', 'pilot', 'lamp'];
  if (lab) kinds.push('open', 'loose', 'seat', 'raw', 'reader');
  for (const kind of kinds) {
    file(bp + 'entities/' + kind + '.json', actor(kind));
    file(rp + 'entity/' + kind + '.entity.json', visual(kind));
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
      archive['Sightline-' + name + '.mcpack'] = zipSync(pack);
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
