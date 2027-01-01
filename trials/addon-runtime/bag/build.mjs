import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
const [, ,dir,page='numbers',id='-8589934591']=process.argv;
if(!dir||!/^-[1-9]\d{0,17}$/.test(id))throw Error('directory, page and negative actor ID');
const rp=join(dir,'resource_packs/bag');
const write=(name,data)=>writeFileSync(join(rp,name),JSON.stringify(data,null,2).replace(/"RAW(-?\d+(?:\.\d+)?)"/g,'$1'));
const version=[1,0,0],uuid='87972474-ffe4-4812-8f1f-7e8b0555102e';
if(process.argv[5]!=='update'){
  mkdirSync(join(rp,'ui'),{recursive:true});
  write('manifest.json',{format_version:2,header:{name:'Bag lab',description:'Typed HUD inputs',uuid,version,min_engine_version:[1,26,70]},modules:[{type:'resources',uuid:'acca13e4-9b43-43fe-8ff8-31c44af087ae',version}]});
  writeFileSync(join(dir,'world_resource_packs.json'),JSON.stringify([{pack_id:uuid,version}]));
  writeFileSync(join(dir,'world_behavior_packs.json'),'[]');
  write('ui/_ui_defs.json',{ui_defs:['ui/bag.json']});
  write('ui/hud_screen.json',{namespace:'hud',root_panel:{modifications:[{array_name:'controls',operation:'insert_back',value:[{'bag_test@bag.board':{}}]}]}});
}
const controls=[];
const place=(x,y)=>({anchor_from:'top_left',anchor_to:'top_left',offset:[x,y]});
const put=(key,o)=>controls.push({[page+'_'+key]:o});
const view=(s,t,other)=>({binding_type:'view',source_property_name:s,target_property_name:t,...(other?{source_control_name:other}:{})});
const label=(key,x,y,text,other={})=>put(key,{type:'label',...place(x,y),text,localize:false,layer:3,...other});
put('base',{type:'image',texture:'textures/ui/White',color:[0.035,0.066,0.12],alpha:0.96,layer:1,size:['100%','100%']});
const title=(key,x,y,text)=>label(key,x,y,text,{color:[0.36,0.92,0.8]});
title('head',7,5,'BAG    /    '+page.toUpperCase());
const rows=(list,cols)=>{
  cols.forEach(([name],j)=>title('col'+j,132+j*126,20,name));
  list.forEach(([name,v,extra],i)=>{
    const y=34+i*14;
    label('row'+i,7,y,name);
    cols.forEach(([,expr],j)=>label('cell'+i+'_'+j,132+j*126,y,'#text',{
      size:[126,11],text_alignment:'left',property_bag:{'#v':v},...extra,
      bindings:expr?[view(expr,'#text')]:[],...(!expr?{text:'#v'}:{})
    }));
  });
};
const fmt="('V' + #v)";
if(page==='numbers')rows(['0','-17','16777217','2147483647','2147483648','4294967295','4294967296','-8589934591','9007199254740993','9223372036854775807','-9223372036854775808','16777217.0','2147483648.0'].map(n=>[n,'RAW'+n]),[['direct',null],['as text',fmt],['plus 1',"('N' + (#v + 1))"]]);
if(page==='strings')rows([
 ['plain','00731'],['negative','-8589934591'],['above safe','9007199254740993'],['i64 max','9223372036854775807'],['leading zero','00000004294967296'],['expression',"(1 + 2)"],['quoted expr',"('A' + 'B')"],['boolean',true],['variable','$value',{'$value':'009007199254740993'}],['Korean','보관함 42'],['escaped','[1,2,3]']
],[['direct',null],['as text',fmt],['numeric',"('N' + (#v * 1))"]]);
if(page==='cast')rows(['00731','-17','2147483647','2147483648','4294967296','-8589934591','9007199254740993','9223372036854775807','1.25','3e4','42x','(4 + 5)'].map(n=>[n,n]),[['minus 0',"('N' + (#v - 0))"],['times 1',"('N' + (#v * 1))"],['plus 0',"('N' + (#v + 0))"]]);
if(page==='real')rows(['0.0','1.0','0.5','1.25','1000.0','1000000.0','16777215.0','16777216.0','16777217.0','2147483648.0','0.123456789'].map(n=>[n,'RAW'+n]),[['as text',fmt],['plus 1',"('N' + (#v + 1))"],['over M',"('N' + (#v / 1000000))"]]);
if(page==='index'){
 const a=['A','B','C'];
 const specs=[['array','#v'],['brackets','#v[0]'],['dot','#v.0'],['slash','#v/0'],['hash','#v#0'],['underscore','#v_0'],['length','#v.length'],['object','#obj.key'],['object /','#obj/key'],['flat key','#flat_0'],['bracket key','#flat[0]'],['string list','#csv']];
 specs.forEach(([name,k],i)=>{
  const y=26+15*i;
  label('row'+i,8,y,name);
  const opts={property_bag:{'#v':a,'#obj':{key:'OK'},'#flat_0':'A','#flat[0]':'B','#csv':'A,B,C'}};
  label('direct'+i,126,y,k,opts);
  label('via'+i,245,y,'#text',{...opts,bindings:[view(k,'#text')]});
  label('expr'+i,356,y,'#text',{...opts,bindings:[view("('V' + "+k+")",'#text')]});
 });
}
if(page==='width'){
 const tests=[['literal64','RAW'+id],['literal32',2],['quoted64',id],['fixed',"(1 + 2)"],['named var','$n',{'$n':'RAW'+id}],['string var','$n',{'$n':id}],['expr64',"("+id+" + 0)"],['digit literal',"(9007199254740993 + 0)"],['text parenthesis',"('(' + 'test' + ')')"],['array',[1,2,3]],['map',{key:8}]];
 rows(tests,[['direct',null],['text',fmt],['minus 0',"('N' + (#v - 0))"]]);
}
if(page==='dynamic'){
 const bag={'#price_0':'00731','#price_1':'9007199254740993','#price_2':'9223372036854775807','#idx':1,'#values':['A','B','C'],'#raw':'init'};
 const tests=[['raw title','#raw'],['numeric',"('N' + (#raw - 0))"],['literal key','#price_1'],['lookup',"('#price_' + #idx)"],['title key',"('#price_' + #raw)"],['array key',"('#values[' + #idx + ']')"],['direct view','#values'],['compare',"('eq=' + (#raw = '9007199254740993'))"]];
 tests.forEach(([name,e],i)=>{
   label('name'+i,6,26+i*23,name);
   label('cell'+i,150,26+i*23,'#text',{property_bag:bag,bindings:[{binding_name:'#hud_title_text_string',binding_name_override:'#raw',binding_condition:'always'},view(e,'#text')]});
 });
}
if(page==='floats'){
 rows(['0.0','0.5','1.25','16777215.0','16777216.0','16777217.0','16777218.0','2147483648.0'].map(n=>[n,'RAW'+n]),[['x4 >= 2',"('A' + ((#v * 4) > 1))"],['eq 2^24',"('B' + (#v = 16777216))"],['plus1 same',"('C' + ((#v + 1) = #v))"]]);
}
if(page==='inherit'){
 const tries=[['parent',{}],['local',{actor_id:'RAW'+id}],['variable',{actor_id:'$value'}],['copy',{actor_id:0}],['computed',{actor_id:"("+id+" + 0)"}]];
 tries.forEach(([name,bag],i)=>{
   const x=6+i*92;
   title('name'+i,x,39,name);
   put('parent'+i,{type:'panel',size:[84,125],...place(x,60),'$value':'RAW'+id,property_bag_for_children:{actor_id:'RAW'+id,'#note':'inherited'},controls:[
     {portrait:{type:'custom',renderer:'actor_portrait_renderer',size:[50,74],layer:4,property_bag:bag,bindings:name==='copy'?[view('#v','actor_id','inherit_source')]:[]}},
     {mark:{type:'label',text:'#note',layer:4,...place(2,110)}}
   ]});
 });
 put('source',{type:'panel',size:[1,1],property_bag:{'#v':'RAW'+id}});
 label('id',160,5,id);
}
if(page==='switch'){
 const bag={'#pos_0':[-33,0],'#pos_1':[19,5],'#pos_2':[57,-4],'#actor_0':'RAW'+id,'#actor_1':0,'#actor_2':'RAW'+id,'#raw':'0','#label_0':'zero','#label_1':'one','#label_2':'two'};
 const titleBind={binding_name:'#hud_title_text_string',binding_name_override:'#raw',binding_condition:'always'};
 label('name',8,28,'#text',{property_bag:bag,bindings:[titleBind,view("('#label_' + #raw)",'#text')]});
 const trials=[['literal','#pos_1'],['lookup',"('#pos_' + #raw)"],['via key',"('#pos_' + #raw)"],['math','(#pos_1 + 0)']];
 trials.forEach(([name,e],i)=>{
   const y=58+i*28;
   label('r'+i,10,y,name);
   const bindings=i===2?[titleBind,view(e,'#saved'),view('#saved','#offset')]:[titleBind,view(e,'#offset')];
   put('track'+i,{type:'panel',...place(160,y),size:[80,10],controls:[
     {line:{type:'image',texture:'textures/ui/White',size:[1,10],...place(0,0),layer:2}},
     {['point'+i]:{type:'label',text:'+',...place(85,0),layer:4,property_bag:bag,bindings}}
   ]});
 });
 for(const i of [0,1]){
   label('legend'+i,284+i*92,30,i?'lookup':'fixed');
   put('actor'+i,{type:'custom',renderer:'actor_portrait_renderer',size:[55,80],...place(284+92*i,60),layer:4,property_bag:{...bag,actor_id:i?0:'RAW'+id},bindings:i?[titleBind,view("('#actor_' + #raw)",'actor_id')]:[]});
 }
}
if(page==='slice'){
 const arr=['2147483647','9007199254740993','9010000001','1111111111111111'];
 arr.forEach((n,i)=>{
   const pre="('%.9s' * #raw)".replace('9s',(n.length-7)+'s');
   label('n'+i,4,35+39*i,n);
   const opts={property_bag:{'#raw':n}};
   [pre,"('X' + ("+pre+" - 0))","(#raw - "+pre+")","('L' + ((#raw - "+pre+") - 0))","('A' + #raw)","('B' + (#raw - 0))"].forEach((e,j)=>label('x'+i+'_'+j,135+j%3*110,35+39*i+14*Math.floor(j/3),'#text',{...opts,bindings:[view(e,'#text')]}));
 });
}
if(page==='split'){
 const tests=['2147483647','4294967295','9007199254740993','9010000001','9007199259999999','1111111111111111'];
 tests.forEach((n,i)=>{
  const y=26+31*i;
  label('input'+i,5,y,n);
  const bag={'#hi':Number(n.slice(0,-7)),'#lo':Number(n.slice(-7))};
  const bindings=[view('((#lo + 1) / 10000000)','#carry'),view('(#hi + #carry)','#upper'),view('((#lo + 1) - (#carry * 10000000))','#lower')];
  const digits=Array.from({length:7},(_,j)=>'((#lower / '+10**(6-j)+') - ((#lower / '+10**(7-j)+') * 10))');
  const expr=digits.reduce((s,d)=>'('+s+' + '+d+')',"('R' + #upper)");
  [expr,"('hi=' + #upper)","('lo=' + #lower)"].forEach((e,j)=>label('v'+i+'_'+j,156+(j===2?101:0),y+(j?12:0),'#text',{property_bag:bag,bindings:[...bindings,view(e,'#text')]}));
  label('want'+i,309,y,'E'+(BigInt(n)+1n));
 });
}
if(page==='parts'){
 const opts={property_bag:{'#raw':'18446744073709551615','#test':'ABCDE765432109876543','#t':'P18446744073709551615','#vis':'P18446'}};
 const expressions=["('P' + #raw)","('%.6s' * ('P' + #raw))","(('P' + #raw) - 'P18446')","(#t - #vis)","(#t - ('%.6s' * #t))","(#test - ('%.5s' * #test))","(#raw - ('%.5s' * #raw))","('%.5s' * #raw)","('%.10s' * #raw)","(('%.10s' * #raw) - ('%.5s' * #raw))","('%.5s' * (#t - #vis))","('%.5s' * (#raw - ('%.5s' * #raw)))"];
 expressions.forEach((e,i)=>{
  label('row'+i,8,25+i*16,'T'+i);
  label('a'+i,42,25+i*16,'#text',{...opts,bindings:[view(e,'#text')]});
  label('b'+i,225,25+i*16,'#text',{...opts,bindings:[view(e,'#part'),view("('V' + #part)",'#text')]});
 });
}
if(page==='region'||page==='regionB'){
 const a=[3,-60,3],b=[6,-56,6],c=[8,-60,3],d=[11,-56,6];
 const raw={binding_name:'#hud_title_text_string',binding_name_override:'#raw',binding_condition:'always'};
 const low='#bottom_left_block',high='#top_right_block';
 const choices={'#lo_0':a,'#hi_0':b,'#lo_1':c,'#hi_1':d};
 const def={'#has_focus':false,'#block_position':[0,0,0],'#include_entities':false,'#remove_blocks':false,'#include_players':false};
 const tests=page==='region'?['direct A','direct B','view B','title','via saved','inherit']:['variable','text pair','JSON text','cross','sum zero','key 1'];
 put('source',{type:'panel',size:[1,1],property_bag:choices});
 tests.forEach((name,i)=>{
  const x=7+(i%3)*153,y=21+99*Math.floor(i/3);
  const bounds=(l,h)=>({[low]:l,[high]:h});
  let bag={...def,...choices,...bounds(a,b)},bindings=[],parent={};
  if(name==='direct B')Object.assign(bag,bounds(c,d));
  if(name==='view B')bindings=[view('#lo_1',low),view('#hi_1',high)];
  if(name==='inherit'){bag=def;parent={property_bag_for_children:bounds(c,d)};}
  if(name==='variable')Object.assign(bag,bounds('$lower','$upper'));
  if(name==='text pair')Object.assign(bag,bounds(c.map(String),d.map(String)));
  if(name==='JSON text')Object.assign(bag,bounds(JSON.stringify(c),JSON.stringify(d)));
  if(name==='cross')bindings=[view('#lo_1',low,page+'_source'),view('#hi_1',high,page+'_source')];
  if(name==='sum zero')bindings=[view('(#lo_1 + 0)',low),view('(#hi_1 + 0)',high)];
  if(['title','via saved','key 1'].includes(name)){
    const tmp=name==='via saved';
    bag['#idx']=1;
    const k=name==='key 1'?'#idx':'#raw';
    bindings=[raw,view("('#lo_' + "+k+")",tmp?'#l':low),view("('#hi_' + "+k+")",tmp?'#h':high)];
    if(tmp)bindings.push(view('#l',low),view('#h',high));
  }
  title('r'+i,x,y,name);
  put('frame'+i,{type:'panel',size:[140,85],...place(x,y+11),...parent,controls:[
    {['map'+i]:{type:'custom',renderer:'3d_structure_renderer',size:[85,85],layer:5,'$lower':c,'$upper':d,property_bag:bag,bindings}}
  ]});
 });
 label('current',170,5,'#text',{bindings:[raw,view("('title=' + #raw)",'#text')]});
}
const extras={};
if(page==='factory'){
 const pig=process.argv[6];
 if(!/^-\d{1,18}$/.test(pig))throw Error('supply second actor ID after update');
 const cell=[];
 const tests=['requires','raw text','expr -0','inherited','view key','visibility'];
 tests.forEach((name,i)=>{
   const x=3+i*77;
   cell.push({['t'+i]:{type:'label',text:name,...place(x,18),layer:6,localize:false}});
   const pic=(value,bindings=[])=>({type:'custom',renderer:'actor_portrait_renderer',size:[42,65],...place(10,0),layer:6,property_bag:{actor_id:value,rotate_mode:'auto',['#id_'+id]:'RAW'+id,['#id_'+pig]:'RAW'+pig},bindings});
   const raw={binding_name:'#hud_subtitle_text_string',binding_name_override:'#raw'};
   const base={type:'panel',size:[72,75],...place(x,36),'$sel|default':0,variables:[{requires:"($subtitle_text = '"+id+"')",'$sel':'RAW'+id},{requires:"($subtitle_text = '"+pig+"')",'$sel':'RAW'+pig}]};
   let obj=pic('$sel');
   if(i===1)obj=pic('$subtitle_text');
   if(i===2)obj=pic('($subtitle_text - 0)');
   if(i===3){base.property_bag_for_children={actor_id:'$sel'};obj=pic(undefined);}
   if(i===4)obj=pic(0,[raw,view("('#id_' + #raw)",'actor_id')]);
   base.controls=i===5?[id,pig].map((n,j)=>({['pick'+j]:{...pic('RAW'+n),visible:"($subtitle_text = '"+n+"')"}})):[{model:obj}];
   cell.push({['case'+i]:base});
 });
 cell.push({sub:{type:'label',...place(4,2),text:'$subtitle_text',layer:7,localize:false}});
 extras.preview={type:'panel',size:[466,128],layer:5,controls:cell};
 put('host',{type:'panel',size:[466,128],layer:4,factory:{name:'hud_title_text_factory',control_ids:{hud_title_text:'test@bag.preview'}}});
}
if(page==='vectors'){
 const a=[3,-60,3],b=[6,-56,6],c=[8,-60,3],d=[11,-56,6];
 const tests=[['number',c,d],['parts',['$x',-60,3],['$end',-56,6]],['expression',['(4 + 4)',-60,3],['(8 + 3)',-56,6]],['hash',['#x',-60,3],['#end',-56,6]],['sum var',['($x + 0)',-60,3],['($end + 0)',-56,6]],['fraction',[8.75,-60,3],[11.75,-56,6]]];
 tests.forEach(([name,l,h],i)=>{
  const x=5+153*(i%3),y=22+Math.floor(i/3)*98;
  title('title'+i,x,y,name);
  put('map'+i,{type:'custom',renderer:'3d_structure_renderer',size:[84,84],layer:6,...place(x+26,y+11),'$x':8,'$end':11,property_bag:{'#x':8,'#end':11,'#block_position':[0,0,0],'#bottom_left_block':l,'#top_right_block':h}});
 });
}
if(page==='sample'){
 const second=process.argv[6];
 if(!/^-\d{1,18}$/.test(second))throw Error('sample requires two negative entity IDs');
 const raw={binding_name:'#hud_title_text_string',binding_name_override:'#key',binding_condition:'always'};
 const camera={type:'custom',renderer:'3d_structure_renderer',size:[108,108],layer:4,...place(60,60),
   property_bag:{
     '#block_position':[0,0,0],'#bottom_left_block':[3,-60,3],'#top_right_block':[6,-56,6],
     '#lo_0':[3,-60,3],'#hi_0':[6,-56,6],'#lo_1':[8,-60,3],'#hi_1':[11,-56,6],
     '#include_entities':false,'#remove_blocks':false,'#include_players':false
   },
   bindings:[raw,view("('#lo_' + #key)",'#bottom_left_block'),view("('#hi_' + #key)",'#top_right_block')]
 };
 put('region',camera);
 title('mapname',56,36,'01   /   World region');
 title('modelname',270,36,'02   /   Actor ID');
 for(const [i,n] of [id,second].entries()){
   const visible=view("(#key = '"+i+"')",'#visible');
   put('portrait'+i,{type:'custom',renderer:'actor_portrait_renderer',size:[66,95],layer:4,...place(301,58),
     property_bag:{actor_id:'RAW'+n,rotate_mode:'auto'},bindings:[raw,visible]});
   label('value'+i,290,165,n,{bindings:[raw,visible]});
 }
 label('status',150,5,'#text',{bindings:[raw,view("('Preset ' + #key)",'#text')]});
 title('guide',76,201,'/title @s title 0                 /title @s title 1');
}
if(page==='arrays'){
 const values=[['baseline',null],['pair',[23,4]],['negative',[-14,-3]],['strings',['34px','2px']],['triple',[27,3,99]],['scalar',32],['JSON text','[23,4]'],['variable','$p'],['expression','(#v)'],['cross control','cross'],['nested',[[23,4],[41,7]]],['one',[22]]];
 put('origin',{type:'panel',size:[1,1],property_bag:{'#v':[23,4]}});
 values.forEach(([name,v],i)=>{
   const y=23+15*i;
   label('caption'+i,7,y,name);
   const extra=v===null?{}:{'$p':[31,4],property_bag:{'#v':v==='(#v)'?[23,4]:v},bindings:[view(v==='(#v)'?v:'#v','#offset',v==='cross'?'arrays_origin':undefined)]};
   put('lane'+i,{type:'panel',...place(220,y),size:[100,10],controls:[
     {ref:{type:'image',texture:'textures/ui/White',size:[1,10],...place(0,0),layer:2}},
     {['dot'+i]:{type:'label',text:'+',color:[0.4,1,0.52],...place(50,0),layer:4,...extra}}
   ]});
 });
}
if(page==='actors'){
 const tests=[['integer','RAW'+id],['string',id],['decimal','RAW'+id+'.0'],['variable','$actor'],['view',0,'#v'],['expression',0,'(#v + 0)'],['low bits',Number(BigInt.asIntN(32,BigInt(id)))],['missing',0]];
 tests.forEach(([name,v,via],i)=>{
   const x=12+(i%4)*114,y=26+Math.floor(i/4)*94;
   title('name'+i,x,y,name);
   put('actor'+i,{type:'custom',renderer:'actor_portrait_renderer',...place(x+12,y+13),size:[44,63],layer:4,'$actor':'RAW'+id,property_bag:{actor_id:v,rotate_mode:'auto','#v':'RAW'+id},bindings:via?[view(via,'actor_id')]:[]});
 });
 label('id',140,5,id);
}
if(controls.length===2)throw Error('unknown page');
write('ui/bag.json',{namespace:'bag',...extras,board:{type:'panel',size:[470,224],layer:80,controls}});
