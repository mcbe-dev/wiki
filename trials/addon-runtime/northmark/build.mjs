import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join,dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';
import { hud } from './ui.mjs';

const name='nm:northmark';
const id=n=>'cd42919a-03f2-465f-84db-b36af1168ec'+n;
const version=[1,0,0];
function pack(i,type) {
  return {format_version:2,header:{name:'Northmark '+(i?'RP':'BP'),description:'A pocket waypoint. Use the first hotbar slot.',
    uuid:id(i),version,min_engine_version:[1,26,70]},modules:[{type,uuid:id(i+1),version}]};
}

const dial=[
  '......0000......',
  '.....033330.....',
  '....00111100....',
  '..003344443300..',
  '.03441155114430.',
  '.03111566111130.',
  '0341145665411430',
  '0341466776641430',
  '0341146776411430',
  '0341114774111430',
  '.03111477411130.',
  '.03441144114430.',
  '..003344443300..',
  '....00000000....',
  '.....033330.....',
  '......0000......',
];
const colors=['0d242b','153942','327573','ac6937','ffbe65','e9f7e4','64dbc1','2a7982']
 .map(hex=>hex.match(/../g).map(n=>parseInt(n,16)));
function icon(x,y,cover=false) {
  const s = dial[y][x];
  return s==='.'?(cover?[12,31,38,255]:[0,0,0,0]):[...colors[+s],cover?255:8];
}
const source=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
function lang(ko){
  const keys=['item.nm:northmark.name','nm.first','nm.set','nm.clear','nm.home','nm.far'];
  const values=ko?['길잡이 나침반','단축바 첫 번째 칸에서 사용하세요.','기준점  X %1  Z %2','기준점을 지웠습니다.','기준점','멀리']:
    ['Northmark','Use it from hotbar slot one.','Marked  X %1  Z %2','Marker cleared.','NORTHMARK','FAR'];
  return keys.map((key,i)=>key+'='+values[i]).join('\n')+'\n';
}

export function files() {
  const bp=pack(0,'data'),rp=pack(3,'resources');
  bp.modules.push({type:'script',entry:'scripts/main.js',language:'javascript',uuid:id(2),version});
  bp.dependencies=[{uuid:id(3),version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const image=png(96,96,(x,y)=>icon(Math.floor(x/6),Math.floor(y/6),true));
  return {behavior_packs:{
    'manifest.json':bp,'pack_icon.png':image,
    'items/northmark.json':{format_version:'1.26.70','minecraft:item':{
      description:{identifier:name,menu_category:{category:'items'}},components:{
        'minecraft:icon':{textures:{default:'nm_northmark',dyed:'nm_northmark_dyed'}},
        'minecraft:display_name':{value:'item.nm:northmark.name'},'minecraft:max_stack_size':1,
        'minecraft:dyeable':{default_color:'#000000'},'minecraft:interact_button':true,[name]:{},
      }}},
    'recipes/northmark.json':{format_version:'1.20.10','minecraft:recipe_shaped':{
      description:{identifier:name},tags:['crafting_table'],pattern:['A','C','I'],
      key:{A:{item:'minecraft:amethyst_shard'},C:{item:'minecraft:compass'},I:{item:'minecraft:copper_ingot'}},
      unlock:[{item:'minecraft:compass'}],result:{item:name,count:1},
    }},
    'scripts/main.js':source('main.js'),'scripts/point.js':source('point.js'),
  },resource_packs:{
    'manifest.json':rp,'pack_icon.png':image,
    'textures/item_texture.json':{resource_pack_name:'northmark',texture_name:'atlas.items',
      texture_data:{nm_northmark:{textures:'textures/items/northmark'},nm_northmark_dyed:{textures:'textures/items/northmark'}}},
    'textures/items/northmark.png':png(16,16,icon),
    'ui/hud_screen.json':hud(),'texts/languages.json':['ko_KR','en_US'],
    'texts/ko_KR.lang':lang(true),'texts/en_US.lang':lang(false),
  }};
}
const zip = tree => zipSync(tree,{mtime:new Date(2026,0,1)});
export function build(out, control=false) {
  mkdirSync(out);
  const archive={};
  const packs=files();
  if (control) {
    const bp=packs.behavior_packs;
    bp['scripts/control.js']=source('control.js');
    const test=structuredClone(bp['items/northmark.json']);
    test['minecraft:item'].description.identifier='nm:sample';
    const c=test['minecraft:item'].components;
    delete c[name];
    delete c['minecraft:interact_button'];
    c['minecraft:display_name'].value='Color control';
    bp['items/sample.json']=test;
    bp['scripts/main.js']+="\nimport './control.js';\n";
    for (const tree of Object.values(packs)) {
      const manifest=tree['manifest.json'];
      manifest.header.name+=' · Lab';
      for (const rec of [manifest.header,...manifest.modules,...(manifest.dependencies||[])])
        if(rec.uuid) rec.uuid=rec.uuid.replace('cd42919a','bb16e7bd');
    }
  }
  for(const [kind,tree] of Object.entries(packs)) {
    const dir=join(out,kind,'northmark'),data={};
    for(const [file,v] of Object.entries(tree)) {
      const bytes=Buffer.isBuffer(v)?v:Buffer.from(typeof v === 'string'?v:JSON.stringify(v,null,2));
      mkdirSync(dirname(join(dir,file)),{recursive:true});
      writeFileSync(join(dir,file),bytes);
      data[file]=bytes;
    }
    const {uuid:pack_id,version}=tree['manifest.json'].header;
    writeFileSync(join(out,'world_'+kind+'.json'),JSON.stringify([{pack_id,version}]));
    archive[kind+'.mcpack']=zip(data);
  }
  writeFileSync(join(out,control?'NorthmarkLab.mcaddon':'Northmark.mcaddon'),zip(archive));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) build(process.argv[2],process.argv[3]==='--control');
