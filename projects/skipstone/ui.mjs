import fs from "node:fs";
import {buttonSlot,fieldSlot,lead,pops,screenTitle} from "./scripts/layout.js";
import {skins,upgrades} from "./scripts/rules.js";

const ns="skipstone",ref=id=>"@"+ns+"."+id,full=["100%","100%"];
const navy=[.09,.196,.278],white=[1,1,1],gold=[1,.824,.243],brown=[.48,.36,.2],green=[.16,.55,.24],red=[.75,.25,.2];
const named=list=>list.map((node,i)=>({["n"+i]:node}));
const anchor=(name)=>({anchor_from:name,anchor_to:name});
const place=(x,y,w,h,layer=1,from="top_left")=>({size:[w,h],offset:[x,y],layer,...anchor(from)});
const panel=(x,y,w,h,list,layer=1,from)=>({type:"panel",...place(x,y,w,h,layer,from),controls:named(list)});
const art=(name,x,y,w,h,layer=1,extra={},from)=>({type:"image",texture:"textures/skipstone/"+name,...place(x,y,w,h,layer,from),...extra});
const plate=(name,x,y,w,h,layer=1,extra={})=>art(name,x,y,w,h,layer,{nineslice_size:4,...extra});
const label=(text,x,y,w,{color=navy,scale=1,align="center",layer=4,font,shadow=false,from}={})=>({type:"label",text,localize:text.startsWith(ns+"."),color,
  font_scale_factor:scale,text_alignment:align,shadow,...place(x,y,w,Math.ceil(10*scale),layer,from),...(font ? {font_type:font} : {})});

const raw={binding_type:"collection",binding_collection_name:"container_items",binding_name:"#hover_text",binding_condition:"always"};
const view=(source_property_name,target_property_name,extra={})=>({binding_type:"view",source_property_name,target_property_name,binding_condition:"always",...extra});
// The lead mark stays in front until the last step: a text that starts with a digit would turn into a number.
const name=view("(#hover_text - '§o' - '§f' - '§r')","#name"),mark="'"+lead+"'";
const cell=(slot,x,y,w,h,node,layer=3,from)=>({type:"stack_panel",...place(x,y,w,h,layer,from),collection_name:"container_items",
  controls:[{cell:{...node,collection_index:slot}}]});
const live=(id,x,y,w,style={})=>cell(fieldSlot(id),x,y,w,Math.ceil(10*(style.scale ?? 1)),{...label("#text",0,0,w,{...style,layer:1,from:undefined}),
  bindings:[raw,name,view("('§r' + #name - "+mark+")","#text")]},style.layer ?? 4,style.from);
const when=(id,value,x,y,w,h,list,layer=3)=>cell(fieldSlot(id),x,y,w,h,{...panel(0,0,w,h,list),visible:false,
  bindings:[raw,name,view("(#name = '"+lead+value+"')","#visible")]},layer);

const ui={namespace:ns};
const anim=(id,anim_type,from,to,duration,easing="linear",next)=>{
  ui[id]={anim_type,from,to,duration,easing,...(next ? {next:ref(next)} : {})};
  return ref(id);
};
anim("curtain","alpha",0,1,.3,"out_quad");
anim("hold","alpha",0,0,.32,"linear","fade");
anim("fade","alpha",0,1,.22,"out_quad");
anim("rise_hold","offset",[0,26],[0,26],.32,"linear","rise");
anim("rise","offset",[0,26],[0,0],.35,"out_back");
anim("quick_fade","alpha",0,1,.12,"out_quad");
anim("quick_rise","offset",[0,8],[0,0],.16,"out_cubic");
anim("pop_up","offset",[0,10],[0,0],.14,"out_back");
anim("pop_stay","alpha",1,1,.55,"linear","pop_out");
anim("pop_out","alpha",1,0,.3,"in_quad");
// The cover slides as a whole. An animated uv squashes the pixels of a tiled picture between two steps.
anim("drift","offset",[0,0],[-64,0],9,"linear","drift");

const details={binding_type:"collection_details",binding_collection_name:"container_items"};
const send=(from,mode)=>({from_button_id:"button."+from,to_button_id:"button.container_auto_place_one",mapping_type:mode,consume_event:true});
const press=(id,x,y,w,h,face,{keys=[],layer=6,focus=true,first=false,sound=true,from}={})=>cell(buttonSlot(id),x,y,w,h,{
  type:"button",...place(0,0,w,h,1),focus_enabled:focus,...(first ? {default_focus_precedence:100} : {}),default_control:"rest",hover_control:"hover",pressed_control:"press",
  ...(sound ? {sound_name:"random.click",sound_volume:.3,sound_pitch:1.2} : {}),
  bindings:[details],
  button_mappings:[...["menu_select","menu_ok"].map(from=>send(from,"pressed")),...keys.map(key=>send(key,"global"))],
  controls:["rest","hover","press"].map(state=>({[state]:panel(0,0,w,h,face(state))}))
},layer,from);
const raised=(tone,w,h,content)=>state=>[plate(tone+"_"+state,0,0,w,h),panel(0,state==="press" ? 1 : 0,w,h-2,content(),3)];
const says=(key,w,h,style)=>()=>[label(key,0,Math.floor((h-10)/2),w,{...style,layer:1})];

// Every way out of the screen ends here: the ids are mapped to one the game does not know.
// menu_select and menu_ok are left alone because the buttons need them.
export const drained=["menu_cancel","menu_exit","menu_inventory_cancel","menu_inventory_drop","menu_inventory_drop_all","menu_secondary_select","menu_tertiary_select",
  "menu_auto_place","menu_tab_left","menu_tab_right","menu_alternate_tab_left","menu_alternate_tab_right","controller_secondary_select","controller_select","controller_start","controller_back",
  "cursor_drop_all","cursor_drop_one","drop_all","drop_one","mobeffects","chat","inventory_left","inventory_right",...Array.from({length:9},(_,i)=>"slot"+(i+1))];
ui.drain={type:"button",size:full,layer:1,focus_enabled:false,consume_hover_events:false,default_control:"a",hover_control:"a",pressed_control:"a",
  button_mappings:drained.map(id=>({from_button_id:"button."+id,to_button_id:"button."+ns+"_drain",mapping_type:"global",scope:"view",consume_event:true})),
  controls:[{a:{type:"panel",size:full}}]};

function swap(id,kind,choices,x,y,w,h,layer,from) {
  const control_ids={},property_bag={"#p":[]};
  for(const [key,target] of Object.entries(choices)) {
    property_bag["#p"+key]=target ? [key] : [];
    if(target) control_ids[key]=ref(target);
  }
  return cell(fieldSlot(id),x,y,w,h,{type:"stack_panel",size:[w,h],factory:{name:ns+"_"+kind,control_ids},property_bag,
    bindings:[raw,name,view("(#name - "+mark+")","#key"),view("('#p' + #key)","#collection_length")]},layer,from);
}
const moving=(anims,node)=>({...node,propagate_alpha:true,alpha:0,disable_anim_fast_forward:true,anims:anims.map(ref)});

// In flight the screen is clear glass: the numbers, and one button over everything.
const popTone={perfect:gold,great:[.6,1,.7],early:[.8,.86,.9],ring:gold,launch_perfect:gold,launch_great:[.6,1,.7],launch_good:white,launch_weak:[.8,.86,.9]};
const popChoices={none:null};
for(const id of pops) for(const side of "ab") {
  const key=id+"_"+side;
  popChoices[key]="pop_"+key;
  ui["pop_"+key]={type:"panel",size:[240,24],controls:[{text:{...label(ns+"."+id.replace("_","."),0,4,240,{color:popTone[id],scale:id==="ring" ? 1.3 : 1.7,shadow:true}),
    disable_anim_fast_forward:true,anims:[ref("pop_up"),ref("pop_stay")]}}]};
}
ui.fly={type:"panel",size:full,controls:named([
  cell(buttonSlot("tap"),0,0,...full,{type:"button",size:full,layer:1,focus_enabled:true,default_focus_precedence:100,default_control:"a",hover_control:"a",pressed_control:"a",
    bindings:[details],button_mappings:["menu_select","menu_ok"].map(from=>send(from,"global")),controls:[{a:{type:"panel",size:full}}]},1),
  art("shade",0,0,"100%",70,1,{keep_ratio:false},"top_middle"),
  panel(0,8,240,60,[
    live("distance",0,0,240,{color:white,scale:2.4,shadow:true}),
    live("speed",0,27,240,{color:[.8,.94,1],scale:.9,shadow:true})
  ],2,"top_middle"),
  panel(8,8,86,20,[plate("chip",0,0,86,20),art("coin",5,4,12,12,2),live("coins",22,6,58,{color:gold,align:"left"})],2,"top_left"),
  panel(-8,8,86,20,[plate("chip",0,0,86,20),live("best",4,6,78,{color:white,scale:.9})],2,"top_right"),
  swap("pop","pop",popChoices,0,-44,240,24,3,"center"),
  live("combo",0,-22,240,{color:gold,scale:1.1,shadow:true,from:"center"}),
  panel(0,-14,230,18,[plate("chip",0,0,230,18),label(ns+".hint",0,4,230,{color:white,scale:.9})],2,"bottom_middle")
])};

const [W,H]=[300,186];
const cover=anims=>{
  const sea={...art("sea",0,0,"100% + 64px","100%",1,{tiled:true,keep_ratio:false,uv_size:[64,64]}),disable_anim_fast_forward:true,anims:[ref("drift")]};
  const node=panel(0,0,...full,[sea]);
  return anims ? moving(anims,node) : node;
};
const window=(anims,list)=>moving(anims,panel(0,0,W,H,[plate("panel",0,0,W,H),...list],5,"center"));
const coinTag=(id,x,y,w)=>[plate("dark",x,y,w,18,2),art("coin",x+5,y+3,12,12,3),live(id,x+21,y+5,w-26,{color:gold,align:"left"})];
ui.result={type:"panel",size:full,controls:named([cover(["curtain"]),window(["hold","rise_hold"],[
  label(ns+".result",14,13,140,{align:"left",color:brown}),
  live("total",14,27,140,{align:"left",scale:2.6}),
  when("record","y",14,55,140,12,[label(ns+".record",0,1,140,{align:"left",color:red,scale:.9})]),
  ...["distance","skips","rings","combo"].flatMap((id,i)=>[
    plate("row",158,13+i*18,128,16,2),label(ns+".part."+id,164,17+i*18,60,{align:"left",scale:.85,color:brown}),live("value_"+id,214,17+i*18,66,{align:"right",scale:.85})]),
  plate("dark",14,90,272,34,2),label(ns+".earned",26,102,110,{align:"left",color:white}),
  art("coin",172,95,24,24,3),live("earned",202,97,80,{align:"left",color:gold,scale:2}),
  live("unlock",14,128,272,{color:green,scale:.9}),
  press("rest",14,144,58,28,raised("grey",58,28,says(ns+".rest",58,26,{color:white}))),
  press("shop",78,144,92,28,raised("blue",92,28,says(ns+".shop",92,26))),
  press("retry",176,144,110,28,raised("green",110,28,says(ns+".retry",110,26)),{first:true})
])])};
const faded=[.55,.5,.42];
ui.shop={type:"panel",size:full,controls:named([cover(),window(["quick_fade","quick_rise"],[
  label(ns+".upgrades",14,11,90,{align:"left",scale:1.2}),...coinTag("wallet",100,7,80),
  ...Object.keys(upgrades).flatMap((id,i)=>{
    const y=29+i*23;
    return [
      plate("row",14,y,166,21,2),art(id,18,y+4,12,12,3),label(ns+".up."+id,34,y+3,60,{align:"left",scale:.95}),label(ns+".does."+id,34,y+12,92,{align:"left",scale:.55,color:brown}),
      live("level_"+id,84,y+3,34,{align:"right",scale:.75,color:brown}),
      press("buy_"+id,122,y+1,57,19,state=>[
        ...raised("cream",57,19,()=>[])(state)]),
      when("can_"+id,"yes",122,y+1,57,19,[plate("green_rest",3,3,51,12)],8),
      when("can_"+id,"no",122,y+1,57,19,[plate("grey_rest",3,3,51,12)],8),
      when("can_"+id,"yes",126,y+4,10,10,[art("coin",0,0,9,9)],10),when("can_"+id,"no",126,y+4,10,10,[art("coin",0,0,9,9)],10),
      live("cost_"+id,136,y+5,38,{scale:.85,layer:10})
    ];
  }),
  label(ns+".skins",190,11,96,{align:"left",scale:1.2}),
  ...skins.flatMap(({id},i)=>{
    const y=29+i*38;
    return [press("skin_"+id,190,y,96,36,raised("cream",96,36,()=>[art("skin_"+id,4,2,32,32,1),label(ns+".skin."+id,38,6,55,{align:"left",scale:.9,layer:1})])),
      live("skinText_"+id,228,y+19,55,{align:"left",scale:.75,layer:10,color:brown}),
      when("skin_"+id,"on",191,y+1,94,34,[art("green_rest",86,2,6,6)],10),
      when("skin_"+id,"lock",194,y+2,32,32,[{type:"image",texture:"textures/ui/White",color:[1,.973,.902],alpha:.7,...place(0,0,32,32,1)}],9)];
  }),
  press("back",14,149,80,26,raised("blue",80,26,says(ns+".back",80,24))),
  press("retry",176,149,110,26,raised("green",110,26,says(ns+".retry",110,24)),{first:true})
])])};

ui.empty={type:"panel",size:[18,18]};
ui.overlay={type:"panel",size:full,layer:1,$title:"$container_title",controls:[{host:{type:"panel",size:full,ignored:"(not ($title = '"+screenTitle+"'))",controls:[
  {entity_ui_hide_vanilla:{type:"panel",size:[0,0],property_bag:{"#entity_ui_vanilla_visible":false}}},
  {glass:{type:"input_panel",size:full,modal:true,layer:1,controls:[
    {sync:{type:"grid",size:[162,54],layer:1,grid_rescaling_type:"horizontal",maximum_grid_items:27,collection_name:"container_items",grid_item_template:ns+".empty"}},
    {["drain"+ref("drain")]:{}},
    {screens:{type:"panel",size:full,layer:3,controls:named([swap("view","view",{wait:null,fly:"fly",result:"result",shop:"shop"},0,0,...full,3)])}}
  ]}}
]}}]};

// The container screen darkens the world behind it. In flight that world is the picture.
ui.backdrop={type:"panel",size:full,$title:"$container_title",controls:[{"dark@common.screen_background":{ignored:"($title = '"+screenTitle+"')"}}]};

const insert=(array_name,value)=>({modifications:[{array_name,operation:"insert_back",value:[value]}]});
const hide=insert("bindings",view("#entity_ui_vanilla_visible","#visible",{source_control_name:"entity_ui_hide_vanilla"}));
const inject=insert("controls",{["skipstone_overlay"+ref("overlay")]:{}});
export const files={
  skipstone:ui,
  chest_screen:{namespace:"chest",small_chest_panel:inject,"small_chest_panel/root_panel":hide,"small_chest_panel/container_gamepad_helpers":hide,
    small_chest_screen:insert("variables",{requires:"$desktop_screen","$screen_bg_content":ns+".backdrop"})},
  pocket_containers:{namespace:"pocket_containers",panel:inject,"panel/container_gamepad_helpers":hide,header_area:hide,background_panel:hide,half_screen:hide},
  _ui_defs:{ui_defs:["ui/skipstone.json"]}
};
export function writeUI() {
  const out=new URL("./build/rp/ui/",import.meta.url);
  fs.mkdirSync(out,{recursive:true});
  for(const [id,body] of Object.entries(files)) fs.writeFileSync(new URL(id+".json",out),JSON.stringify(body));
}
