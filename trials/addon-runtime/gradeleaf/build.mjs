import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { bundle, png } from '../shaftline/bundle.mjs';
import { ui } from './ui.mjs';

const grades=[
  [0x101e25,0x173331,0x20665b,0x5ee59b,0xe5ffc4],
  [0x0d142d,0x16254a,0x305ea6,0x59c6ff,0xfff4db],
  [0x28141e,0x431d33,0x9d3840,0xff9947,0xffef90]
];

function stone(i,x,y) {
  const d=Math.abs(x-7.5)+Math.abs(y-7.5);
  const palette=grades[i];
  return d>7?undefined:palette[d===7?1:x<6&&y<8?4:x>=9&&y>=9?2:3];
}

function background(i) {
  const palette=grades[i];
  return png(32,16,(x,y)=>{
    const d=Math.min(x,y,31-x,15-y);
    if (d===0) return palette[0];
    if (d===1) return palette[3];
    if (x===24) return palette[0];
    return palette[x<24?2:1];
  });
}

// Independent RP. No behavior dependency, item definitions or translation keys.
function colorsOnly(out,rp) {
  const uuid=randomUUID(), version=[1,0,0];
  rp['manifest.json']={
    format_version:2,
    header:{name:'Gradeleaf Colors',description:'Tooltip cards keyed by heading color',
      min_engine_version:[1,26,70],uuid,version},
    modules:[{type:'resources',uuid:randomUUID(),version}]
  };
  mkdirSync(out);
  const entries={};
  for(const [key,value] of Object.entries(rp)){
    const path=join(out,'resource_packs','gradeleaf',key);
    mkdirSync(dirname(path),{recursive:true});
    const bytes=Buffer.isBuffer(value)?value:Buffer.from(JSON.stringify(value,null,2)+'\n');
    entries[key]=bytes;
    writeFileSync(path,bytes);
  }
  writeFileSync(join(out,'world_resource_packs.json'),JSON.stringify([{pack_id:uuid,version}]));
  writeFileSync(join(out,'world_behavior_packs.json'),'[]');
  writeFileSync(join(out,'GradeleafColors.mcpack'),zipSync(entries));
}

export function generate(out,mode='marked') {
  if (!out || !['marked','colors','lab'].includes(mode)) throw Error('Expected a fresh output path and a valid mode');
  const bp={},rp={},texture_data={};
  rp['ui/ui_common.json']=ui(mode==='colors'?'colors':'marked');
  for (let i=0;i<3;i++) {
    rp['textures/items/gradeleaf_'+i+'.png']=png(16,16,(x,y)=>stone(i,x,y));
    rp['textures/ui/gradeleaf_'+i+'.png']=background(i);
    rp['textures/ui/gradeleaf_'+i+'.json']={nineslice_size:[25,3,3,3],base_size:[32,16]};
  }
  if (mode==='colors') return colorsOnly(out,rp);
  const lab=mode==='lab';
  for(const f of ['main.js','tokens.js',...(lab?['lab.js']:[])])
    bp['scripts/'+f]=readFileSync(new URL(f,import.meta.url));
  for(const [i,rarity] of ['uncommon','rare','epic'].entries()) {
    const icon='gradeleaf_'+i;
    bp['items/'+icon+'.json']={format_version:'1.26.70','minecraft:item':{
      description:{identifier:'leaf:stone_'+i,menu_category:{category:'items'}},
      components:{'minecraft:display_name':{value:'leaf.stone'},'minecraft:icon':icon,
        'minecraft:rarity':rarity,'minecraft:max_stack_size':1}
    }};
    texture_data[icon]={textures:'textures/items/'+icon};
  }
  rp['textures/item_texture.json']={resource_pack_name:'gradeleaf',texture_name:'atlas.items',texture_data};
  rp['texts/languages.json']=['en_US','ko_KR'];
  rp['texts/en_US.lang']=Buffer.from('leaf.stone=Moonstone\n');
  rp['texts/ko_KR.lang']=Buffer.from('leaf.stone=월장석\n');
  bundle({name:'Gradeleaf',description:'Individual rarity cards for marked inventory items',bp,rp,out,lab});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [out,flag,...extra]=process.argv.slice(2);
  if(!out || (flag && !['--lab','--colors'].includes(flag)) || extra.length)
    throw Error('Use a fresh folder and optional --lab or --colors');
  generate(out,flag?.slice(2));
}
