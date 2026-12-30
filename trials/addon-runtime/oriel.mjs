import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version=[1,0,0];
const uuid=n=>'f8dbbd87-cb56-4a2d-b611-931eaf320'+String(100+n);
const bytes=value=>Buffer.isBuffer(value)?value:Buffer.from(
  typeof value==='string'?value:JSON.stringify(value,null,2)+'\n'
);

const palette={
  timber:[58,32,38], brass:[221,148,61], shade:[27,28,45],
  pink:[246,22,118], yellow:[255,244,35], mint:[18,249,185], violet:[138,65,253], azure:[42,167,254],
};
const bands=['pink','yellow','mint','violet','azure'];
const icon=png(96,96,(x,y)=>{
  const c=Math.floor((x-8)/16);
  if (x<4 || x>=92 || y<10 || y>85) return palette.shade;
  if (y<17 || y>78) return palette.brass;
  if (c>=0&&c<5 && (x-8)%16>=2 && (x-8)%16<=13 && y>27 && y<69) return palette[bands[c]];
  return palette.timber;
});
const phase="q.block_state('aw:phase')";
const group=phase+' == 0 || '+phase+' == 2';
const neighbor=phase+' < 2';
const vis=bit=>"math.mod(math.floor(q.block_state('aw:mask') / "+bit+"), 2) == 0";
export const controls={
  oriel:{bank:group,pane:group,leaf:group,bank_trim:neighbor,cap:neighbor},
  plain:{},parent:{bank:'false'},child:{pane:'false'},grand:{leaf:'false'},
  sibling:{bank_trim:'false'},empty:{holder:'false'},
  chain:{bank:'false',pane:'false',leaf:'false'},
  decouple:{bank:'false',pane:'true',leaf:'true'},
  split:{bank:'true',pane:'false',leaf:'true'},
  steps:{bank:vis(1),pane:vis(2),leaf:vis(4),bank_trim:vis(8)},
};
export const invalid={
  star:{'bank*':'false'},childstar:{'pane*':'false'},emptystar:{'holder*':'false'},
  global:{'*':'false'},upper:{BANK:'false'},none:{missing:'false'},
  literal:{'bank*':'false'},casefold:{BANK:'false'},
};
const location=name=>name==='oriel'?'aw:oriel':'aw:oriel_'+name;
const geo=name=>'geometry.aw_oriel'+(['literal','casefold'].includes(name)?'_'+name:'');

function box(x,y,z,w,h,d,material_instance) {
  const face={uv:[0,0],uv_size:[16,16],material_instance};
  const uv=Object.fromEntries(['north','south','east','west','up','down'].map(k=>[k,face]));
  return {origin:[x-w/2,y-h/2,z-d/2],size:[w,h,d],uv};
}

export function model(name) {
  const trim=name==='literal'?'bank*':name==='casefold'?'BANK':'bank_trim';
  const frame=[
    box(0,8,1.25,15,12,2,'shade'),
    box(0,1,0,16,2,5,'timber'),box(0,2.15,0,15.5,0.4,4.5,'brass'),
    box(0,14.5,0,16,1.5,5,'timber'),box(0,15.5,0,14,0.5,4,'brass'),
    box(0,13.4,0,15.5,0.4,4.5,'brass'),
  ];
  for (const x of [-7.45,7.45]) {
    frame.push(box(x,7.75,0,0.8,11.25,3,'timber'),box(x,8,-1.55,0.4,6,0.3,'brass'));
  }
  const bones=[
    {name:'frame',pivot:[0,0,0],cubes:frame},
    {name:'holder',pivot:[0,0,0]},
  ];
  for (const [i,[id,parent]] of [
    ['bank','holder'],['pane','bank'],['leaf','pane'],[trim,'frame'],['cap',trim],
  ].entries()) {
    const x=(i-2)*2.75;
    bones.push({name:id,parent,pivot:[x,8,0],cubes:[
      box(x,7.9,-0.65,2.15,7.25,1.5,bands[i]),
      box(x,12.1,-0.65,1.55,1,1.5,bands[i]),
      box(x,3.7,-0.65,1.55,1,1.5,bands[i]),
      box(x,6.4,-1.48,2.35,0.3,0.2,'brass'),
    ]});
  }
  return {format_version:'1.21.0','minecraft:geometry':[{
    description:{identifier:geo(name),texture_width:16,texture_height:16},bones,
  }]};
}

export function block(name) {
  const description={identifier:location(name),menu_category:{category:'construction'}};
  if (name==='oriel') description.states={'aw:phase':[0,1,2,3]};
  if (name==='steps') description.states={'aw:mask':Array.from({length:16},(_,i)=>i)};
  const keys=controls[name]??invalid[name];
  const geometry={identifier:geo(name)};
  if (Object.keys(keys).length) geometry.bone_visibility=keys;
  const material=k=>({texture:'aw_oriel_'+k,render_method:'opaque'});
  const components={
    'minecraft:geometry':geometry,
    'minecraft:material_instances':{
      '*':material('timber'),...Object.fromEntries(Object.keys(palette).map(k=>[k,material(k)])),
    },
    'minecraft:selection_box':{origin:[-8,0,-2.5],size:[16,16,5]},
    'minecraft:collision_box':[{min:[0,0,5.5],max:[16,16,10.5]}],
    'minecraft:light_dampening':0,
    'minecraft:destructible_by_mining':{base_time_to_destroy:0.3},
  };
  if (name==='oriel') components['aw:oriel_switch']={};
  return {format_version:'1.26.70','minecraft:block':{description,components}};
}

const code=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
export function packs(mode) {
  const n={posts:0,wrong:10,crest:20}[mode];
  if (n===undefined) throw Error('Unknown variant');
  const title={posts:'Oriel Lab',wrong:'Oriel Invalid Keys',crest:'Oriel'}[mode];
  const manifest=(type,i)=>({
    format_version:2,
    header:{name:title,description:'A five-pane shutter study.',min_engine_version:[1,26,70],version,uuid:uuid(n+i)},
    modules:[{type,version,uuid:uuid(n+i+1)}],
  });
  const bp=manifest('data',0);
  bp.modules.push({type:'script',uuid:uuid(n+2),version,entry:'scripts/main.js',language:'javascript'});
  bp.dependencies=[{uuid:uuid(n+3),version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const behavior_packs={'manifest.json':bp,'pack_icon.png':icon};
  const demo=code('./oriel.js');
  behavior_packs['scripts/main.js']=mode==='crest'?demo:code('./oriel-lab.js')+(
    mode==='posts'?"\nimport './switch.js';\n":'');
  if (mode==='posts') behavior_packs['scripts/switch.js']=demo;
  const resource_packs={
    'manifest.json':manifest('resources',3),'pack_icon.png':icon,
    'textures/terrain_texture.json':{
      resource_pack_name:'oriel',texture_name:'atlas.terrain',padding:8,num_mip_levels:4,texture_data:{},
    },
    'models/blocks/oriel.geo.json':model('oriel'),
    'texts/languages.json':['en_US','ko_KR'],
  };
  for (const [k,color] of Object.entries(palette)) {
    const key='aw_oriel_'+k,base='textures/blocks/'+key;
    resource_packs['textures/terrain_texture.json'].texture_data[key]={textures:base};
    resource_packs[base+'.png']=png(16,16,(x,y)=>{
      if (bands.includes(k)) return color;
      const f=x===0||x===15||y===0||y===15?0.77:((x+3*y)%13===0?1.1:1);
      return color.map(c=>Math.min(255,Math.round(c*f)));
    });
  }
  const names=mode==='crest'?['oriel']:Object.keys(mode==='posts'?controls:invalid);
  for (const key of names) {
    behavior_packs['blocks/'+key+'.json']=block(key);
    if (['literal','casefold'].includes(key)) resource_packs['models/blocks/'+key+'.geo.json']=model(key);
  }
  for (const [lang,label] of [['en_US','Oriel Window'],['ko_KR','오색 창문']]) {
    resource_packs['texts/'+lang+'.lang']=names.map(name=>'tile.'+location(name)+'.name='+label+
      (name==='oriel'?'':' '+name)+'\n').join('');
  }
  return {behavior_packs,resource_packs};
}

export function build(out) {
  mkdirSync(out);
  const demo={};
  for (const mode of ['posts','wrong','crest']) {
    for (const [type,files] of Object.entries(packs(mode))) {
      const raw={};
      for (const [path,value] of Object.entries(files)) {
        const dest=join(out,mode,type,mode,path);
        mkdirSync(dirname(dest),{recursive:true});
        raw[path]=bytes(value);
        writeFileSync(dest,raw[path],{flag:'wx'});
      }
      const list=[{pack_id:files['manifest.json'].header.uuid,version}];
      writeFileSync(join(out,mode,'world_'+type+'.json'),bytes(list),{flag:'wx'});
      if (mode==='crest') demo[type==='behavior_packs'?'Oriel-BP.mcpack':'Oriel-RP.mcpack']=zipSync(raw);
    }
  }
  writeFileSync(join(out,'Oriel.mcaddon'),zipSync(demo),{flag:'wx'});
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length!==3) throw Error('Usage: node oriel.mjs <new-folder>');
  build(process.argv[2]);
}
