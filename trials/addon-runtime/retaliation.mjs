import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Retaliation ' + side, description: 'Observe a sentry after a ranged hit.',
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

export const bolts = {
  plain:{}, old:{ legacy:true }, snow:{ runtime:'snowball' }, arrow:{ runtime:'arrow' },
  ball:{ runtime:'fireball' }, dart:{ remove:true }, flake:{runtime:'snowball',remove:true},
  tip:{runtime:'arrow',remove:true}, ember:{runtime:'fireball',remove:true},
  vanish:{ vanish:true }, emberless:{ vanish:true,legacy:true }
};
const actors = ['sentry','blue','green'];
const weapons = ['plain','snow','arrow','ball','old','dart','flake','tip','ember','vanish','fire','small'];
const allowed = k => Object.hasOwn(bolts,k);
export const ammo = k => k==='fire'?'minecraft:fireball':k==='small'?'minecraft:small_fireball':'aw:ret_'+k;
const group = k => ({test:'is_family',subject:'target',value:'aw_ret_'+k});
export function actor(k,probe=true) {
  const bullet=allowed(k);
  const ai=k.startsWith('gun_');
  const sentry=k==='sentry';
  const runtime=bolts[k]?.runtime;
  const id='aw:ret_'+k;
  const desc={identifier:id,is_spawnable:false,is_summonable:true};
  if(runtime) desc.runtime_identifier='minecraft:'+runtime;
  const family=bullet?'bolt':sentry?'guard':k==='green'?'green':'blue';
  const c={
    'minecraft:type_family':{family:['aw_ret_'+family]},
    'minecraft:collision_box':bullet?{width:0.16,height:0.16}:{width:0.8,height:2},
    'minecraft:health':{value:80,max:80},
    'minecraft:persistent':{},
    'minecraft:physics':{has_gravity:!bullet}
  };
  const e={description:desc,components:c};
  if(bullet) {
    const prop=bolts[k];
    const impact={damage:{min:3,max:3},knockback:false,destroy_on_hit:!!prop.remove};
    c['minecraft:projectile']={
      power:1,gravity:0,inertia:1,uncertainty_base:0,uncertainty_multiplier:0,
      on_hit:{impact_damage:impact,...(prop.vanish?{remove_on_hit:{}}:{})},
      ...(prop.legacy||runtime?{isolated_physics:false}:{}),should_bounce:'no'
    };
  }
  if(sentry||ai) {
    c['minecraft:movement']={value:sentry?0.27:0.01};
    c['minecraft:movement.basic']={};
    c['minecraft:navigation.walk']={};
    c['minecraft:follow_range']={value:32};
    c['minecraft:jump.static']={};
  }
  if(sentry) {
    c['minecraft:behavior.hurt_by_target']={priority:1};
    c['minecraft:behavior.melee_attack']={priority:2,speed_multiplier:1,track_target:true};
    c['minecraft:attack']={damage:2};
    if(probe) {
      desc.properties={'aw:focus':{type:'int',range:[0,4],default:0}};
      c['minecraft:on_target_acquired']={event:'aw:seen',target:'self'};
      e.events={'aw:seen':{sequence:[
        {set_property:{'aw:focus':4}},
        ...['blue','green','bolt'].map((v,i)=>({filters:group(v),set_property:{'aw:focus':i+1}}))
      ]}};
    }
  }
  if(ai) {
    const a=k.slice(4);
    const goal={
      'minecraft:behavior.nearest_attackable_target':{
        priority:1,must_see:true,
        entity_types:[{filters:{test:'is_family',subject:'other',value:'aw_ret_guard'},max_dist:16}]
      },
      'minecraft:behavior.ranged_attack':{priority:2,attack_interval:{min:1,max:1},attack_range:{min:0,max:14}},
      'minecraft:shooter':{def:ammo(a),power:1}
    };
    e.component_groups={'aw:aim':goal};
    e.events={
      'minecraft:entity_spawned':{add:{component_groups:['aw:aim']}},
      'aw:rest':{remove:{component_groups:['aw:aim']}}
    };
    if(!probe) {
      c['minecraft:on_target_acquired']={event:'aw:arm',target:'self'};
      e.component_groups['aw:clock']={
        'minecraft:timer':{looping:false,time:{min:1.9,max:1.9},time_down_event:{event:'aw:rest',target:'self'}}
      };
      e.events['aw:arm']={add:{component_groups:['aw:clock']}};
      e.events['aw:rest']={remove:{component_groups:['aw:aim','aw:clock']}};
    }
  }
  return {format_version:'1.26.70','minecraft:entity':e};
}
export function model(kind) {
  const cubes=[];
  const box=(x,y,z,w,h,d,i)=>cubes.push({origin:[x,y,z],size:[w,h,d],uv:[0,i*32]});
  const color={guard:6,blue:3,green:5,bolt:4}[kind];
  if(kind==='bolt') {
    box(-2,-2,-2,4,4,4,4);
    box(-1,-1,-3,2,2,1,7);
  } else {
    for(const x of [-5,1]) {
      box(x,0,-3,4,5,6,0);
      box(x,5,-2,4,5,4,1);
    }
    box(-5,10,-4,10,9,8,color);
    box(-3,12,-4.5,6,4,1,0);
    box(-2,13,-5,4,2,1,7);
    for(const x of [-8,5]){
      box(x,11,-3,3,7,6,1);
      box(x,15,-3,3,3,6,color);
      box(x,9,-4,3,4,5,0);
    }
    box(-3,19,-2,6,2,4,1);
    box(-6,21,-5,12,9,10,color);
    box(-5,23,-5.5,10,5,1,0);
    for(const x of [-4,2])box(x,24,-6,2,2,1,7);
    box(-4,30,-3,8,1,6,0);
    if(kind==='guard') {
      box(-1,30,-4,2,2,8,4);
      for(const x of [-6,4])box(x,28,-4,2,4,4,4);
    }
    if(kind==='blue')box(-8,10,-9,4,4,10,3);
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_ret.'+kind,texture_width:128,texture_height:256,
      visible_bounds_width:4,visible_bounds_height:5,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0],cubes}]
  }]};
}
export function visual(k) {
  const shape=allowed(k)?'bolt':k==='sentry'?'guard':k==='green'?'green':'blue';
  return {format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier:'aw:ret_'+k,materials:{default:'entity_alphatest'},
    textures:{default:'textures/aw/ret'},geometry:{default:'geometry.aw_ret.'+shape},
    render_controllers:['controller.render.aw_ret']
  }}};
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
    manifest.modules.push({type:'script',language:'javascript',entry:'scripts/retaliation-lab.js',uuid:randomUUID(),version});
    manifest.dependencies.push({module_name:'@minecraft/server',version:'2.12.0'});
  }
  file(bp+'manifest.json',manifest);
  file(rp+'manifest.json',{format_version:2,header:r,modules:[{type:'resources',uuid:randomUUID(),version}]});
  file('world_behavior_packs.json',[{pack_id:b.uuid,version}]);
  file('world_resource_packs.json',[{pack_id:r.uuid,version}]);
  if(lab) file(bp+'scripts/retaliation-lab.js',readFileSync(new URL('retaliation-lab.js',import.meta.url)));
  file(rp+'textures/aw/ret.png',paint());
  for(const part of lab?['guard','blue','green','bolt']:['guard','blue','bolt']) {
    file(rp+'models/entity/'+part+'.geo.json',model(part));
  }
  file(rp+'render_controllers/ret.json',{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_ret':{geometry:'Geometry.default',textures:['Texture.default'],
      materials:[{'*':'Material.default'}]}
  }});
  const kinds=lab?[...actors,...Object.keys(bolts),...weapons.map(k=>'gun_'+k)]:['sentry','dart','gun_dart','flake','gun_flake','tip','gun_tip'];
  for(const k of kinds) {
    file(bp+'entities/'+k+'.json',actor(k,lab));
    file(rp+'entity/'+k+'.entity.json',visual(k));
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
      archive['Retaliation-' + name + '.mcpack'] = zipSync(pack);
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
