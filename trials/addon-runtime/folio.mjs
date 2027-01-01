import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version = [1,0,0];
const uuid = n => '3fbe9d65-4937-4628-b881-0f8d130854' + String(n).padStart(2,'0');
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'
);
const icon = png(96,96,(x,y) => {
  x = Math.floor(x/4);
  y = Math.floor(y/4);
  if (x === 11 && y >= 6 && y <= 19) return [244,173,84];
  if (x >= 4 && x < 11 && y >= 5 && y <= 17) return y%3 === 0 && x%5 !== 0 ? [72,138,143] : [159,231,226];
  if (x > 11 && x <= 19 && y >= 7 && y <= 17) return y%3 === 0 && x%5 !== 0 ? [186,120,71] : [251,222,165];
  return [25,44,61];
});
export function pocket(cache) {
  return {
    namespace:'crafting_pocket',
    inventory_screen_pocket:{
      $screen_content:'crafting.recipe_inventory_screen_content',
      $top_half_variant:'crafting.survival_panel_top_half',
      ...(cache === undefined ? {} : {cache_screen:cache}),
    },
  };
}

function resources(index, cache) {
  return {
    'manifest.json':{
      format_version:2, capabilities:['pbr'],
      header:{name:'Folio '+index, description:'Pocket inventory layout trial',version,uuid:uuid(index+3),min_engine_version:[1,26,70]},
      modules:[{type:'resources',uuid:uuid(index+4),version}],
    },
    'pack_icon.png':icon,
    'ui/inventory_screen_pocket.json':pocket(cache),
  };
}

function behavior(index) {
  return {
    'manifest.json':{
      format_version:2,
      header:{name:'Folio lab '+index,description:'Fresh empty test world only',version,uuid:uuid(index),min_engine_version:[1,26,70]},
      modules:[{type:'data',uuid:uuid(index+1),version},
        {type:'script',language:'javascript',uuid:uuid(index+2),version,entry:'scripts/main.js'}],
      dependencies:[{module_name:'@minecraft/server',version:'2.12.0'}],
    },
    'pack_icon.png':icon,
    'scripts/main.js':readFileSync(new URL('./folio.js',import.meta.url),'utf8').replaceAll('\r\n','\n'),
  };
}

export function build(out) {
  mkdirSync(out);
  for(const [folder,index,cache] of [['trace',0],['folio',10],['atlas',20,true],['linen',30,false]]) {
    const packs = { behavior_packs:behavior(index) };
    if(index) packs.resource_packs = resources(index,cache);
    for(const [type,files] of Object.entries(packs)) {
      const bytes = {};
      for(const [path,value] of Object.entries(files)) {
        const dest = join(out,folder,type,folder,path);
        mkdirSync(dirname(dest),{recursive:true});
        bytes[path] = encode(value);
        writeFileSync(dest,bytes[path],{flag:'wx'});
      }
      const list = [{pack_id:files['manifest.json'].header.uuid,version}];
      writeFileSync(join(out,folder,'world_'+type+'.json'),encode(list),{flag:'wx'});
      if(folder === 'folio' && type === 'resource_packs') {
        writeFileSync(join(out,'Folio.mcpack'),zipSync(bytes),{flag:'wx'});
      }
    }
  }
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if(process.argv.length !== 3) throw Error('Usage: node folio.mjs <new-folder>');
  build(process.argv[2]);
}
