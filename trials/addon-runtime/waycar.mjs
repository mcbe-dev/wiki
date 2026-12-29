import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Waycar ' + side, description: 'Enter block coordinates from a two-seat shuttle.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
const palette = [0x172533, 0x536478, 0xe0d4ed, 0x31cee5, 0xffad27, 0xa1f554, 0xf73f6b, 0xffffff];

function paint(item = false) {
  const word = x => { const b = Buffer.alloc(4); b.writeUInt32BE(x); return b; };
  const chunk = (name, data) => {
    const part = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([word(data.length), part, word(crc32(part))]);
  };
  const w = item ? 16 : 128, h = item ? 16 : 32 * palette.length;
  const scan = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let i = y >> 5;
      if (item) {
        if (x<2 || x>13 || y<1 || y>14 || ((x===2 || x===13) && (y===1 || y===14))) continue;
        i = x===2 || x===13 || y===1 || y===14 ? 0 : 1;
        if (x>3 && x<12 && y>2 && y<10) i = Math.abs(x-7)<=y-4 && y<8 ? 7 : 3;
        if (y===12 && x>4 && x<11) i = x<8 ? 4 : 5;
      }
      scan.writeUInt32BE(palette[i] * 256 + 255, 1 + y * (4 * w + 1) + 4 * x);
    }
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(w), word(h), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scan)), chunk('IEND', Buffer.alloc(0))]);
}

export function actor(k) {
  const vehicle=k==='waycar';
  const c={
    'minecraft:type_family': { family: [vehicle?'aw_waycar':'aw_parcel'] },
    'minecraft:collision_box': vehicle?{width:2.1,height:0.72}:{width:0.56,height:0.8},
    'minecraft:health': {value:30,max:30},
    'minecraft:persistent': {},
    'minecraft:physics': {has_gravity:true,has_collision:true}
  };
  if(vehicle){
    c['minecraft:rideable']={seat_count:2,controlling_seat:1,family_types:['aw_parcel','player'],
      pull_in_entities:false, seats:[{position:[-0.66,0.76,0]},{position:[0.66,0.76,0]}]};
    c['minecraft:addrider']={riders:[{entity_type:'aw:parcel'}]};
  }
  return {format_version:'1.26.70','minecraft:entity':{
    description:{identifier:'aw:'+k,is_spawnable:false,is_summonable:true},components:c
  }};
}

export function model(k) {
  const cubes=[];
  const box=(x,y,z,w,h,d,i)=>cubes.push({origin:[x,y,z],size:[w,h,d],uv:[0,i*32]});
  if(k==='waycar'){
    box(-15,1,-10,30,5,20,0);
    box(-17,5,-11,34,5,22,2);
    box(-16,7,-11.5,32,2,1,3);
    box(-6,5,-12,12,5,2,0);
    box(-4,6,-12.5,8,3,1,4);
    for(const x of [-11,11]){
      for(const z of [-10,6])box(x-4,0,z,8,5,5,1);
      box(x-5,10,-5,10,2,10,1);
      box(x-4,10,6,8,7,3,1);
      box(x-3,15,5.5,6,2,1,3);
      box(x-2,9,-11,4,3,2,7);
    }
    for(const x of [-18,16])box(x,8,-8,2,7,16,1);
  } else {
    box(-5,0,-5,10,10,10,4);
    box(-4,10,-4,8,2,8,4);
    box(-1,0,-5.5,2,12,11,0);
    box(-5.5,5,-5.5,11,2,11,0);
    box(-2,4,-6,4,4,1,7);
    box(-1,5,-6.5,2,2,1,3);
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_way.'+k,texture_width:128,texture_height:256,
      visible_bounds_width:4,visible_bounds_height:5,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0],cubes}]
  }]};
}

function visual(k) {
  return {format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier:'aw:'+k,materials:{default:'entity_alphatest'},
    textures:{default:'textures/aw/waycar'},geometry:{default:'geometry.aw_way.'+k},
    render_controllers:['controller.render.aw_way']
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
    { type: 'script', language: 'javascript', entry: 'scripts/waycar' + (lab ? '-lab' : '') + '.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' },
    { module_name:'@minecraft/server-ui', version:'2.4.0' }] };
  file(bp+'manifest.json', manifest);
  file(rp+'manifest.json', { format_version: 2, header: r, modules: [{type:'resources',uuid: randomUUID(),version}] });
  file('world_behavior_packs.json', [{pack_id:b.uuid, version}]);
  file('world_resource_packs.json', [{pack_id:r.uuid, version}]);
  file(bp+'scripts/waycar.js',readFileSync(new URL('waycar.js',import.meta.url)));
  if (lab) file(bp+'scripts/waycar-lab.js',readFileSync(new URL('waycar-lab.js',import.meta.url)));
  file(rp+'texts/languages.json',['en_US','ko_KR']);
  for(const [locale,hint,car,parcel] of [
    ['en_US','Use the remote to travel. Sneak to exit.','Waycar','Parcel'],
    ['ko_KR','리모컨으로 이동합니다. 웅크리면 내립니다.','좌표 이동차','소포']
  ]) {
    const labels=['action.hint.exit.aw:waycar='+hint,'entity.aw:waycar.name='+car,'entity.aw:parcel.name='+parcel];
    file(rp+'texts/'+locale+'.lang',Buffer.from(labels.join('\n')+'\n'));
  }
  file(rp+'textures/aw/waycar.png',paint());
  file(rp+'textures/aw/waypad.png',paint(true));
  file(rp+'textures/item_texture.json',{resource_pack_name:'waycar',texture_name:'atlas.items',
    texture_data:{aw_waypad:{textures:'textures/aw/waypad'}}});
  file(bp+'items/waypad.json',{format_version:'1.26.70','minecraft:item':{
    description:{identifier:'aw:waypad'},components:{
      'minecraft:icon':'aw_waypad','minecraft:display_name':{value:'Waycar remote'},
      'minecraft:max_stack_size':1,'aw:open_pad':{}
    }
  }});
  for (const part of ['waycar','parcel']) file(rp+'models/entity/'+part+'.geo.json',model(part));
  file(rp+'render_controllers/waycar.json',{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_way':{geometry:'Geometry.default',textures:['Texture.default'],
      materials:[{'*':'Material.default'}]}
  }});
  for (const k of ['waycar','parcel']) {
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
      archive['Waycar-' + name + '.mcpack'] = zipSync(pack);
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
