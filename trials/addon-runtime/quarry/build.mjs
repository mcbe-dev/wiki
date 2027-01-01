import { mkdirSync,readFileSync,writeFileSync } from 'node:fs';
import { join,dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';
import { ores } from './codec.js';
import { layout } from './ui.mjs';

const palette = ['66758d','e9c6b2','e67944','ffca47','ea3d40','4768d7','43e5ee','45d080','b47a6a'];
function crystal(i) {
  const c = palette[i].match(/../g).map(h => parseInt(h,16));
  const facet = [
    '      44     ', '    44432    ', '  444433222  ', ' 44244432221 ',
    ' 43254432221 ', ' 43224322221 ', ' 43224322221 ', ' 43124322221 ',
    ' 43124322221 ', ' 43123222211 ', '  311322111  ', '    11111    ',
  ];
  return png(16,16,(x,y) => {
    const k=Number(facet[y-2]?.[x-1]);
    if (!k) return [0,0,0,0];
    const m=[0,0.40,0.70,1,1,1][k],w=[0,0,0,0,0.42,0.92][k];
    return c.map(a=>Math.round(a*m*(1-w)+255*w));
  });
}

const version = [1,0,0];
const uuid = i => 'cf6d9914-14f1-4362-819f-9f527b38a51'+i;
const header = (kind,i) => ({name:'Quarry Journal '+kind,description:'Ore totals • /quarry:open • /quarry:sample',
  uuid:uuid(i),version,min_engine_version:[1,26,70]});
const ident = 'quarry:reader';
const cube=(origin,size,uv)=>({origin,size,uv:Object.fromEntries(
  ['up','down','east','west','north','south'].map(s=>[s,{uv,uv_size:[1,1]}]))});
function book() {
  return {format_version:'1.12.0','minecraft:geometry':[{
    description:{identifier:'geometry.quarry.reader',texture_width:16,texture_height:16,
      visible_bounds_width:3,visible_bounds_height:3,visible_bounds_offset:[0,0.5,0]},
    bones:[{name:'root',pivot:[0,8,0],cubes:[
      cube([-7,1,-1],[14,13,3],[2,0]),cube([-7.5,1,-2],[15,13,1],[0,0]),
      cube([-7.5,1,2],[15,13,1],[0,0]),cube([-8,1,-2.5],[2,13,6],[1,0]),
      ...[-1,1].flatMap(side=>{
        const z = side < 0 ? -2.5 : 3;
        const gem = (x,y,w,h,p,d=0) => cube([x,y,z+d*side],[w,h,0.5],[p,0]);
        return [
          ...[1,11].flatMap(y=>[gem(5,y,2.5,2,2),gem(-6,y,1,2,2)]),
          gem(-5,2,10,0.4,1),gem(-5,12,10,0.4,1),
          gem(-3,6,7,3,1),gem(-2,5,5,5,1),gem(-1,4,3,7,1),
          gem(-2,7,5,1,3,0.15),gem(-1,6,3,3,3,0.15),gem(0,5,1,5,3,0.15),
          gem(-1,7,1,2,4,0.25),gem(0,8,1,1,4,0.25),
        ];
      }),
      ...[1.5,12].map(y=>cube([-8.1,y,-2.6],[2.2,1,6.2],[2,0])),
    ]}],
  }]};
}
const script = name => readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n');
function language(ko) {
  const labels=ko?['석탄','철','구리','금','레드스톤','청금석','다이아몬드','에메랄드','고대 잔해']:
    ['Coal','Iron','Copper','Gold','Redstone','Lapis','Diamond','Emerald','Debris'];
  const words=ko?['채굴 일지','개인 기록','예시 A','예시 B','광석 블록 기준   /   닫기 ESC','정면에 빈 공간을 두세요.','떠 있는 책을 사용하세요.']:
    ['QUARRY  /  JOURNAL','MY RECORD','SAMPLE A','SAMPLE B','ORE BLOCKS    /    ESC TO CLOSE','Face an open space.','Use the floating book.'];
  return ['entity.quarry:reader.name=Quarry', ...['header','live','a','b','footer','space','read',...ores]
    .map((v,i)=>'quarry.'+v+'='+[...words,...labels][i])].join('\n')+'\n';
}
export function files(){
  const bp={
    'manifest.json':{format_version:2,header:header('BP',0),modules:[
      {type:'data',uuid:uuid(1),version},{type:'script',language:'javascript',entry:'scripts/main.js',uuid:uuid(2),version}],
      dependencies:[{module_name:'@minecraft/server',version:'2.12.0'},{uuid:uuid(3),version}]},
    'entities/reader.json':{format_version:'1.21.90','minecraft:entity':{
      description:{identifier:ident,is_spawnable:false,is_summonable:true},
      components:{
        'minecraft:inventory':{container_type:'container',inventory_size:1,private:false,can_be_siphoned_from:false},
        'minecraft:collision_box':{width:1.1,height:1},'minecraft:physics':{has_gravity:false,has_collision:false},
        'minecraft:pushable':{is_pushable:false,is_pushable_by_piston:false},
        'minecraft:damage_sensor':{triggers:{cause:'all',deals_damage:'no'}},'minecraft:health':{value:1,max:1},
      }}},
    'scripts/main.js':script('main.js'),'scripts/codec.js':script('codec.js'),
  };
  const rp={
    'manifest.json':{format_version:2,header:header('RP',3),modules:[{type:'resources',uuid:uuid(4),version}]},
    'entity/reader.entity.json':{format_version:'1.10.0','minecraft:client_entity':{description:{
      identifier:ident,materials:{default:'entity_alphatest'},textures:{default:'textures/quarry/book'},
      geometry:{default:'geometry.quarry.reader'},render_controllers:['controller.render.default']}}},
    'models/entity/reader.geo.json':book(),
    'textures/quarry/book.png':png(16,16,x=>[[23,56,68],[155,88,34],[250,198,96],[55,219,181],[206,255,233]][x%5]),
    'ui/chest_screen.json':layout(),
    'texts/languages.json':['en_US','ko_KR'],'texts/en_US.lang':language(false),'texts/ko_KR.lang':language(true),
  };
  for (const [i,name] of ores.entries()) rp['textures/quarry/'+name+'.png']=crystal(i);
  return {behavior_packs:bp,resource_packs:rp};
}
export function build(out){
  mkdirSync(out);
  const addon={};
  for (const [kind,tree] of Object.entries(files())){
    const dir=join(out,kind,'quarry'),zip={};
    for (const [file,v] of Object.entries(tree)){
      const bytes=Buffer.isBuffer(v)?v:Buffer.from(typeof v==='string'?v:JSON.stringify(v,null,2));
      mkdirSync(dirname(join(dir,file)),{recursive:true});
      writeFileSync(join(dir,file),bytes);
      zip[file]=bytes;
    }
    const {uuid:pack_id,version}=tree['manifest.json'].header;
    writeFileSync(join(out,'world_'+kind+'.json'),JSON.stringify([{pack_id,version}]));
    addon[kind+'.mcpack']=zipSync(zip,{mtime:new Date(2026,0,1)});
  }
  writeFileSync(join(out,'Quarry.mcaddon'),zipSync(addon,{mtime:new Date(2026,0,1)}));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)build(process.argv[2]);
