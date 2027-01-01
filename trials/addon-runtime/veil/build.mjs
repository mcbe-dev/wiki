import {randomUUID} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {zipSync} from 'fflate';

export const chatPath='chat_header/title_panel/chat_header_content_area/coordinates_panel/coordinates_background_image';
export const label={type:'label',text:'veil.hidden',localize:true,layer:2};
export const chat={
  namespace:'chat',
  [chatPath]:{controls:[{veil_chat:{...label,color:'$main_header_text_color'}}]}
};
export const quiet={
  namespace:'hud',
  'root_panel/chat_stack/player_position':{ignored:true}
};
export const badge={
  namespace:'hud',
  player_position:{controls:[{
    veil_badge:{...label,anchor_from:'bottom_middle',anchor_to:'bottom_middle',
      color:[0.56,1,0.83],shadow:true}
  }]}
};
export const longPrefix='W'.repeat(60);

export function generate(out,mode='quiet') {
  if(!['quiet','badge','stress','stress-badge'].includes(mode))throw Error('Unknown Veil mode');
  const lab=mode.startsWith('stress'),marker=mode.endsWith('badge');
  const uuid=randomUUID(),version=[1,0,0];
  const name=marker?'Veil Badge':'Veil';
  const data={
    'manifest.json':{
      format_version:2,
      header:{name:lab?'Veil Lab '+mode:name,description:'Change coordinate display in the HUD and chat header',
        min_engine_version:[1,26,70],uuid,version},
      modules:[{type:'resources',uuid:randomUUID(),version}]
    },
    'texts/languages.json':['en_US','ko_KR']
  };
  if(mode!=='stress'){
    data['ui/hud_screen.json']=marker?badge:quiet;
    data['ui/chat_screen.json']=chat;
  }
  for(const [lang,message] of Object.entries({en_US:'Coordinates hidden',ko_KR:'좌표 숨김'})){
    const long=lab?'map.position='+longPrefix+' %s, %s, %s\n':'';
    data['texts/'+lang+'.lang']=Buffer.from('veil.hidden='+message+'\n'+long);
  }
  mkdirSync(out);
  const entries={};
  for(const [key,value] of Object.entries(data)){
    const file=join(out,'resource_packs/veil',key);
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
  if(!out || (flag && !['--badge','--stress','--stress-badge'].includes(flag)) || extra.length)
    throw Error('Use a fresh directory and optional --badge, --stress or --stress-badge');
  generate(out,flag?.slice(2));
}
