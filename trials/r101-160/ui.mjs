const raw={binding_name:'#hud_title_text_string',binding_name_override:'#raw'};
const view=(source,target='#visible',control)=>({binding_type:'view',source_property_name:source,target_property_name:target,...(control?{source_control_name:control}:{})});
const when=exp=>[raw,view(exp)];
const prefix="('%.5s' * #raw)";
const eq=k=>"("+prefix+" = 'R"+k+"')";
const num='#quantity';
const fields=[raw,view(prefix,'#key'),view('(#raw - #key)','#payload'),view('(#payload - 0)',num)];
const full=['100%','100%'];
const node=(name,body)=>({[name]:body});
const panel=(controls,extra={})=>({type:'panel',size:full,controls,...extra});
const art=(color,size=full,offset=[0,0])=>({type:'image',texture:'textures/ui/White',size,color,offset,keep_ratio:false});
const label=(text,offset=[0,0])=>({type:'label',text,localize:false,offset,layer:3,size:['default','default']});
const mapTo=(id,from='button.menu_select',kind='pressed')=>({from_button_id:from,to_button_id:id,mapping_type:kind});
const blue=[.09,.3,.55],mint=[.16,.94,.56],red=[.94,.22,.21];
function keyFace(text,on,size){
  return panel([node('box',art(on?mint:blue,size)),node('caption',label(text))]);
}
function button(text,id,offset,width=32,visual=width,toggle=false){
  const buttons=[mapTo(id)];
  const state=toggle?{type:'toggle',toggle_name:'rt_'+text,toggle_on_button:'toggle.toggle_on',toggle_off_button:'toggle.toggle_off',
    checked_control:'on',unchecked_control:'off',checked_hover_control:'on',unchecked_hover_control:'off',
    checked_locked_control:'on',unchecked_locked_control:'off'}:
    {type:'button',default_control:'off',hover_control:'off',pressed_control:'on',locked_control:'off'};
  return {...state,size:[width,width],offset,prevent_touch_input:true,button_mappings:buttons,
    controls:[node('off',keyFace(text,false,[visual,visual])),node('on',keyFace(text,true,[visual,visual]))]};
}
function pad(){
  const out=[];
  const direct={'139B':'hotbar_inventory_button','140B':'hotbar_select','140C':'slot_1','140D':'hotbar_inventory_left',
    '140E':'hotbar_inventory_right','141B':'jump','142B':'sneak','143B':'forward','143C':'sprint','144B':'use',
    '145A':'hotbar_inventory_button','145B':'rt_intermediate','136B':'hotbar_inventory_right','153B':'slot_1'};
  for(const n of [147,148])for(const m of n===147?'ABC':'AB')direct[n+m]='slot_8';
  for(const n of [131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,153,155,158,159,160]){
    for(const m of n===140?'ABCDE':n===143||n===147?'ABC':'AB'){
      const k=n+m;
      if(m==='A'&&[139,140,141,142,143,144,146,153].includes(n))continue;
      const children=[];
      if([155,158,159].includes(n)){
        for(let j=0;j<9;j++)if(j!==4)children.push(node('d'+j,button(String(j+1),'button.menu_select',
          [(j%3-1)*26,(Math.floor(j/3)-1)*26],25,23,k==='158B')));
        children.push(node('home',art([.4,.4,.4],[12,12])));
      }else if(k==='131A')children.push(node('still',art(blue,[32,32])));
      else{
        const w=n===138?(m==='A'?24:48):32;
        const two=n===137||k==='135B',dx=k==='137B'?16:22;
        const b=button('A','button.'+(direct[k]||'menu_select'),[two?-dx:0,0],w,n===138?24:w,k==='134B');
        if(k==='132A')b.prevent_touch_input=false;
        if(k==='131B'){
          b.hover_control='hover';
          b.controls.push(node('hover',panel([node('box',art([1,.65,.1],[w,w])),node('caption',label('H'))])));
        }
        if(k==='140B')b.property_bag={'#collection_index':0};
        if(k==='145B'){
          b.button_mappings[0].scope='global';
          b.button_mappings.push(mapTo('button.hotbar_inventory_button','button.rt_intermediate','global'));
        }
        children.push(node('a',b));
        if(two)children.push(node('b',button('B','button.menu_select',[dx,0])));
      }
      out.push(node('case'+k,panel(children,{size:[94,84],anchor_from:'right_middle',anchor_to:'right_middle',offset:[-43,-24],layer:45,bindings:when(eq(k))})));
    }
  }
  return out;
}
function hud(def){
  const controls=[];
  const add=(name,expr,o)=>controls.push(node(name,{...o,bindings:[...fields,view(expr),...(o.bindings||[])]}));
  const test=n=>"(('%.4s' * #raw) = 'R"+n+"')";
  const bar=(color,y,exp)=>({...art(color,[120,9],[0,y]),clip_direction:'left',clip_pixelperfect:false,
    bindings:[view('(1 - ('+exp+'))','#clip_ratio')]});
  add('fill',test(101),bar(mint,0,num+' * .0001'));
  add('warning','((#quantity < 2500) and '+test(101)+')',art(red,[10,10],[-70,0]));
  add('percent',test(101),{...label('#text',[0,14]),bindings:[view("(('%.7s' * #raw) - #key)",'#whole'),view("('percent ' + #whole)",'#text')]});
  add('now',test(102),bar(mint,0,num+' * .01'));
  def.trail={anim_type:'clip',from:1,to:0,duration:.24,easing:'out_cubic'};
  for(const goal of [20,80,40,95,10]){
    add('trail'+goal,'('+eq('102B')+' and ('+num+' = '+goal+'))',{...art(blue,[120*goal/100,6],[-60+.6*goal,10]),clip_direction:'left',clip_ratio:1,anims:['@rt.trail']});
  }
  const colors=[[.92,.25,.28],[.24,.86,.5],[.26,.59,1],[1,.84,.25]];
  for(let i=0;i<4;i++){
    const show=k=>'('+eq(k)+' and ('+num+' = '+i+'))';
    const sprite={...art([1,1,1],[32,32]),texture:'textures/rt/icon'+i};
    for(const k of ['110A','120A'])add('icon'+k+i,show(k),sprite);
    add('atlas'+i,show('110B'),{...sprite,texture:'textures/rt/atlas',uv:[16*i,0],uv_size:[16,16]});
    add('crop'+i,show('110C'),panel([node('strip',{...sprite,size:[128,32],offset:[48-i*32,0],texture:'textures/rt/atlas'})],{size:[32,32],clips_children:true}));
    add('theme'+i,show('120B'),art(colors[i],[32,32]));
    add('caption'+i,'('+test(120)+' and ('+num+' = '+i+'))',{...label('Tier '+i,[0,26]),color:colors[i]});
  }
  for(const d of [1,-1]){
    const id=d===1?'left':'right';
    def[id]={anim_type:'offset',from:[60*d,0],to:[-60*d,0],duration:.4,easing:'out_cubic'};
    add(id+'Panel','('+test(116)+' and ('+num+' = '+(d===1?0:1)+'))',{...art(mint,[30,18]),anims:['@rt.'+id]});
  }
  def.clock={anim_type:'offset',from:[-45,0],to:[45,0],duration:1.7,next:'@rt.back'};
  def.back={anim_type:'offset',from:[45,0],to:[-45,0],duration:1.7,next:'@rt.clock'};
  for(const m of 'AB'){
    const anim={anims:['@rt.clock']};
    const dots=[0,1].map(i=>node('track'+i,panel([node('dot',art(i?red:mint,[9,9],[0,i*15]))],
      {...(m==='A'?anim:{}),...(i?{bindings:[...fields,view('('+num+' = 0)')]}:{})})));
    add('clock'+m,eq('118'+m),panel(dots,m==='B'?anim:{}));
  }
  for(const m of 'AB')add('digits'+m,eq('119'+m),{...label('#text'),bindings:[view("('N ' + "+num+")",'#text')]});
  for(let i=0;i<4;i++)add('digit'+i,eq('119C'),{...label('#text',[-12+i*8,0]),bindings:[view("('%."+(6+i)+"s' * #raw)",'#chunk'),view("('%."+(5+i)+"s' * #raw)",'#before'),view("(#chunk - #before)",'#digit'),view("('§f' + #digit)",'#text')]});
  for(const m of 'ABC')for(let i=0;i<3;i++){
    const start=i*(m==='A'?1:2);
    const bit=m==='C'?[1,2,3,4,5,6,7].filter(x=>x&(1<<i)).map(x=>'(#quantity = '+x+')').join(' or '):'(#digit = 1)';
    const flag=art(mint,[10,10],[i*14-14,0]);
    flag.bindings=[...fields,view("('%."+(6+start)+"s' * #raw)",'#chunk'),view("('%."+(5+start)+"s' * #raw)",'#before'),
      view("((#chunk - #before) - 0)",'#digit'),view("("+bit+")",'#lit'),view("("+eq('114'+m)+" and #lit)")];
    controls.push(node('flag'+m+i,flag));
  }
  return controls;
}
function cost({n,mode:m,size}){
  const controls=[],exp="('v' + (("+num+" * 7) + 1))";
  if(n===112&&m==='B')controls.push(node('shared',{...label('#text'),size:[0,0],bindings:[...fields,view(exp,'#text')]}));
  const count=n===113&&m==='B'?10:n===115&&m==='A'?25:size;
  for(let i=0;i<count;i++){
    const j=n===113?i%10:i,off=[(j%10)*30-135,Math.floor(j/10)*10-65];
    const obj={...label('#text',off),bindings:[...fields,view(exp,'#text')]};
    if(n===111)Object.assign(obj,({A:{},B:{visible:false},C:{ignored:true},D:{alpha:0},E:{offset:[2000,0]}})[m]);
    if(n===112&&m==='B')obj.bindings=[view('#text','#text','shared')];
    if(n===113)obj.bindings=m==='A'?[...fields,view('('+num+' = '+Math.floor(i/10)+')'),view("('r' + ((0 * "+num+") + "+i+"))",'#text')]:
      [...fields,view("('r' + (("+num+" * 10) + "+i+"))",'#text')];
    controls.push(node('r'+i,obj));
  }
  return controls;
}
function forms(tag,group,put,base){
  if(group==='overlay'){
    if(tag!=='overlay')put('rp/ui/server_form.json',{
      namespace:'server_form',
      main_screen_content:{size:['100%','100%']},
      long_form:{size:[108,84],anchor_from:'right_middle',anchor_to:'right_middle',offset:[-10,0]},
      third_party_server_screen:{
        is_showing_menu:false,absorbs_input:false,render_game_behind:true,always_accepts_input:true,always_listen_to_input:true
      }});
    return;
  }
  if(group!=='list'&&!tag.startsWith('axes-'))return;
  const v=base('virtual-list','rp/ui/vlist.json');
  if(tag==='list-click'){
    v['row_toggle@common.toggle'].button_mappings=[mapTo('button.submit_custom_form')];
  }
  if(tag==='axes-cross'){
    const bar=v.slider_bar.controls[0]['position@common.slider'];
    const controls=['horizontal','vertical'].map((dir,i)=>node('axis'+i+'@common.slider',{
      ...bar,collection_index:i,$slider_direction:dir,size:i?[14,130]:[160,14],layer:4+i}));
    v['slider_window@vlist.frame'].controls.splice(2,3,node('axisPanel',{type:'collection_panel',size:[190,140],collection_name:'custom_form',controls}));
    v.screen_router.property_bag['#kAxes']=['s'];
  }
  if(tag==='axes-scroll'){
    v.screen_router.property_bag['#kScroll']=['g'];
    // Overflow both axes. Vertical travel is the in-screen control for a horizontal drag.
    v.grid_body.size=[5*58,12*50];
    const grid=v.grid_body.controls[0].grid;
    grid.size=[5*58,12*50];grid.grid_dimensions=[5,12];grid.grid_rescaling_type='none';
    v['grid_row@common.button'].size=[58,50];
  }
  const sf=base('virtual-list','rp/ui/server_form.json');
  if(group==='axes'){
    const key=tag==='axes-cross'?'Axes':'Scroll';
    for(const name of ['custom_form','long_form']){
      const z=sf[name].modifications[0].value;
      z[1].source_property_name="(not (#title_text = '"+key+"'))";
    }
  }
  put('rp/ui/server_form.json',sf);
  put('rp/ui/vlist.json',v);
}
export function ui({group,tag,lock,put,base}){
  const def={namespace:'rt'},defs=['ui/rt.json'];
  forms(tag,group,put,base);
  if(group==='list'||tag.startsWith('axes-'))defs.push('ui/vlist.json');
  const controls=[node('ready',{...label('RT '+tag,[4,3]),size:[190,10],anchor_from:'top_left',anchor_to:'top_left',color:mint}),
    node('mode',{...label('#raw',[4,15]),size:[190,10],anchor_from:'top_left',anchor_to:'top_left',
      bindings:[raw,view("(not (('%.3s' * #raw) = 'RT:'))")]})];
  if(group==='pad')controls.push(...pad());
  if(group==='hud'){
    controls.push(...hud(def),node('guard@busguard.host',{}));
    put('rp/ui/guard.json',base('hud-bus','rp/ui/guard.json'));defs.push('ui/guard.json');
  }
  if(group==='map'){
    const bus=base('hud-bus','rp/ui/bus.json');
    put('rp/ui/bus.json',{namespace:'bus',mapref:bus.mapref});defs.push('ui/bus.json');
    controls.push(node('map@bus.mapref',{}));
  }
  if(group==='cost')controls.push(...cost(lock));
  def.host=panel(controls,{layer:20});
  put('rp/ui/rt.json',def);
  put('rp/ui/_ui_defs.json',{ui_defs:defs});
  const screen=base('hud-bus','rp/ui/hud_screen.json');
  screen.root_panel.modifications[0].value=[node('runtime@rt.host',{})];
  // This isolated test world reserves titles. Keep the raw payload visible in the corner.
  screen.hud_title_text={visible:false};
  if(tag==='pad-stack')screen.hud_screen={always_accepts_input:true,render_only_when_topmost:false,'$screen_animations':[]};
  put('rp/ui/hud_screen.json',screen);
}
