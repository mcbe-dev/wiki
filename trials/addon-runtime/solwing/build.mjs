import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';

const version = [1, 0, 0];
const uuid = i => 'f2b9e987-7af3-4601-9a38-f005332f9e' + i;
const bytes = value => value instanceof Uint8Array ? Buffer.from(value) : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'
);
const id = 'aw:solwing';
const base = ['192438','313659','734332','be6e39','f5b941','ffeca2','fdf8d0','5b8ba9'];
const shades = [['597c8a','d3e5e9','ffffff'], ['a96c34','fff6e0','ffffff']];
const rgb = hex => [0,2,4].map(n => Number.parseInt(hex.slice(n,n+2), 16));
// Paint the hardware and crystal separately. Alpha is also the tint mask.
const tex = state => png(64,32,(x,y)=>{
  const i=x>>2, u=x%4, v=y%8;
  const glass=i>=8;
  const side=[1,0.82,1.06,0.67][y>>3];
  let brightness=side*(u===0?1.15:u===3?0.78:1)*(v===0?1.08:v===7?0.73:1);
  if (glass) {
    brightness=side*(1-Math.abs(1-u)*0.11)*(v>5?0.75:1.04);
    if (state && ((u===1 && v>0 && v<5) || v===2)) return [255,255,210,32];
  } else if (i===1 && v%3===0) brightness*=0.76;
  const color=rgb(i<8?base[i]:shades[state][i-8]??'ffffff');
  return [...color.map(k=>Math.min(255,Math.round(k*brightness))),glass?(i===10?130:255):8];
});
const glyph = [
  '.......00.......',
  '......0450......',
  '.....024450.....',
  '...0003543000...',
  '..035555544430..',
  '...0305555030...',
  '...030XXXX030...',
  '...04XWXXXX40...',
  '...04XXXXXX40...',
  '...030XXXX030...',
  '...0223333220...',
  '..034455544330..',
  '...0002442000...',
  '......0330......',
  '......0450......',
  '.......00.......',
];
function pixel(x,y) {
  const key = glyph[y][x];
  if (key === '.') return [0,0,0,0];
  if (key === 'X') return [255,255,255,255];
  if (key === 'W') return [255,255,220,48];
  return [...rgb(base[Number(key)]), 16];
}
function cube(x,y,z,w,h,d,i,roll=0) {
  const uv = {};
  for (const [face, index] of Object.entries({north:0,south:0,east:1,west:1,up:2,down:3})) {
    uv[face] = {uv:[4*i,8*index], uv_size:[4,8]};
  }
  const c = {origin: [x-w/2, y-h/2, z-d/2], size: [w,h,d], uv};
  if (roll) Object.assign(c, { pivot:[x,y,z], rotation:[0,0,roll] });
  return c;
}
function geometry() {
  const socket = {name:'socket', binding:'q.item_slot_to_bone_name(c.item_slot)',pivot:[0,0,0]};
  const grip = {name:'grip', parent:'socket', pivot:[0,12,0], cubes:[
    cube(0,12,0,1.6,7,1.6,1),cube(0,8.9,0,2,1.4,2,3),cube(0,9.5,0,2.2,0.5,2.2,5),
    cube(0,15,0,2.4,2,2.4,2),cube(0,15.75,0,4.5,0.55,4.5,4),cube(0,16.4,0,5.5,0.8,5.5,1),
    cube(0,16.95,0,5.3,0.35,5.3,5),cube(0,17.5,0,3,1,3,3),
    cube(0,19.4,0,2.8,2.8,2.8,9,45),cube(0,19.4,0,1.25,2.3,3,10,45),
    cube(0,21.25,0,3,0.75,3,3),cube(0,21.9,0,5.6,0.6,5.6,4),cube(0,22.5,0,5,0.6,5,0),
    cube(0,23,0,3.8,0.5,3.8,3),cube(0,23.28,0,2.5,0.25,2.5,5),cube(0,23.6,0,2,0.7,2,4),cube(0,24.35,0,1,1,1,5,45)
  ]};
  const wings = {name:'wings',parent:'grip',pivot:[0,19,0],cubes:[]};
  for (const sign of [-1,1]) {
    for (const z of [-1.85,1.85]) grip.cubes.push(cube(sign*2.05,19.4,z,0.5,4.8,0.5,3));
    grip.cubes.push(cube(0,16.43,sign*2.8,0.7,0.7,0.25,9,45),cube(sign*2.4,22,0,0.55,0.75,4.4,5));
    wings.cubes.push(
      cube(sign*3.25,19.1,0,1.8,2.4,1.5,4,sign*40),
      cube(sign*4.15,20.05,0,1.1,3.8,1.3,9,sign*25),
      cube(sign*5.45,21,0,0.6,3.6,0.9,10,sign*30),
      cube(sign*4.1,18.05,0,2.4,0.65,0.85,5,sign*18),
      cube(sign*4.3,19.14,0,1.9,0.45,1.45,4,sign*29),
      cube(sign*5.9,22.6,0,0.7,0.7,0.7,5,45)
    );
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description: {identifier:'geometry.aw_solwing', texture_width:64,texture_height:32,
      visible_bounds_width:8,visible_bounds_height:8},
    bones:[socket,grip,wings],
  }]};
}
function pose() {
  const left = "c.is_first_person && c.item_slot == 'off_hand'";
  return {format_version:'1.8.0',animations:{
    'animation.aw.solwing.hold': {loop:true,bones:{grip:{
      position:[left+' ? -21.5 : 0.0', "c.is_first_person ? (c.item_slot == 'off_hand' ? 14.5 : 10.0) : 9.0", left+' ? 21.5 : 0.0'],
      rotation:["c.is_first_person ? (c.item_slot == 'off_hand' ? -29.0 : 152.0) : 44.0",left+" ? -55.0 : (c.is_first_person ? 48.0 : 0.0)",left+' ? 16.0 : 0.0'],
      scale:'c.is_first_person ? 0.90 : 1.0'
    },wings:{position:[0,'0.25*math.sin(q.life_time*175)',0]}}}
  }};
}
export function files(lab) {
  const start=lab?10:20;
  function manifest(type,i) {
    return {format_version:2,header:{name:'Solwing '+(lab?'Lab ':'')+(type==='data'?'BP':'RP'),
      description:'Switch a pocket lantern between two forms.',uuid:uuid(i),version,min_engine_version:[1,26,70]},
      modules:[{type,uuid:uuid(i+1),version}]};
  }
  const b=manifest('data',start),r=manifest('resources',start+3);
  b.modules.push({type:'script',language:'javascript',entry:'scripts/'+(lab?'lab':'main')+'.js',uuid:uuid(start+2),version});
  b.dependencies=[{uuid:r.header.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const icon=png(96,96,(x,y)=>{
    const c=pixel(Math.floor(x/6),Math.floor(y/6));
    const rune=glyph[Math.floor(y/6)][Math.floor(x/6)];
    if(rune==='X')return [18,224,175];
    return rune==='.' ? [18,29,46] : c.slice(0,3);
  });
  const bp={'manifest.json':b,'pack_icon.png':icon,
    'scripts/main.js':readFileSync(new URL('main.js',import.meta.url)),
    'items/solwing.json':{format_version:'1.26.70','minecraft:item':{
      description:{identifier:id,menu_category:{category:'items'}},
      components:{
        'minecraft:icon':{textures:{default:'aw_solwing',dyed:'aw_solwing_dyed'}},
        'minecraft:display_name':{value:'item.aw:solwing.name'},
        'minecraft:allow_off_hand':true,'minecraft:max_stack_size':1,
        'minecraft:enchantable':{slot:'sword',value:10},
        'minecraft:dyeable':{default_color:'#14CBAC'},
        'minecraft:interact_button':true,'aw:solwing':{}
      }
    }}
  };
  if (lab) bp['scripts/lab.js']=readFileSync(new URL('lab.js',import.meta.url));
  const rp={'manifest.json':r,'pack_icon.png':icon,
    'models/entity/solwing.geo.json':geometry(),
    'animations/solwing.animation.json':pose(),
    'textures/item_texture.json':{resource_pack_name:'solwing',texture_name:'atlas.items',
      texture_data:{aw_solwing:{textures:'textures/items/aw_solwing'},aw_solwing_dyed:{textures:'textures/items/aw_solwing'}}},
    'textures/items/aw_solwing.png':png(16,16,(x,y)=>pixel(x,y)),
    'textures/entity/aw_solwing.png':tex(0),
    'textures/entity/aw_solwing_hot.png':tex(1),
    'attachables/solwing.json':{format_version:'1.10.0','minecraft:attachable':{description:{
      identifier:id, materials:{default:'entity_alphatest_change_color'},
      textures:{default:'textures/entity/aw_solwing',hot:'textures/entity/aw_solwing_hot'},
      geometry:{default:'geometry.aw_solwing'},
      animations:{hold:'animation.aw.solwing.hold'},scripts:{animate:['hold']},
      render_controllers:['controller.render.aw_solwing']
    }}},
    'render_controllers/solwing.json':{format_version:'1.8.0',render_controllers:{
      'controller.render.aw_solwing':{
        geometry:'Geometry.default',materials:[{'*':'Material.default'}],
        textures:['v.is_enchanted ? Texture.hot : Texture.default'],
        part_visibility:[{wings:'v.is_enchanted'}]
      }
    }},
    'texts/languages.json':['en_US','ko_KR'],
    'texts/en_US.lang':'item.aw:solwing.name=Solwing\naw.solwing.keep=Existing enchantment kept\n',
    'texts/ko_KR.lang':'item.aw:solwing.name=해날개 등불\naw.solwing.keep=기존 마법 부여를 유지합니다\n'
  };
  if (lab) addControls(bp,rp);
  return {bp,rp};
}
export const alphas = [0,1,2,4,8,16,32,64,128,192,224,255];
function addControls(bp,rp) {
  for (const name of ['bar','glint']) {
    const item = structuredClone(bp['items/solwing.json']);
    const attach = structuredClone(rp['attachables/solwing.json']);
    const def = item['minecraft:item'];
    const model = attach['minecraft:attachable'].description;
    const suffix = 'solwing_'+name;
    model.identifier = def.description.identifier = 'aw:'+suffix;
    delete def.description.menu_category;
    delete def.components['aw:solwing'];
    if (name === 'glint') {
      def.components['minecraft:glint']=true;
    } else {
      const geo=geometry(), grip=geo['minecraft:geometry'][0];
      grip.description.identifier=model.geometry.default='geometry.aw_solwing_bar';
      grip.bones[1].cubes=alphas.map((_,i)=>cube(i-5.5,19.8,0,0.93,4,0.2,i));
      grip.bones[2].cubes=[];
      rp['models/entity/solwing_bar.geo.json']=geo;
      model.textures.default='textures/entity/aw_solwing_bar';
      rp['textures/entity/aw_solwing_bar.png']=png(64,32,x=>[255,255,255,alphas[x>>2]??0]);
    }
    bp['items/'+suffix+'.json']=item;
    rp['attachables/'+suffix+'.json']=attach;
  }
}

export function build(out,lab) {
  const {bp,rp}=files(lab);
  function save(path,data) {
    mkdirSync(dirname(join(out,path)),{recursive:true});
    writeFileSync(join(out,path),bytes(data));
  }
  function bundle(folder,pack) {
    const stem=folder+'_packs';
    const entries={};
    for(const [name,data] of Object.entries(pack)) {
      entries[name]=bytes(data);
      save(stem+'/solwing/'+name,entries[name]);
    }
    save('world_'+stem+'.json',[{pack_id:pack['manifest.json'].header.uuid,version}]);
    return zipSync(entries);
  }
  const archive=zipSync({'SolwingBP.mcpack':bundle('behavior',bp),'SolwingRP.mcpack':bundle('resource',rp)});
  if(!lab)save('Solwing.mcaddon',archive);
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  if(!process.argv[2]) throw Error('Supply an output directory');
  build(process.argv[2],process.argv[3]==='lab');
}
