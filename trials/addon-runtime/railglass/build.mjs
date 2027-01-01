import { existsSync,mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { atlas,badge,design } from './display.mjs';

const version=[1,0,0];
const guid=n=>'9d84a540-6e90-48b2-9630-9d132777fe'+n;
export const movement=[
  'v.rg_dx = q.position(0) - (v.rg_x ?? q.position(0));',
  'v.rg_dz = q.position(2) - (v.rg_z ?? q.position(2));',
  'v.rg_x = q.position(0);',
  'v.rg_z = q.position(2);',
  'v.rg_move = math.sqrt(v.rg_dx * v.rg_dx + v.rg_dz * v.rg_dz);',
  'v.rg_step = v.rg_move > 1.5 ? 0 : v.rg_move;',
  'v.rg_total = (v.rg_total ?? 0) + v.rg_step;',
  'v.rg_trip = math.min(9999, math.round(v.rg_total * 10));',
  'v.rg_g = q.ground_speed;',
  'v.rg_v = q.vertical_speed;',
  'v.rg_h = math.sqrt(math.max(0, v.rg_g * v.rg_g - v.rg_v * v.rg_v));',
  'v.rg_speed = math.min(999, math.round(v.rg_h * 10));'
];
export const control=[
  'v.rg_clock = q.life_time - (v.rg_since ?? 0);',
  'v.rg_path = (v.rg_path ?? 0) + v.rg_step;',
  'v.rg_done = v.rg_clock >= 0.4;',
  'v.rg_window = v.rg_done ? math.min(999, math.round(10 * v.rg_path / math.max(0.001, v.rg_clock))) : (v.rg_window ?? 0);',
  'v.rg_since = v.rg_done ? q.life_time : (v.rg_since ?? 0);',
  'v.rg_path = v.rg_done ? 0 : v.rg_path;',
  'v.rg_raw = math.min(9999, math.round(math.abs(q.modified_distance_moved) * 10));'
];
// AB is the public RP. The other modes rebuild the archived controls.
export function packs(mode='AB'){
  if(mode==='lab')mode='Y';
  if(!['X','Y','Z','AA','AB'].includes(mode))throw Error('Unknown trial version.');
  const lab=mode==='X'||mode==='Y';
  const id=lab?30:10;
  const clock=mode==='X'?[
    'v.rg_clock = (v.rg_clock ?? 0) + q.delta_time;',
    ...control.slice(1,4),
    'v.rg_clock = v.rg_done ? 0 : v.rg_clock;',
    ...control.slice(5)
  ]:control;
  const guarded=mode==='Z'||mode==='AA';
  const xAngle=mode==='AA'?0:180;
  const aim='v.rg_yaw = (v.rg_cab ? q.camera_rotation(1) : q.rotation_to_camera(1) + 180)';
  const correction=mode==='X'?' - q.body_y_rotation':mode==='Y'?' + 90':
    guarded?' + (v.rg_level ? v.rg_axis : -q.body_y_rotation)':' + v.rg_axis';
  const orientation=[
    ...(guarded?['v.rg_level = math.abs(q.position(1) - math.floor(q.position(1)) - 0.15) < 0.025;']:[]),
    ...(!lab?['v.rg_axis = v.rg_step > 0.001 ? (math.abs(v.rg_dx) > math.abs(v.rg_dz) ? '+xAngle+' : 90) : (v.rg_axis ?? 90);']:[]),
    aim+correction+';',
    ...(!lab?['v.rg_zoom = math.clamp(q.distance_from_camera / 5, 0.14, 1);']:[])
  ];
  const position=mode==='X'?[0,'v.rg_cab ? 12 : 18','v.rg_cab ? -24 : 16']:
    mode==='Y'?['v.rg_cab ? 13 : 22','v.rg_cab ? 20 : 18','v.rg_cab ? -24 : 13']:
    ['v.rg_cab ? 13 : 22 * v.rg_zoom','v.rg_cab ? 20 : 14','v.rg_cab ? -24 : 13 * v.rg_zoom'];
  const scale=lab?'v.rg_cab ? 0.32 : 0.86':'v.rg_cab ? 0.43 : 0.89 * v.rg_zoom';
  const manifest=(type,n)=>({format_version:2,header:{
    name:'Railglass'+(lab?' Lab ':' ')+(type==='data'?'BP':'RP'),
    description:'Speed and trip display for ordinary minecarts.',min_engine_version:[1,26,70],uuid:guid(n),version
  },modules:[{type,uuid:guid(n+1),version}]});
  const board=design(lab);
  const desc={identifier:'minecraft:minecart',min_engine_version:'1.26.70',
    materials:{default:'minecart',screen:'entity_alphatest'},
    textures:{default:'textures/entity/minecart',screen:'textures/entity/rg_screen'},
    geometry:{default:'geometry.minecart.v1.8',screen:'geometry.rg_board'},
    scripts:{pre_animation:['v.hurt = q.hurt_time - q.frame_alpha;',
      ...movement,...(lab?clock:[]),
      'v.rg_cab = q.has_rider && q.distance_from_camera < 1.75;',
      ...orientation,...board.expressions],animate:['move','meter'],should_update_bones_and_effects_offscreen:'1.0'},
    animations:{move:'animation.minecart.move',meter:'animation.rg.meter'},
    render_controllers:['controller.render.minecart',{'controller.render.rg_meter':lab||mode==='Z'?'q.distance_from_camera <= 12':'v.rg_total > 0.01 && q.distance_from_camera <= 12'}]};
  const rp={'manifest.json':manifest('resources',id),'pack_icon.png':badge(),
    'entity/minecart.entity.json':{format_version:'1.10.0','minecraft:client_entity':{description:desc}},
    'textures/entity/rg_screen.png':atlas(),
    'models/entity/rg_board.geo.json':board.geo,
    'animations/rg.animation.json':{format_version:'1.8.0',animations:{
      'animation.rg.meter':{loop:true,bones:{
        rg_yaw:{rotation:[0,'v.rg_yaw',0]},
        rg_screen:{position,scale}
      }}}},
    'render_controllers/rg.json':{format_version:'1.8.0',render_controllers:{
      'controller.render.rg_meter':{geometry:'Geometry.screen',materials:[{'*':'Material.screen'}],
        textures:['Texture.screen'],part_visibility:board.visible}
    }}};
  if(!lab)return {rp};
  const m=manifest('data',id+2);
  m.modules.push({type:'script',language:'javascript',uuid:guid(id+4),version,entry:'scripts/meter.js'});
  m.dependencies=[{uuid:rp['manifest.json'].header.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const bp={'manifest.json':m,'scripts/meter.js':readFileSync(new URL('meter.js',import.meta.url),'utf8').replaceAll('\r\n','\n')};
  if(mode==='X')bp['scripts/meter.js']=bp['scripts/meter.js'].replace(
    "if(view==='normal')system.runTimeout(()=>{if(view==='normal'&&p.isValid)p.camera.clear()},2);",
    "if(view==='normal')pilot.camera.clear();"
  );
  return {rp,bp};
}
const encode=v=>v instanceof Uint8Array?v:Buffer.from(typeof v==='string'?v:JSON.stringify(v,null,2)+'\n');
export function build(out,mode){
  if(!out||existsSync(out))throw Error('Choose a new output directory.');
  const {rp,bp}=packs(mode);
  const put=(file,data)=>{
    const dest=join(out,file);
    mkdirSync(dirname(dest),{recursive:true});
    writeFileSync(dest,data);
  };
  for(const [folder,files] of [['resource_packs',rp],['behavior_packs',bp]]){
    if(!files)continue;
    const data={};
    for(const [name,value] of Object.entries(files)){
      data[name]=encode(value);
      put(folder+'/railglass/'+name,data[name]);
    }
    const list=[{pack_id:files['manifest.json'].header.uuid,version}];
    put('world_'+folder+'.json',encode(list));
    if(!bp)put('Railglass.mcpack',zipSync(data,{mtime:new Date(2026,0,1)}));
  }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)build(process.argv[2],process.argv[3]);
