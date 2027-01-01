import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { texture } from './art.mjs';

const version = [1, 0, 0];
const type = 'tide:board';

function model() {
  const cubes = [];
  const tile = i => ({uv:[168+12*i,6],uv_size:[4,4]});
  const face = (x,y,w,h) => ({uv:[x,y],uv_size:[w,h]});
  function box(origin,size,i,overrides={}) {
    const uv = Object.fromEntries(['north','east','west','south','up','down'].map(k => [k,tile(i)]));
    cubes.push({origin,size,uv:{...uv,...overrides}});
  }
  box([-20,4,-2],[40,26,4],1,{
    north:face(0,0,160,104),south:face(166,20,80,52),
    west:face(166,76,12,52),east:face(166,76,12,52),up:tile(5),down:tile(0)
  });
  for (const x of [-14,14]) {
    box([x-2,1,-1.5],[4,3,3],4);
    box([x-2.5,2,-2],[5,1,4],3);
    box([x-3.5,0,-3.5],[7,1,7],0);
    box([x-3,1,-3],[6,0.5,6],1);
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.tide.board', texture_width:256,texture_height:128,
      visible_bounds_width:4,visible_bounds_height:4,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0],cubes}]
  }]};
}

export function files(lab=false) {
  const data = {}, visual = {};
  function manifest(name) {
    return {format_version:2,header:{name:'Tideboard · '+name,
      description:'Dive station with three clickable keys',uuid:randomUUID(),version,min_engine_version:[1,26,70]}};
  }
  const b=manifest('BP'), r=manifest('RP');
  data['manifest.json']={...b, modules:[
    {type:'data',uuid:randomUUID(),version},
    {type:'script',language:'javascript',entry:lab ? 'scripts/lab.js' : 'scripts/main.js',uuid:randomUUID(),version}
  ],dependencies:[{uuid:r.header.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'}]};
  visual['manifest.json']={...r,modules:[{type:'resources',uuid:randomUUID(),version}]};
  for(const script of ['main.js','surface.js',...(lab ? ['lab.js'] : [])]) {
    data['scripts/'+script]=readFileSync(new URL(script,import.meta.url));
  }
  data['entities/tideboard.json']={format_version:'1.26.70','minecraft:entity':{
    description:{identifier:type,is_spawnable:false,is_summonable:true,properties:{
      'tide:last':{type:'int',range:[0,3],default:0,client_sync:true}
    }},
    components:{
      'minecraft:type_family':{family:['tide_board']},
      'minecraft:collision_box':{width:2.5,height:1.875},
      'minecraft:physics':{has_gravity:false,has_collision:false},
      'minecraft:persistent':{},
      'minecraft:push_through':{value:1},
      'minecraft:health':{value:20,max:20},
      'minecraft:damage_sensor':{triggers:[{cause:'all',deals_damage:'no'}]},
      'minecraft:interact':{interactions:[{interact_text:'action.interact.tidepress',
        on_interact:{event:'tide:idle',target:'self'}}]}
    },events:{'tide:idle':{}}
  }};
  const textures={};
  for(let i=0;i<4;i++) {
    const path='textures/entity/tideboard_'+i;
    textures['button'+i]=path;
    visual[path+'.png']=texture(i);
  }
  visual['models/entity/tideboard.geo.json']=model();
  visual['entity/tideboard.entity.json']={format_version:'1.10.0','minecraft:client_entity':{description:{
    identifier:type,materials:{default:'entity_alphatest'},textures,
    geometry:{default:'geometry.tide.board'},render_controllers:['controller.render.tideboard']
  }}};
  visual['render_controllers/tideboard.json']={format_version:'1.8.0',render_controllers:{
    'controller.render.tideboard':{
      geometry:'Geometry.default',materials:[{'*':'Material.default'}],
      arrays:{textures:{'Array.mode':Object.keys(textures).map(k=>'Texture.'+k)}},
      textures:["Array.mode[q.property('tide:last')]"]
    }
  }};
  visual['texts/languages.json']=['en_US','ko_KR'];
  const names=['entity.tide:board.name','action.interact.tidepress','tide.space','tide.active',
    'tide.ok.AIR','tide.ok.EYE','tide.ok.FIN'];
  for(const [locale,lines] of Object.entries({
    en_US:['Tideboard','Press','Leave three blocks between stations.','%s is already active.',
      'AIR  |  Water Breathing  ·  30s','EYE  |  Night Vision  ·  30s','FIN  |  Speed  ·  30s'],
    ko_KR:['잠수 보급대','누르기','보급대 사이를 세 칸 이상 띄우세요.','%s 효과가 이미 있습니다.',
      'AIR  |  수중 호흡  ·  30초','EYE  |  야간 투시  ·  30초','FIN  |  신속  ·  30초']
  })) visual['texts/'+locale+'.lang']=Buffer.from(names.map((name,i)=>name+'='+lines[i]).join('\n')+'\n');
  return {behavior:data,resource:visual};
}

export function generate(out,lab=false) {
  mkdirSync(out);
  const archive={};
  for(const [kind,entries] of Object.entries(files(lab))) {
    const root=join(out,kind+'_packs','tideboard');
    const {uuid,version}=entries['manifest.json'].header;
    writeFileSync(join(out,'world_'+kind+'_packs.json'),JSON.stringify([{pack_id:uuid,version}]));
    const body={};
    for(const [path,value] of Object.entries(entries)) {
      const file=join(root,path);
      mkdirSync(dirname(file),{recursive:true});
      body[path]=Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value,null,2)+'\n');
      writeFileSync(file,body[path]);
    }
    archive['Tideboard-'+kind+'.mcpack']=zipSync(body);
  }
  if(!lab) writeFileSync(join(out,'Tideboard.mcaddon'),zipSync(archive));
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [out,option,...extra]=process.argv.slice(2);
  if(!out || (option&&option!=='--lab') || extra.length) throw Error('Use a new output folder and optional --lab');
  generate(out, option==='--lab');
}
