import {randomUUID} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {zipSync} from 'fflate';
import {png} from '../../r161-190/art.mjs';

const view=(source_property_name,target_property_name,from=false)=>({
  binding_type:'view',source_property_name,target_property_name,
  ...(from?{source_control_name:'twin_data'}:{})
});
const prefix="('%.3s' * $twin_message = 'TW:')";
const corner={anchor_from:'top_left',anchor_to:'top_left'};
const image=(texture,size,offset,layer)=>({
  type:'image',texture:'textures/ui/twin_'+texture,size,offset,layer,
  ...corner,keep_ratio:false,bilinear:false
});

// Digits at the start of subtraction results are parsed by JSON UI (EXP-30).
// Preserve the original string for both slices. Consuming A does not leave
// a usable string from which a second value could be read.
export const decode=[
  view("(#tw_wire - 'TW:')",'#tw_a'),
  view("('TW:' + #tw_a + '|')",'#tw_head'),
  view('(#tw_wire - #tw_head)','#tw_b'),
  view('(#tw_head + #tw_b)','#tw_key'),
  view('(#tw_wire - #tw_key)','#tw_tail'),
  view("('%.1s' * #tw_tail = '~')",'#tw_note'),
  view('(#tw_wire = #tw_key + #tw_tail)','#tw_fits'),
  view("(#tw_note and #tw_fits and not (#tw_tail = '~'))",'#tw_extra'),
  view('(#tw_wire = #tw_key)','#tw_exact'),
  view('(#tw_extra or #tw_exact)','#tw_ok'),
  // Keep a text prefix before removing the header, including for a numeric note.
  view("(#tw_key + '~')",'#tw_note_key'),
  view("(('§r' + #tw_wire) - #tw_note_key)",'#tw_caption'),
  view('((#tw_a > -1) and (#tw_a < 101))','#tw_ok_a'),
  view('((#tw_b > -1) and (#tw_b < 101))','#tw_ok_b'),
  view('(#tw_ok and #tw_ok_a and #tw_ok_b)','#tw_pair')
];

const data={
  type:'panel',size:[0,0],
  property_bag:{
    '#tw_wire':'$actionbar_text','#tw_a':0,'#tw_b':0,'#tw_head':'',
    '#tw_key':'','#tw_tail':'','#tw_note':false,'#tw_fits':false,'#tw_extra':false,
    '#tw_ok':false,'#tw_caption':'','#tw_note_key':'',
    '#tw_exact':false,'#tw_ok_a':false,'#tw_ok_b':false,'#tw_pair':false
  },
  bindings:decode
};
const row=(key,y,color)=>[
  {['twin_key_'+key]:{
    type:'label',text:key.toUpperCase(),color,...corner,layer:3,
    size:[10,10],offset:[6,y],localize:false,shadow:false
  }},
  {['twin_fill_'+key]:{
    ...image(key,[100,5],[18,y+2],3),
    clip_direction:'left',clip_pixelperfect:false,
    bindings:[view('(1 - (#tw_'+key+' * .01))','#clip_ratio',true)]
  }},
  {['twin_value_'+key]:{
    type:'label',text:'#text',color,...corner,layer:3,size:[22,10],
    localize:false,shadow:false,text_alignment:'right',offset:[119,y],
    bindings:[view("('§r' + #tw_"+key+")",'#text',true)]
  }}
];
const display={
  type:'image',texture:'textures/ui/twin_card',size:[148,32],layer:5,
  anchor_from:'top_middle',anchor_to:'top_middle',offset:[0,7],
  bindings:[view('#tw_pair','#visible',true)],
  controls:[...row('a',5,[.48,1,.90]),...row('b',18,[1,.81,.45])]
};
const note={
  type:'image',size:['100%c + 12px','100%c + 5px'],offset:[0,'50% - 68px'],
  layer:4,texture:'textures/ui/hud_tip_text_background',
  alpha:'@hud.twin_caption_fade',propagate_alpha:true,
  bindings:[view('(#tw_pair and #tw_note)','#visible',true)],
  controls:[{twin_note:{
    type:'label',text:'#text',enable_profanity_filter:true,color:'$tool_tip_text',
    shadow:true,localize:false,layer:2,bindings:[view('#tw_caption','#text',true)]
  }}]
};
export const ui={
  namespace:'hud',
  twin_caption_fade:{
    anim_type:'alpha',easing:'linear',duration:3,from:1,to:0,destroy_at_end:'twin_announcement'
  },
  hud_actionbar_text:{'$twin_message':'$actionbar_text',visible:'(not '+prefix+')'},
  root_panel:{modifications:[{
    array_name:'controls',operation:'insert_back',value:[{
      twin_receiver:{
        type:'panel',size:['100%','100%'],layer:20,
        factory:{name:'hud_actionbar_text_factory',control_ids:{hud_actionbar_text:'hud_actionbar_text@hud.twin_frame'}}
      }
    }]
  }]},
  twin_frame:{
    type:'panel',size:['100%','100%'],'$twin_message':'$actionbar_text',
    controls:[
      {twin_data:{...data,ignored:'(not '+prefix+')'}},
      {twin_panel:{...display,ignored:'(not '+prefix+')'}},
      {twin_announcement:{...note,ignored:'(not '+prefix+')'}}
    ]
  }
};
export function card(x,y){
  const edge=Math.min(x,147-x)+Math.min(y,31-y);
  if(edge<3)return [0,0,0,0];
  if(x===0||x===147||y===0||y===31||edge===3)return [57,76,93];
  if(x>=18&&x<118&&((y>=7&&y<12)||(y>=20&&y<25)))return [48,62,80];
  return [10,23,37,242];
}

export function generate(out) {
  const uuid=randomUUID(),version=[1,0,0];
  const files={
    'manifest.json':{
      format_version:2,
      header:{name:'Twin',description:'Two score meters from one action bar message',
        min_engine_version:[1,26,70],uuid,version},
      modules:[{type:'resources',uuid:randomUUID(),version}]
    },
    'ui/hud_screen.json':ui,
    'textures/ui/twin_card.png':png(148,32,card),
    'textures/ui/twin_a.png':png(100,5,()=>[58,226,196]),
    'textures/ui/twin_b.png':png(100,5,()=>[255,179,65])
  };
  mkdirSync(out);
  const entries={};
  for(const [key,value] of Object.entries(files)){
    const file=join(out,'resource_packs','twin',key);
    mkdirSync(dirname(file),{recursive:true});
    const bytes=Buffer.isBuffer(value)?value:Buffer.from(JSON.stringify(value,null,2)+'\n');
    writeFileSync(file,bytes);
    entries[key]=bytes;
  }
  writeFileSync(join(out,'world_resource_packs.json'),JSON.stringify([{pack_id:uuid,version}]));
  writeFileSync(join(out,'world_behavior_packs.json'),'[]');
  writeFileSync(join(out,'Twin.mcpack'),zipSync(entries));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [out,...extra]=process.argv.slice(2);
  if(!out||extra.length)throw Error('Use a fresh directory');
  generate(out);
}
