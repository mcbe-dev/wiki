import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {zipSync} from 'fflate';
const [, ,out,mode='inherit']=process.argv;
if(!out||!['inherit','axis','relay'].includes(mode))throw Error('Use OUT inherit|axis|relay');
const pos=(x,y)=>({anchor_from:'top_left',anchor_to:'top_left',offset:[x,y]});
const label=(text,x,y)=>({type:'label',text,localize:false,...pos(x,y),layer:6});
const view=(source_property_name,target_property_name)=>({binding_type:'view',source_property_name,target_property_name});
const a={'#bottom_left_block':[3,-60,3],'#top_right_block':[6,-56,6]};
const b={'#bottom_left_block':[8,-60,3],'#top_right_block':[11,-56,6]};
const base={'#block_position':[0,0,0],'#include_entities':false,'#include_players':false,'#remove_blocks':false};
const model=(bag,bindings=[])=>({type:'custom',renderer:'3d_structure_renderer',size:[76,76],layer:5,property_bag:{...base,...bag},bindings});
const controls=[{back:{type:'image',size:['100%','100%'],layer:1,texture:'textures/ui/White',color:[0.03,0.08,0.12],alpha:0.97}},{header:{...label('REGION   /   '+mode.toUpperCase(),8,4),color:[0.3,1,0.7]}}];
if(mode==='inherit'){
 const A={...a,'#note':'A'},B={...b,'#note':'B'};
 const list=[
 ['local',{},A],['parent bag',{property_bag:B},{}],['children',{property_bag_for_children:B},{}],
 ['override',{property_bag_for_children:B},A],['grandchild',{property_bag_for_children:B},{},{}],
 ['near parent',{property_bag_for_children:B},{},{property_bag_for_children:A}],
 ['siblings',{property_bag_for_children:B},{},null,true],['view',{property_bag_for_children:B},{'#lo':a['#bottom_left_block'],'#hi':a['#top_right_block'],'#alt':'A'}]];
 for(const [i,[name,parent,child,mid,sibling]] of list.entries()){
   const x=8+(i%4)*111,y=18+Math.floor(i/4)*100;
   const scene=model(child,i===7?[view('#lo','#bottom_left_block'),view('#hi','#top_right_block')]:[]);
   const tag={...label('#note',26,75),property_bag:child,...(i===7?{bindings:[view('#alt','#note')]}:{})};
   const body=[{['m'+i]:scene},{['t'+i]:tag}];
   if(sibling)body.unshift({first:{type:'panel',size:[1,1],property_bag:A}});
   controls.push({['name'+i]:label(name,x,y)},{['p'+i]:{type:'panel',size:[98,80],...pos(x,y+11),...parent,controls:mid?[{middle:{type:'panel',size:['100%','100%'],...mid,controls:body}}]:body}});
 }
}
if(mode==='axis'){
 const raw={binding_name:'#hud_title_text_string',binding_name_override:'#raw',binding_condition:'always'};
 const tests=['direct A','direct B','[0]','.0','/0',':0','.x','key'];
 for(const [i,name] of tests.entries()){
   const x=8+(i%4)*111,y=18+Math.floor(i/4)*100;
   const bag={...a,...(i===1?b:{}),'#x':3,'#end':6,'#lo_8':b['#bottom_left_block'],'#hi_8':b['#top_right_block'],'#lo_3':a['#bottom_left_block'],'#hi_3':a['#top_right_block']};
   const binding=[raw,view('(#raw - 0)','#x'),view('(#x + 3)','#end')];
   if(i===7)binding.push(view("('#lo_' + #raw)",'#bottom_left_block'),view("('#hi_' + #raw)",'#top_right_block'));
   else if(i>1)binding.push(view('#x','#bottom_left_block'+name),view('#end','#top_right_block'+name));
   controls.push({['n'+i]:label(name,x,y)},{['m'+i]:{...model(bag,binding),...pos(x+9,y+13)}});
 }
 controls.push({check:{...label('#text',177,4),bindings:[raw,view("('x=' + (#raw - 0))",'#text')]}});
}
if(mode==='relay')controls.push({map:{...model({'#bottom_left_block':[0,280,0],'#top_right_block':[5,285,5]}),size:[144,144],...pos(12,20)}});
const hud={namespace:'hud',root_panel:{modifications:[{array_name:'controls',operation:'insert_back',value:[{'region_screen@region.screen':{}}]}]}};
const ui={namespace:'region',screen:{type:'panel',layer:90,size:mode==='relay'?[168,168]:[454,221],controls}};
const version=[1,0,0];
function pack(resource,uuid,moduleId,files){
 const type=resource?'resource':'behavior',folder=type+'_packs/region';
 const dir=join(out,folder);
 mkdirSync(join(dir,resource?'ui':'scripts'),{recursive:true});
 const manifest={format_version:2,header:{name:'Region '+type,description:'JSON UI coordinate experiment',uuid,version,min_engine_version:[1,26,70]},modules:[{type:resource?'resources':'data',uuid:moduleId,version}]};
 if(!resource){
   manifest.modules.push({type:'script',language:'javascript',entry:'scripts/main.js',uuid:'2cb10cc8-22a2-4237-b1ab-fa34dfcfc556',version});
   manifest.dependencies=[{module_name:'@minecraft/server',version:'2.12.0'}];
 }
 files['manifest.json']=manifest;
 const zip={};
 for(const [name,value]of Object.entries(files)){
  const bytes=Buffer.isBuffer(value)?value:Buffer.from(JSON.stringify(value,null,2));
  writeFileSync(join(dir,name),bytes);
  zip[name]=bytes;
 }
 writeFileSync(join(out,'world_'+type+'_packs.json'),JSON.stringify([{pack_id:uuid,version}]));
 return zipSync(zip);
}
const rp=pack(true,'91e63223-d503-4d19-a937-a8d167ff501e','b82651f6-0d12-43ce-8588-02584c4cd442',{'ui/_ui_defs.json':{ui_defs:['ui/region.json']},'ui/hud_screen.json':hud,'ui/region.json':ui});
const bp=pack(false,'239e8aec-7073-424c-a4d7-402bb55fc91f','54774efb-241a-45e0-aacc-b00edde21bb9',{'scripts/main.js':readFileSync(new URL('relay.js',import.meta.url))});
if(mode==='relay')writeFileSync(join(out,'Region.mcaddon'),zipSync({'RegionRP.mcpack':rp,'RegionBP.mcpack':bp}));
