import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const colors = [
  [14,27,42], [38,53,74], [81,70,61], [214,159,76], [249,226,170],
  [250,62,122], [22,230,247], [155,255,24],
];
const texture = png(128,256,(_,y) => colors[Math.floor(y/32)]);
const icon = png(96,96,(x,y) => {
  x = Math.floor(x/4);
  y = Math.floor(y/4);
  const d = Math.abs(x-11.5);
  if (d<2 && ((y>=3 && y<=6) || (y>=17 && y<=20))) return colors[4];
  if (d<8 && y>=15 && y<=17) return colors[3];
  if (y>=6 && y<15 && d<(y===6?3:y>12?6:5)) return d>3?colors[3]:colors[4];
  return colors[0];
});

const read = "q.property('aw:ring')";
const animation = key => 'animation.aw.handbell.'+key;
const controller = key => 'controller.animation.aw.handbell.'+key;
const actor = diagnostic => diagnostic?'aw:bell_board':'aw:handbell';
const lanes = diagnostic => diagnostic?['command','ignore','pending']:['pending'];
export function behavior(diagnostic) {
  const ring = {
    set_property:{'aw:ring':'math.mod('+read+' + 1, 256)'},
  };
  if (diagnostic) ring.queue_command={target:'self',command:'playanimation @s '+animation('command')};
  return {
    format_version:'1.21.90',
    'minecraft:entity':{
      description:{
        identifier:actor(diagnostic),is_spawnable:false,is_summonable:true,
        properties:{'aw:ring':{type:'int',range:[0,255],default:0,client_sync:true}},
      },
      components:{
        'minecraft:collision_box':{width:diagnostic?2.6:1.15,height:2.86},
        'minecraft:physics':{has_gravity:false,has_collision:false},
        'minecraft:persistent':{},
        'minecraft:pushable':{is_pushable:false,is_pushable_by_piston:false},
        'minecraft:interact':{interactions:[{
          on_interact:{event:'aw:ring',target:'self'},interact_text:'action.interact.use',
          use_item:false,swing:true,cooldown:0,
        }]},
      },
      events:{'aw:ring':ring},
    },
  };
}

export function playback(key) {
  const remember = 'v.'+key+'_seen';
  return {
    initial_state:'idle',
    states:{
      idle:{transitions:[{ring:read+' != '+remember}]},
      ring:{
        animations:[key],
        [key==='pending'?'on_entry':'on_exit']:[remember+' = '+read+';'],
        transitions:[{idle:'q.all_animations_finished'}],
      },
    },
  };
}

function mesh(diagnostic) {
  const box = (x,y,z,w,h,d,i)=>({
    origin:[x-w/2,y-h/2,z-d/2],size:[w,h,d],uv:[0,32*i],
  });
  const fixed = [];
  const bones = [{name:'case',pivot:[0,0,0],cubes:fixed}];
  const w = diagnostic ? 46 : 16;
  fixed.push(
    box(0,1,0,w+4,2,10,0),box(0,2.5,0,w+2,1,9,3),box(0,4,0,w,2,8,1),
    box(0,9,0,w-2,8,6,0),box(0,13.5,0,w,1,7,3),box(0,15,0,w,2,7,1),
    box(0,41,0,w,2,6,1),box(0,42.5,0,w+2,1,7,3),box(0,44,0,w,2,6,0),
  );
  for (const [i,key] of lanes(diagnostic).entries()) {
    const cx = diagnostic ? (i-1)*15 : 0;
    const z = diagnostic ? -2 : 0;
    for (const sign of [-1,1]) {
      const x=cx+sign*6.5;
      fixed.push(
        box(x,28,0,1,24,3,2),box(x,17,0,2,2,4,3),box(x,39,0,2,2,4,3),
        box(x,9,-3,1,8,1,2),box(x,9,3,1,8,1,2),
      );
    }
    if (diagnostic) fixed.push(box(cx,28,1,12,24,1,0),box(cx,28,0,1,22,1,3));
    else {
      fixed.push(box(cx,39,0,4,2,4,3));
      bones.push({name:'stem',pivot:[cx,40,0],cubes:[box(cx,32.5,0,0.75,15,0.75,2)]});
    }
    fixed.push(
      box(cx,9,0,10,5,6.5,2),box(cx,9,0,9,4,7,0),
    );
    for (let n=0;n<=i;++n) fixed.push(box(cx-i*2+n*4,9,0,1,2,7.5,4));
    bones.push({
      name:key,pivot:[cx,22,0],cubes:[
        box(cx,24.5,z,2,3,2,3),box(cx,23,z,6,1,4,4),
        box(cx,21,z,8,3,6,diagnostic?5+i:3),
        box(cx,19,z,10,1,7,4),box(cx,18,z,2,1,2,3),
      ],
    });
  }
  return {format_version:'1.12.0','minecraft:geometry':[{
    description:{
      identifier:'geometry.aw_handbell',texture_width:128,texture_height:256,
      visible_bounds_width:5,visible_bounds_height:6,visible_bounds_offset:[0,1.5,0],
    },
    bones,
  }]};
}

export function visuals(diagnostic) {
  const description = {
    identifier:actor(diagnostic),materials:{default:'entity_alphatest'},
    textures:{default:'textures/entity/aw_handbell'},geometry:{default:'geometry.aw_handbell'},
    animations:{},scripts:{initialize:[],animate:[]},render_controllers:['controller.render.default'],
  };
  const animations = {};
  const animation_controllers = {};
  for (const key of lanes(diagnostic)) {
    const position = {};
    for(let i=0;i<=16;++i) {
      const height = 6*(1-Math.cos(i*Math.PI/8));
      position[(i/10).toFixed(1)] = [0,Math.round(height*1000)/1000,0];
    }
    const bones = {[key]:{position}};
    if (!diagnostic) {
      const scale = Object.fromEntries(Object.entries(position).map(([t,[,y]])=>[t,[1,1-y/15,1]]));
      bones.stem={scale};
    }
    animations[animation(key)]={animation_length:1.6,loop:false,bones};
    if (key==='command') continue;
    description.animations[key]=animation(key);
    description.animations['ctrl_'+key]=controller(key);
    description.scripts.initialize.push('v.'+key+'_seen = '+read+';');
    description.scripts.animate.push('ctrl_'+key);
    animation_controllers[controller(key)] = playback(key);
  }
  return {
    'texts/languages.json':['en_US','ko_KR'],
    'texts/en_US.lang':'entity.'+actor(diagnostic)+'.name='+(diagnostic?'Bell board':'Handbell')+'\n',
    'texts/ko_KR.lang':'entity.'+actor(diagnostic)+'.name='+(diagnostic?'종 비교대':'손종')+'\n',
    'textures/entity/aw_handbell.png':texture,
    'models/entity/handbell.geo.json':mesh(diagnostic),
    'animations/handbell.animation.json':{format_version:'1.8.0',animations},
    'animation_controllers/handbell.controller.json':{format_version:'1.10.0',animation_controllers},
    'entity/handbell.entity.json':{format_version:'1.10.0','minecraft:client_entity':{description}},
  };
}

const version = [1,0,0];
const uuid = n => 'b467f939-0fb3-428f-b8d7-326a7977db'+String(n).padStart(2,'0');
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value,null,2)+'\n'
);
export function packs(diagnostic) {
  const start=diagnostic?10:30;
  const manifest = (type,idx)=>({
    format_version:2,
    header:{
      name:diagnostic?'Handbell Lab':'Handbell',
      description:diagnostic?'Compare three interaction policies.':'Summon aw:handbell and right-click it.',
      uuid:uuid(start+idx),min_engine_version:[1,26,70],version,
    },
    modules:[{type,uuid:uuid(start+idx+1),version}],
  });
  const bp=manifest('data',0);
  bp.dependencies=[{uuid:uuid(start+3),version}];
  const behavior_packs={
    'manifest.json':bp,'pack_icon.png':icon,'entities/handbell.json':behavior(diagnostic),
  };
  if (diagnostic) {
    bp.modules.push({type:'script',entry:'scripts/main.js',language:'javascript',uuid:uuid(start+2),version});
    bp.dependencies.push({module_name:'@minecraft/server',version:'2.12.0'});
    behavior_packs['scripts/main.js']=readFileSync(new URL('./handbell.js',import.meta.url),'utf8')
      .replaceAll('\r\n','\n');
  }
  const resource_packs={
    'manifest.json':manifest('resources',3),'pack_icon.png':icon,...visuals(diagnostic),
  };
  return {behavior_packs,resource_packs};
}

export function build(out) {
  mkdirSync(out);
  const demo = {};
  for (const mode of ['board','music']) {
    for (const [type,files] of Object.entries(packs(mode==='board'))) {
      const raw={};
      for (const [path,value] of Object.entries(files)) {
        const dest=join(out,mode,type,mode,path);
        mkdirSync(dirname(dest),{recursive:true});
        const bytes=encode(value);
        writeFileSync(dest,bytes,{flag:'wx'});
        raw[path]=bytes;
      }
      const list=[{pack_id:files['manifest.json'].header.uuid,version}];
      writeFileSync(join(out,mode,'world_'+type+'.json'),encode(list),{flag:'wx'});
      if (mode==='music') demo[type==='behavior_packs'?'Handbell-BP.mcpack':'Handbell-RP.mcpack']=zipSync(raw);
    }
  }
  writeFileSync(join(out,'Handbell.mcaddon'),zipSync(demo),{flag:'wx'});
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length!==3) throw Error('Usage: node handbell.mjs <new-folder>');
  build(process.argv[2]);
}
