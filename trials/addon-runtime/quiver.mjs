import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Quiver ' + side, description: 'Load arrows into a stationary turret.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const palette = [0x172533, 0x536478, 0xd4bf95, 0x32c9ed, 0xff9a2e, 0x8afb36, 0xf23952, 0xffffff];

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

export const kinds = ['mark', 'plain', 'list', 'fallback', 'swap', 'fire', 'gate', 'meter'];
const held = { test: 'has_equipment', subject: 'self', domain: 'inventory', value: 'minecraft:arrow' };
const hasGun = { test: 'has_component', subject: 'self', value: 'minecraft:shooter' };

export function actor(kind, named = false) {
  const target = kind === 'mark';
  const c = {
    'minecraft:type_family': { family: [target ? 'aw_q_mark' : 'aw_q_gun'] },
    'minecraft:collision_box': { width: 1, height: 2 },
    'minecraft:health': { value: 200, max: 200 },
    'minecraft:persistent': {},
    'minecraft:knockback_resistance': { value: 1 },
    'minecraft:physics': { has_gravity: true }
  };
  const e = {
    description: { identifier: 'aw:q_' + kind, is_spawnable: false, is_summonable: true },
    components: c
  };
  if (!target) {
    if (named) c['minecraft:nameable'] = {};
    c['minecraft:inventory'] = {
      container_type: 'container', inventory_size: 27, private: false, can_be_siphoned_from: false
    };
    c['minecraft:movement'] = { value: 0 };
    c['minecraft:movement.basic'] = {};
    c['minecraft:navigation.walk'] = {};
    c['minecraft:follow_range'] = { value: 14 };
    c['minecraft:behavior.nearest_attackable_target'] = {
      priority: 1, must_see: true,
      entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'aw_q_mark' }, max_dist: 12 }]
    };
    const gun = { def: 'minecraft:arrow', power: 1.5 };
    if (['list', 'fallback', 'swap', 'meter'].includes(kind)) {
      gun.projectiles = [{ def: 'minecraft:arrow', filters: held }];
      if (kind === 'list' || kind === 'meter') delete gun.def;
      if (kind === 'swap') gun.def = 'minecraft:snowball';
    }
    const attack = { priority: 2, attack_range: { min: 0, max: 12 } };
    const aim = {
      'minecraft:shooter': gun,
      'minecraft:behavior.ranged_attack': { ...attack, attack_interval: { min: 1, max: 1 } }
    };
    if (kind === 'fire') {
      c['minecraft:behavior.fire_at_target'] = {
        ...attack, projectile_def: 'minecraft:arrow', attack_cooldown: 0.5, pre_shoot_delay: 0.3, post_shoot_delay: 0.2, filters: held
      };
    } else if (kind === 'gate') {
      c['minecraft:environment_sensor'] = { triggers: [
        { filters: { all_of: [held, { ...hasGun, operator: '!=' }] }, event: 'aw:arm' },
        { filters: { all_of: [{ ...held, operator: '!=' }, hasGun] }, event: 'aw:rest' }
      ] };
      e.component_groups = { 'aw:ready': { ...aim, 'minecraft:variant': { value: 1 } } };
      e.events = {
        'aw:arm': { add: { component_groups: ['aw:ready'] } },
        'aw:rest': { remove: { component_groups: ['aw:ready'] } }
      };
    } else Object.assign(c, aim);
  }
  return { format_version: '1.26.70', 'minecraft:entity': e };
}

export function model(kind) {
  const cubes = [];
  const box = (x,y,z,w,h,d,i) => cubes.push({ origin: [x,y,z], size: [w,h,d], uv: [0,i*32] });
  if (kind === 'mark') {
    box(-7,0,-4,14,3,8,0);
    box(-2,3,-1,4,10,2,2);
    box(-8,12,-2,16,16,4,7);
    for (const z of [-2.5,1.5]) {
      box(-6,14,z,12,12,1,6);
      box(-4,16,z-0.25,8,8,1.5,7);
      box(-2,18,z-0.5,4,4,2,6);
    }
    box(-4,28,-1,8,1,2,4);
  } else {
    box(-7,0,-7,14,3,14,0);
    box(-6,3,-6,12,8,12,1);
    box(-4,5,-6.5,8,4,1,0);
    box(-3,6,-7,6,2,1,4);
    for (const x of [-8,5]) {
      box(x,1,-8,3,11,3,3);
      box(x,1,5,3,11,3,3);
    }
    box(-5,11,-5,10,3,10,0);
    box(-4,14,-4,8,3,8,4);
    box(-6,17,-6,12,9,12,3);
    box(-5,20,-7,10,5,2,0);
    box(-3,21,-7.5,6,2,1,7);
    box(-2,17,-12,4,3,7,1);
    box(-2.5,16.5,-13,5,4,2,0);
    box(-1,18,-13.25,2,1,1,4);
    for (const x of [-8,6]) {
      box(x,18,-6,2,9,10,1);
      box(x-0.125,22,-7,2.25,3,12,4);
    }
    box(-3,26,-2,6,1,4,0);
    box(-2,27,-1,4,2,2,5);
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_q.'+kind,texture_width:128,texture_height:256,
      visible_bounds_width:4,visible_bounds_height:5,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0],cubes}]
  }]};
}

function visual(kind) {
  const shape = kind === 'mark' ? 'mark' : 'gun';
  return {format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier:'aw:q_'+kind,materials:{default:'entity_alphatest'},
    textures:{default:'textures/aw/quiver'},geometry:{default:'geometry.aw_q.'+shape},
    render_controllers:['controller.render.aw_q']
  }}};
}

export function files(lab, filterOnly = false) {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  const manifest = { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: 'scripts/quiver' + (lab ? '-lab' : '') + '.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] };
  if (filterOnly) {
    b.name = 'Quiver Filter BP';
    r.name = 'Quiver Filter RP';
    b.description = r.description = 'Test the inventory condition without spending arrows.';
    manifest.modules = manifest.modules.slice(0, 1);
    manifest.dependencies = manifest.dependencies.slice(0, 1);
  }
  file(bp+'manifest.json', manifest);
  file(rp+'manifest.json', { format_version: 2, header: r, modules: [{type:'resources',uuid: randomUUID(),version}] });
  file('world_behavior_packs.json', [{pack_id:b.uuid, version}]);
  file('world_resource_packs.json', [{pack_id:r.uuid, version}]);
  if (!filterOnly) file(bp+'scripts/quiver.js',readFileSync(new URL('quiver.js',import.meta.url)));
  if (lab) file(bp+'scripts/quiver-lab.js',readFileSync(new URL('quiver-lab.js',import.meta.url)));
  file(rp+'textures/aw/quiver.png',paint());
  for (const part of ['mark','gun']) file(rp+'models/entity/'+part+'.geo.json',model(part));
  file(rp+'render_controllers/quiver.json',{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_q':{geometry:'Geometry.default',textures:['Texture.default'],
      materials:[{'*':'Material.default'}]}
  }});
  const entriesToLoad = lab ? kinds : ['mark', filterOnly ? 'list' : 'meter'];
  file(rp+'texts/languages.json', ['en_US','ko_KR']);
  for (const [locale, names] of [
    ['en_US',{ mark:'Target', list:'Arrow check', meter:'Arrow turret' }],
    ['ko_KR',{ mark:'과녁', list:'화살 감지 포탑', meter:'화살 포탑' }]
  ]) {
    const labels = entriesToLoad.map(k=>'entity.aw:q_'+k+'.name='+(names[k]??k));
    file(rp+'texts/'+locale+'.lang',Buffer.from(labels.join('\n')+'\n'));
  }
  for (const k of entriesToLoad) {
    file(bp+'entities/'+k+'.json',actor(k, !lab));
    file(rp+'entity/'+k+'.entity.json',visual(k));
  }
  return entries;
}

export function generate(out, demo = false, filterOnly = false) {
  const entries = files(!demo && !filterOnly, filterOnly);
  if (demo || filterOnly) {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive[(filterOnly ? 'QuiverFilter-' : 'Quiver-') + name + '.mcpack'] = zipSync(pack);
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
  generate(process.argv[2], process.argv[3] === '--demo', process.argv[3] === '--filter');
}
