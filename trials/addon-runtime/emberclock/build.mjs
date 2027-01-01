import {randomUUID} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {zipSync} from 'fflate';
import {strip} from './flame.mjs';

export const frames={
  anim_type:'flip_book',
  initial_uv:[0,0],
  orientation:'vertical',
  frame_count:8,
  frame_step:16,
  fps:8,
  looping:true
};
export const icon={
  type:'image',
  texture:'textures/ui/emberclock',
  size:[16,16],
  uv_size:[16,16],
  uv:'@hud.emberclock_frames',
  bilinear:false
};

function diagnostics(ui) {
  const variants=[
    ['strip',{uv:undefined,uv_size:undefined}],
    ['default',{}, {orientation:undefined}],
    ['step1',{}, {frame_step:1}],
    ['step16',{}, {}],
    ['step37',{}, {frame_step:37}],
    ['count4',{}, {frame_count:4}],
    ['noSize',{uv_size:undefined}, {}],
    ['across',{texture:'textures/ui/emberclock_row'}, {orientation:'horizontal'}]
  ];
  return variants.map(([label,attributes,options],i)=>{
    const name='emberclock_'+label;
    const cell={...icon,size:[32,32],offset:[(i-3.5)*42,-54],...attributes};
    if(options){
      ui[name+'_frames']={...frames,...options};
      cell.uv='@hud.'+name+'_frames';
    }
    cell.controls=[{legend:{
      type:'label',text:label,localize:false,shadow:true,offset:[0,-24]
    }}];
    return {[name]:cell};
  });
}

export function hud(mode='release') {
  const lab=mode==='lab'||mode==='overlap';
  const edge=mode==='edge',withGap=!edge && mode!=='overlap';
  const ui={namespace:'hud',emberclock_frames:frames};
  // Width 0 keeps this child out of Classic's sum-of-child-widths calculation.
  const mount={
    type:'panel', size:[0,0], layer:10,
    anchor_from:edge?'top_left':'top_middle',
    anchor_to:'center',offset:edge?[-12,-9]:[0,-20],
    controls:[{emberclock_icon:icon},...(lab?diagnostics(ui):[])]
  };
  for(const suffix of ['','_pocket']) {
    // The parent also sums the width of the level label. Use the bar's own
    // left edge to keep this icon still when the number of digits changes.
    const target='exp_progress_bar_and_hotbar'+suffix+'/resizing_xp_bar_with_hotbar';
    ui[edge?target+'/empty_progress_bar':target]={
      modifications:[{array_name:'controls',operation:'insert_back',value:[{emberclock_mount:mount}]}]
    };
  }
  // Keep the popup above the flame while the XP bar is active.
  if(withGap)ui['item_name_text_root/item_text_aligner']={
    modifications:[{array_name:'controls',operation:'insert_back',value:[{emberclock_gap:{
      type:'panel',size:[0,20],
      bindings:[{binding_name:'#hotbar_with_xp_bar',binding_name_override:'#visible'}]
    }}]}]
  };
  // A two-line item popup now occupies the old action bar position.
  if(withGap)ui.hud_actionbar_text={offset:[0,'50% - 100px']};
  return ui;
}

export function generate(out,mode='release') {
  if(!['release','edge','lab','overlap'].includes(mode))throw Error('Unknown Emberclock mode');
  const lab=mode==='lab'||mode==='overlap';
  const name=mode==='edge'?'Emberclock Edge':lab?'Emberclock Lab':'Emberclock';
  const uuid=randomUUID(),version=[1,0,0];
  const rp={
    'manifest.json':{
      format_version:2,
      header:{name,
        description:'A small animated flame above the XP bar',
        min_engine_version:[1,26,70],uuid,version},
      modules:[{type:'resources',uuid:randomUUID(),version}]
    },
    'ui/hud_screen.json':hud(mode),
    'textures/ui/emberclock.png':strip()
  };
  if(lab)rp['textures/ui/emberclock_row.png']=strip(true);
  mkdirSync(out);
  const entries={};
  for(const [key,value] of Object.entries(rp)){
    const file=join(out,'resource_packs','emberclock',key);
    mkdirSync(dirname(file),{recursive:true});
    const bytes=Buffer.isBuffer(value)?value:Buffer.from(JSON.stringify(value,null,2)+'\n');
    writeFileSync(file,bytes);
    entries[key]=bytes;
  }
  writeFileSync(join(out,'world_resource_packs.json'),JSON.stringify([{pack_id:uuid,version}]));
  writeFileSync(join(out,'world_behavior_packs.json'),'[]');
  if(!lab)writeFileSync(join(out,name.replace(' ','')+'.mcpack'),zipSync(entries));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [out,flag,...extra]=process.argv.slice(2);
  if(!out || (flag && !['--edge','--lab','--overlap'].includes(flag)) || extra.length)throw Error('Use a fresh folder and optional --edge, --lab or --overlap');
  generate(out,flag?.slice(2));
}
