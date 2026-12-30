import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Fender ' + side, description: 'Stand beside a pair of cargo pylons.',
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

export const profiles = {
  apart:{ x:[1.85,3.26] },
  mirror:{x:[-1.19,-2.6]}, narrow:{x:[1.19,2.6],width:1.1}, up:{x:[1.19,2.6],y:0.85}, floor:{x:[1.19,2.6],height:0.04},
  d002:{x:[1.198,2.6]},d005:{x:[1.195,2.6]},d02:{x:[1.18,2.6]},d05:{x:[1.15,2.6]},
  d10:{x:[1.1,2.6]},d20:{x:[1,2.6]},d30:{x:[0.9,2.6]},d40:{x:[0.8,2.6]},d49:{x:[0.71,2.6]},
  d50:{x:[0.7,2.6]},d51:{x:[0.69,2.6]},d60:{x:[0.6,2.6]},d75:{x:[0.45,2.6]},
  offset:{x:[-1.19,1.8]}, edges:{x:[-1.2,1.2]},
  brace:{x:[-1.76,1.76],solid:true}, bridge:{x:[-1.85,1.85]},
  drift:{x:[-1.19,1.85],solid:true},
  blank:{x:[1.19,2.6],collision:false,gravity:false}, locked:{x:[1.19,2.6],gravity:false},
  rock:{x:[1.19,2.6],solid:true}, driftpush:{x:[1.19,2.6],push:true},
  damp:{x:[1.19,2.6],through:1}, skip:{x:[1.19,2.6],zero:true},

  close:{}, far:{ x:[1.5,3] }, center:{ x:[-0.7,0.7] }, left:{ x:[-0.45,-2] },
  single:{ x:[0.45] }, thin:{ width:0.1 }, knee:{ height:0.2 }, high:{ y:0.95 },
  light:{ gravity:false }, pass:{ collision:false, gravity:false }, lazy:{ collision:false },
  block:{ solid:true }, blockfar:{ x:[1.5,3], solid:true }, push:{ push:true },
  doors:{ x:[-1.5,1.5], solid:true }, bar:{ x:[-1.5,1.5] },
  small:{ x:[0.94,2.4], width:0.5 }, edge:{ x:[1.2,2.6] },
  inset:{ x:[1.19,2.6] }, clear:{ x:[1.21,2.6] }, direct:{ x:[0.93,2.48],width:0.6 },
  tight:{ x:[-0.57,0.57], width:0.1 },
  tall:{ y:1.25,solid:true }, zero:{ x:[0,1.4] }, stacked:{ x:[0.45,0.85] },
  screen:{ x:[0.45,2], lean:true }
};
export const posts = {
  plain:{gate:true}, gate:{gate:true,solid:true}, one:{gate:true,solid:true,through:1}, open:{gate:true,through:1},
  post:{ solid:true }, off:{ solid:true,collision:false,gravity:false }, soft:{},
  weak:{ solid:true,collision:false }, float:{ solid:true,gravity:false },
  repulse:{solid:true,push:true}, marker:{collision:false,gravity:false}
};
export function actor(kind) {
  const deck=Object.hasOwn(profiles,kind);
  const f=(deck?profiles:posts)[kind];
  const c={
    'minecraft:type_family':{family:[deck?'aw_deck':'aw_fender']},
    'minecraft:health':{value:40,max:40},
    'minecraft:persistent':{},
    'minecraft:collision_box':{width:f.width ?? 1.2, height:f.height ?? (deck?0.8:2)},
    'minecraft:physics':{has_gravity:f.gravity ?? true,has_collision:f.collision ?? true}
  };
  if (f.gate) {
    delete c['minecraft:type_family'];
    c['minecraft:collision_box']={width:1,height:2};
    c['minecraft:health']={value:20,max:20};
  }
  if (f.through!==undefined) c['minecraft:push_through']={value:f.through};
  if (f.zero) c['minecraft:pushable_by_entity']={presets:[{push_mode:'none'}]};
  if (f.solid) c['minecraft:is_collidable']={};
  if (f.push) c['minecraft:pushable_by_entity']={};
  if (deck) {
    const x=f.x ?? [0.45,2];
    c['minecraft:rideable']={seat_count:x.length,family_types:['aw_fender'],
      seats:x.map(n=>({position:[n,f.y ?? 0.05,0]}))};
    if (f.lean) {
      c['minecraft:movement']={value:0.2};
      c['minecraft:movement.basic']={};
      c['minecraft:navigation.walk']={can_path_over_water:true};
    }
  }
  return {format_version:'1.26.70','minecraft:entity':{description:{identifier:'aw:fender_'+kind,
    is_spawnable:false,is_summonable:true},components:c}};
}

export function model(deck,gate=false) {
  const cubes=[];
  const box=(x,y,z,w,h,d,color)=>cubes.push({origin:[x,y,z],size:[w,h,d],uv:[0,color*32]});
  if(deck) {
    box(-9.5,0,-9.5,19,5,19,0);
    box(-9,5,-9,18,6,18,1);
    box(-8,11,-8,16,1.5,16,3);
    box(-4,12.5,-4,8,1,8,0);
    for(const x of [-8,5]) for(const z of [-9.5,8.5]) box(x,6,z,3,4,1,3);
    for(const x of [-20,8]) box(x,3,-1,12,2,2,1);
  } else {
    box(-9.5,0,-9.5,19,4,19,0);
    box(-9,4,-9,18,6,18,4);
    box(-9,10,-9,18,3,18,7);
    box(-9,13,-9,18,6,18,4);
    box(-9,19,-9,18,3,18,7);
    box(-9,22,-9,18,6,18,4);
    box(-9.5,28,-9.5,19,3,19,0);
    box(-7,31,-7,14,1,14,4);
  }
  if (gate) for (const b of cubes) for (const i of [0,2]) { b.origin[i]*=16/19; b.size[i]*=16/19; }
  return { format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_fender.'+(deck?'base':gate?'gate':'post'),texture_width:128,texture_height:256,
      visible_bounds_width:6,visible_bounds_height:5,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0],cubes}]
  }]};
}

export function demoActor(kind) {
  const definition=actor(kind);
  const c=definition['minecraft:entity'].components;
  if(kind==='post') c['minecraft:rotation_locked_to_vehicle']={};
  if(kind==='brace') {
    c['minecraft:body_rotation_always_follows_head']={};
    const command='ride @s summon_rider aw:fender_post';
    definition['minecraft:entity'].events={
      'minecraft:entity_spawned':{queue_command:{target:'self',command:[command,command]}}
    };
  }
  return definition;
}

export function visual(kind) {
  const shape=Object.hasOwn(profiles,kind)?'base':posts[kind].gate?'gate':'post';
  return {format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier:'aw:fender_'+kind,materials:{default:'entity_alphatest'},
    textures:{default:'textures/aw/fender'},geometry:{default:'geometry.aw_fender.'+shape},
    render_controllers:['controller.render.aw_fender']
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
    manifest.modules.push({type:'script',language:'javascript',entry:'scripts/fender-lab.js',uuid:randomUUID(),version});
    manifest.dependencies.push({module_name:'@minecraft/server',version:'2.12.0'});
  }
  file(bp+'manifest.json',manifest);
  file(rp+'manifest.json',{format_version:2,header:r,modules:[{type:'resources',uuid:randomUUID(),version}]});
  file('world_behavior_packs.json',[{pack_id:b.uuid,version}]);
  file('world_resource_packs.json',[{pack_id:r.uuid,version}]);
  if(lab)file(bp+'scripts/fender-lab.js',readFileSync(new URL('fender-lab.js', import.meta.url)));
  file(rp+'textures/aw/fender.png',paint());
  file(rp+'models/entity/base.geo.json',model(true));
  file(rp+'models/entity/post.geo.json',model(false));
  if(lab)file(rp+'models/entity/gate.geo.json',model(false,true));
  file(rp+'render_controllers/fender.json',{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_fender':{geometry:'Geometry.default',textures:['Texture.default'],
      materials:[{'*':'Material.default'}]}
  }});
  for(const kind of lab?[...Object.keys(profiles),...Object.keys(posts)]:['brace','post']){
    file(bp+'entities/'+kind+'.json',lab?actor(kind):demoActor(kind));
    file(rp+'entity/'+kind+'.entity.json',visual(kind));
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
      archive['Fender-' + name + '.mcpack'] = zipSync(pack);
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
