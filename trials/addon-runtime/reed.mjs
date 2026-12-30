import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version=[1,0,0];
const uuid=n=>'54c06297-708a-44f3-a215-c54c1b2fe'+String(n+100);
const bytes=value=>Buffer.isBuffer(value)?value:Buffer.from(
  typeof value==='string'?value:JSON.stringify(value,null,2)+'\n'
);
const icon=png(96,96,(x,y)=>{
  x=Math.floor(x/4);
  y=Math.floor(y/4);
  if (x>=4&&x<20&&y>=3&&y<19) {
    if (x===4||x===19||y===3||y===18) return [93,209,182];
    if (x===14&&y>=6&&y<=15||x===8&&y>=6&&y<=12||x>=8&&x<=16&&y===12) return [255,220,132];
    return [31,63,88];
  }
  return [13,28,40];
});
const mapping=n=>({
  from_button_id:'button.slot4',to_button_id:'button.slot_'+n,mapping_type:'global',
});
const hover={to_button_id:'button.container_slot_hovered',mapping_type:'pressed'};
const remove=where=>({array_name:'button_mappings',operation:'remove',where});
const add=(value,first=false)=>({
  array_name:'button_mappings',operation:first?'insert_front':'insert_back',value,
});
const keyLost=remove({from_button_id:'button.slot4'});
const hoverLost=remove({to_button_id:hover.to_button_id});

function sheet(screen=[],slot=[],cover) {
  const result={namespace:'crafting'};
  if (screen.length) result.inventory_screen_base={modifications:screen};
  if (slot.length) result.inventory_container_slot_button={modifications:slot};
  if (cover) result.player_inventory={modifications:[{
    array_name:'controls',operation:'insert_back',value:{reed_cover:cover},
  }]};
  return {'ui/inventory_screen.json':result};
}
export function skin(mode) {
  const cover={type:'panel',size:['100%','100%'],layer:100};
  const veil={...cover,controls:[{reed_tint:{
    type:'image',size:['100%','100%'],texture:'textures/ui/White',color:[1,0.75,0.23],alpha:0.12,
  }}]};
  switch (mode) {
    case 'plain': return {};
    case 'blind': return sheet([keyLost]);
    case 'quiet': return sheet([],[hoverLost]);
    case 'front': return sheet([add(mapping(5),true)]);
    case 'later': return sheet([add(mapping(5))]);
    case 'paper': return sheet([],[],cover);
    case 'shine': return sheet([],[],veil);
    case 'glass': return sheet([],[],{...veil,type:'button',focus_enabled:false,button_mappings:[{
      from_button_id:'button.menu_select',to_button_id:'button.aw_reed_cover',mapping_type:'pressed',
    }]});
    case 'layer': return sheet([],[],{...veil,button_mappings:[mapping(5)]});
    case 'speak': return sheet([],[],{...veil,type:'input_panel',button_mappings:[mapping(5)]});
    case 'empty': return sheet([],[],{...veil,type:'input_panel'});
    case 'small': return sheet([],[],{...veil,type:'input_panel',button_mappings:[mapping(5)],
      size:[4,4],anchor_from:'top_left',anchor_to:'top_left'});
    case 'under': return sheet([],[],{...veil,type:'input_panel',button_mappings:[mapping(5)],layer:0});
    case 'fixed': return sheet([keyLost,add(mapping(4))],[hoverLost,add(hover)]);
    default: throw Error('Unknown mode');
  }
}

export const modes=['plain','blind','quiet','front','later','paper','glass','layer','fixed','shine','speak','empty','small','under'];
function manifest(mode,base,type) {
  return {
    format_version:2,
    header:{
      name:mode==='fixed'?'Reed':'Reed Lab '+mode,
      description:'Inventory number key test. Use a fresh test world.',version,uuid:uuid(base),
      min_engine_version:[1,26,70],
    },
    modules:[{type,version,uuid:uuid(base+1)}],
  };
}
export function packs(mode) {
  const base=modes.indexOf(mode)*8;
  if (base<0) throw Error('Unknown mode');
  const rp={'manifest.json':manifest(mode,base,'resources'),'pack_icon.png':icon,...skin(mode)};
  const bp=manifest('lab '+mode,base+2,'data');
  bp.modules.push({type:'script',language:'javascript',entry:'scripts/main.js',version,uuid:uuid(base+4)});
  bp.dependencies=[{module_name:'@minecraft/server',version:'2.12.0'},{uuid:uuid(base),version}];
  const script=readFileSync(new URL('./reed.js',import.meta.url),'utf8')
    .replaceAll('\r\n','\n').replace('LAB_MODE',mode);
  return {behavior_packs:{'manifest.json':bp,'pack_icon.png':icon,'scripts/main.js':script},resource_packs:rp};
}

export function build(out) {
  mkdirSync(out);
  for (const mode of [...modes,'stand']) {
    const demo=mode==='stand';
    const pair=demo?{resource_packs:packs('fixed').resource_packs}:packs(mode);
    for (const [type,files] of Object.entries(pair)) {
      const raw={};
      for (const [path,value] of Object.entries(files)) {
        const dest=join(out,mode,type,mode,path);
        mkdirSync(dirname(dest),{recursive:true});
        raw[path]=bytes(value);
        writeFileSync(dest,raw[path],{flag:'wx'});
      }
      const list=[{pack_id:files['manifest.json'].header.uuid,version}];
      writeFileSync(join(out,mode,'world_'+type+'.json'),bytes(list),{flag:'wx'});
      if (demo) writeFileSync(join(out,'Reed.mcpack'),zipSync(raw),{flag:'wx'});
    }
  }
  for (const [mode,order] of Object.entries({ahead:['fixed','blind'],below:['blind','fixed']})) {
    const list=[];
    for (const source of order) {
      const files=packs(source).resource_packs;
      for (const [path,value] of Object.entries(files)) {
        const dest=join(out,mode,'resource_packs',source,path);
        mkdirSync(dirname(dest),{recursive:true});
        writeFileSync(dest,bytes(value),{flag:'wx'});
      }
      list.push({pack_id:files['manifest.json'].header.uuid,version});
    }
    writeFileSync(join(out,mode,'world_resource_packs.json'),bytes(list),{flag:'wx'});
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length!==3) throw Error('Usage: node reed.mjs <new-folder>');
  build(process.argv[2]);
}
