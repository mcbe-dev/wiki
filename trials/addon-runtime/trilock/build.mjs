import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';
import { cube } from '../glasswork/build.mjs';

const version=[1,0,0];
const uuid=i=>'172fbac4-fef6-41f7-a6c5-b2ebf5c0c5'+i;
const bytes=x=>x instanceof Uint8Array?Buffer.from(x):Buffer.from(typeof x==='string'?x:JSON.stringify(x,null,2)+'\n');
const frame=['0e1123','27314a','46617c','87abc3','71372c','c35b2a','faad36','ffe697',
  '4fbbba','bcfff1','fff5ce','17223e'];
const lens=[[255,0,0],[0,255,0],[0,0,255]];
function metal(i){
  return [0,2,4].map(n=>parseInt(frame[i].slice(n,n+2),16));
}
const art=[
  '......0000......',
  '.....066770.....',
  '...0005335000...',
  '..056667766650..',
  '.07411222211470.',
  '.051RR0GG0BB150.',
  '.051RR0GG0BB150.',
  '.041RR0GG0BB140.',
  '.041RR0GG0BB140.',
  '.05111011011150.',
  '.07233333333270.',
  '..054421892450..',
  '...0056186500...',
  '.....056650.....',
  '......0440......',
  '.......00.......',
];
function icon(x,y,cover=false){
  const k=art[y][x];
  if(k==='.')return cover?[18,25,39]:[0,0,0,0];
  const i='RGB'.indexOf(k);
  if(i>=0)return [...lens[i],255];
  return [...metal(Number(k)),cover?255:8];
}
function surface() {
  return png(64,32,(x,y)=>{
    const i=x>>2, u=x%4, v=y%8;
    const active=i>=12&&i<=14;
    const k=[1,.81,1.17,.63][y>>3]*(u===0?1.12:u===3?.75:1)*(v===0?1.18:v>5?.72:1);
    const rgb=active?lens[i-12]:metal(i===15?0:i);
    return [...rgb.map(c=>Math.min(255,Math.round(c*k))),active?255:8];
  });
}
function assembly(){
  const chassis=[
    cube(0,12,0,2.3,6,1.55,1),cube(0,9.5,0,2.75,.6,2,6),cube(0,11,0,2.65,1.9,1.8,4),
    cube(0,13.3,0,3.3,.7,2.3,6),cube(0,14.05,0,6.8,1.1,2.45,5),
    cube(0,14.6,0,8.65,.7,2.8,6),cube(0,15.3,0,10.1,1.25,2.7,2),
    cube(0,18.5,0,10.8,5.35,2.15,0),cube(0,21.35,0,9.85,1,2.8,2),
    cube(0,22.05,0,8.5,.55,2.6,6),cube(0,22.65,0,5.5,.75,2.2,4),
    cube(0,22.9,0,2.4,.53,2.4,6),cube(0,14.8,0,2.5,2.5,3,1,45),
    cube(0,14.8,0,1.8,1.8,3.4,6,45),cube(0,14.8,0,1.12,1.12,3.6,8,45),
    cube(0,14.8,0,.56,.56,3.8,9,45)
  ];
  for(const s of [-1,1]){
    chassis.push(cube(5.3*s,18.6,0,.8,4.65,2.6,5),cube(5.44*s,18.6,0,.64,2.05,2.9,4),
      cube(4.97*s,16.1,0,1.12,1.12,3.1,6,45),cube(4.97*s,20.93,0,1.12,1.12,3.1,6,45),
      cube(4.97*s,16.1,0,.52,.52,3.3,7,45),cube(4.97*s,20.93,0,.52,.52,3.3,7,45),
      cube(2.95*s,15.3,0,2.24,.26,2.9,3),cube(2.95*s,21.45,0,2.24,.2,3,3),
      cube(1.64*s,23.33,0,.62,1.65,1.15,5,24*s));
  }
  chassis.push(cube(0,24.2,0,2.8,.59,1.16,7));
  for(let i=0;i<3;i++){
    const x=(1-i)*3.15;
    chassis.push(cube(x,18.6,0,2.86,4.72,2.4,1),cube(x,18.6,0,2.4,4.33,2.75,11),
      cube(x,18.6,0,2.05,3.94,3.08,12+i),cube(x,20.73,0,2.12,.25,3.15,3),
      cube(x,16.46,0,2.12,.2,3.2,2));
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_trilock',texture_width:64,texture_height:32,visible_bounds_width:8,visible_bounds_height:8},
    bones:[{name:'socket',binding:'q.item_slot_to_bone_name(c.item_slot)',pivot:[0,0,0]},
      {name:'grip',parent:'socket',pivot:[0,12,0],cubes:chassis}]
  }]};
}
function grip(){
  const off="c.is_first_person && c.item_slot == 'off_hand'";
  return {format_version:'1.8.0',animations:{'animation.aw_trilock.hold':{loop:true,bones:{grip:{
    position:[off+' ? -21.5 : 0',off+' ? 14.5 : (c.is_first_person ? 10.0 : 9.0)',off+' ? 21.5 : 0'],
    rotation:[off+' ? -29 : (c.is_first_person ? 152 : 44)',off+' ? -55 : (c.is_first_person ? 48 : 0)',off+' ? 16 : 0'],
    scale:'c.is_first_person ? 0.89 : 0.95'
  }}}}};
}
export function files(lab=false) {
  const start=lab?10:20;
  function manifest(type,i){
    return {format_version:2,header:{name:'Trilock '+(lab?'Lab ':'')+(type==='data'?'BP':'RP'),
      description:'Scan for redstone, emerald and lapis in your inventory.',uuid:uuid(i),version,min_engine_version:[1,26,70]},
      modules:[{type,uuid:uuid(i+1),version}]};
  }
  const b=manifest('data',start),r=manifest('resources',start+3);
  b.modules.push({type:'script',language:'javascript',entry:'scripts/'+(lab?'lab':'main')+'.js',uuid:uuid(start+2),version});
  b.dependencies=[{uuid:r.header.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const emblem=png(96,96,(u,v)=>icon(Math.floor(u/6),Math.floor(v/6),true));
  const bp={'manifest.json':b,'pack_icon.png':emblem,
    'scripts/main.js':readFileSync(new URL('main.js',import.meta.url)),
    'items/trilock.json':{format_version:'1.26.70','minecraft:item':{
      description:{identifier:'aw:trilock',menu_category:{category:'items'}},
      components:{
        'minecraft:icon':{textures:{default:'aw_trilock',dyed:'aw_trilock_dyed'}},
        'minecraft:display_name':{value:'item.aw:trilock.name'},
        'minecraft:allow_off_hand':true,'minecraft:max_stack_size':1,
        'minecraft:dyeable':{default_color:'#000000'},
        'minecraft:interact_button':true,'aw:trilock':{}
      }
    }}};
  if(lab)bp['scripts/lab.js']=readFileSync(new URL('lab.js',import.meta.url));
  const rp={'manifest.json':r,'pack_icon.png':emblem,
    'models/entity/trilock.geo.json':assembly(),
    'animations/trilock.animation.json':grip(),
    'textures/item_texture.json':{resource_pack_name:'trilock',texture_name:'atlas.items',
      texture_data:{aw_trilock:{textures:'textures/items/aw_trilock'},aw_trilock_dyed:{textures:'textures/items/aw_trilock'}}},
    'textures/items/aw_trilock.png':png(16,16,icon),
    'textures/entity/aw_trilock.png':surface(),
    'attachables/trilock.json':{format_version:'1.10.0','minecraft:attachable':{description:{
      identifier:'aw:trilock',materials:{default:'entity_alphatest_change_color'},textures:{default:'textures/entity/aw_trilock'},
      geometry:{default:'geometry.aw_trilock'},animations:{hold:'animation.aw_trilock.hold'},scripts:{animate:['hold']},
      render_controllers:['controller.render.aw_trilock']
    }}},
    'render_controllers/trilock.json':{format_version:'1.8.0',render_controllers:{
      'controller.render.aw_trilock':{geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default']}
    }},
    'texts/languages.json':['en_US','ko_KR'],
    'texts/en_US.lang':'item.aw:trilock.name=Trilock survey meter\n',
    'texts/ko_KR.lang':'item.aw:trilock.name=세빛 광물 탐지기\n'
  };
  if(lab)rp['ui/hud_screen.json']=hud();
  return {bp,rp};
}
// Diagnostic-only bindings. The demo ships without a custom HUD.
export function hud(){
  function collection(name,target) {
    return {binding_type:'collection',binding_collection_name:'hotbar_items',binding_name:name,
      binding_name_override:target,binding_condition:'always'};
  }
  const view=(source,target='#text')=>({binding_type:'view',binding_condition:'always',source_property_name:source,target_property_name:target});
  function label(x,text,width,bindings=[]){
    return {type:'label',text,localize:false,color:[1,1,1],font_scale_factor:.78,shadow:true,
      anchor_from:'left_middle',anchor_to:'left_middle',offset:[x,0],size:[width,12],layer:4,bindings};
  }
  const color=()=>collection('#item_custom_color','#tri');
  const data=()=>[
    color(),
    view('((#tri - ((#tri / 16777216) * 16777216)) + 16777216)','#shifted'),
    view('(#shifted - ((#shifted / 16777216) * 16777216))','#packed'),
  ];
  const channels=[
    '(#packed / 65536)',
    '((#packed / 256) - ((#packed / 65536) * 256))',
    '(#packed - ((#packed / 256) * 256))'
  ];
  const decoded=()=>channels.map((expr,i)=>{
    const l=label(140+i*21,'#text',20,[...data(),view(expr,'#cell'),view("('"+'RGB'[i]+"' + #cell)"),view('(not (#tri = -1))','#visible')]);
    l.color=[[1,.45,.40],[.52,1,.55],[.45,.78,1]][i];
    return {['channel'+i]:l};
  });
  const lamps=['R','G','B'].map((key,i)=>{
    const l=label(207+i*10,key,10,[...data(),view(channels[i],'#cell'),
      view('((#cell > 127) and (#tri < -1) and (not ((#packed / 65536) = 7)))','#visible')]);
    l.color=[[1,.37,.31],[.54,1,.47],[.34,.72,1]][i];
    return {[key]:l};
  });
  const slots=Array.from({length:9},(_,i)=>({['trilock_'+i]:{
    type:'panel',collection_index:i,size:[244,12],controls:[
      {slot:label(5,String(i+1),10)},
      {raw:label(18,'#text',62,[color(),view("('C ' + #tri)")])},
      {aux:label(82,'#text',62,[collection('#item_id_aux','#aux'),view("('A ' + #aux)")])},
      {white:label(207,'MAX',30,[color(),view('(#tri = 2147483647)','#visible')])},
      {symbol:{
        type:'custom',renderer:'inventory_item_renderer',size:[12,12],layer:4,
        anchor_from:'left_middle',anchor_to:'left_middle',offset:[210,0],
        property_bag:{'#item_id_aux':0},
        bindings:[...data(),view('((#packed / 65536) = 7)','#visible'),
          view('(#packed - ((#packed / 1024) * 1024))','#numeric'),
          view('((#packed / 1024) - ((#packed / 65536) * 64))','#variant'),
          view('((#numeric * 65536) + #variant)','#item_id_aux')]
      }},
      ...decoded(),...lamps
    ]
  }}));
  const probe={type:'image',texture:'textures/ui/White',color:[.07,.10,.18],size:[244,130],
    anchor_from:'top_middle',anchor_to:'top_middle',offset:[0,8],layer:50,
    controls:[{channels:{type:'stack_panel',orientation:'vertical',size:[244,120],layer:2,controls:[
      {titles:{type:'panel',size:[244,12],controls:[
        {slot:label(5,'N',10)},{color:label(18,'DYE',62)},{item:label(82,'ITEM',62)},
        {rgb:label(140,'RGB',62)},{flag:label(207,'FLAG',30)}
      ]}},
      {readout:{type:'stack_panel',orientation:'vertical',size:[244,108],collection_name:'hotbar_items',controls:slots}}
    ]}}]};
  return {namespace:'hud',root_panel:{modifications:[
    {array_name:'controls',operation:'insert_front',value:[{trilock_readout:probe}]}
  ]}};
}
export function build(out,lab=false){
  const {bp,rp}=files(lab);
  function write(name,data){
    const p=join(out,name);
    mkdirSync(dirname(p),{recursive:true});
    writeFileSync(p,bytes(data));
  }
  function pack(type,source){
    const folder=type+'_packs';
    const entries={};
    for(const [k,v] of Object.entries(source)){
      entries[k]=bytes(v);
      write(folder+'/trilock/'+k,entries[k]);
    }
    write('world_'+folder+'.json',[{pack_id:source['manifest.json'].header.uuid,version}]);
    return zipSync(entries);
  }
  const both={'TrilockRP.mcpack':pack('resource',rp),'TrilockBP.mcpack':pack('behavior',bp)};
  if(!lab)write('Trilock.mcaddon',zipSync(both));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(!process.argv[2])throw Error('Supply an output directory.');
  build(process.argv[2],process.argv[3]==='lab');
}
