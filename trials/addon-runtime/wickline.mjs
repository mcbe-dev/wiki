import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version=[1,0,0];
const uuid=n=>'135fda2d-7608-42ea-9a40-573be1a61'+String(100+n);
const bytes=value=>Buffer.isBuffer(value)?value:Buffer.from(
  typeof value==='string'?value:JSON.stringify(value,null,2)+'\n'
);

const colors={
  base:[32,41,58], edge:[52,73,81], brass:[208,135,58], gold:[251,190,84],
  dark:[53,90,111], light:[255,234,139], cold:[36,55,76], active:[92,243,209],
};
const icon=png(96,96,(x,y)=>{
  const u=Math.abs(47.5-x);
  if (u<5 && y>=8 && y<14) return colors.gold;
  if (u<12+(y-14) && y>=14 && y<28 || u<25 && y>=71 && y<79) return colors.brass;
  if (u<24 && (y>=28 && y<=32 || y>=65 && y<=70)) return colors.gold;
  if (u<22 && y>32 && y<65) return u<17 && u>2 ? colors.light : colors.edge;
  return colors.base;
});
const geo=k=>'geometry.aw_wickline_'+k;
const id=k=>'aw:wickline_'+k;
function box(x,y,z,w,h,d,material_instance) {
  const face={uv:[0,0],uv_size:[16,16],material_instance};
  const uv=Object.fromEntries(['north','south','east','west','up','down'].map(k=>[k,face]));
  return {origin:[x-w/2,y-h/2,z-d/2],size:[w,h,d],uv};
}

export function model(kind) {
  const lamp=kind==='lamp';
  const cubes=[
    box(0,0.75,0,14,1.5,14,'base'),
    box(0,1.8,0,13,0.6,13,'brass'),
    box(0,2.6,0,12,1,12,'edge'),
  ];
  if (lamp) {
    cubes.push(box(0,7.3,0,10,8.4,10,'pane'),
      box(0,11.9,0,12,0.8,12,'brass'),box(0,12.8,0,14,1,14,'base'),
      box(0,13.55,0,12,0.5,12,'gold'),box(0,14.3,0,10,1,10,'edge'),
      box(0,15.4,0,5,1.2,5,'brass'));
    for (const side of [-1,1]) {
      for (const z of [-5,5]) cubes.push(box(5*side,7.3,z,1.3,8.4,1.3,'base'));
      cubes.push(box(0,7.3,side*5,0.6,8.4,0.5,'brass'),box(side*5,7.3,0,0.5,8.4,0.6,'brass'));
    }
  } else {
    cubes.push(box(0,7.4,0,11,8.6,8,'base'),box(0,12,0,12,0.7,9,'brass'),
      box(0,13,0,10,1.3,7,'edge'),box(0,13.9,0,6,0.5,4,'flag'));
    for (const z of [-1,1]) {
      cubes.push(box(0,7.4,4.2*z,8,6,0.5,'edge'),box(0,7.4,4.6*z,6,4.5,0.5,'flag'),
        box(0,7.4,5*z,1,2.8,0.4,'gold'));
      for(const x of [-4.75,4.75]) cubes.push(box(x,7.4,4.2*z,0.7,7,0.6,'brass'));
    }
  }
  return {format_version:'1.21.0','minecraft:geometry':[{
    description:{identifier:geo(kind),texture_width:16,texture_height:16},
    bones:[{name:'housing',pivot:[0,0,0],cubes}],
  }]};
}

export function block(kind) {
  const lamp=kind==='lamp';
  const states=lamp?{'aw:lit':[false,true]}:{'aw:manual':[false,true],'aw:powered':[false,true]};
  const mat=key=>({texture:'aw_wickline_'+key,render_method:'opaque'});
  const materials=active=>({
    '*':mat('base'),base:mat('base'),edge:mat('edge'),gold:mat('gold'),brass:mat('brass'),
    ...(lamp?{pane:mat(active?'light':'dark')}:{flag:mat(active?'active':'cold')}),
  });
  const appearance=on=>({
    'minecraft:material_instances':materials(on),
    ...(lamp?{'minecraft:light_emission':on?15:0}:{}),
  });
  const components={
    'minecraft:geometry':{identifier:geo(kind)},
    'minecraft:selection_box':{origin:[-7,0,-7],size:[14,lamp?16:14,14]},
    'minecraft:collision_box':[{min:[1,0,1],max:[15,lamp?16:14,15]}],
    'minecraft:light_dampening':0,
    'minecraft:movable':{movement_type:'immovable'},
    'minecraft:destructible_by_mining':{base_time_to_destroy:0.4},
    ...appearance(false),
    ...(lamp?{'aw:wickline_output':{}}:{
      'minecraft:redstone_consumer':{min_power:0,propagates_power:false},
      'aw:wickline_input':{},
    }),
  };
  const condition=lamp?"q.block_state('aw:lit')":"q.block_state('aw:manual')";
  return {format_version:'1.26.70','minecraft:block':{
    description:{identifier:id(kind),menu_category:{category:'construction'},states},
    components,permutations:[{condition,components:appearance(true)}],
  }};
}

const code=file=>readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
export function packs(mode) {
  if (!['flick','wicks'].includes(mode)) throw Error('Unknown pack');
  const lab=mode==='flick', n=lab?0:10;
  const manifest=(type,i)=>({
    format_version:2,
    header:{name:lab?'Wickline Lab':'Wickline',description:'A remote switch and a brass lantern.',
      min_engine_version:[1,26,70],version,uuid:uuid(n+i)},
    modules:[{type,version,uuid:uuid(n+i+1)}],
  });
  const bp=manifest('data',0);
  bp.modules.push({type:'script',uuid:uuid(n+2),version,entry:'scripts/main.js',language:'javascript'});
  bp.dependencies=[{uuid:uuid(n+3),version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const behavior_packs={
    'manifest.json':bp,'pack_icon.png':icon,
    'scripts/main.js':code(lab?'./wickline-lab.js':'./wickline-main.js'),
    'scripts/wickline.js':code('./wickline.js'),
  };
  const terrain={resource_pack_name:'aw_wickline',texture_name:'atlas.terrain',padding:8,num_mip_levels:4,texture_data:{}};
  const resource_packs={
    'manifest.json':manifest('resources',3),'pack_icon.png':icon,
    'textures/terrain_texture.json':terrain,'texts/languages.json':['en_US','ko_KR'],
  };
  for (const [k,color] of Object.entries(colors)) {
    const key='aw_wickline_'+k,base='textures/blocks/'+key;
    terrain.texture_data[key]={textures:base};
    resource_packs[base+'.png']=png(16,16,(x,y)=>{
      const f=k==='light'?1-y/90:(x===0||x===15||y===0||y===15?0.8:((x+3*y)%13===0?1.1:1));
      return color.map(c=>Math.min(255,Math.round(c*f)));
    });
  }
  for (const kind of ['switch','lamp']) {
    behavior_packs['blocks/'+kind+'.json']=block(kind);
    resource_packs['models/blocks/'+kind+'.geo.json']=model(kind);
  }
  for (const [lang,button,lamp] of [['en_US','Wickline Switch','Wickline Lamp'],['ko_KR','등불 스위치','황동 등불']]) {
    resource_packs['texts/'+lang+'.lang']='tile.'+id('switch')+'.name='+button+'\n'+'tile.'+id('lamp')+'.name='+lamp+'\n';
  }
  return {behavior_packs,resource_packs};
}

export function build(out) {
  mkdirSync(out);
  const demo={};
  for (const mode of ['flick','wicks']) {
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
      if (mode==='wicks') demo[type==='behavior_packs'?'Wickline-BP.mcpack':'Wickline-RP.mcpack']=zipSync(raw);
    }
  }
  writeFileSync(join(out,'Wickline.mcaddon'),zipSync(demo),{flag:'wx'});
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length!==3) throw Error('Usage: node wickline.mjs <new-folder>');
  build(process.argv[2]);
}
