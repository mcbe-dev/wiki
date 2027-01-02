import { existsSync,mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { model,texture,icon } from './model.mjs';

const version=[1,0,0];
const guid=n=>'2a25a67f-0a2a-4930-a56b-e823bca3df'+n;
const source=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const flag={type:'bool',default:false,client_sync:true};

function behavior(id,lab,locked){
  const properties={'aw:lid_open':flag};
  if(lab)Object.assign(properties,{'aw:reverse':flag,'aw:slow':flag});
  const description={identifier:id,is_summonable:true,is_spawnable:!locked,properties};
  const components={
    'minecraft:inventory':{inventory_size:27,container_type:'container',can_be_siphoned_from:false,private:locked},
    'minecraft:collision_box':{width:1.43,height:1},
    'minecraft:physics':{has_collision:true,has_gravity:true},
    'minecraft:health':{value:35,max:35},
    'minecraft:persistent':{},
    'minecraft:type_family':{family:['aw_giltwing']}
  };
  if(!lab)components['minecraft:nameable']={always_show:false,allow_name_tag_renaming:true};
  const entity={description,components};
  if(lab){
    entity.component_groups={'aw:badge':{'minecraft:is_chested':{}}};
    entity.events={
      'aw:pin':{add:{component_groups:['aw:badge']}},
      'aw:unpin':{remove:{component_groups:['aw:badge']}}
    };
  }
  return {format_version:'1.26.70','minecraft:entity':entity};
}

export const progress=[
  "v.gw_target = q.property('aw:lid_open');",
  'v.gw_dt = math.min(0.05, q.delta_time);',
  'v.gw_p = math.clamp((v.gw_p ?? 0) + v.gw_dt * (v.gw_target ? 2.5 : -3.2), 0, 1);',
  'v.gw_e = v.gw_p * v.gw_p * (3 - 2 * v.gw_p);'
];
function client(id,lab){
  const pre=progress.slice();
  if(lab)pre.splice(2,0,"v.gw_dt = v.gw_dt * (q.property('aw:slow') ? 0.16 : 1);");
  const description={identifier:id,min_engine_version:'1.26.70',
    materials:{default:'entity_alphatest'},textures:{default:'textures/entity/giltwing'},
    geometry:{default:'geometry.aw_giltwing'},animations:{hinge:'animation.aw_giltwing.hinge'},
    scripts:{pre_animation:pre,animate:['hinge']},render_controllers:['controller.render.aw_giltwing'],
    spawn_egg:{base_color:'#116264',overlay_color:'#f9bd59'}};
  return {format_version:'1.10.0','minecraft:client_entity':{description}};
}

export function packs(lab=false){
  const base=lab?40:10, name=lab?'Giltwing Lab':'Giltwing';
  function manifest(type,n){
    return {format_version:2,header:{
      name:name+(type==='resources'?' RP':' BP'),description:'A brass travel chest with a hinged lid and 27 storage slots.',
      uuid:guid(n),version,min_engine_version:[1,26,70]},modules:[{type,uuid:guid(n+1),version}]};
  }
  const rom=manifest('resources',base);
  const mod=manifest('data',base+2);
  mod.modules.push({type:'script',language:'javascript',uuid:guid(base+4),version,entry:'scripts/main.js'});
  mod.dependencies=[{uuid:rom.header.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const bp={'manifest.json':mod,'pack_icon.png':icon(),'scripts/main.js':source('main.js')+(lab?"\nimport './lab.js';\n":'')};
  if(lab)bp['scripts/lab.js']=source('lab.js');
  else bp['scripts/main.js']+="\nimport './title.js';\n";
  if(!lab)bp['scripts/title.js']=source('title.js');
  const render={geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default']};
  if(lab)render.part_visibility=[{mark:'q.is_chested'},{event:"q.property('aw:lid_open')"}];
  const sign=lab?" * (q.property('aw:reverse') ? -1 : 1)":'';
  const bones={
    lid:{rotation:['-102 * v.gw_e'+sign,0,0]},
    clasp:{rotation:['-24 * math.clamp(v.gw_p * 4, 0, 1)'+sign,0,0]}
  };
  const rp={'manifest.json':rom,'pack_icon.png':icon(),'textures/entity/giltwing.png':texture(lab),
    'models/entity/giltwing.geo.json':model(lab),
    'animations/giltwing.animation.json':{format_version:'1.8.0',
      animations:{'animation.aw_giltwing.hinge':{loop:true,bones}}},
    'render_controllers/giltwing.json':{format_version:'1.8.0',render_controllers:{'controller.render.aw_giltwing':render}},
    'texts/languages.json':['en_US','ko_KR']};
  const names={en_US:'Giltwing Trunk',ko_KR:'황동 날개 보관함'};
  for(const [key,label] of Object.entries(names)){
    rp['texts/'+key+'.lang']='entity.aw:giltwing.name='+label+'\nitem.spawn_egg.entity.aw:giltwing.name='+label+'\n'+
      (lab?'entity.aw:giltwing_lock.name='+label+' L\n':'');
  }
  for(const key of lab?['giltwing','giltwing_lock']:['giltwing']){
    bp['entities/'+key+'.json']=behavior('aw:'+key,lab,key==='giltwing_lock');
    rp['entity/'+key+'.entity.json']=client('aw:'+key,lab);
  }
  return {rp,bp};
}

function encode(v){
  return v instanceof Uint8Array?v:Buffer.from(typeof v==='string'?v:JSON.stringify(v,null,2)+'\n');
}
const archive=files=>zipSync(files,{mtime:new Date(2026,0,1)});
export function build(out,lab=false){
  if(!out||existsSync(out))throw Error('Choose a new output directory.');
  const put=(file,bytes)=>{
    const target=join(out,file);
    mkdirSync(dirname(target),{recursive:true});
    writeFileSync(target,bytes);
  };
  const {bp,rp}=packs(lab),pair={};
  for(const [folder,files,suffix] of [['behavior_packs',bp,'BP'],['resource_packs',rp,'RP']]){
    const bin={};
    for(const [name,v] of Object.entries(files)){
      bin[name]=encode(v);
      put(folder+'/giltwing/'+name,bin[name]);
    }
    put('world_'+folder+'.json',encode([{pack_id:files['manifest.json'].header.uuid,version}]));
    if(!lab)pair['Giltwing'+suffix+'.mcpack']=archive(bin);
  }
  if(!lab)put('Giltwing.mcaddon',archive(pair));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv[3]&&process.argv[3]!=='lab')throw Error('Optional argument must be lab.');
  build(process.argv[2],process.argv[3]==='lab');
}
