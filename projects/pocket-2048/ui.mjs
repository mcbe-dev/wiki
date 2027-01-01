import fs from "node:fs";
import {maxExp} from "./scripts/rules.js";
import {columns} from "./scripts/swipe.js";
import {blockTextures,boardAt,boardSize,buttonSlot,cellOf,dragBase,dragCells,finals,items,movers,sizes,slots,themes,windowSize} from "./scripts/layout.js";

const ns="pocket2048";
export const screenTitle="§b§p§2§0§4§8";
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
const clean="(#hover_text - '§o' - '§f' - '§r')";
const cell=(slot,x,y,w,h,node,layer=3)=>({type:"stack_panel",...place(x,y,w,h,layer),collection_name:"container_items",
  controls:[{cell:{...node,collection_index:slot}}]});
const live=(id,x,y,w,style={})=>cell(slots[id],x,y,w,10,{...label("#text",0,0,w,{...style,layer:1}),
  bindings:[raw,view("(('§r' + #hover_text) - '§o' - '§f')","#text")]},style.layer ?? 4);
const when=(id,value,x,y,w,h,list,layer=3)=>cell(slots[id],x,y,w,h,{...panel(0,0,w,h,list),visible:false,
  bindings:[raw,view("(('x' + "+clean+") = 'x"+value+"')","#visible")]},layer);

const send=(from,mode)=>({from_button_id:"button."+from,to_button_id:"button.container_auto_place_one",mapping_type:mode,consume_event:true});
const press=(id,x,y,w,h,face,keys=[],layer=6)=>cell(buttonSlot(id),x,y,w,h,{
  type:"button",...place(0,0,w,h,1),focus_enabled:false,default_control:"rest",hover_control:"hover",pressed_control:"press",
  sound_name:"random.click",sound_volume:.35,sound_pitch:1.2,
  bindings:[{binding_type:"collection_details",binding_collection_name:"container_items"}],
  button_mappings:[send("menu_select","pressed"),...keys.map(key=>send(key,"global"))],
  controls:["rest","hover","press"].map(state=>({[state]:panel(0,0,w,h,face(state))}))
},layer);
const raised=(kind,w,h,content)=>state=>[plate(kind+"_"+state,0,0,w,h),panel(0,state==="press" ? 2 : 0,w,h-3,content(state),3)];
const centred=(w,h,iw,ih)=>[Math.floor((w-iw)/2),Math.floor((h-ih)/2)];
const iconFace=(name,w,h,iw,ih,color)=>()=>[art(name,...centred(w,h-3,iw,ih),iw,ih,1,{color})];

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
function cellFactory(name,size,step,choices) {
  const id=name+size,control_ids={},property_bag={"#k":[]};
  for(const [code,node] of Object.entries(choices)) {
    const base=id+"_"+code;
    ui[base]={type:"panel",size:[step,step],...node};
    for(let exp=code==="G0" ? 7 : 1;exp<=largest(size);exp++) {
      ui[base+"_"+exp+ref(base)]={$block:blockTextures[exp-1],$tile:"('textures/pocket2048/' + $theme + '"+size+"_"+exp+"')"};
      for(const side of "ab") {
        const key=code+side+exp;
        control_ids[key]=ref(base+"_"+exp);
        property_bag["#k"+key]=[key];
      }
    }
  }
  ui[id]={type:"stack_panel",size:[step,step],factory:{name:ns+"_"+id,control_ids,factory_variables:["$theme"]},property_bag,bindings:[raw,
    view("('#k' + "+clean+")","#collection_length")]};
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
  const layerOf=(name,base,layer)=>panel(pad,pad,step*size,step*size,Array.from({length:size*size},(_,i)=>({
    type:"stack_panel",...place(i%size*step,Math.floor(i/size)*step,step,step,1),collection_name:"container_items",
    controls:[{["cell"+ref(name+size)]:{collection_index:base+i}}]
  })),layer);
  ui["board"+size]=panel(0,0,boardSize,boardSize,[art("board"+size,0,0,boardSize,boardSize),
    layerOf("mover",movers,5),layerOf("final",finals,10)]);
  for(const theme of themes) ui["board_"+theme+size+ref("board"+size)]={$theme:theme};
}

function swap(id,name,choices,x,y,w,h,layer) {
  const control_ids={},property_bag={"#p":[]};
  for(const [key,target] of Object.entries(choices)) {
    property_bag["#p"+key]=target ? [key] : [];
    if(target) control_ids[key]=ref(target);
  }
  return cell(slots[id],x,y,w,h,{type:"stack_panel",size:[w,h],factory:{name:ns+"_"+name,control_ids},property_bag,
    bindings:[raw,view(clean,"#key"),view("('#p' + #key)","#collection_length")]},layer);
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
const dragStep=Math.floor(boardSize/columns);
const dragCell=i=>cell(dragBase+i,boardX+1+i%columns*dragStep,boardY+1+Math.floor(i/columns)*dragStep,dragStep,dragStep,{
  type:"button",...place(0,0,dragStep,dragStep,1),focus_enabled:false,default_control:"a",hover_control:"a",pressed_control:"a",
  bindings:[{binding_type:"collection_details",binding_collection_name:"container_items"}],
  button_mappings:[{from_button_id:"button.menu_select",to_button_id:"button.container_take_half_place_one",mapping_type:"pressed"},
    ...["shape_drawing","container_slot_hovered"].map(id=>({to_button_id:"button."+id,mapping_type:"pressed"}))],
  controls:[{a:{type:"panel",size:full}}]
},14);
const stat=(id,x,y,title,color=white)=>[plate("well",x,y,77,31,2),label(ns+"."+title,x,y+5,77,{color:dim,scale:.75}),
  live(id,x,y+15,77,{color,scale:1.15})];
const progress=(x,y,w)=>[box([.1,.1,.105],x,y,w,3,4),cell(slots.bar,x,y,w,3,{type:"image",texture:"textures/ui/White",color:gold,size:[w,3],...corner,
  clip_direction:"left",clip_pixelperfect:false,bindings:[raw,view("(("+clean+" - 0) * .01)","#clip_ratio")]},5)];

const closeKeys=[["menu_select","pressed"],["menu_cancel","global"],["menu_inventory_cancel","global"]].map(([from,mapping_type])=>({from_button_id:"button."+from,to_button_id:"button.menu_exit",mapping_type}));
const titleBar=[
  plate("bar",0,0,windowW,21,2),
  {...label("2048",8,4,60,{color:gold,scale:1,align:"left",font:"MinecraftTen"})},
  live("label",80,6,170,{color:soft}),
  press("menu",windowW-71,2,46,17,raised("dark",46,17,()=>[art("menu",5,3,8,7,1),label(ns+".menu",14,3,30,{scale:.8,layer:1})]),["menu_tab_right"]),
  {type:"button",...place(windowW-23,2,21,17,6),focus_enabled:false,default_control:"rest",hover_control:"hover",pressed_control:"press",
    button_mappings:closeKeys,controls:["rest","hover","press"].map(state=>({[state]:panel(0,0,21,17,
      raised(state==="rest" ? "dark" : "red",21,17,iconFace("close",21,17,9,9,white))(state))}))}
];
const play=[
  ...stat("score",6,24,"score"),...stat("best",6,58,"best",gold),gain,
  plate("well",247,24,77,31,2),label(ns+".goal",247,29,38,{color:dim,scale:.75}),live("goal",281,29,40,{color:gold,scale:.9}),...progress(253,45,65),
  press("undo",247,58,38,31,raised("general",38,31,()=>[art("undo",14,3,11,11,1,{color:ink}),label(ns+".undo",0,17,38,{color:ink,scale:.65,layer:1})]),["mobeffects","menu_tab_left"]),
  plate("well",275,55,12,11,12),live("undos",275,56,12,{scale:.75,layer:14}),
  press("new",286,58,38,31,raised("green",38,31,()=>[art("new",13,3,11,11,1),label(ns+".new",0,17,38,{scale:.65,layer:1})])),
  ...pad(6,96,true),...pad(247,96,false),
  press("ok",0,0,1,1,()=>[],["menu_ok"]),
  swap("size","board",Object.fromEntries(themes.flatMap(id=>sizes.map(s=>[id+s,"board_"+id+s]))),boardX,boardY,boardSize,boardSize,3),
  ...Array.from({length:dragCells},(_,i)=>dragCell(i)),
  when("hint",1,boardX+6,boardY+Math.floor(boardSize/2)-10,boardSize-12,20,[box([.07,.07,.075],0,0,boardSize-12,20,1,.9),label(ns+".drag",0,6,boardSize-12,{scale:.8,layer:2})],15),
  live("note",60,181,210,{color:soft,scale:.85})
];

const blocker=(x,y,w,h)=>({type:"button",...place(x,y,w,h,1),focus_enabled:false,default_control:"a",hover_control:"a",pressed_control:"a",
  button_mappings:[],controls:[{a:{type:"panel",size:full}}]});
const ring=(id,[x,y,w,h])=>when("cursor",id,x-1,y-1,w+2,h+2,[plate("ring",0,0,w+2,h+2,1)],12);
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
const picture=(slot,source,layer)=>cell(slots[slot],boardX+(boardSize-35)/2,boardY+38,35,35,{type:"image",size:[35,35],...corner,texture:"textures/pocket2048/ore4_1",
  bindings:[raw,view(source,"#texture"),view("(not ("+clean+" = ''))","#visible")]},layer);
ui.dialog=arrive([
  box([.07,.07,.075],boardX+1,boardY+1,boardSize-2,boardSize-2,2,.94),blocker(boardX,boardY,boardSize,boardSize),
  live("title",boardX,boardY+19,boardSize,{color:gold,scale:1.15}),
  picture("block",clean,5),picture("tile","('textures/pocket2048/' + "+clean+")",6),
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
const inject=insert("controls",{["pocket2048_overlay"+ref("overlay")]:{}});
export const files={
  pocket2048:ui,
  chest_screen:{namespace:"chest",small_chest_panel:inject,"small_chest_panel/root_panel":hide},
  pocket_containers:{namespace:"pocket_containers",panel:inject,header_area:hide,background_panel:hide,half_screen:hide},
  _ui_defs:{ui_defs:["ui/pocket2048.json"]}
};
export function writeUI() {
  const out=new URL("./build/rp/ui/",import.meta.url);
  fs.mkdirSync(out,{recursive:true});
  for(const [name,body] of Object.entries(files)) fs.writeFileSync(new URL(name+".json",out),JSON.stringify(body));
}
