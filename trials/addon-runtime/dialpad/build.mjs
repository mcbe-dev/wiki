import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';

const target = ['use','build_or_interact','dial_open','slot_8'];
function buttons(files) {
  const ui = {namespace:'dial'};
  const labels = ['Use','Build','Custom','Slot 8'];
  const controls = target.map((name,i) => {
    const key = 'pulse' + i;
    ui[key] = { anim_type:'alpha', from:1, to:1, duration:3, play_event:'button.' + name };
    return { ['key'+i]: {
      type:'button', size:[60,20], offset:[(i-1.5)*63,0], default_control:'idle', prevent_touch_input:true,
      button_mappings:[{ from_button_id:'button.menu_select', to_button_id:'button.'+name, mapping_type:'pressed' }],
      controls:[
        {idle:{type:'image',texture:'textures/ui/White',color:[0.04,0.09,0.17],size:['100%','100%']}},
        {bar:{type:'image',texture:'textures/ui/White',color:[0.05,0.85,0.67],size:['100%',3],offset:[0,8],layer:2,alpha:0,anims:['@dial.'+key]}},
        {title:{type:'label',text:(i+1)+' '+labels[i],localize:false,layer:3}}
      ]
    }};
  });
  ui.pad = {type:'panel',anchor_from:'top_middle',anchor_to:'top_middle',offset:[0,30],size:[252,20],layer:40,controls};
  files['RP/ui/_ui_defs.json'] = {ui_defs:['ui/dialpad.json']};
  files['RP/ui/dialpad.json'] = ui;
  files['RP/ui/hud_screen.json'] = {
    namespace:'hud',
    hud_screen:{always_accepts_input:true,button_mappings:target.map((id,i) => ({
      from_button_id:'button.slot'+(i+1),to_button_id:'button.'+id,mapping_type:'global'
    }))},
    root_panel:{modifications:[{array_name:'controls',operation:'insert_back',value:[{'dial_panel@dial.pad':{}}]}]}
  };
}
const icon = png(32,32,(x,y) => {
  const u=x-15.5,v=y-15.5,r=Math.hypot(u,v);
  if (r>15) return [0,0,0,0];
  if (r>13) return [254,189,73];
  if (Math.abs(u+v*0.42)<(11-Math.abs(v))*0.37) return v<0?[246,86,68]:[215,246,242];
  if (r>10 && Math.min(Math.abs(u),Math.abs(v))<1) return [245,220,165];
  return [25,58,68];
});

export function build(mode,dir) {
  const ix = ['keys','trace','guide'].indexOf(mode);
  if (ix < 0 || !dir) throw Error('Use keys|trace|guide and a new directory');
  const version = [1,0,0];
  const uid = n => '19cfdd55-412c-4001-92ee-5e21e9b3e1' + ix + n;
  const head = (n,title) => ({ name:'Field dial ' + mode + ' ' + title, description:'Open, inspect and pan a local map',
    uuid:uid(n),version,min_engine_version:[1,26,70] });
  const src = file => readFileSync(new URL(file,import.meta.url),'utf8');
  const files = {
    'BP/manifest.json':{format_version:2,header:head(0,'BP'),modules:[
      {type:'data',uuid:uid(1),version},
      {type:'script',language:'javascript',entry:'scripts/main.js',uuid:uid(2),version}
    ],dependencies:[{uuid:uid(3),version},{module_name:'@minecraft/server',version:'2.12.0'},{module_name:'@minecraft/server-ui',version:'2.0.0'}]},
    'RP/manifest.json':{format_version:2,header:head(3,'RP'),modules:[{type:'resources',uuid:uid(4),version}]},
    'BP/items/reader.json':{format_version:'1.26.70','minecraft:item':{
      description:{identifier:'dial:reader',menu_category:{category:'equipment'}},
      components:{'minecraft:max_stack_size':1,'minecraft:icon':'dial_compass',
        'minecraft:display_name':{value:'dial.reader'},'minecraft:interact_button':true,'dial:open':{}}
    }},
    'RP/textures/item_texture.json':{resource_pack_name:'dialpad',texture_name:'atlas.items',
      texture_data:{dial_compass:{textures:'textures/items/dial_compass'}}},
    'RP/textures/items/dial_compass.png':icon,
    'RP/texts/languages.json':['en_US','ko_KR'],
    'RP/texts/en_US.lang':'dial.reader=Field dial\n',
    'RP/texts/ko_KR.lang':'dial.reader=야전 나침반\n',
    'BP/scripts/logic.js':src('logic.mjs'),
    'BP/scripts/main.js':src('main.js').replace('./logic.mjs','./logic.js'),
    'BP/scripts/trace.js':src(mode === 'guide' ? 'trace.js' : 'lab.js')
  };
  if (mode === 'keys') buttons(files);
  mkdirSync(dir);
  function write(name,value) {
    const path = join(dir,name);
    mkdirSync(dirname(path),{recursive:true});
    const bytes = value instanceof Uint8Array ? value : Buffer.from(typeof value === 'string' ? value : JSON.stringify(value,null,2)+'\n');
    writeFileSync(path,bytes,{flag:'wx'});
    return bytes;
  }
  const packed = {};
  for (const [name,value] of Object.entries(files)) {
    packed[name] = write(name.replace(/^BP\//,'behavior_packs/dialpad/').replace(/^RP\//,'resource_packs/dialpad/'),value);
  }
  write('world_behavior_packs.json',[{pack_id:uid(0),version}]);
  write('world_resource_packs.json',[{pack_id:uid(3),version}]);
  if (mode === 'guide') write('FieldDial.mcaddon',zipSync(packed,{mtime:new Date(2026,11,31)}));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) build(process.argv[2],process.argv[3]);
