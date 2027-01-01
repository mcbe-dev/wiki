import fs from "node:fs";
import {maxExp} from "./scripts/rules.js";
import {blockTextures,boardAt,boardSize,buttonSlot,cellOf,fields,filler,items,moverWidth,screenTitle,sizes,themes,windowSize} from "./scripts/layout.js";

const ns="pocket2048";
const ref=id=>"@"+ns+"."+id;
const corner={anchor_from:"top_left",anchor_to:"top_left"};
const full=["100%","100%"];
const white=[1,1,1],soft=[.816,.82,.835],dim=[.62,.625,.64],ink=[.118,.118,.125],gold=[.93,.77,.35],green=[.62,.87,.47];

const named=list=>list.map((node,i)=>({["n"+i]:node}));
const place=(x,y,w,h,layer)=>({size:[w,h],offset:[x,y],layer,...corner});
const panel=(x,y,w,h,list,layer=1)=>({type:"panel",...place(x,y,w,h,layer),controls:named(list)});
const box=(color,x,y,w,h,layer=1,alpha=1)=>({type:"image",texture:"textures/ui/White",color,alpha,...place(x,y,w,h,layer)});
const art=(name,x,y,w,h,layer=1,extra={})=>({type:"image",texture:"textures/pocket2048/"+name,...place(x,y,w,h,layer),...extra});
const plate=(name,x,y,w,h,layer=1,extra={})=>art(name,x,y,w,h,layer,{nineslice_size:name.includes("_") ? 4 : 2,...extra});
const label=(text,x,y,w,{color=white,scale=.9,align="center",layer=4,font}={})=>({type:"label",text,localize:text.startsWith(ns+"."),color,
  font_scale_factor:scale,text_alignment:align,shadow:false,...place(x,y,w,10,layer),...(font ? {font_type:font} : {})});

const raw={binding_type:"collection",binding_collection_name:"container_items",binding_name:"#hover_text",binding_condition:"always"};
const view=(source_property_name,target_property_name,extra={})=>({binding_type:"view",source_property_name,target_property_name,binding_condition:"always",...extra});
const name=view("(#hover_text - '§o' - '§f' - '§r')","#name");
const first=bytes=>"('%."+bytes+"s' * #name)";
const part=(id,target,wrap=value=>value,head="")=>[raw,name,view(wrap("("+head+first(fields[id].end)+" - "+first(fields[id].start)+" - '"+filler+"')"),target)];
const cell=(slot,x,y,w,h,node,layer=3)=>({type:"stack_panel",...place(x,y,w,h,layer),collection_name:"container_items",
  controls:[{cell:{...node,collection_index:slot}}]});
const live=(id,x,y,w,style={})=>cell(fields[id].slot,x,y,w,10,{...label("#text",0,0,w,{...style,layer:1}),
  bindings:part(id,"#text",value=>value,"'§r' + ")},style.layer ?? 4);
const when=(id,value,x,y,w,h,list,layer=3)=>cell(fields[id].slot,x,y,w,h,{...panel(0,0,w,h,list),visible:false,
  bindings:part(id,"#visible",found=>"(('x' + "+found+") = 'x"+value+"')")},layer);

const details={binding_type:"collection_details",binding_collection_name:"container_items"};
const send=(from,mode)=>({from_button_id:"button."+from,to_button_id:"button.container_auto_place_one",mapping_type:mode,consume_event:true});
const press=(id,x,y,w,h,face,keys=[],layer=6)=>cell(buttonSlot(id),x,y,w,h,{
  type:"button",...place(0,0,w,h,1),focus_enabled:false,consume_hover_events:false,default_control:"rest",hover_control:"hover",pressed_control:"press",
  sound_name:"random.click",sound_volume:.35,sound_pitch:1.2,
  bindings:[details],
  button_mappings:[...["menu_select","menu_ok"].map(from=>({...send(from,"pressed"),consume_event:false})),...keys.map(key=>send(key,"global"))],
  controls:["rest","hover","press"].map(state=>({[state]:panel(0,0,w,h,face(state))}))
},layer);
const raised=(kind,w,h,content)=>state=>[plate(kind+"_"+state,0,0,w,h),panel(0,state==="press" ? 2 : 0,w,h-3,content(state),3)];
const centred=(w,h,iw,ih)=>[Math.floor((w-iw)/2),Math.floor((h-ih)/2)];
const iconFace=(name,w,h,iw,ih,color)=>()=>[art(name,...centred(w,h-3,iw,ih),iw,ih,1,{color})];
const gamepadShown="#gamepad_helper_visible",global=(binding_name,binding_name_override)=>({binding_name,binding_name_override,binding_type:"global",binding_condition:"always"});
const withGamepad=(node,bindings=[])=>({...node,bindings:[...bindings,global(gamepadShown,"#visible")]});
const hint=(button,x,y,size,layer=3)=>withGamepad({type:"image",...place(x-size/2,y-size/2,size,size,layer)},[global("#controller_"+button+"_icon","#texture")]);
const faceHint=(side,x,y,layer)=>hint("face_"+side,x,y,26,layer);
const withoutGamepad=node=>({...node,bindings:[global(gamepadShown,gamepadShown),view("(not "+gamepadShown+")","#visible")]});

const ui={namespace:ns};
const slideTime=.11;
const anim=(id,anim_type,from,to,duration,easing="linear",next)=>{
  ui[id]={anim_type,from,to,duration,easing,...(next ? {next:ref(next)} : {})};
  return ref(id);
};
anim("gone","alpha",0,0,.01);
anim("leave","alpha",1,1,slideTime+.05,"linear","gone");
anim("shown","alpha",1,1,.01);
anim("appear","alpha",0,0,slideTime,"linear","shown");
anim("flash_out","alpha",.6,0,.2,"out_quad");
anim("flash","alpha",0,0,slideTime,"linear","flash_out");
anim("rise","offset",[0,8],[0,0],.16,"out_cubic");
anim("fade","alpha",0,1,.14,"out_quad");
anim("float_up","offset",[0,4],[0,0],.3,"out_cubic");
anim("float_out","alpha",1,0,.7,"in_cubic");

const ways={L:[-1,0],R:[1,0],U:[0,-1],D:[0,1]};
const centre={anchor_from:"center",anchor_to:"center"};
const tileArt=(size,anims,layer=1)=>{
  const layerArt=(texture,above,extra={})=>({type:"image",size:[size,size],layer:layer+above,...centre,texture,disable_anim_fast_forward:true,anims,...extra});
  return [layerArt("$block",0,{ignored:"(not ($theme = 'blocks'))"}),layerArt("$tile",1)];
};

const largest=size=>size===3 ? 11 : maxExp;
function cellFactory(kind,size,step,choices) {
  const id=kind+size,control_ids={},moving=kind==="mover",tag=key=>"#k"+(moving ? key.padEnd(moverWidth,filler) : key);
  const property_bag={"#k":[],[tag("")]:[]};
  for(const [code,node] of Object.entries(choices)) {
    const base=id+"_"+code;
    ui[base]={type:"panel",size:[step,step],...node};
    for(let exp=code==="G0" ? 7 : 1;exp<=largest(size);exp++) {
      ui[base+"_"+exp+ref(base)]={$block:blockTextures[exp-1],$tile:"('textures/pocket2048/' + $theme + '"+size+"_"+exp+"')"};
      for(const side of "ab") {
        const key=code+side+exp;
        control_ids[key]=ref(base+"_"+exp);
        property_bag[tag(key)]=[key];
      }
    }
  }
  ui[id]={type:"stack_panel",size:[step,step],factory:{name:ns+"_"+id,control_ids,factory_variables:["$theme"]},property_bag,bindings:[raw,name,
    view("('#k' + "+(moving ? first(moverWidth) : "(#name - "+first(moverWidth)+")")+")","#collection_length")]};
}
for(const size of sizes) {
  const step=cellOf[size],w=step-2,big=w+Math.round(w*.18);
  const moving={S0:{controls:named(tileArt(w,[ref("leave")]))}};
  for(const [dir,[x,y]] of Object.entries(ways)) for(let n=1;n<size;n++)
    moving[dir+n]={controls:named(tileArt(w,[anim("slide"+size+dir+n,"offset",[0,0],[x*n*step,y*n*step],slideTime,"out_cubic"),ref("leave")]))};
  cellFactory("mover",size,step,moving);

  anim("pop_down"+size,"size",[big,big],[w,w],.09,"in_out_sine");
  anim("pop_up"+size,"size",[w,w],[big,big],.06,"out_cubic","pop_down"+size);
  anim("pop"+size,"size",[w,w],[w,w],slideTime,"linear","pop_up"+size);
  anim("grow"+size,"size",[4,4],[w,w],.12,"out_back");
  anim("spawn"+size,"size",[0,0],[0,0],slideTime,"linear","grow"+size);
  anim("halo_out"+size,"size",[w,w],[w*2,w*2],.45,"out_cubic");
  anim("halo"+size,"size",[w,w],[w,w],slideTime,"linear","halo_out"+size);
  const glow=(extra={})=>({type:"image",texture:"textures/ui/White",size:[w-2,w-2],layer:2,...centre,disable_anim_fast_forward:true,...extra});
  const settled={
    N0:{controls:named(tileArt(w,[ref("appear")]))},
    M0:{controls:named(tileArt(w,[ref("appear"),ref("pop"+size)]))},
    I0:{controls:named(tileArt(w,[]))},
    P0:{controls:named(tileArt(w,[ref("spawn"+size)]))},
    G0:{controls:named([...tileArt(w,[ref("appear"),ref("pop"+size)],4),glow({layer:6,anims:[ref("flash")],alpha:0}),
      glow({texture:"textures/pocket2048/ring",nineslice_size:2,color:gold,layer:3,alpha:0,anims:[ref("flash"),ref("halo"+size)]})])}
  };
  for(const [dir,[x,y]] of Object.entries(ways)) {
    anim("bump_back"+dir,"offset",[x*3,y*3],[0,0],.08,"out_quad");
    settled[dir.toLowerCase()+"0"]={controls:named(tileArt(w,[anim("bump"+dir,"offset",[0,0],[x*3,y*3],.05,"out_quad","bump_back"+dir)]))};
  }
  cellFactory("final",size,step,settled);

  const pad=Math.floor((boardSize-step*size)/2);
  const layerOf=(kind,layer)=>panel(pad,pad,step*size,step*size,Array.from({length:size*size},(_,i)=>({
    type:"stack_panel",...place(i%size*step,Math.floor(i/size)*step,step,step,1),collection_name:"container_items",
    controls:[{["cell"+ref(kind+size)]:{collection_index:i}}]
  })),layer);
  ui["board"+size]=panel(0,0,boardSize,boardSize,[art("board"+size,0,0,boardSize,boardSize),layerOf("mover",5),layerOf("final",10)]);
  for(const theme of themes) ui["board_"+theme+size+ref("board"+size)]={$theme:theme};
}

function swap(id,kind,choices,x,y,w,h,layer) {
  const control_ids={},property_bag={"#p":[]};
  for(const [key,target] of Object.entries(choices)) {
    property_bag["#p"+key]=target ? [key] : [];
    if(target) control_ids[key]=ref(target);
  }
  return cell(fields[id].slot,x,y,w,h,{type:"stack_panel",size:[w,h],factory:{name:ns+"_"+kind,control_ids},property_bag,
    bindings:part(id,"#collection_length",key=>"('#p' + "+key+")")},layer);
}

ui.gain_a=ui.gain_b={type:"panel",size:[77,10],controls:named([{...panel(0,0,77,10,[live("gain",0,0,77,{color:green,scale:.8})]),
  propagate_alpha:true,disable_anim_fast_forward:true,anims:[ref("float_up"),ref("float_out")]}])};
const gain=swap("gainSide","gain",{a:"gain_a",b:"gain_b"},6,46,77,10,12);

const [boardX,boardY]=boardAt,[windowW,windowH]=windowSize,side=26;
const arrows={U:["up",10,6],D:["down",10,6],L:["left",6,10],R:["right",6,10]};
const arrowKeys={U:"menu_up",D:"menu_down",L:"menu_left",R:"menu_right"};
function pad(x,y,keys) {
  return Object.entries({U:[1,0],L:[0,1],R:[2,1],D:[1,2]}).map(([dir,[a,b]])=>{
    const [name,w,h]=arrows[dir];
    return press(dir,x+a*side,y+b*side,side-1,side-1,raised("general",side-1,side-1,iconFace(name,side-1,side-1,w,h,ink)),keys ? [arrowKeys[dir]] : []);
  });
}
const startsPerRow=8,startStep=19,reach=[6,11,19,32,54,400];
const blank={a:{type:"panel",size:full}},idle={focus_enabled:false,consume_hover_events:false,default_control:"a",hover_control:"a",pressed_control:"a"};
const everywhere=(from,to,extra)=>({from_button_id:"button."+from,to_button_id:"button."+to,mapping_type:"global",consume_event:false,...extra});
// Wiki rule INP-59: a mouse triggers a global menu_select mapping on the press and its relayed button id on the release.
const relay=everywhere("menu_select","pocket2048_release",{scope:"global"});
for(const dir of "UDLR") ui["area_"+dir]={type:"button",...corner,...idle,hover_control:"b",pressed_control:"b",button_mappings:[],
  controls:[blank,{b:panel(0,0,...full,[["$touch","pocket2048_release"],["(not $touch)","menu_select"]].map(([ignored,from])=>
    cell(buttonSlot("swipe"+dir),0,0,...full,{type:"button",ignored,...place(0,0,...full,1),...idle,bindings:[details],
      button_mappings:[everywhere(from,"container_auto_place_one")],controls:[blank]},1)))}]};
const start=(i,x,y,w,h)=>({["from"+i]:{type:"toggle",...place(x,y,w,h,1),toggle_name:"pocket2048_from",radio_toggle_group:true,toggle_group_forced_index:i,
  toggle_group_default_selected:-1,toggle_default_state:false,focus_enabled:false,enable_directional_toggling:false,always_listen_to_input:true,consume_hover_events:false,
  checked_control:"a",unchecked_control:"a",checked_hover_control:"a",unchecked_hover_control:"a",
  button_mappings:[{from_button_id:"button.menu_select",to_button_id:"button.menu_select",mapping_type:"pressed",consume_event:false}],controls:[blank]}});
function area(dir,left,top,right,bottom) {
  const x=Math.max(left,0),y=Math.max(top,0),w=Math.min(right,windowW)-x,h=Math.min(bottom,windowH)-y;
  return w<1 || h<1 ? [] : [[dir,{size:[w,h],offset:[x,y]}]];
}
const squares=Array.from({length:startsPerRow**2},(_,i)=>[boardX+i%startsPerRow*startStep,boardY+Math.floor(i/startsPerRow)*startStep]);
const around=([x,y],i)=>({["around"+i]:{type:"panel",...place(0,0,windowW,windowH,1),controls:reach.slice(1).flatMap((far,k)=>{
  const near=reach[k],X=x+startStep,Y=y+startStep;
  return [...area("R",X+near,y-near,X+far,Y+near),...area("L",x-far,y-near,x-near,Y+near),
    ...area("D",x-near,Y+near,X+near,Y+far),...area("U",x-near,y-far,X+near,y-near)];
}).map(([dir,rect],n)=>({["n"+n+ref("area_"+dir)]:rect})),visible:false,bindings:[view("#toggle_state","#visible",{source_control_name:"from"+i})]}});
const edgeX=boardX+boardSize,edgeY=boardY+boardSize;
const outside=[[0,0,windowW,boardY],[0,edgeY,windowW,windowH-edgeY],[0,boardY,boardX,boardSize],[edgeX,boardY,windowW-edgeX,boardSize]];
// Wiki rule INP-61: a finger triggers menu_select only when it lifts, so its first hover marks the start.
const resting=squares.length+outside.length;
const starts=change=>[...squares,...outside].map(([x,y,w=startStep,h=startStep],i)=>{
  const [[id,toggle]]=Object.entries(start(i,x,y,w,h));
  return {[id]:{...toggle,...change}};
});
const swipe={type:"panel",size:windowSize,controls:[
  ...starts({ignored:"$touch"}),
  {["from"+resting]:{...Object.values(start(resting,0,0,windowW,windowH))[0],toggle_group_default_selected:resting,property_bag:{"#toggle_state":true},
    button_mappings:[["(not $touch)","menu_select"],["$touch","pocket2048_release"]].map(([ignored,from])=>({ignored,...everywhere(from,"pocket2048_rest")}))}},
  ...starts({ignored:"(not $touch)",always_listen_to_input:false,toggle_on_hover:true,button_mappings:[],toggle_group_default_selected:resting,
    bindings:[view("#toggle_state","#visible",{source_control_name:"from"+resting})]}),
  {relay:{type:"button",ignored:"$touch",size:[1,1],...idle,button_mappings:[relay],controls:[blank]}},
  ...squares.map(around)
]};
const stat=(id,x,y,title,color=white)=>[plate("well",x,y,77,31,2),label(ns+"."+title,x,y+5,77,{color:dim,scale:.75}),
  live(id,x,y+15,77,{color,scale:1.15})];
const progress=(x,y,w)=>[box([.1,.1,.105],x,y,w,3,4),cell(fields.bar.slot,x,y,w,3,{type:"image",texture:"textures/ui/White",color:gold,size:[w,3],...corner,
  clip_direction:"left",clip_pixelperfect:false,bindings:part("bar","#clip_ratio",percent=>"(("+percent+" - 0) * .01)")},5)];

const closeKeys=[["menu_select","pressed"],["menu_ok","pressed"],["menu_cancel","global"],["menu_inventory_cancel","global"]]
  .map(([from,mapping_type])=>({from_button_id:"button."+from,to_button_id:"button.menu_exit",mapping_type}));
const titleBar=[
  plate("bar",0,0,windowW,21,2),
  {...label("2048",8,4,60,{color:gold,scale:1,align:"left",font:"MinecraftTen"})},
  live("label",80,6,170,{color:soft}),
  press("menu",windowW-71,2,46,17,raised("dark",46,17,()=>[withoutGamepad(art("menu",5,3,8,7,1)),hint("right_bumper",8,7,14),label(ns+".menu",14,3,30,{scale:.8,layer:1})]),["menu_tab_right"],20),
  {type:"button",...place(windowW-23,2,21,17,20),focus_enabled:false,default_control:"rest",hover_control:"hover",pressed_control:"press",
    button_mappings:closeKeys,controls:["rest","hover","press"].map(state=>({[state]:panel(0,0,21,17,
      raised(state==="rest" ? "dark" : "red",21,17,()=>[withoutGamepad(iconFace("close",21,17,9,9,white)()[0]),faceHint("right",10,7)])(state))}))}
];
const play=[
  ...stat("score",6,24,"score"),...stat("best",6,58,"best",gold),gain,
  plate("well",247,24,77,31,2),label(ns+".goal",247,29,38,{color:dim,scale:.75}),live("goal",281,29,40,{color:gold,scale:.9}),...progress(253,45,65),
  press("undo",247,58,38,31,raised("general",38,31,()=>[art("undo",14,3,11,11,1,{color:ink}),label(ns+".undo",0,17,38,{color:ink,scale:.65,layer:1})]),["mobeffects","menu_tab_left","controller_select"]),
  faceHint("left",249,61,14),
  plate("well",275,55,12,11,12),live("undos",275,56,12,{scale:.75,layer:14}),
  press("new",286,58,38,31,raised("green",38,31,()=>[art("new",13,3,11,11,1),label(ns+".new",0,17,38,{scale:.65,layer:1})]),["controller_secondary_select"]),
  faceHint("up",321,61,14),
  ...pad(6,96,true),
  withGamepad(panel(33,123,23,23,[box(soft,7,0,9,23),box(soft,0,7,23,9),{type:"image",texture:"textures/ui/gamepad_icon_dpad",...place(1,1,21,21,2)}])),...pad(247,96,false),
  press("ok",0,0,1,1,()=>[],["menu_ok"]),
  swap("size","board",Object.fromEntries(themes.flatMap(id=>sizes.map(s=>[id+s,"board_"+id+s]))),boardX,boardY,boardSize,boardSize,3),
  when("view","play",0,0,windowW,windowH,[swipe],1),
  live("note",60,181,210,{color:soft,scale:.85})
];

const blocker=(x,y,w,h)=>({type:"button",...place(x,y,w,h,1),focus_enabled:false,default_control:"a",hover_control:"a",pressed_control:"a",
  button_mappings:[],controls:[{a:{type:"panel",size:full}}]});
const ring=(id,[x,y,w,h])=>when("cursor",id,x-1,y-1,w+2,h+2,[plate("ring",0,0,w+2,h+2,1),faceHint("down",w-2,4)],12);
const choice=(id,rect,kind,content,keys)=>[press(id,...rect,raised(kind,rect[2],rect[3],content),keys),ring(id,rect)];
const arrive=list=>({...panel(0,0,windowW,windowH,list),propagate_alpha:true,alpha:0,disable_anim_fast_forward:true,anims:[ref("rise"),ref("fade")]});
const middle=(key,w,h,color=white,scale=.9)=>()=>[label(key,0,Math.floor((h-3-8)/2),w,{color,scale,layer:1})];

ui.menu=arrive([
  plate("window",3,22,windowW-6,windowH-25,2),blocker(3,22,windowW-6,windowH-25),
  label(ns+".boards",12,29,146,{color:dim,scale:.8,align:"left"}),label(ns+".tiles",172,29,146,{color:dim,scale:.8,align:"left"}),
  ...["classic","mini","big","daily"].flatMap((id,i)=>{
    const rect=items.menu[id],[x,y,w,h]=rect;
    return [...choice(id,rect,"dark",()=>[]),when("active",id,x+1,y+1,3,h-4,[box(green,0,0,3,h-4)],11),
      live("name"+i,x+10,y+7,w-16,{align:"left",layer:11}),live("info"+i,x+10,y+19,w-16,{align:"left",color:soft,scale:.75,layer:11})];
  }),
  ...themes.flatMap(id=>{
    const rect=items.menu[id],[x,y,w,h]=rect;
    return [...choice(id,rect,"dark",()=>[...(id==="blocks" ? [{type:"image",texture:blockTextures[10],...place(10,3,27,27,1)}] : []),art(id+"5_11",10,3,27,27,2),label(ns+".theme."+id,0,31,w,{scale:.7,layer:1})]),
      when("theme",id,x+1,y+h-6,w-2,3,[box(green,0,0,w-2,3)],11)];
  }),
  ...choice("sound",items.menu.sound,"dark",()=>[]),live("sound",170,items.menu.sound[1]+8,150,{layer:11}),
  ...choice("records",items.menu.records,"dark",middle(ns+".records",150,26)),
  ...choice("resume",items.menu.resume,"green",middle(ns+".resume",150,26))
]);
ui.records=arrive([
  plate("window",3,22,windowW-6,windowH-25,2),blocker(3,22,windowW-6,windowH-25),
  ...["classic","mini","big","daily"].flatMap((id,i)=>{
    const rect=items.records["tab"+i],[x,y,w,h]=rect;
    return [...choice("tab"+i,rect,"dark",middle(ns+".mode."+id,w,h,white,.8)),when("tab",id,x+1,y+h-3,w-2,2,[box(green,0,0,w-2,2)],11)];
  }),
  plate("well",10,53,150,113,3),plate("well",166,53,154,113,3),
  ...[0,1,2,3,4,5].flatMap(i=>[label(ns+".stat."+i,17,60+17*i,90,{color:soft,scale:.8,align:"left"}),
    live("stat"+i,93,60+17*i,60,{align:"right",scale:.85})]),
  label(ns+".ranking",172,60,142,{color:dim,scale:.75}),
  ...[0,1,2,3,4].flatMap(i=>[live("who"+i,173,77+17*i,95,{align:"left",scale:.8,color:i ? white : gold}),
    live("rank"+i,264,77+17*i,50,{align:"right",scale:.8,color:i ? white : gold})]),
  ...choice("back",items.records.back,"general",middle(ns+".back",100,22,ink))
]);
const picture=(id,wrap,layer)=>cell(fields[id].slot,boardX+(boardSize-35)/2,boardY+38,35,35,{type:"image",size:[35,35],...corner,texture:"textures/pocket2048/ore4_1",
  bindings:[...part(id,"#texture",wrap),...part(id,"#visible",path=>"(not ("+path+" = ''))").slice(2)]},layer);
ui.dialog=arrive([
  box([.07,.07,.075],boardX+1,boardY+1,boardSize-2,boardSize-2,2,.94),blocker(boardX,boardY,boardSize,boardSize),
  live("title",boardX,boardY+19,boardSize,{color:gold,scale:1.15}),
  picture("block",path=>path,5),picture("tile",path=>"('textures/pocket2048/' + "+path+")",6),
  live("lineA",boardX,boardY+82,boardSize,{scale:1}),live("lineB",boardX,boardY+97,boardSize,{color:soft,scale:.8}),
  ...choice("first",items.dialog.first,"green",()=>[]),...choice("second",items.dialog.second,"general",()=>[]),
  live("actA",items.dialog.first[0],items.dialog.first[1]+7,66,{scale:.8,layer:11}),
  live("actB",items.dialog.second[0],items.dialog.second[1]+7,66,{scale:.8,layer:11,color:ink})
]);

ui.empty={type:"panel",size:[18,18]};
ui.window={type:"panel",size:windowSize,layer:5,controls:named([
  plate("window",0,0,windowW,windowH,1),...titleBar,panel(0,0,windowW,windowH,play,3),
  swap("view","view",{play:null,menu:"menu",records:"records",dialog:"dialog"},0,0,windowW,windowH,40)
])};
ui.overlay={type:"panel",size:full,layer:1,$title:"$container_title",controls:[{host:{type:"panel",size:full,ignored:"(not ($title = '"+screenTitle+"'))",controls:[
  {entity_ui_hide_vanilla:{type:"panel",size:[0,0],property_bag:{"#entity_ui_vanilla_visible":false}}},
  {cover:{type:"input_panel",modal:true,size:full,layer:1,controls:[
    {sync_grid:{type:"grid",size:[162,54],layer:1,grid_rescaling_type:"horizontal",maximum_grid_items:27,collection_name:"container_items",grid_item_template:ns+".empty"}},
    {shade:{type:"image",texture:"textures/ui/Black",size:full,alpha:.45,layer:1}},
    {["window"+ref("window")]:{}}
  ]}}
]}}]};

const insert=(array_name,value)=>({modifications:[{array_name,operation:"insert_back",value:[value]}]});
const hide=insert("bindings",view("#entity_ui_vanilla_visible","#visible",{source_control_name:"entity_ui_hide_vanilla"}));
const inject=target=>insert("controls",{["pocket2048_overlay"+ref(target)]:{}});

function virtualCopy() {
  const nameOf=key=>key.split("@")[0],texts=Object.entries(ui).filter(([key])=>key!=="namespace").map(([key,body])=>[key,JSON.stringify({[key]:body})]);
  const used=new Set(),uses=text=>text.includes('"container_items"') || [...text.matchAll(/@pocket2048\.(\w+)/g)].some(([,id])=>used.has(id));
  let size;
  do {
    size=used.size;
    for(const [key,text] of texts) if(uses(text)) used.add(nameOf(key));
  } while(used.size>size);
  const swapped=text=>text.replaceAll('"container_items"','"virtual_container_items"').replace(/@pocket2048\.(\w+)/g,(all,id)=>used.has(id) ? ref("v_"+id) : all)
    .replaceAll('"maximum_grid_items":27','"maximum_grid_items":54');
  return Object.assign({},...texts.filter(([key])=>used.has(nameOf(key))).map(([key,text])=>{
    const [[copied,body]]=Object.entries(JSON.parse(swapped(text)));
    return {["v_"+copied]:body};
  }));
}
Object.assign(ui,virtualCopy());

export const files={
  pocket2048:ui,
  chest_screen:{namespace:"chest",small_chest_panel:inject("overlay"),"small_chest_panel/root_panel":hide,"small_chest_panel/container_gamepad_helpers":hide},
  pocket_containers:{namespace:"pocket_containers",panel:inject("overlay"),"panel/container_gamepad_helpers":hide,header_area:hide,background_panel:hide,half_screen:hide},
  virtual_container_screen:{namespace:"virtual_container",desktop_panel:inject("v_overlay"),"desktop_panel/root_panel":hide,"desktop_panel/container_gamepad_helpers":hide,
    pocket_panel:inject("v_overlay"),"pocket_panel/container_gamepad_helpers":hide,pocket_header_area:hide,pocket_background_panel:hide,pocket_half_screen:hide},
  _ui_defs:{ui_defs:["ui/pocket2048.json"]}
};
export function writeUI() {
  const out=new URL("./build/rp/ui/",import.meta.url);
  fs.mkdirSync(out,{recursive:true});
  for(const [name,body] of Object.entries(files)) fs.writeFileSync(new URL(name+".json",out),JSON.stringify(body));
}
