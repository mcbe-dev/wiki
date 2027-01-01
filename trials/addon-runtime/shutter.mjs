import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Shutter ' + side, description: 'Test which projectiles cross a shutter.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const palette = [0x182139, 0x5d7191, 0xe8e0be, 0x15d3f8, 0xffaf34, 0x71e529, 0xcb4cc5, 0xffffff];

function paint(hit) {
  const word = x => { const b = Buffer.alloc(4); b.writeUInt32BE(x); return b; };
  const chunk = (name, data) => {
    const part = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([word(data.length), part, word(crc32(part))]);
  };
  const w = 128, h = 32 * palette.length;
  const scan = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const i = y >> 5;
    const color = hit && i > 1 && i < 6 ? 0xff2233 : palette[i];
    for (let x = 0; x < w; x++) scan.writeUInt32BE(color * 256 + 255, 1 + y * (4 * w + 1) + 4 * x);
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(w), word(h), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scan)), chunk('IEND', Buffer.alloc(0))]);
}

const current = '1.26.70';
const pass = ['aw:shutter'];
export const panels = {
  shutter: {}, peer: {}, spare: {}, alias: {}, token: { subject: 'damager' }, badge: { subject: 'other' },
  proxy: { runtime: 'pig' },
  mute: { mute: true }, team: { team: true },
  gate16: { format: '1.16.100' }, gate40: { format: '1.21.40' }, gate26: { format: '1.26.0' }
};
export const shots = {
  plain: {}, pass: { ignore: pass },
  bare: { ignore: ['shutter'] }, peerName: { ignore: ['peer:shutter'] },
  family: { ignore: ['aw_panel'] }, wrong: { ignore: ['aw:sg_spare'] },
  pair: { ignore: [...pass, 'aw:sg_spare'] }, pigPass: { ignore: ['minecraft:pig'] },
  proxyName: { ignore: ['aw:sg_proxy'] },
  classic: { ignore: pass, isolated: false }, plainClassic: { isolated: false },
  fire: { runtime: 'fireball' }, firePass: { runtime: 'fireball', ignore: pass },
  snow: { runtime: 'snowball' }, snowPass: { runtime: 'snowball', ignore: pass },
  firePig: { runtime: 'fireball', ignore: ['minecraft:pig'] },
  fireProxy: { runtime: 'fireball', ignore: ['aw:sg_proxy'] },
  fireClassic: { runtime: 'fireball', ignore: pass, remove: true },
  f40: { ignore: pass, format: '1.21.40' }, f26: { ignore: pass, format: '1.26.0' },
  gate16Pass: { ignore: ['aw:sg_gate16'] }, gate40Pass: { ignore: ['aw:sg_gate40'] },
  gate26Pass: { ignore: ['aw:sg_gate26'] },
  both40: { ignore: ['aw:sg_gate40'], format: '1.21.40' },
  both26: { ignore: ['aw:sg_gate26'], format: '1.26.0' },
  drop: { remove: true }, dropPass: { remove: true, ignore: pass },
  strict: { strict: true }, filter: { filter: 'aw_target' }, all: { multiple: true },
  f40plain: { format: '1.21.40', numeric: true }, f40n: { format: '1.21.40', numeric: true, ignore: pass },
  f26plain: { format: '1.26.0', numeric: true }, f26n: { format: '1.26.0', numeric: true, ignore: pass },
  oldpig: { format: '1.21.40', numeric: true, ignore: ['minecraft:pig'] },
  aliasPass: { ignore: ['aw:pig'] }, proxyStrict: { ignore: ['minecraft:pig'], remove: true },
  many: { multiple: true, destroy: true },
  signal: { signal: true, multiple: true, destroy: true },
  signalOnce: { signal: true }, signalSnow: { signal: true, multiple: true, destroy: true, runtime: 'snowball' },
  signalBall: { signal: true, multiple: true, destroy: true, runtime: 'fireball' },
  signalArrow: { signal: true, multiple: true, destroy: true, runtime: 'arrow' },
  signalDrop: { signal: true, multiple: true, destroy: true, remove: true },
  stick: { signal: true, multiple: true, destroy: true, stick: true },
  stickArrow: { signal: true, multiple: true, destroy: true, stick: true, runtime: 'arrow' },
  stickSnow: { signal: true, multiple: true, destroy: true, stick: true, runtime: 'snowball' },
  stickBall: { signal: true, multiple: true, destroy: true, stick: true, runtime: 'fireball' },
  stopEarly: { signal: true, multiple: true, destroy: true, stick: true, runtime: 'arrow', strict: true },
  unmarked: { multiple: true, destroy: true, stick: true },
  filterOther: { signal: true, runtime: 'fireball', multiple: true, burst: true, unlessPanel: 'other' },
  filterTarget: { signal: true, runtime: 'fireball', multiple: true, burst: true, unlessPanel: 'target' },
  barePig: { ignore: ['pig'] },
  flare: { signal: true, runtime: 'fireball', multiple: true, burst: true },
  arm2: { signal: true, runtime: 'fireball', multiple: true, burst: true, timer: 0.1 },
  arm6: { signal: true, runtime: 'fireball', multiple: true, burst: true, timer: 0.3 },
  arm9: { signal: true, runtime: 'fireball', multiple: true, burst: true, timer: 0.45 },
  arm12: { signal: true, runtime: 'fireball', multiple: true, burst: true, timer: 0.6 },
  passFlare: { ignore: ['minecraft:pig'], runtime: 'fireball', multiple: true, burst: true },
  skip: { ignore: ['minecraft:pig'], timer: 0.4 }
};
export const guns = { open: 'pass', closed: 'plain', flame: 'firePass', light: 'snowPass',
  red: 'pass', gate: 'dropPass', check: 'skip', allow: 'signal', deny: 'many', proxyGun: 'pigPass', proxyFire: 'firePig',
  allyBall: 'signalBall', foeBall: 'signalBall', allyArrow: 'signalArrow', foeArrow: 'signalArrow',
  allySnow: 'signalSnow', foeSnow: 'signalSnow', spark: 'flare', shortFuse: 'arm6', lateFuse: 'arm9',
  lightGate: 'passFlare', aliasGun: 'aliasPass', allyStick: 'stickArrow', foeStick: 'stickArrow',
  marked: 'stick', blank: 'unmarked', allyStickSnow: 'stickSnow', foeStickSnow: 'stickSnow' };
const has = (o, k) => Object.hasOwn(o, k);
export const id = k => k === 'alias' ? 'aw:pig' : k === 'peer' ? 'peer:shutter' : k === 'shutter' ? 'aw:shutter' : 'aw:sg_' + k.toLowerCase();

export function projectile(options) {
  const impact = { damage: options.numeric ? 3 : { min: 3, max: 3 }, knockback: false,
    destroy_on_hit: !options.multiple || !!options.destroy };
  if (options.strict) impact.destroy_on_hit_requires_damage = false;
  if (options.filter) impact.filter = options.filter;
  const data = { power: 1, gravity: 0, inertia: 1, uncertainty_base: 0, uncertainty_multiplier: 0,
    on_hit: { impact_damage: impact }, should_bounce: 'no' };
  if (options.ignore) data.ignored_entities = options.ignore;
  if (options.isolated === false || options.runtime) data.isolated_physics = false;
  if (options.remove) data.on_hit.remove_on_hit = {};
  if (options.stick) data.on_hit.stick_in_ground = {};
  if (options.burst && !options.timer) data.on_hit.definition_event = {
    affect_projectile: true, event_trigger: { event: 'aw:flare', target: 'self' }
  };
  if (options.unlessPanel) data.on_hit.definition_event.event_trigger.filters = {
    test: 'is_family', subject: options.unlessPanel, operator: '!=', value: 'aw_panel'
  };
  if (options.multiple) data.multiple_targets = true;
  return data;
}

export function actor(k) {
  const bullet = has(shots, k), gun = has(guns, k);
  const spec = shots[k] ?? panels[k] ?? {};
  const description = { identifier: id(k), is_spawnable: false, is_summonable: true };
  if (spec.runtime) description.runtime_identifier = 'minecraft:' + spec.runtime;
  const family = bullet ? 'aw_bolt' : k === 'target' ? 'aw_target' : has(panels, k) ? 'aw_panel'
    : ['red', 'pink'].includes(k) || k.startsWith('foe') ? 'aw_pink' : 'aw_teal';
  const c = {
    'minecraft:type_family': { family: spec.signal ? [family, 'aw_signal'] : [family] },
    'minecraft:collision_box': bullet ? { width: 0.16, height: 0.16 } : { width: 1, height: 2 },
    'minecraft:health': { value: 40, max: 40 },
    'minecraft:persistent': {},
    'minecraft:physics': { has_gravity: !bullet }
  };
  const entity = { description, components: c };
  if (bullet) c['minecraft:projectile'] = projectile(spec);
  if (spec.timer) {
    description.properties = { 'aw:sealed': { type: 'bool', default: false } };
    c['minecraft:timer'] = { looping: false, time: { min: spec.timer, max: spec.timer },
      time_down_event: { event: 'aw:seal', target: 'self' } };
    const late = spec.burst ? { ...spec, timer: undefined } : {};
    entity.component_groups = { 'aw:late': { 'minecraft:projectile': projectile(late) } };
    entity.events = { 'aw:seal': { add: { component_groups: ['aw:late'] }, set_property: { 'aw:sealed': true } } };
  }
  if (spec.burst) {
    entity.component_groups ??= {};
    entity.events ??= {};
    entity.component_groups['aw:burst'] = { 'minecraft:explode': {
      fuse_lit: true, fuse_length: 0, power: 1, causes_fire: false, breaks_blocks: false
    } };
    entity.events['aw:flare'] = { add: { component_groups: ['aw:burst'] } };
  }
  if (spec.mute || spec.team || spec.subject) {
    const when = { cause: 'projectile', deals_damage: 'no' };
    if (spec.team) when.on_damage = { filters: { test: 'is_family', subject: 'other', value: 'aw_teal' } };
    if (spec.subject) when.on_damage = { filters: { test: 'is_family', subject: spec.subject, value: 'aw_signal' } };
    c['minecraft:damage_sensor'] = { triggers: [when] };
  }
  if (gun) {
    Object.assign(c, {
      'minecraft:movement': { value: 0.01 }, 'minecraft:movement.basic': {},
      'minecraft:navigation.walk': {}, 'minecraft:follow_range': { value: 24 },
      'minecraft:jump.static': {},
      'minecraft:on_target_acquired': { event: 'aw:count', target: 'self' }
    });
    entity.component_groups = {
      'aw:active': {
        'minecraft:behavior.nearest_attackable_target': { priority: 1, must_see: true,
          entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'aw_target' }, max_dist: 17 }] },
        'minecraft:behavior.ranged_attack': { priority: 2, attack_interval: { min: 1, max: 1 },
          attack_range: { min: 0, max: 16 } },
        'minecraft:shooter': { def: id(guns[k]), power: 1 }
      },
      'aw:clock': { 'minecraft:timer': { looping: false, time: { min: 1.7, max: 1.7 },
        time_down_event: { event: 'aw:rest', target: 'self' } } }
    };
    entity.events = {
      'minecraft:entity_spawned': { add: { component_groups: ['aw:active'] } },
      'aw:count': { add: { component_groups: ['aw:clock'] } },
      'aw:rest': { remove: { component_groups: ['aw:active', 'aw:clock'] } }
    };
  }
  return { format_version: spec.format ?? current, 'minecraft:entity': entity };
}
export function model(kind) {
  const cubes = [];
  const box = (x, y, z, w, h, d, i) => cubes.push({ origin: [x, y, z], size: [w, h, d], uv: [0, i * 32] });
  if (kind === 'bolt') {
    box(-2, -2, -2, 4, 4, 4, 4);
    box(-1, -1, -3, 2, 2, 6, 7);
  } else if (kind === 'panel' || kind === 'mark') {
    const frame = kind === 'panel' ? 3 : 5;
    box(-8, 0, -4, 16, 2, 8, 0);
    for (const x of [-8, 6]) {
      box(x, 2, -2, 2, 28, 4, 1);
      box(x, 3, -2.5, 2, 6, 5, frame);
    }
    box(-8, 29, -2, 16, 3, 4, frame);
    if (kind === 'panel') {
      for (let i = 0; i < 5; i++) box(-6, 5 + i * 5, -1, 12, 3, 2, frame);
      box(-2, 13, -2, 4, 7, 4, 2);
    } else {
      box(-6, 9, -1, 12, 14, 2, 0);
      box(-5, 11, -2, 10, 10, 4, frame);
      box(-3, 13, -2.5, 6, 6, 5, 7);
      box(-1, 15, -3, 2, 2, 6, frame);
    }
  } else {
    const trim = kind === 'teal' ? 3 : 6;
    box(-8, 0, -7, 16, 4, 14, 0);
    box(-5, 4, -5, 10, 8, 10, 1);
    box(-6, 8, -6, 12, 3, 12, trim);
    box(-7, 12, -6, 14, 11, 12, 0);
    for (const x of [-8, 5]) box(x, 15, -7, 3, 9, 14, trim);
    box(-4, 15, -12, 8, 7, 9, 1);
    box(-3, 16, -13, 6, 5, 1, trim);
    box(-2, 17, -14, 4, 3, 1, 0);
    box(-5, 23, -5, 10, 4, 9, 2);
    box(-3, 24, -6, 6, 2, 2, trim);
    box(-6, 27, -5, 12, 2, 10, trim);
  }
  return { format_version: '1.16.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_sg.' + kind, texture_width: 128, texture_height: 256,
      visible_bounds_width: 4, visible_bounds_height: 5, visible_bounds_offset: [0, 1, 0] },
    bones: [{ name: 'root', pivot: [0, 0, 0], cubes }]
  }] };
}
export function visual(k) {
  const shape = has(shots, k) ? 'bolt' : has(panels, k) ? 'panel' : k === 'target' ? 'mark'
    : ['closed', 'deny', 'red', 'pink', 'blank'].includes(k) || k.startsWith('foe') ? 'pink' : 'teal';
  return { format_version: '1.10.0', 'minecraft:client_entity': { description: {
    identifier: id(k), materials: { default: 'entity_alphatest' },
    textures: { base: 'textures/aw/shutter', hit: 'textures/aw/shutter_hit' },
    geometry: { default: 'geometry.aw_sg.' + shape }, render_controllers: ['controller.render.aw_sg']
  } } };
}

// Both selectors use a turret that targets only the range's own practice mark.
export const demonstrations = {
  ally: ['team', 'allyStick'], foe: ['team', 'foeStick'],
  marked: ['token', 'marked'], blank: ['token', 'blank']
};

function demoActor(k) {
  const file = actor(k);
  const e = file['minecraft:entity'];
  const c = e.components;
  if (k === 'target') c['minecraft:type_family'].family = ['aw_sg_mark'];
  if (has(guns, k)) {
    const aim = e.component_groups['aw:active']['minecraft:behavior.nearest_attackable_target'];
    aim.entity_types[0].filters.value = 'aw_sg_mark';
  }
  c['minecraft:type_family'].family.push('aw_sg_demo');
  delete c['minecraft:persistent'];
  c['minecraft:transient'] = {};
  e.component_groups ??= {};
  e.events ??= {};
  e.component_groups['aw:gone'] = { 'minecraft:instant_despawn': {} };
  e.events['aw:retire'] = { add: { component_groups: ['aw:gone'] } };
  if (has(shots, k)) {
    c['minecraft:timer'] = { looping: false, time: { min: 2, max: 2 },
      time_down_event: { event: 'aw:retire', target: 'self' } };
  }
  return file;
}

export function files(lab) {
  const b=header('BP'),r=header('RP');
  const bp='behavior_packs/probe/',rp='resource_packs/probe/';
  const entries={};
  function file(path,data) {
    entries[path]=Buffer.isBuffer(data)?data:Buffer.from(JSON.stringify(data,null,2)+'\n');
  }
  const manifest={format_version:2,header:b,modules:[{type:'data',uuid:randomUUID(),version}],
    dependencies:[{uuid:r.uuid,version}]};
  if(lab) {
    manifest.modules.push({type:'script',language:'javascript',entry:'scripts/shutter-lab.js',uuid:randomUUID(),version});
    manifest.dependencies.push({module_name:'@minecraft/server',version:'2.12.0'});
  }
  file(bp+'manifest.json',manifest);
  file(rp+'manifest.json',{format_version:2,header:r,modules:[{type:'resources',uuid:randomUUID(),version}]});
  file('world_behavior_packs.json',[{pack_id:b.uuid,version}]);
  file('world_resource_packs.json',[{pack_id:r.uuid,version}]);
  if(lab) file(bp+'scripts/shutter-lab.js',readFileSync(new URL('shutter-lab.js',import.meta.url)));
  file(rp+'textures/aw/shutter.png',paint(false));
  file(rp+'textures/aw/shutter_hit.png',paint(true));
  for(const part of ['panel','mark','teal','pink','bolt']) {
    file(rp+'models/entity/'+part+'.geo.json',model(part));
  }
  file(rp+'render_controllers/shutter.json',{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_sg':{geometry:'Geometry.default',textures:['query.health < 39 ? Texture.hit : Texture.base'],
      materials:[{'*':'Material.default'}]}
  }});
  const kinds = lab ? [...Object.keys(panels), ...Object.keys(shots), ...Object.keys(guns), 'blue', 'pink', 'target']
    : [...new Set(['target', ...Object.values(demonstrations).flatMap(([panel, gun]) => [panel, gun, guns[gun]])])];
  for(const k of kinds) {
    file(bp+'entities/'+k+'.json',lab ? actor(k) : demoActor(k));
    file(rp+'entity/'+k+'.entity.json',visual(k));
  }
  if (!lab) {
    for (const [mode, [panel, gun]] of Object.entries(demonstrations)) {
      file(bp + 'functions/shutter/' + mode + '.mcfunction', Buffer.from([
        'summon ' + id(panel) + ' ~ ~ ~5 90 0',
        'summon ' + id('target') + ' ~7 ~ ~5 90 0',
        'summon ' + id(gun) + ' ~-5 ~ ~5 -90 0', ''
      ].join('\n')));
    }
    file(bp + 'functions/shutter/clear.mcfunction',
      Buffer.from('event entity @e[family=aw_sg_demo,r=24] aw:retire\n'));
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
      archive['Shutter-' + name + '.mcpack'] = zipSync(pack);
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
  if (!process.argv[2] || (process.argv[3] && process.argv[3] !== '--demo') || process.argv.length > 4) {
    throw Error('Use shutter.mjs new-folder or shutter.mjs Shutter.mcaddon --demo');
  }
  generate(process.argv[2], process.argv[3] === '--demo');
}
