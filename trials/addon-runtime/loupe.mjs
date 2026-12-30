import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const path = 'gui_hotbar_grid_item/hotbar_parent/item_icon';
const pocketPath = 'gui_hotbar_grid_item_pocket/hotbar_parent/item_icon';

export function skin(box, bar, pocketBox, pocketBar) {
  return {
    'ui/chest_screen.json':{namespace:'chest',chest_grid_item:{$item_renderer_size:box}},
    'ui/hud_screen.json':{namespace:'hud',[path]:{size:bar},[pocketPath]:{size:pocketBar}},
    'ui/pocket_containers.json':{namespace:'pocket_containers',inventory_grid:{$item_renderer_size:pocketBox}},
  };
}
export function board() {
  const from = {anchor_from:'top_left',anchor_to:'top_left'};
  const controls = [
    { plate:{type:'image',texture:'textures/ui/White',color:[0.08,0.14,0.19],size:['100%','100%'],layer:1} },
  ];
  const sizes = [[8,8],[16,16],[24,24],[32,16],[16,32],[32,32]];
  for (const [i,[w,h]] of sizes.entries()) {
    const x = 2 + 42*i;
    controls.push({['size_'+i]:{ type:'label',size:[42,10],offset:[x,5],...from,localize:false,shadow:false,
      text:w+'x'+h,text_alignment:'center',layer:4,color:[0.95,0.93,0.81] }});
    controls.push({['frame_'+i]:{type:'image',texture:'textures/ui/White',color:[0.16,0.27,0.34],
      size:[w+2,h+2],offset:[x+20-w/2,34-h/2],...from,layer:2}});
    controls.push({['sample_'+i]:{type:'custom',renderer:'inventory_item_renderer',
      size:[w,h],offset:[x+21-w/2,35-h/2],...from,layer:4,
      property_bag:{'#item_name':'aw:loupe_pink','#item_id_aux':0}}});
  }
  return {type:'panel',anchor_from:'top_middle',anchor_to:'top_middle',
    size:[256,56],offset:[0,7],layer:50,controls};
}
export function trial(folder) {
  if (folder === 'trace') return {};
  if (folder === 'atlas') return {
    'ui/chest_screen.json':{namespace:'chest',chest_grid_item:{$item_renderer_panel_size:[32,32]}},
    'ui/hud_screen.json':{namespace:'hud',hotbar_hud_item_icon:{size:[32,32]},
      root_panel:{modifications:[{array_name:'controls',operation:'insert_back',value:[{loupe_board:board()}]}]}},
  };
  if (folder === 'folio') return skin([32,32],[32,32],[36,36],[36,36]);
  if (folder === 'linen') return skin([32,16],[16,32],[36,18],[18,36]);
  return skin([20,20],[22,22],[30,30],[30,30]);
}

const version = [1,0,0];
const uuid = n => '1a7772e0-2509-4f19-bad8-8cc7c3ff69' + String(n).padStart(2,'0');
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'
);

function packs(folder,index) {
  const icon = png(96,96,(x,y) => {
    x = Math.floor(x/4);
    y = Math.floor(y/4);
    const d = (x-10)**2+(y-10)**2;
    if (d<=29) return d>12 ? [246,192,92] : [216,58,141];
    if (d<42 || (x > 13 && x < 21 && Math.abs(x-y)<2)) return [87,206,202];
    return [21,44,65];
  });
  const header = i => ({
    name:'Loupe '+folder, description:'Item icon size probe',version,uuid:uuid(index+i),min_engine_version:[1,26,70],
  });
  const bp = {
    'manifest.json':{
      format_version:2,header:header(0),
      modules:[{type:'data',uuid:uuid(index+1),version},
        {type:'script',language:'javascript',entry:'scripts/main.js',version,uuid:uuid(index+2)}],
      dependencies:[{module_name:'@minecraft/server',version:'2.12.0'},{uuid:uuid(index+3),version}],
    },
    'scripts/main.js':readFileSync(new URL('./loupe.js',import.meta.url),'utf8').replaceAll('\r\n','\n'),
    'pack_icon.png':icon,
  };
  const rp = {
    'manifest.json':{
      format_version:2,header:header(3),capabilities:['pbr'],
      modules:[{type:'resources',version,uuid:uuid(index+4)}],
    },
    'pack_icon.png':icon,...trial(folder),
  };
  const texture_data = {};
  for(const [name,rgb] of [['pink',[229,21,171]],['blue',[18,225,235]]]) {
    const key = 'aw_loupe_'+name;
    bp['items/'+name+'.json'] = {
      format_version:'1.26.0',
      'minecraft:item':{
        description:{identifier:'aw:loupe_'+name},
        components:{
          'minecraft:icon':key,
          'minecraft:display_name':{value:'Loupe '+name},
          'minecraft:max_stack_size':1,
        },
      },
    };
    texture_data[key] = {textures:'textures/aw_loupe/'+name};
    rp['textures/aw_loupe/'+name+'.png'] = png(16,16,(x,y) => {
      const k = Math.abs(2*x-15)+Math.abs(2*y-15);
      return k < 6 ? [255,231,128] : k === 10 ? [44,35,80] : rgb;
    });
  }
  rp['textures/item_texture.json'] = {resource_pack_name:'aw_loupe',texture_name:'atlas.items',texture_data};
  return {behavior_packs:bp,resource_packs:rp};
}

export function build(out) {
  mkdirSync(out);
  for(const [i,folder] of ['trace','atlas','folio','linen','quays'].entries()) {
    for(const [type,files] of Object.entries(packs(folder,10*i))) {
      const bytes = {};
      for(const [path,value] of Object.entries(files)) {
        const dest = join(out,folder,type,folder,path);
        mkdirSync(dirname(dest),{recursive:true});
        bytes[path] = encode(value);
        writeFileSync(dest,bytes[path],{flag:'wx'});
      }
      const list = [{pack_id:files['manifest.json'].header.uuid,version}];
      writeFileSync(join(out,folder,'world_'+type+'.json'),encode(list),{flag:'wx'});
      if(folder === 'quays' && type === 'resource_packs') {
        const demo = Object.fromEntries(Object.entries(bytes).filter(([k]) => !k.startsWith('textures/')));
        demo['manifest.json'] = encode({
          format_version:2,
          header:{name:'Loupe',description:'Larger icons in chests and the hotbar. Use in a test world.',
            version,uuid:uuid(51),min_engine_version:[1,26,70]},
          modules:[{type:'resources',version,uuid:uuid(52)}],
        });
        writeFileSync(join(out,'Loupe.mcpack'),zipSync(demo),{flag:'wx'});
      }
    }
  }
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if(process.argv.length !== 3) throw Error('Usage: node loupe.mjs <new-folder>');
  build(process.argv[2]);
}
