import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Clamp ' + side, description: 'Observe a marker above a moving support.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const palette = [0x172533, 0x536478, 0xd4bf95, 0x31cee5, 0xffad27, 0xa1f554, 0xf73f6b, 0xffffff];

function paint(frame=false) {
  const word = x => { const b = Buffer.alloc(4); b.writeUInt32BE(x); return b; };
  const chunk = (name, data) => {
    const part = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([word(data.length), part, word(crc32(part))]);
  };
  const w = frame?16:128, h = frame?16:32*palette.length;
  const scan = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    for (let x=0; x<w; x++) {
      let index=y>>5;
      if(frame){
        const edge=Math.min(x,y,15-x,15-y);
        if(edge>=2)continue;
        index=edge===0?0:1;
        if((x<3||x>12)&&(y<3||y>12))index=3;
      }
      scan.writeUInt32BE(palette[index]*256+255,1+y*(4*w+1)+4*x);
    }
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(w), word(h), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scan)), chunk('IEND', Buffer.alloc(0))]);
}

export const cases={
  first:{version:'1.26.10'},pin:{},thin:{size:0.12},body:{size:0.6},solid:{collision:true},
  shell:{size:0.6,collision:true},bare:{bare:true},legacy:{legacy:true},
  heavy:{size:0.6,collision:true,gravity:true},lock:{repair:true},
  free:{push:true},keep:{push:true,repair:true},lose:{push:true,lost:true},gone:{lost:true},
  cargo:{size:0.6,push:true,collision:true}
};

export function actor(k) {
  const v=cases[k], size=v.size??0;
  const c={
    'minecraft:type_family':{family:['aw_marker']},
    'minecraft:health':{value:80,max:80},
    'minecraft:collision_box':{width:size,height:size?size*1.5:0},
    'minecraft:persistent':{}
  };
  if(!v.bare)c['minecraft:physics']={has_collision:!!v.collision,has_gravity:!!v.gravity};
  if(v.push)c['minecraft:pushable_by_block']={};
  if(v.legacy)c['minecraft:pushable']={is_pushable:false,is_pushable_by_piston:false};
  const description={identifier:'aw:cl_'+k,is_summonable:true,is_spawnable:false,
    properties:{'aw:inside':{type:'bool',default:false}}};
  const events={'aw:in':{set_property:{'aw:inside':true}},'aw:out':v.lost?
    {add:{component_groups:['aw:delete']}}:{set_property:{'aw:inside':false}}};
  c['minecraft:inside_block_notifier']={block_list:['aw:frame','aw:window'].map(name=>({
    block:{name},entered_block_event:{event:'aw:in',target:'self'},
    exited_block_event:{event:'aw:out',target:'self'}
  }))};
  const data={description,components:c,events};
  if(v.lost)data.component_groups={'aw:delete':{'minecraft:instant_despawn':{}}};
  return {format_version:v.legacy?'1.21.0':v.version??'1.26.70','minecraft:entity':data};
}

export function block(k) {
  return {format_version:'1.26.70','minecraft:block':{
    description:{identifier:'aw:'+k},components:{
      'minecraft:geometry':{identifier:'minecraft:geometry.full_block'},
      'minecraft:material_instances':{'*':{texture:'aw_frame',render_method:'alpha_test'}},
      'minecraft:collision_box':k==='frame',
      'minecraft:light_dampening':0,
      'minecraft:movable':{movement_type:'immovable'}
    }
  }};
}

function model(k){
  const cubes=[];
  const box=(x,y,z,w,h,d,i)=>cubes.push({origin:[x,y,z],size:[w,h,d],uv:[0,i*32]});
  const i=k==='lock'?3:k==='keep'?5:k==='lose'?6:4;
  box(-4,2,-4,8,2,8,0);
  box(-3,4,-3,6,6,6,i);
  box(-2,5,-3.5,4,2,1,7);
  box(-2,5,2.5,4,2,1,7);
  box(-4,9,-4,8,1,8,1);
  box(-2,10,-2,4,2,4,i);
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_cl.'+k,texture_width:128,texture_height:256,
      visible_bounds_width:3,visible_bounds_height:4,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0],cubes}]
  }]};
}
function visual(k){
  const v=cases[k], model=v.repair?k:v.lost?'lose':'free';
  return {format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier:'aw:cl_'+k,materials:{default:'entity_alphatest'},
    textures:{default:'textures/aw/clamp'},geometry:{default:'geometry.aw_cl.'+model},
    render_controllers:['controller.render.aw_cl']
  }}};
}

export function files(lab, timing=false, cycle=false) {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  const manifest = { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: 'scripts/clamp' + (cycle ? '-cycle' : timing ? '-timing' : lab ? '-lab' : '') + '.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] };
  file(bp+'manifest.json', manifest);
  file(rp+'manifest.json', { format_version: 2, header: r, modules: [{type:'resources',uuid: randomUUID(),version}] });
  file('world_behavior_packs.json', [{pack_id:b.uuid, version}]);
  file('world_resource_packs.json', [{pack_id:r.uuid, version}]);
  const source=readFileSync(new URL('clamp.js',import.meta.url),'utf8');
  // The first two measurements used only the attached block's starting coordinates.
  const sourceOnly=source.replace('of supports(block,piston,isExpanding)','of piston.getAttachedBlocksLocations()');
  if(source===sourceOnly)throw Error('Missing source-only control');
  file(bp+'scripts/clamp.js',Buffer.from(lab&&!cycle?sourceOnly:source));
  if (cycle) file(bp+'scripts/clamp-cycle.js',readFileSync(new URL('clamp-cycle.js',import.meta.url)));
  else if (timing) file(bp+'scripts/clamp-timing.js',readFileSync(new URL('clamp-timing.js',import.meta.url)));
  else if (lab) file(bp+'scripts/clamp-lab.js',readFileSync(new URL('clamp-lab.js',import.meta.url)));
  file(rp+'textures/aw/clamp.png',paint());
  file(rp+'textures/aw/frame.png',paint(true));
  file(rp+'textures/terrain_texture.json',{resource_pack_name:'clamp',texture_name:'atlas.terrain',
    padding:8,num_mip_levels:4,texture_data:{aw_frame:{textures:'textures/aw/frame'}}});
  for(const k of ['frame','window']) file(bp+'blocks/'+k+'.json',block(k));
  for (const part of ['free','keep','lock','lose']) file(rp+'models/entity/'+part+'.geo.json',model(part));
  file(rp+'render_controllers/clamp.json',{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_cl':{geometry:'Geometry.default',textures:['Texture.default'],
      materials:[{'*':'Material.default'}]}
  }});
  for (const k of lab ? Object.keys(cases) : ['pin','lock','free','keep','lose']) {
    file(bp+'entities/'+k+'.json',actor(k));
    file(rp+'entity/'+k+'.entity.json',visual(k));
  }
  return entries;
}

export function generate(out, demo = false, timing = false, cycle = false) {
  if (+demo + +timing + +cycle > 1) throw Error('Separate worlds required');
  const entries = files(!demo,timing,cycle);
  if (demo) {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive['Clamp-' + name + '.mcpack'] = zipSync(pack);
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
  generate(process.argv[2], process.argv[3] === '--demo', process.argv[3] === '--timing', process.argv[3] === '--cycle');
}
