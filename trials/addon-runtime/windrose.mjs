import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version=[1,0,0];
const uuid=n=>'12d7d4c7-38b9-4b84-a23d-e7083d219'+String(100+n);
const bytes=value=>Buffer.isBuffer(value)?value:Buffer.from(
  typeof value==='string'?value:JSON.stringify(value,null,2)+'\n'
);
const colors=[[24,36,57],[135,82,45],[248,188,70],[255,236,162],[255,24,138],[9,252,225]];
const texture=png(64,16,(x)=>colors[Math.min(5,Math.floor(x/8))]);
const picture=(x,y)=>{
  if (y>=4&&y<=7) {
    if (x>=1&&x<=4) return colors[4];
    if (x>=11&&x<=14) return colors[5];
    if (x>4&&x<11&&y>=5&&y<=6) return colors[2];
  }
  if (Math.abs(x-7.5)<2 && (y===2||y===3||y===8||y===14)) return colors[2];
  if (Math.abs(x-7.5)<1 && y>3&&y<14) return y<9?colors[3]:colors[1];
  return [0,0,0,0];
};
const icon=png(96,96,(x,y)=>{
  const c=picture(Math.floor(x/6),Math.floor(y/6));
  return c.length===3?c:colors[0];
});
const itemIcon=png(16,16,picture);
export const names=['windrose','rose_pin','rose_lock','rose_auto','rose_turn','rose_free','rose_same','rose_grid'];
export const binding='q.item_slot_to_bone_name(context.item_slot)';
const identifier=name=>'aw:'+name;
export function item(name,listed=false) {
  const description={identifier:identifier(name)};
  if (listed) description.menu_category={category:'items'};
  const components={
    'minecraft:icon':'aw_windrose','minecraft:max_stack_size':1,
    'minecraft:display_name':{value:'item.aw:'+name+'.name'},
  };
  if (name!=='rose_auto') components['minecraft:allow_off_hand']=name!=='rose_lock';
  return {format_version:'1.21.60','minecraft:item':{description,components}};
}

function box(x,y,z,w,h,d,band) {
  const face={uv:[8*band+1,1],uv_size:[6,6]};
  const uv=Object.fromEntries(['north','south','east','west','up','down'].map(k=>[k,face]));
  return {origin:[x-w/2,y-h/2,z-d/2],size:[w,h,d],uv};
}
export function model(name) {
  const root={name:'socket',pivot:[0,0,0]};
  const grip={
    name:'grip',parent:'socket',pivot:[0,12,0],
    cubes:[
      box(0,15,0,1.4,12,1.4,1),box(0,9,0,2.1,1.25,2.1,2),box(0,10,0,1.7,0.75,1.7,0),
      box(0,17,0,1.8,2.5,1.8,0),box(0,18.7,0,2.5,1,2.5,2),box(0,20.5,0,2,2.6,2,0),
    ],
  };
  if (name!=='rose_free') root.binding=name==='rose_pin'?"'rightitem'":binding;
  if (name==='rose_grid') {
    // The long side identifies the sign of local Z. Each height has its own band.
    grip.cubes=[];
    for (let x=-16;x<=16;x+=8) for (let j=0;j<7;j++) for (let z=-16;z<=16;z+=8) {
      grip.cubes.push(box(x,(j-1)*8,z,z>0?2:0.8,z<0?2:0.8,0.8,j%6));
    }
  }
  const wing={
    name:'wing',parent:'grip',pivot:[0,21,0],cubes:[
      box(0,21,0,8,1,1.5,2),box(0,21,0,2.3,2.3,2.3,3),box(0,23,0,1.2,1.8,1.2,2),
      box(0,24,0,2.6,1.2,2.6,3),
    ],
  };
  for (const sign of [-1,1]) {
    const x=sign*3.6;
    wing.cubes.push(
      box(x,21,0,2.5,3.8,2.5,sign<0?4:5),
      box(x,18.85,0,2.7,0.5,2.7,0),box(x,23.15,0,2.7,0.5,2.7,0),
      box(x,23.65,0,1.8,0.5,1.8,2),
    );
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{
      identifier:'geometry.aw_'+name,texture_width:64,texture_height:16,
      visible_bounds_width:8,visible_bounds_height:8,
    },
    bones:name==='rose_grid'?[root,grip]:[root,grip,wing],
  }]};
}

export function appearance(name) {
  const root={
    identifier:identifier(name),materials:{default:'entity_alphatest'},
    textures:{default:'textures/entity/aw_windrose'},geometry:{default:'geometry.aw_'+name},
    render_controllers:['controller.render.aw_windrose'],
    animations:{pose:'animation.aw.windrose.pose'},scripts:{animate:['pose']},
  };
  if (name==='rose_grid') {
    delete root.animations;
    delete root.scripts;
  }
  if (name==='rose_same') root.animations.pose='animation.aw.windrose.same';
  if (name==='rose_turn') {
    root.animations.turn='animation.aw.windrose.turn';
    root.scripts.animate.push('turn');
  }
  return {format_version:'1.10.0','minecraft:attachable':{description:root}};
}

export function packs(diagnostic) {
  const first=diagnostic?0:10;
  const manifest=(n,type)=>({
    format_version:2,
    header:{
      name:diagnostic?'Windrose Lab':'Windrose',
      description:diagnostic?'Equipment and binding observations.':'Hold a windrose in either hand.',
      min_engine_version:[1,26,70],version,uuid:uuid(first+n),
    },
    modules:[{type,version,uuid:uuid(first+n+1)}],
  });
  const bp=manifest(0,'data');
  bp.dependencies=[{uuid:uuid(first+3),version}];
  const behavior_packs={'manifest.json':bp,'pack_icon.png':icon};
  const resource_packs={
    'manifest.json':manifest(3,'resources'),'pack_icon.png':icon,
    'textures/item_texture.json':{
      resource_pack_name:'windrose',texture_name:'atlas.items',
      texture_data:{aw_windrose:{textures:'textures/items/aw_windrose'}},
    },
    'textures/items/aw_windrose.png':itemIcon,'textures/entity/aw_windrose.png':texture,
    'render_controllers/windrose.json':{format_version:'1.8.0',render_controllers:{
      'controller.render.aw_windrose':{
        geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default'],
      },
    }},
    'animations/pose.animation.json':{
      format_version:'1.8.0',animations:{
        'animation.aw.windrose.pose':{
          loop:true,bones:{grip:{
            position:[
              "context.is_first_person && context.item_slot == 'off_hand' ? -21.5 : 0.0",
              "context.is_first_person ? (context.item_slot == 'off_hand' ? 14.5 : 10.0) : 9.0",
              "context.is_first_person && context.item_slot == 'off_hand' ? 21.5 : 0.0",
            ],
            rotation:[
              "context.is_first_person ? (context.item_slot == 'off_hand' ? -55.0 : 180.0) : 44.0",
              "context.is_first_person && context.item_slot == 'off_hand' ? -40.0 : 0.0",
              "context.is_first_person && context.item_slot == 'off_hand' ? 32.0 : 0.0",
            ],
          }},
        },
      },
    },
    'texts/languages.json':['en_US','ko_KR'],
  };
  const all=diagnostic?names:['windrose'];
  for (const name of all) {
    // The lab creates its marked items through Script API. The grid and the demo use /give.
    behavior_packs['items/'+name+'.json']=item(name,!diagnostic || name==='rose_grid');
    resource_packs['models/entity/'+name+'.geo.json']=model(name);
    resource_packs['attachables/'+name+'.json']=appearance(name);
  }
  for (const [locale,title] of [['en_US','Windrose'],['ko_KR','바람 신호봉']]) {
    resource_packs['texts/'+locale+'.lang']=all.map(name=>'item.aw:'+name+'.name='+title+
      (name==='windrose'?'':' '+name)+'\n').join('');
  }
  if (diagnostic) {
    bp.dependencies.push({module_name:'@minecraft/server',version:'2.12.0'});
    bp.modules.push({type:'script',entry:'scripts/main.js',language:'javascript',uuid:uuid(2),version});
    behavior_packs['scripts/main.js']=readFileSync(new URL('./windrose.js',import.meta.url),'utf8')
      .replaceAll('\r\n','\n');
    resource_packs['animations/windrose.animation.json']={
      format_version:'1.8.0',
      animations:{
        'animation.aw.windrose.same':{
          loop:true,bones:{grip:{
            position:[0,'context.is_first_person ? 10.0 : 9.0',0],
            rotation:['context.is_first_person ? 180.0 : 44.0',0,0],
          }},
        },
        'animation.aw.windrose.turn':{
          loop:true,bones:{wing:{rotation:[0,"context.item_slot == 'off_hand' ? 180.0 : 0.0",0]}},
        },
      },
    };
  }
  return {behavior_packs,resource_packs};
}

export function build(out) {
  mkdirSync(out);
  const demo={};
  for (const mode of ['wings','beams']) {
    for (const [type,files] of Object.entries(packs(mode==='wings'))) {
      const raw={};
      for (const [path,value] of Object.entries(files)) {
        const dest=join(out,mode,type,mode,path);
        mkdirSync(dirname(dest),{recursive:true});
        raw[path]=bytes(value);
        writeFileSync(dest,raw[path],{flag:'wx'});
      }
      const list=[{pack_id:files['manifest.json'].header.uuid,version}];
      writeFileSync(join(out,mode,'world_'+type+'.json'),bytes(list),{flag:'wx'});
      if (mode==='beams') demo[type==='behavior_packs'?'Windrose-BP.mcpack':'Windrose-RP.mcpack']=zipSync(raw);
    }
  }
  writeFileSync(join(out,'Windrose.mcaddon'),zipSync(demo),{flag:'wx'});
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length!==3) throw Error('Usage: node windrose.mjs <new-folder>');
  build(process.argv[2]);
}
