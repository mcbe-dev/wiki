import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Sidecars ' + side, description: 'Compare two passenger lights before and after reopening the world.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const palette = [0x172533, 0x536478, 0xd4bf95, 0x31cee5, 0xffad27, 0xa1f554, 0xf73f6b, 0xffffff];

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

export const carts = ['base','plain','thin','edge','short','auto','auto_short','group','off','patch','renew','fleet'];
export const lights = {
  pin:{}, cap:{right:true}, soft:{plain:true}, mellow:{right:true,plain:true},
  narrow:{thin:true}, slim:{right:true,thin:true}, pulse:{short:true}, flare:{short:true,right:true}
};
const kinds = [...carts,...Object.keys(lights)];
export const pair = k => k==='plain'?['soft','mellow']:k==='thin'?['narrow','slim']:
  ['short','auto_short','renew'].includes(k)?['pulse','flare']:['pin','cap'];

export function actor(k) {
  const lamp = lights[k];
  const c = {
    'minecraft:type_family': { family: [lamp?'aw_side_lamp':'aw_side_cart'] },
    'minecraft:collision_box': lamp?{width:0.5,height:0.7}:{width:1.75,height:0.75},
    'minecraft:health': {value:20,max:20},
    'minecraft:physics': {has_gravity:!lamp?.thin,has_collision:!lamp?.thin}
  };
  if (k==='fleet'||lamp?.short) c['minecraft:transient']={};
  else if (k!=='plain'&&!lamp?.plain) c['minecraft:persistent']={};
  const e = {description:{identifier:'aw:sc_'+k,is_spawnable:false,is_summonable:true},components:c};
  if (!lamp) {
    const rail = {seat_count:2,family_types:['aw_side_lamp'],pull_in_entities:false,
      seats:[{position:[-0.69,0.8,0]},{position:[0.69,0.8,0]}]};
    if (k==='group') {
      e.component_groups={'aw:bench':{'minecraft:rideable':rail}};
      e.events={'minecraft:entity_spawned':{add:{component_groups:['aw:bench']}}};
    } else c['minecraft:rideable']=rail;
    if (k==='auto'||k==='auto_short') c['minecraft:addrider']={
      riders:pair(k).map(name=>({entity_type:'aw:sc_'+name}))
    };
  }
  return {format_version:'1.26.70','minecraft:entity':e};
}

export function model(kind) {
  const cubes = [];
  const box = (x,y,z,w,h,d,i) => cubes.push({origin:[x,y,z],size:[w,h,d],uv:[0,i*32]});
  if (kind==='cart') {
    for (const x of [-14,10]) for (const z of [-6,1]) box(x,0,z,4,6,5,0);
    box(-13,3,-6,26,5,12,1);
    box(-15,7,-7,30,4,14,2);
    box(-7,8,-7.5,14,3,1,3);
    box(-6,11,-4,12,3,8,0);
    box(-3,14,-3,6,1,6,3);
    for (const x of [-11,11]) box(x-3,11,-3,6,2,6,1);
  } else {
    const color = kind==='pin'?4:5;
    box(-4,0,-4,8,2,8,0);
    box(-3.5,2,-3.5,7,7,7,color);
    box(-1.5,4,-4,3,3,1,7);
    box(-4,9,-4,8,1,8,1);
    box(-2,10,-2,4,2,4,color);
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_side.'+kind,texture_width:128,texture_height:256,
      visible_bounds_width:4,visible_bounds_height:5,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0],cubes}]
  }]};
}
function visual(k) {
  const lamp=lights[k],shape=lamp?(lamp.right?'cap':'pin'):'cart';
  return {format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier:'aw:sc_'+k,materials:{default:'entity_alphatest'},
    textures:{default:'textures/aw/sidecars'},geometry:{default:'geometry.aw_side.'+shape},
    render_controllers:['controller.render.aw_side']
  }}};
}

export function files(lab) {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  const manifest = { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: 'scripts/sidecars' + (lab ? '-lab' : '') + '.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] };
  file(bp+'manifest.json', manifest);
  file(rp+'manifest.json', { format_version: 2, header: r, modules: [{type:'resources',uuid: randomUUID(),version}] });
  file('world_behavior_packs.json', [{pack_id:b.uuid, version}]);
  file('world_resource_packs.json', [{pack_id:r.uuid, version}]);
  file(bp+'scripts/sidecars.js',readFileSync(new URL('sidecars.js',import.meta.url)));
  if (lab) file(bp+'scripts/sidecars-lab.js',readFileSync(new URL('sidecars-lab.js',import.meta.url)));
  file(rp+'textures/aw/sidecars.png',paint());
  for (const part of ['cart','pin','cap']) file(rp+'models/entity/'+part+'.geo.json',model(part));
  file(rp+'render_controllers/sidecars.json',{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_side':{geometry:'Geometry.default',textures:['Texture.default'],
      materials:[{'*':'Material.default'}]}
  }});
  for (const k of lab ? kinds : ['patch','renew','pin','cap','pulse','flare']) {
    file(bp+'entities/'+k+'.json',actor(k));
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
      archive['Sidecars-' + name + '.mcpack'] = zipSync(pack);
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
