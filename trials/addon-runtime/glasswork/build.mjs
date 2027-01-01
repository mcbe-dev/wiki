import { mkdirSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';

const colors=['15192b','37445c','69859b','fff0bb','703935','cd7138','ffb84b','1eb7bc',
  'ffffff','cce6ff','96b4ce','fbecff','ff7254','f93b45','89ffde','502335'];
const rgb = word=>[0,2,4].map(n=>parseInt(word.slice(n,n+2),16));
function surface() {
  return png(64,32,(x,y)=>{
    const col=x>>2, u=x%4,v=y%8;
    const glass=col>=8&&col<=11;
    const base=rgb(colors[col]);
    const k=[1,.79,1.10,.59][y>>3]*(u===0?1.11:u===3?.73:1)*(v===0?1.08:v>5?.80:1);
    if(glass&&col!==8&&u===1&&v<2)return [250,255,255,2];
    const tone=base.map(c=>Math.min(255,Math.round(c*k)));
    return [...tone,glass?[255,205,245,104][col-8]:2];
  });
}
function metal(spark) {
  return png(64,32,(x,y)=>{
    const col=x>>2,u=x%4,v=y%8;
    const k=[1,.84,1.12,.68][y>>3]*(u===0?1.12:u===3?.83:1)*(v===0?1.11:v>=6?.83:1);
    const c=rgb(spark&&col===7?colors[12]:colors[col]);
    return c.map(ch=>Math.min(255,Math.round(ch*k)));
  });
}
export function cube(x,y,z,w,h,d,n,roll=0) {
  const uv={};
  for(const [face,v]of Object.entries({north:0,south:0,east:1,west:1,up:2,down:3}))uv[face]={uv:[4*n,8*v],uv_size:[4,8]};
  const c={origin:[x-w/2,y-h/2,z-d/2],size:[w,h,d],uv};
  if (roll) Object.assign(c,{pivot:[x,y,z],rotation:[0,0,roll]});
  return c;
}
function blade(){
  return [
    cube(0,14,0,1.65,15,1.65,4),cube(0,6.5,0,2,1,2,6),
    cube(0,9.6,0,2,4,2,1),cube(0,11.7,0,2.1,.4,2.1,3),
    cube(0,16,0,2,1,2,5),cube(0,17,0,2.3,1,2.3,6),cube(0,19.8,0,2.6,4.5,2.6,1),
    cube(0,22.3,0,2.3,.65,2.3,6),cube(0,19.8,0,1.6,1.6,3,7,45),
    cube(-2.9,20.2,0,4.2,3.1,1.9,2),cube(-3.5,21.9,0,4.8,.62,2.2,6),
    cube(-5.2,19.1,0,2.7,6,1.6,1,-16),cube(-6.65,18.8,0,.7,6.8,1.45,3,-16),
    cube(-4.6,16.8,0,2.3,1.5,1.65,1,20),cube(-2.8,20.6,0,3,.55,2.1,7),
    cube(2.3,20,0,2.4,2.3,2,2),cube(3.5,20,0,.6,2.6,2.3,6),
    cube(4.35,20.3,0,1.6,1.1,1.2,2,26)
  ];
}
function bottle(style) {
  const pieces=[
    cube(0,12.9,0,4.5,1.1,4.5,1),cube(0,13.5,0,5.7,.55,5.7,6),cube(0,14,0,6.5,.55,6.5,0),
    cube(0,15,0,5.5,1.7,5.5,10),cube(0,17.7,0,6.7,4.25,6.7,8),
    cube(0,20,0,5.5,1,5.5,9),cube(0,20.8,0,4,.65,4,11),
    cube(0,21.8,0,2.4,1.7,2.4,3),cube(0,22.6,0,3.7,.7,3.7,6),
    cube(0,23.5,0,2.9,1.3,2.9,4),cube(0,24.2,0,3.2,.35,3.2,5)
  ];
  for(const x of [-3.12,3.12])for(const z of [-3.12,3.12]) {
    pieces.push(cube(x,17.35,z,.63,6.1,.63,5),cube(x,20.15,z,.75,.6,.75,3));
  }
  for(const s of [-1,1]){
    pieces.push(cube(0,14.45,s*3.18,3,.9,.68,1),cube(0,14.55,s*3.58,1,1,.25,6,45));
    if(style==='splash_potion')pieces.push(cube(s*2,22.8,0,2.1,.65,1.6,5,s*25));
    if(style==='lingering_potion')pieces.push(cube(s*3.6,19.2,0,2.4,1,1,7,s*45));
  }
  return pieces;
}
function model(tool,style) {
  const extra=tool?[cube(-7,19,0,.4,6.9,1.1,12,-16),cube(-3.6,22.5,0,3.5,.52,1.6,7)]:[];
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_glasswork_'+style,texture_width:64,texture_height:32,
      visible_bounds_width:8,visible_bounds_height:8},
    bones:[{name:'socket',binding:'q.item_slot_to_bone_name(c.item_slot)',pivot:[0,0,0]},
      {name:'grip',parent:'socket',pivot:[0,12,0],cubes:tool?blade():bottle(style)},
      ...(tool?[{name:'edge',parent:'grip',pivot:[0,20,0],cubes:extra}]:[])]
  }]};
}
const uuid='8c8082af-58f5-42cf-b3bf-b1d8347ac527';
const version=[1,0,0];
export const bytes=v=>Buffer.isBuffer(v)?v:Buffer.from(JSON.stringify(v,null,2)+'\n');
export function files(){
  const rp={'manifest.json':{format_version:2,header:{
    name:'Glasswork',description:'A held-only faceted bottle and a folding-edge iron axe.',
    min_engine_version:[1,26,70],version,uuid
  },modules:[{uuid:'ec4a6476-4f06-4b77-8a70-fba3d72e2fee',type:'resources',version}]},
  'textures/entity/aw_glasswork.png':surface(),
  'textures/entity/aw_copper.png':metal(false),
  'textures/entity/aw_ember.png':metal(true),
  'animations/aw_glasswork.animation.json':{format_version:'1.8.0',animations:{
    'animation.aw_glasswork.hold':{loop:true,bones:{
      grip:{rotation:['c.is_first_person ? 152 : 44','c.is_first_person ? 48 : 0',0],
        position:[0,'c.is_first_person ? 10 : 9',0],scale:'c.is_first_person ? 0.93 : 1'}
    }}
  }},
  'render_controllers/aw_glasswork.json':{format_version:'1.8.0',render_controllers:{
    'controller.render.aw_glasswork_liquid':{geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default']},
    'controller.render.aw_glasswork_tool':{geometry:'Geometry.default',materials:[{'*':'Material.default'}],
      textures:['v.is_enchanted ? Texture.ember : Texture.default'],part_visibility:[{edge:'v.is_enchanted'}]}
  }}};
  for(const style of ['iron_axe','potion','splash_potion','lingering_potion']) {
    const tool=style==='iron_axe';
    rp['models/entity/aw_glasswork_'+style+'.geo.json']=model(tool,style);
    rp['attachables/aw_glasswork_'+style+'.json']={format_version:'1.10.0','minecraft:attachable':{description:{
      identifier:'minecraft:'+style,materials:{default:tool?'entity_alphatest':'entity_alphatest_change_color'},
      textures:tool?{default:'textures/entity/aw_copper',ember:'textures/entity/aw_ember'}:{default:'textures/entity/aw_glasswork'},
      geometry:{default:'geometry.aw_glasswork_'+style}, animations:{hold:'animation.aw_glasswork.hold'},
      scripts:{animate:['hold']},render_controllers:['controller.render.aw_glasswork_'+(tool?'tool':'liquid')]
    }}};
  }
  return rp;
}
export function build(out){
  mkdirSync(join(out,'behavior_packs'),{recursive:true});
  const zip={};
  for (const [file,obj] of Object.entries(files())){
    const dest=join(out,'resource_packs/glasswork',file);
    mkdirSync(dirname(dest),{recursive:true});
    zip[file]=bytes(obj);
    writeFileSync(dest,zip[file]);
  }
  writeFileSync(join(out,'world_behavior_packs.json'),'[]');
  writeFileSync(join(out,'world_resource_packs.json'),bytes([{pack_id:uuid,version}]));
  writeFileSync(join(out,'Glasswork.mcpack'),zipSync(zip));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  if(!process.argv[2])throw Error('Supply an output folder.');
  build(process.argv[2]);
}
