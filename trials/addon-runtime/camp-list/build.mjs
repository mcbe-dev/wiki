import {randomUUID} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {zipSync} from 'fflate';

const match="((#title_text = 'Camp List') and ('%.6s' * #custom_text = '§r§r'))";
const visible=box=>[
  {binding_name:'#title_text'},
  {binding_type:'collection',binding_collection_name:'custom_form',binding_name:'#custom_text'},
  {binding_type:'view',source_property_name:box?match:'(not '+match+')',target_property_name:'#visible'}
];
const corner={anchor_from:'top_left',anchor_to:'top_left'};

export function formUI(){
  const control={};
  const ui={
    namespace:'server_form',
    custom_toggle:{$control_name:'server_form.camp_control'},
    'camp_control@settings_common.option_toggle_control':control
  };
  for(const checked of [false,true])for(const style of ['','_hover','_locked']){
    const state=(checked?'checked':'unchecked')+style;
    const key='camp_'+state;
    const stock='settings_common.option_toggle_'+(checked?'on':'off')+style;
    const texture=(checked?'check':'space')+(style==='_hover'?'Hover':style==='_locked'?'Disabled':'');
    control['$'+state+'_control']='server_form.'+key;
    if(style==='_locked')control['$'+state+'_hover_control']='server_form.'+key;
    ui[key]={
      type:'panel',size:[30,16],...corner,controls:[
        {['camp_switch@'+stock]:{bindings:visible(false)}},
        {camp_box:{type:'image',size:[16,16],texture:'textures/ui/checkbox_'+texture,
          bilinear:false,bindings:visible(true)}}
      ]
    };
  }
  return ui;
}

export function generate(out,mode='release') {
  if(!['release','stock'].includes(mode))throw Error('Unknown build');
  const stock=mode==='stock';
  const version=[1,0,0];
  const header=kind=>({name:(stock?'Camp List Control ':'Camp List ')+kind,uuid:randomUUID(),version,
    description:'Open with /scriptevent aw:camp_list open',min_engine_version:[1,26,70]});
  const rp=header('RP'),bp=header('BP');
  const packs={
    behavior:{
      'manifest.json':{
        format_version:2,header:bp,
        modules:[{type:'data',uuid:randomUUID(),version},
          {type:'script',uuid:randomUUID(),version,language:'javascript',entry:'scripts/main.js'}],
        dependencies:[{uuid:rp.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'},
          {module_name:'@minecraft/server-ui',version:'2.4.0'}]
      },
      'scripts/main.js':readFileSync(new URL('./main.js',import.meta.url))
    },
    resource:{
      'manifest.json':{format_version:2,header:rp,modules:[{type:'resources',uuid:randomUUID(),version}]},
      'ui/server_form.json':formUI()
    }
  };
  if(stock){
    delete packs.resource['ui/server_form.json'];
    const files=packs.behavior;
    const types="player.sendMessage('Camp types '+Array.from(result.formValues,x=>typeof x).join(','));";
    files['scripts/main.js']=Buffer.from(files['scripts/main.js'].toString()
      .replace('const next=decode(result.formValues);',types+'\n    const next=decode(result.formValues);'));
  }
  mkdirSync(out);
  const bundle={};
  for(const [kind,files] of Object.entries(packs)){
    const entries={};
    for(const [name,value] of Object.entries(files)){
      const target=join(out,kind+'_packs','camplist',name);
      mkdirSync(dirname(target),{recursive:true});
      const bytes=Buffer.isBuffer(value)?value:Buffer.from(JSON.stringify(value,null,2)+'\n');
      writeFileSync(target,bytes);
      entries[name]=bytes;
    }
    const pack_id=files['manifest.json'].header.uuid;
    writeFileSync(join(out,'world_'+kind+'_packs.json'),JSON.stringify([{pack_id,version}]));
    bundle['CampList-'+kind+'.mcpack']=zipSync(entries);
  }
  writeFileSync(join(out,'CampList.mcaddon'),zipSync(bundle));
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [out,flag,...rest]=process.argv.slice(2);
  if(!out||(flag&&flag!=='--stock')||rest.length)throw Error('Use a fresh directory and optional --stock');
  generate(out,flag?'stock':'release');
}
