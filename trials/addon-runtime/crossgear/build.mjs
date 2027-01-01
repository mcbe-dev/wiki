import { existsSync,mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { atlas,icon,cart,plate } from './art.mjs';

const version=[1,0,0];
const uuid=i=>'2da5994a-7110-4971-806f-2e534ea09a'+i;
const bytes=data=>data instanceof Uint8Array?Buffer.from(data):Buffer.from(typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');
function script(file){
  return readFileSync(new URL(file,import.meta.url),'utf8').replaceAll('\r\n','\n');
}
export function vehicle(){
  return {format_version:'1.26.70','minecraft:entity':{
    description:{identifier:'aw:crossgear',is_spawnable:false,is_summonable:true,properties:{
      'aw:gear':{type:'int',range:[1,3],default:1,client_sync:true}
    }},
    components:{
      'minecraft:type_family':{family:['aw_crossgear','inanimate']},
      'minecraft:movement':{value:0.11,max:0.45},'minecraft:movement.basic':{},
      'minecraft:input_ground_controlled':{},'minecraft:body_rotation_always_follows_head':{},
      'minecraft:collision_box':{width:1.65,height:0.9},'minecraft:physics':{},
      'minecraft:knockback_resistance':{value:1},'minecraft:pushable_by_block':{},
      'minecraft:health':{value:30,max:30},'minecraft:persistent':{},
      'minecraft:rideable':{seat_count:1,controlling_seat:0,family_types:['player'],
        interact_text:'action.interact.ride.crossgear',seats:[{position:[0,.76,0]}]}
    }
  }};
}
function render(name,model,rp){
  const art='aw_'+name,geometry='geometry.'+art,controller='controller.render.'+art;
  const desc={identifier:'aw:'+name,materials:{default:'entity_alphatest'},textures:{default:'textures/entity/aw_crossgear'},
    geometry:{default:geometry},render_controllers:[controller]};
  if(name==='crossgear'){
    desc.animations={roll:'animation.aw_crossgear.roll'};
    desc.scripts={animate:['roll'],pre_animation:[
      'v.cg_dx = q.position(0) - (v.cg_px ?? q.position(0));',
      'v.cg_dz = q.position(2) - (v.cg_pz ?? q.position(2));',
      'v.cg_px = q.position(0);','v.cg_pz = q.position(2);',
      'v.cg_step = v.cg_dz * math.cos(q.body_y_rotation) - v.cg_dx * math.sin(q.body_y_rotation);',
      'v.cg_spin = math.mod((v.cg_spin ?? 0) + (math.abs(v.cg_step) > 1.5 ? 0 : v.cg_step * 174.61571),360);'
    ]};
    rp['animations/crossgear.animation.json']={format_version:'1.8.0',animations:{'animation.aw_crossgear.roll':{
      loop:true,bones:Object.fromEntries([0,1,2,3].map(n=>['wheel'+n,{rotation:['v.cg_spin',0,0]}]))
    }}};
  }else desc.scripts={pre_animation:model.variables};
  rp['models/entity/'+name+'.geo.json']=model.geo;
  rp['entity/'+name+'.entity.json']={format_version:'1.10.0','minecraft:client_entity':{description:desc}};
  rp['render_controllers/'+name+'.json']={format_version:'1.8.0',render_controllers:{[controller]:{
    geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default'],part_visibility:model.visible
  }}};
}
export function files(lab=false){
  const n=lab?20:10;
  const manifest=(type,i)=>({format_version:2,header:{name:'Crossgear '+(lab?'Lab ':'')+(type==='data'?'BP':'RP'),
    description:'A three-speed scout cart with a hand shifter.',min_engine_version:[1,26,70],uuid:uuid(i),version},
    modules:[{type,uuid:uuid(i+1),version}]});
  const b=manifest('data',n),r=manifest('resources',n+3);
  b.modules.push({type:'script',language:'javascript',entry:'scripts/'+(lab?'probe':'drive')+'.js',uuid:uuid(n+2),version});
  b.dependencies=[{uuid:r.header.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const badge=icon(true);
  const bp={'manifest.json':b,'pack_icon.png':badge,'scripts/drive.js':script('drive.js'),
    'entities/crossgear.json':vehicle(),
    'items/ratchet.json':{format_version:'1.26.70','minecraft:item':{
      description:{identifier:'aw:ratchet',menu_category:{category:'items'}},
      components:{'minecraft:icon':{textures:{default:'aw_ratchet'}},'minecraft:display_name':{value:'item.aw:ratchet.name'},
        'minecraft:interact_button':true,'minecraft:max_stack_size':1,'aw:ratchet':{}}
    }}
  };
  const rp={'manifest.json':r,'pack_icon.png':badge,'textures/entity/aw_crossgear.png':atlas(),
    'textures/items/aw_ratchet.png':icon(),
    'textures/item_texture.json':{resource_pack_name:'aw_crossgear',texture_name:'atlas.items',
      texture_data:{aw_ratchet:{textures:'textures/items/aw_ratchet'}}},
    'texts/languages.json':['en_US','ko_KR']
  };
  for(const [locale,item,cartName,ride,hint] of [
    ['en_US','Ratchet shifter','Crossgear','Drive','Hold forward until the arrow turns green, then use the shifter. Sneak to exit.'],
    ['ko_KR','래칫 변속기','크로스기어','운전','전진해서 화살표가 초록색이 되면 변속기를 사용하세요. 웅크리면 내립니다.']
  ]){
    rp['texts/'+locale+'.lang']=['item.aw:ratchet.name='+item,'entity.aw:crossgear.name='+cartName,
      'action.interact.ride.crossgear='+ride,'action.hint.exit.aw:crossgear='+hint,
      'action.crossgear.out='+(locale==='ko_KR'?'§7변속기 해제':'§7Shifter disengaged'),''].join('\n');
  }
  render('crossgear',cart(),rp);
  if(lab){
    bp['scripts/probe.js']=script('probe.js');
    bp['entities/tachplate.json']={format_version:'1.26.70','minecraft:entity':{
      description:{identifier:'aw:tachplate',is_spawnable:false,is_summonable:true},
      components:{'minecraft:physics':{has_gravity:false,has_collision:false},'minecraft:collision_box':{width:.2,height:.2},
        'minecraft:body_rotation_always_follows_head':{}}
    }};
    render('tachplate',plate(),rp);
  }
  return {bp,rp};
}
const zip=data=>zipSync(data,{mtime:new Date(2026,0,1)});
export function build(out,lab=false){
  if(!out||existsSync(out))throw Error('Use a new output directory.');
  const {bp,rp}=files(lab);
  function write(file,b){
    const dest=join(out,file);
    mkdirSync(dirname(dest),{recursive:true});
    writeFileSync(dest,b);
  }
  function pack(type,data){
    const folder=type+'_packs';
    const bundle={};
    for(const [file,val] of Object.entries(data)){
      bundle[file]=bytes(val);
      write(folder+'/crossgear/'+file,bundle[file]);
    }
    write('world_'+folder+'.json',bytes([{pack_id:data['manifest.json'].header.uuid,version}]));
    return zip(bundle);
  }
  const kit={'CrossgearBP.mcpack':pack('behavior',bp),'CrossgearRP.mcpack':pack('resource',rp)};
  if(!lab)write('Crossgear.mcaddon',zip(kit));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)build(process.argv[2],process.argv[3]==='lab');
