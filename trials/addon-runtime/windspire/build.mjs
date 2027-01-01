import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';

const bytes=x=>x instanceof Uint8Array?Buffer.from(x):Buffer.from(typeof x==='string'?x:JSON.stringify(x,null,2)+'\n');
const version=[1,0,0];
const uuid=n=>'419c3e76-c8a9-42ba-bec4-01c3d26aca'+n;
const id='aw:windspire';
const colors=['141934','31425b','587b95','92b9c4','632f2b','a95533','e38a35','ffd277',
  'fff3c2','02737a','19c8b5','cd343d','02ffca','ffb70f','ff2262','9944ff'];
const rgb=i=>[0,2,4].map(n=>parseInt(colors[i].slice(n,n+2),16));
function atlas(){
  return png(128,64,(x,y)=>{
    const col=x>>3,u=x%8,v=y%16;
    if(col>=12)return rgb(col);
    let m=[1,.87,1.12,.67][y>>4]*(u===0?1.14:u===7?.8:1)*(v===0?1.13:v===15?.86:1);
    if(col===8&&(u===2||u===5))m*=.89;
    if((col===4||col===5)&&((v+(u>>1)*3)%9===0))m*=.83;
    if(col===9&&v%6===0)m*=.75;
    return rgb(col).map(c=>Math.min(255,Math.round(m*c)));
  });
}
function box(x,y,z,w,h,d,color,angle=0,pivot=[x,y,z]){
  const uv={};
  for(const [face,row] of Object.entries({north:0,south:0,east:1,west:1,up:2,down:3})){
    uv[face]={uv:[color*8,row*16],uv_size:[8,16]};
  }
  const cube={origin:[x-w/2,y-h/2,z-d/2],size:[w,h,d],uv};
  if(angle)Object.assign(cube,{rotation:[0,0,angle],pivot});
  return cube;
}
const bone=(name,cubes,parent='root')=>({name,parent,pivot:[0,0,0],cubes});
const tierNames=['near','middle','far','outline'];
const metric='(q.distance_from_camera <= 10 ? 0 : (q.distance_from_camera <= 20 ? 1 : (q.distance_from_camera <= 30 ? 2 : 3)))';
const tests=[metric,'q.lod_index(20,10,30)','q.lod_index(10,10,30)'];
export const choice='q.lod_index(10,20,30)';
function shape(n,lab){
  const base=[box(0,-32,0,10,62,9,1),box(0,-60,0,24,8,20,4),box(0,-54,0,17,5,15,6)];
  if(n<=2){
    base.push(box(0,-48,0,14,8,12,2),box(0,-45,0,16,2,14,7),box(0,-16,0,13,32,10,4));
    for(const s of [-1,1]){
      base.push(box(s*8,-47,0,3,21,8,5,-s*21),box(s*6,-31,0,2,25,10,6));
    }
  }
  if(n<=1){
    base.push(box(0,-63,0,26,2,22,1),box(0,-57,0,22,2.5,19,5),box(0,-52,0,18,1.8,16,7),
      box(0,-42,0,13,3,12,6),box(0,-38,0,12,4,10.5,0),box(0,-37,0,13,1,12,7));
    for (const s of [-1,1])base.push(box(s*4,-58,10,3,5,1,1),box(s*4,-58,-10,3,5,1,1));
  }
  if(n===0){
    for(const side of [-1,1]){
      base.push(box(0,-34,5.2*side,6,15,1.5,9),box(0,-34,6.2*side,3.5,8,1,10),
        box(0,-27,6.2*side,6,2,1.1,7),box(0,-39,6.2*side,5,2,1,7));
      for(const s of [-1,1])base.push(box(s*10,-60,10.2*side,3,4,1,6),box(s*10,-60,10.8*side,1.5,1.5,.7,7,45));
    }
    for(const h of [-50,-46,-40,-22,-16])base.push(box(0,h,0,14,1.25,13,3));
  }
  const vanes=[];
  for(const a of [0,90,180,270]){
    const sail=(x,y,z,w,h,d,c)=>vanes.push(box(x,y,z,w,h,d,c,a,[0,0,0]));
    sail(0,23,0,3.5,40,15,5);
    sail(7,30,0,11,24,13,8);
    if(n<=2){
      sail(7,40,0,11.4,4,13.5,11);
      sail(7,18,0,11.4,3,13.5,9);
    }
    if(n<=1){
      sail(0,43,0,5,3,16,7);
      sail(4.7,14,0,8,5,13,9);
      sail(12.9,29,0,1,23,14,6);
      for(const h of [20.2,28.5,37])sail(6.4,h,0,12,.85,14.2,6);
    }
    if(n===0){
      sail(-1,21,0,1.2,32,15.4,6);
      sail(0,8.8,0,6,4,16,7);
      sail(4.7,12,0,7,1.1,13.5,10);
      for(const h of [22,26,31,35])sail(6.4,h,0,10,.52,13.2,7);
      for(const z of [-7,7]){
        sail(11.2,40,z,1.4,1.4,1,7);
        sail(6.5,29.5,z,3.8,3.8,.8,11);
        sail(6.5,29.5,z*1.09,2.2,2.2,.8,6);
        sail(4.2,34,z,1,13,.7,7);
      }
    }
  }
  const hub=[box(0,0,0,17,17,17,1,45),box(0,0,0,14,14,18.5,6),
    box(0,0,0,11,11,20,lab?12+n:10)];
  if(n<=1){
    hub.push(box(0,0,0,18,18,15,4));
    for(const s of [-1,1])for(const t of [-1,1])hub.push(box(7.3*s,7.3*t,0,2.5,2.5,21,7,45));
  }
  if(n===0)for(const s of [-1,1]){
    hub.push(box(0,s*6.2,0,10,.9,21.2,7),box(s*6.2,0,0,.9,10,21.2,7));
    if(!lab)hub.push(box(0,0,s*10.3,4.4,4.4,.8,8,45),box(0,0,s*10.8,2,2,.7,9,45));
  }
  const bones=[{name:'root',pivot:[0,0,0]},bone('mast',base),bone('rotor',vanes),bone('hub',hub)];
  if(lab){
    bones.push(bone('instrument',[box(0,-27,0,39,15,23,0)]));
    for(let i=0;i<tests.length;i++)for(let k=0;k<4;k++){
      bones.push(bone('cell'+i+'_'+k,[box((i-1)*12,-27,0,10,10,25,12+k)]));
    }
  }
  return {description:{identifier:'geometry.aw_windspire_'+tierNames[n],texture_width:128,texture_height:64,
    visible_bounds_width:9,visible_bounds_height:9,visible_bounds_offset:[0,0,0]},bones};
}
function crest(){
  return png(96,96,(x,y)=>{
    const u=(x-48)/6,v=(y-48)/6;
    if(Math.abs(u)+Math.abs(v)<2)return rgb(10);
    if(Math.hypot(u,v)<2.1)return rgb(6);
    for(const [a,b]of [[u,v],[v,-u],[-u,-v],[-v,u]]){
      if(a>-.6&&a<.4&&b>1&&b<7)return rgb(5);
      if(a>.25&&a<2.8&&b>2.4&&b<6.6)return rgb(b>5.5?11:8);
    }
    return rgb(0);
  });
}
export function files(lab=false){
  const start=lab?20:10;
  function header(type,n){
    return {format_version:2,header:{name:'Windspire '+(lab?'Lab ':'')+(type==='data'?'BP':'RP'),
      description:'A four-stage windmill driven by camera distance.',min_engine_version:[1,26,70],version,uuid:uuid(n)},
      modules:[{type,version,uuid:uuid(n+1)}]};
  }
  const b=header('data',start),r=header('resources',start+3);
  b.dependencies=[{uuid:r.header.uuid,version}];
  const icon=crest();
  const bp={'manifest.json':b,'pack_icon.png':icon,'entities/windspire.json':{format_version:'1.21.90','minecraft:entity':{
    description:{identifier:id,is_spawnable:false,is_summonable:true},
    components:{
      'minecraft:physics':{has_gravity:false,has_collision:false},
      'minecraft:collision_box':{width:0.2,height:0.2},
      'minecraft:pushable':{is_pushable:false,is_pushable_by_piston:false},
      'minecraft:persistent':{}
    }
  }}};
  if(lab){
    b.modules.push({type:'script',language:'javascript',uuid:uuid(start+2),version,entry:'scripts/lab.js'});
    b.dependencies.push({module_name:'@minecraft/server',version:'2.12.0'});
    bp['scripts/lab.js']=readFileSync(new URL('./lab.js',import.meta.url));
  }
  const geometry=tierNames.map((_,i)=>shape(i,lab));
  const rc={
    arrays:{geometries:{'Array.aw_mill':tierNames.map(n=>'Geometry.'+n)}},
    geometry:'Array.aw_mill['+choice+']',materials:[{'*':'Material.default'}],textures:['Texture.default']
  };
  if(lab)rc.part_visibility=tests.flatMap((q,i)=>tierNames.map((_,k)=>({['cell'+i+'_'+k]:q+' == '+k})));
  const rp={'manifest.json':r,'pack_icon.png':icon,
    'models/entity/windspire.geo.json':{format_version:'1.16.0','minecraft:geometry':geometry},
    'textures/entity/aw_windspire.png':atlas(),
    'animations/windspire.animation.json':{format_version:'1.8.0',animations:{
      'animation.aw_windspire.spin':{loop:true,bones:{rotor:{rotation:[0,0,'q.life_time * 22']}}}
    }},
    'render_controllers/windspire.json':{format_version:'1.8.0',render_controllers:{'controller.render.aw_windspire':rc}},
    'entity/windspire.entity.json':{format_version:'1.10.0','minecraft:client_entity':{description:{
      identifier:id,materials:{default:'entity_alphatest'},textures:{default:'textures/entity/aw_windspire'},
      geometry:Object.fromEntries(geometry.map((g,i)=>[tierNames[i],g.description.identifier])),
      animations:{spin:'animation.aw_windspire.spin'},scripts:{animate:['spin']},
      render_controllers:['controller.render.aw_windspire']
    }}},
    'texts/languages.json':['en_US','ko_KR'],
    'texts/en_US.lang':'entity.aw:windspire.name=Windspire\n',
    'texts/ko_KR.lang':'entity.aw:windspire.name=바람개비 풍차\n'
  };
  return {bp,rp};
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
      write(folder+'/windspire/'+k,entries[k]);
    }
    write('world_'+folder+'.json',[{pack_id:source['manifest.json'].header.uuid,version}]);
    return zipSync(entries);
  }
  const both={'WindspireRP.mcpack':pack('resource',rp),'WindspireBP.mcpack':pack('behavior',bp)};
  if(!lab)write('Windspire.mcaddon',zipSync(both));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(!process.argv[2])throw Error('Supply an output directory.');
  build(process.argv[2],process.argv[3]==='lab');
}
