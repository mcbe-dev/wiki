import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { layout } from './ui.mjs';

const version = [1,0,0];
const id = n => '8c4cef15-f6e1-420c-a474-d31187d64db'+n;
function header(name,i) {
  return {name,description:'Slipway • Classic chest layout',version,uuid:id(i),min_engine_version:[1,26,70]};
}

function language(ko) {
  return [
    'slip.route='+(ko?'목적지':'Destination'),
    'slip.pin='+(ko?'자동':'Auto'),
    'slip.header='+(ko?'선적 명세서':'SLIPWAY'),
    'slip.tip='+(ko?'위쪽 5번째 칸에 목적지를 넣으세요':'Put a destination in slot five'),
    'slip.extra='+(ko?'배송 정보':'Route details'),
    'entity.slip:station.name=Slipway',
  ].join('\n')+'\n';
}

export function files() {
  return {
    resource_packs:{
      'manifest.json':{format_version:2,header:header('Slipway',0),modules:[{type:'resources',uuid:id(1),version}]},
      'texts/languages.json':['ko_KR','en_US'],
      'texts/ko_KR.lang':language(true),'texts/en_US.lang':language(false),
      'ui/chest_screen.json':layout(),
      'entity/station.entity.json':{format_version:'1.10.0','minecraft:client_entity':{description:{
        identifier:'slip:station',materials:{default:'entity_alphatest'},textures:{default:'textures/blocks/planks_oak'},
        geometry:{default:'geometry.slip.station'},render_controllers:['controller.render.default']}}},
      'models/entity/station.geo.json':{format_version:'1.12.0','minecraft:geometry':[{
        description:{identifier:'geometry.slip.station',texture_width:64,texture_height:64,
          visible_bounds_width:3,visible_bounds_height:3,visible_bounds_offset:[0,0.5,0]},
        bones:[{name:'base',pivot:[0,8,0],cubes:[
          {origin:[-7,1,-7],size:[14,12,14],uv:[0,0]},
          {origin:[-7.5,11,-7.5],size:[15,2,15],uv:[0,8]},
          {origin:[-7.5,1,-7.5],size:[15,2,15],uv:[0,0]},
        ]}],
      }]},
    },
    behavior_packs:{
      'manifest.json':{format_version:2,header:header('Slipway Lab',2),
        modules:[{type:'data',uuid:id(3),version},{type:'script',uuid:id(4),language:'javascript',entry:'scripts/lab.js',version}],
        dependencies:[{uuid:id(0),version},{module_name:'@minecraft/server',version:'2.12.0'}]},
      'scripts/lab.js':readFileSync(new URL('lab.js',import.meta.url),'utf8').replaceAll('\r\n','\n'),
      'entities/station.json':{format_version:'1.21.90','minecraft:entity':{
        description:{identifier:'slip:station',is_summonable:true,is_spawnable:false},
        components:{
          'minecraft:inventory':{container_type:'container',inventory_size:27,private:false,can_be_siphoned_from:false},
          'minecraft:collision_box':{width:1,height:1},'minecraft:physics':{has_gravity:false,has_collision:false},
          'minecraft:persistent':{},'minecraft:pushable':{is_pushable:false,is_pushable_by_piston:false},
          'minecraft:damage_sensor':{triggers:{cause:'all',deals_damage:'no'}},
        }}},
    },
  };
}

const zip = tree => zipSync(tree,{mtime:new Date(2026,0,1)});
export function build(out,lab=true) {
  if (existsSync(out)) throw Error('Use a new directory');
  mkdirSync(out,{recursive:true});
  const archive={};
  for(const [kind,tree] of Object.entries(files())) {
    if (!lab && kind === 'behavior_packs') continue;
    const dir=join(out,kind,'slipway'),data={};
    for(const [file,v] of Object.entries(tree)) {
      const bytes=Buffer.from(typeof v === 'string'?v:JSON.stringify(v,null,2));
      mkdirSync(dirname(join(dir,file)),{recursive:true});
      writeFileSync(join(dir,file),bytes);
      data[file]=bytes;
    }
    const {uuid:pack_id,version}=tree['manifest.json'].header;
    writeFileSync(join(out,'world_'+kind+'.json'),JSON.stringify([{pack_id,version}]));
    archive[kind+'.mcpack']=zip(data);
    if (kind==='resource_packs') writeFileSync(join(out,'Slipway.mcpack'),archive[kind+'.mcpack']);
  }
  if (lab) writeFileSync(join(out,'SlipwayLab.mcaddon'),zip(archive));
  else writeFileSync(join(out,'world_behavior_packs.json'),'[]');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) build(process.argv[2],!process.argv.includes('--rp'));
