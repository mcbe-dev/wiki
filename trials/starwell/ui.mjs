import fs from "node:fs";
import {fileURLToPath} from "node:url";
import {virtualIndex,startSlot,startID} from "./scripts/layout.js";
import {cells,palettes,sheets} from "./planet.mjs";
import {amountWidth,crossingMs,flightRange,idleImpact,impactWidth,lanes} from "./scripts/game.js";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
const path="build/rp/ui/",ns="starwell";
fs.mkdirSync(path,{recursive:true});
const write=(n,v)=>fs.writeFileSync(path+n+".json",JSON.stringify(v));
const full=["100%","100%"], ink="0a1026", panel="101c37", edge="2d4566", teal="65f7ce", white="f3f7ff", blue="a4bfdb", gold="ffcf61", violet="d58bff", red="ff5a5a", dim="4a5f8a";
const rgb=c=>c.match(/../g).map(v=>parseInt(v,16)/255);
const child=(a)=>a.map((o,i)=>({["n"+i]:o}));
const base=(type,x,y,w,h,layer)=>({type,size:[w,h],offset:[x,y],layer});
const group=(x,y,w,h,items,l=1)=>({...base("panel",x,y,w,h,l),controls:child(items)});
const img=(id,x,y,w,h,l=1)=>({...base("image",x,y,w,h,l),texture:"textures/starwell/"+id});
const box=(c,x,y,w,h,l=1,alpha=1)=>({...base("image",x,y,w,h,l),texture:"textures/ui/White",color:rgb(c),alpha});
const plate=(c,x,y,w,h,l=1,alpha=1)=>({...img("plate",x,y,w,h,l),color:rgb(c),alpha,nineslice_size:3});
const surface=(rim,fill,w,h)=>[plate(rim,0,0,w,h),plate(fill,0,0,w-2,h-2,2),box(white,0,2-h/2,w-8,1,3,.13)];
const label=(text,x,y,w=140,c=white,scale=1,l=4)=>({...base("label",x,y,w,13,l),text,color:rgb(c),
  localize:text.startsWith("starwell."),font_scale_factor:scale,text_alignment:"center",shadow:false});
const bind=(source_property_name,target_property_name="#visible")=>({binding_type:"view",source_property_name,target_property_name,binding_condition:"always"});
const raw={binding_type:"collection",binding_collection_name:"container_items",binding_name:"#hover_text",binding_condition:"always"};
const clean="(#hover_text - '§o' - '§f' - '§r')";
const slot=(i,x,y,w,h,node,l=3)=>({...base("stack_panel",x,y,w,h,l),collection_name:"container_items",
  controls:[{v:{...node,collection_index:i}}]});
function live(i,x,y,w,c=white,scale=1,l=4,shadow=false) {
  return slot(i,x,y,w,14,{...label("#text",0,0,w,c,scale,1),shadow,bindings:[raw,bind("(('§r' + #hover_text) - '§o' - '§f')","#text")]},l);
}
function when(i,val,x,y,w,h,items,l=3) {
  return slot(i,x,y,w,h,{...group(0,0,w,h,items),visible:false,bindings:[raw,bind("(('x' + "+clean+") = 'x"+val+"')")]},l);
}
// Cell 85 joins every on/off token. A token is present when removing it changes the text.
function has(token,x,y,w,h,items,l=3) {
  return slot(85,x,y,w,h,{...group(0,0,w,h,items),visible:false,
    bindings:[raw,bind(clean,"#all"),bind("(#all - '"+token+"')","#rest"),bind("(not (#all = #rest))")]},l);
}
function affordable(bit,x,y,w,h,items,l=3) {
  const values=Array.from({length:16},(_,v)=>v).filter(v=>v>>bit&1);
  return slot(33,x,y,w,h,{...group(0,0,w,h,items),visible:false,
    bindings:[raw,bind("('x' + "+clean+")","#mask"),bind("("+values.map(v=>"(#mask = 'x"+v+"')").join(" or ")+")")]},l);
}
function progress(i,x,y,w,h,color,clip_direction="left") {
  return slot(i,x,y,w,h,{...box(color,0,0,w,h),clip_direction,clip_pixelperfect:false,keep_ratio:false,bindings:[raw,bind("(("+clean+" - 0) * .01)","#clip_ratio")]},7);
}
const action=(id,mode="global")=>({from_button_id:"button."+id,to_button_id:"button.container_auto_place",mapping_type:mode,consume_event:true});
function button(i,x,y,w,h,face,keys=[]) {
  return slot(i,x,y,w,h,{...base("button",0,0,w,h,1),focus_enabled:false,
    default_control:"normal",hover_control:"hover",pressed_control:"press",
    bindings:[{binding_type:"collection_details",binding_collection_name:"container_items"}],
    button_mappings:[action("menu_select","pressed"),...keys.map(k=>action(k))],
    controls:["normal","hover","press"].map((k,t)=>({[k]:group(0,t===2?1:0,w,h,face(t))}))},8);
}
const keys=["menu_cancel","menu_inventory_cancel"];
const art=(id,w,h)=>img(id,0,0,w,h);
const sky=[box(ink,0,0,2500,1600),img("sky",0,0,640,360,2)];
const sw={namespace:ns,empty:{type:"panel",size:[18,18]}};
// Chains run entirely on the client. Hold the first value through the delay.
function motion(id,anim_type,from,to,duration,easing="out_cubic",delay=0) {
  const ref="@starwell."+id;
  sw[id]={anim_type,from,to,duration,easing};
  if(!delay) return ref;
  sw[id+"_hold"]={anim_type,from,to:from,duration:delay,next:ref};
  return ref+"_hold";
}
const animate=(node,...anims)=>({...node,propagate_alpha:true,disable_anim_fast_forward:true,anims});
function arrive(name,items,x,y,delay=0,duration=.24,layer=3) {
  return animate({...group(0,0,380,210,items,layer),alpha:0},
    motion(name+"_slide","offset",[x,y],[0,0],duration,"out_cubic",delay),
    motion(name+"_in","alpha",0,1,duration*.75,"out_quad",delay));
}
// A factory recreates only the subtree whose key changed. Identical keys leave
// time-based animation and focus alone while other inventory fields refresh.
const templates=new Set();
function swap(index,name,choices,layer=3,extract=[bind(clean,"#key")]) {
  const control_ids={},property_bag={"#p":[],"#pidle":[]};
  for(const [key,id] of Object.entries(choices)) {
    property_bag["#p"+key]=id?["K"+key]:[];
    if(!id) continue;
    templates.add(id);
    control_ids["K"+key]="@starwell."+id;
  }
  return slot(index,0,0,380,210,{type:"stack_panel",size:[380,210],
    factory:{name:"sw_"+name,control_ids},property_bag,
    bindings:[raw,...extract,bind("('#p' + #key)","#collection_length")]},layer);
}
for(const [name,dist,duration] of [["bob",3,1.3],["float",4,1.8]]) {
  for(let i=0;i<2;i++) sw[name+i]={anim_type:"offset",duration,easing:"in_out_sine",
    from:[0,i?dist:-dist],to:[0,i?-dist:dist],next:"@starwell."+name+(1-i)};
}
const bob=(id,x,y,w,h,l=4)=>group(x,y,w,h,[{...art(id,w,h),anims:["@starwell.bob0"]}],l);
const touch=node=>({...node,ignored:"(not $touch)"});
const desktop=node=>({...node,ignored:"$touch"});
const head={binding_name:"#hud_title_text_string",binding_condition:"always"};
const titleIs=id=>"(#hud_title_text_string = 'SW:"+id+"')";
const titleMode=(id,items)=>({...group(0,0,...full,items,5),bindings:[head,bind(titleIs(id))]});
// flip_book reads one row only, so a grid sheet needs one held uv step per cell.
for(const [name,spec] of Object.entries(sheets)) {
  const steps=cells(spec);
  steps.forEach((at,i)=>sw[name+i]={anim_type:"uv",from:at,to:at,duration:spec.seconds/steps.length,
    next:"@starwell."+name+(i+1)%steps.length});
}
sw.glowUp={anim_type:"alpha",from:.72,to:1,duration:2.1,easing:"in_out_sine",next:"@starwell.glowDown"};
sw.glowDown={anim_type:"alpha",from:1,to:.72,duration:2.1,easing:"in_out_sine",next:"@starwell.glowUp"};
const haze=[["ffffff",.92],["d9785a",.5],["ffe7ff",.4],["ffffff",.6]];
// Percentages are cut below the exact ratio because images round their width up to a whole pixel.
const share=(part,whole)=>Math.floor(part/whole*1e6)/1e4+"%";
function planet(k,x,y,w,h,l) {
  const layer=(id,[a,b],n,props)=>({...img(id,0,0,share(a,186),share(b,144),n),keep_ratio:false,...props});
  const turning=(id,name,n,props)=>layer(id,sheets[name].size,n,
    {uv:"@starwell."+name+"0",uv_size:sheets[name].size,disable_anim_fast_forward:true,...props});
  const dust={color:rgb(palettes[k][5])},belt="ring"+(k===3?1:0);
  return group(x,y,w,h,[
    layer("aura",[150,144],1,{color:rgb(palettes[k][4]),anims:["@starwell.glowUp"]}),
    turning(belt,"back",2,dust),
    turning("globe"+k,"globe",3),
    turning("cloud","cloud",4,{color:rgb(haze[k][0]),alpha:haze[k][1]}),
    turning(belt,"front",5,dust)
  ],l);
}
const planetStart={desktop:[-102,0,220,170],touch:[-86,-22,177,137]};
const titleArt=[
  planet(0,...planetStart.desktop,3),bob("rocket",-151,40,32,28,9),
  img("word",83,-39,141,24,4),label("starwell.title",83,-12,160,white,1.25),
  label("starwell.tagline",83,10,178,blue,.88)
];
// The native Open control in the recorded mobile layout is centred at ~80% height.
// Give it a clear lane. Neither the prompt nor its chevron handles input.
const mobileArt=[
  planet(0,...planetStart.touch,3),bob("rocket",-128,9,26,23,9),
  img("word",72,-48,141,24,4),label("starwell.title",72,-22,163,white,1.21),
  label("starwell.tagline",72,-1,181,blue,.87)
];
const mobilePrompt=touch(group(0,"29% - 30px",200,28,[
  box("396a7c",-72,0,34,1),box("396a7c",72,0,34,1),
  label("starwell.touchopen",0,0,113,teal,1.04),
  animate(group(0,0,15,7,[...[-1,1].flatMap(d=>[0,1,2].map(i=>box(teal,d*(5-2*i),2*i,3,2)))]),
    motion("pointDown","offset",[0,9],[0,12],.56,"in_out_sine"))
]));
sw.pointDown.next=motion("pointUp","offset",[0,12],[0,9],.56,"in_out_sine");
sw.pointUp.next="@starwell.pointDown";
const title=group(0,0,...full,[
  ...sky,desktop(group(0,0,380,210,titleArt)),touch(group(0,0,380,210,mobileArt)),
  titleMode("launch",[
    desktop(box(teal,83,40,140,24,4)),desktop(label("starwell.start",83,42,140,ink,1,5)),
    desktop(label("starwell.settingshint",83,66,170,blue,.95)),
    mobilePrompt,touch(label("starwell.touchhint",72,14,174,blue,.8))
  ]),
  titleMode("options",[label("starwell.touchpause",72,16,178,gold),label("starwell.touchreturn",0,"29% - 28px",210,blue,.9)]),
  titleMode("ready",[desktop(label("starwell.loading",83,40,160,teal)),touch(label("starwell.loading",0,41,160,teal))]),
  titleMode("pause",[touch(label("starwell.touchpause",83,34,174,gold)),desktop(label("starwell.settingshint",83,34,172,gold)),
    label("starwell.vreturn",83,51,174,teal,.93)])
]);
const titleVisible="("+["launch","options","ready","pause"].map(titleIs).join(" or ")+")";
sw.launch={...title,layer:78,bindings:[head,bind(titleVisible)]};
const mod=(array_name,value)=>({modifications:[{array_name,operation:"insert_back",value}]});
write("hud_screen",{namespace:"hud",
  hud_title_text:mod("bindings",[head,bind("(not "+titleVisible+")")]),
  root_panel:mod("controls",[{sw_factory:{type:"panel",size:full,factory:{
    name:"hud_title_text_factory",control_ids:{hud_title_text:"hud_title_text@starwell.launch"}
  }}}])});
const points=[[-94,-2],[-126,-28],[-64,-31],[-126,28],[-65,25]];
const craft=(i,[x,y])=>[
  // Each position has a single state. Never mask a blue crystal with an opaque tile.
  has("b"+i,x,y,16,16,[art("shard",16,16)],5),
  has("g"+i,x,y,46,46,[art("halo",46,46),img("ore",0,0,22,22,4)],6),
  has("l"+i,x,y,28,28,[art("alarm",24,24)],7),
  has("p"+i,x,y,44,44,[{...art("wave",44,44),color:rgb(violet),anims:["@starwell.pulseUp"]},img("prism",0,0,24,24,4)],7),
  button(i,x,y,34,34,t=>t?[img("aim",0,0,t===1?34:26,t===1?34:26)]:[])
];
const toolColor=[teal,gold,"c79aff"],cardY=j=>-40+31*j;
function card(j) {
  const x=100,y=cardY(j),c=toolColor[j];
  return [button(5+j,x,y,162,29,t=>[
    ...surface(t?c:edge,t===2?"28405d":t?"203350":panel,162,29),
    plate(ink,-65,0,25,23,3,.7),img(["drone","lens","core"][j],-65,0,20,20,4)
  ]),
  live(27+j,x-9,y-4,92,white,1,16),live(44+j,x-9,y+8,92,blue,.88,16),
  affordable(j,x+57,y,42,19,[plate(c,0,0,42,19,1,.34)],13),
  live(30+j,x+57,y+2,42,white,1,16)];
}
// The shard drift and gravity are independent so chips arc past the point of impact.
const flashes={},rewards=[];
const fade=motion("gainFade","alpha",1,0,.2,"in_quad",.3);
const shockSize=motion("shockSize","size",[6,6],[51,51],.25);
const shockFade=motion("shockFade","alpha",.93,0,.26,"out_quad");
const chipMotion=Array.from({length:12},(_,i)=>{
  const a=(i+.17)*Math.PI/6,r=[34,21,29,18,32,26][i%6],time=.3+(i%4)*.045;
  return [
    motion("drift"+i,"offset",[0,0],[Math.round(r*Math.cos(a)),Math.round(r*Math.sin(a))-9],time,"out_quad"),
    motion("fall"+i,"offset",[0,0],[0,14+i%4*4],time,"in_quad"),
    motion("fizzle"+i,"alpha",1,0,time*.54,"in_quad",time*.46)
  ];
});
const tints=["blue","gold","lava","viol"];
for(const tint of tints) {
  sw["burst_"+tint]=group(0,0,1,1,[
    animate(img("shock",0,0,12,12),shockSize,shockFade),
    animate(group(0,0,1,1,[box(white,0,0,4,27),box(white,0,0,29,4)]),shockFade),
    ...chipMotion.map(([drift,fall,fade],i)=>{
      const bit=i%3===1 ? box(white,0,0,3,3) : img("chip_"+tint,0,0,i%2?5:7,i%2?6:8);
      return animate(group(0,0,1,1,[animate(bit,fall)]),drift,fade);
    })
  ]);
}
// EXP-08/12: isolate this field, excluding the unique first byte of each lane.
// EXP-59: a run of closing parentheses leaves a group open, so each step is its own binding.
function field(j,width) {
  return [bind(clean,"#all"),bind("('%."+(j*width+1)+"s' * #all)","#head"),
    bind("(#all - #head)","#rest"),bind("('%."+(width-1)+"s' * #rest)","#key")];
}
for(const [j,lane] of [...lanes].entries()) {
  const hits={[idleImpact]:null}, dx=[0,-16,15,-9,8][j];
  const rise=motion("rise"+lane,"offset",[0,-6],[dx,-34-j%2*6],.51,"out_quad");
  const amount="amount"+lane, reader="amount_reader"+lane;
  // BND-07: read the amount outside the factory. A label created with the burst
  // stays blank when it reads the slot itself.
  rewards.push({...base("stack_panel",0,0,1,1,1),collection_name:"container_items",
    controls:[{[reader]:{type:"panel",size:[1,1],collection_index:41,
      bindings:[raw,...field(j,amountWidth),bind("(('§r' + #key) - '_')","#amount")]}}]});
  const number={...label("#text",0,0,60,"fff3a6",1.03,8),shadow:true,
    bindings:[{...bind("#amount","#text"),source_control_name:reader}]};
  templates.add(amount);
  sw[amount]=animate(group(0,0,60,12,[number],8),rise,fade);
  for(const tint of tints) points.forEach(([x,y],i)=>{
    const id="gain_"+lane+tint+i;
    const impact=group(x,y,1,1,[]);
    impact.controls=[{["chips@starwell.burst_"+tint]:{}},{["value@starwell."+amount]:{}}];
    sw[id]=group(0,0,380,210,[impact]);
    for(let k=0;k<2;k++) hits["P"+i+tint+k]=id;
  });
  rewards.push(swap(40,"impact"+lane,hits,25,field(j,impactWidth)));
}
const upgradeFlash=motion("upgradeFlash","alpha",.63,0,.42);
for(let i=0;i<3;i++) {
  sw["upgrade"+i]=group(0,0,380,210,[animate(plate(toolColor[i],100,cardY(i),162,29),upgradeFlash)]);
  for(let k=0;k<2;k++) flashes["U"+i+k]="upgrade"+i;
}
sw.catchLight=group(0,0,380,210,[group(22,-96,1,1,[animate(img("shock",0,0,10,10),shockSize,shockFade)])]);
flashes.C0=flashes.C1="catchLight";
sw.ignite=group(0,0,380,210,[group(-94,-2,1,1,[animate(img("wave",0,0,20,20),
  motion("igniteSize","size",[20,20],[164,164],.45),motion("igniteFade","alpha",1,0,.45,"in_quad"))])]);
flashes.B0=flashes.B1="ignite";
sw.cashIn=group(0,0,380,210,[0,.12].map((delay,k)=>group(-94,-2,1,1,[animate({...img("wave",0,0,20,20),color:rgb(violet)},
  motion("cashSize"+k,"size",[20,20],[150,150],.38,"out_cubic",delay),motion("cashFade"+k,"alpha",1,0,.38,"in_quad",delay))])));
flashes.V0=flashes.V1="cashIn";
const slotX=j=>40+40*j,talentAt=k=>[k%2?141:59,-14+43*Math.floor(k/2)],researchY=j=>28+j*26;
const refused=motion("refused","alpha",.45,0,.45,"in_quad");
const highlights={
  D:[red,-94,67,178,18,refused],G:[gold,-94,90,178,25],H:[gold,100,66,162,60],
  ...Object.fromEntries([0,1,2,3,4,5].map(k=>["L"+k,[gold,...talentAt(k),80,40]])),
  ...Object.fromEntries([0,1,2].map(j=>["M"+j,[teal,100,researchY(j),162,23]])),
  ...Object.fromEntries([0,1,2,3].map(j=>["K"+j,[teal,slotX(j),-33,38,42]]))
};
for(const [key,[color,x,y,w,h,fading=upgradeFlash]] of Object.entries(highlights)) {
  sw["glint"+key]=group(0,0,380,210,[animate(plate(color,x,y,w,h),fading)]);
  for(let k=0;k<2;k++) flashes[key+k]="glint"+key;
}
const bannerIn=motion("bannerIn","alpha",0,1,.2,"out_quad");
sw.bannerIn.next=motion("bannerOut","alpha",1,0,.4,"in_quad",.8);
for(let z=1;z<4;z++) {
  sw["arrival"+z]=group(0,0,380,210,[
    group(-94,-2,1,1,[animate({...img("wave",0,0,20,20),color:rgb(palettes[z][4])},"@starwell.igniteSize","@starwell.igniteFade")]),
    animate(group(-94,-70,180,21,[plate(ink,0,0,180,21),box(gold,0,-10,168,1,2),box(gold,0,10,168,1,2),
      label("starwell.zone."+z,0,2,176,gold,1.4)]),bannerIn)
  ]);
  for(let k=0;k<2;k++) flashes["Z"+z+k]="arrival"+z;
}
const streak=(d,v)=>[
  ...[0,1,2,3,4,5].flatMap(i=>{
    const x=(7+i*4)*d,y=-(2+i)*v;
    return [box("ff723d",x,y,5,8-i,1,.6-.07*i),box(i<3?"fff1ab":"ffbf47",x,y,5,4-Math.floor(i/2),2,1-i*.13)];
  }),
  ...[[13,10,3],[19,-1,4],[22,11,2],[28,3,2]].map(([x,y,w])=>box("ffe289",x*d,-y*v,w,1,2,.87))
];
const cometIn=motion("cometIn","alpha",0,1,.16,"out_quad");
sw.cometIn.next=motion("cometOut","alpha",1,0,.18,"in_quad",crossingMs/1000-.34);
for(let i=0;i<4;i++) {
  const d=i%2?-1:1,v=i>=2?-1:1;
  // The full button (not just its face) is a child of the travelling panel.
  const fly=motion("fly"+i,"offset",[62*d,-16*v],[-62*d,16*v],crossingMs/1000,"linear");
  const target=button(42+i%2,0,0,42,38,t=>[
    img("halo",0,0,t?42:37,t?42:37,3),img("comet",0,0,t?27:23,t?27:23,4),
    plate(ink,0,15,42,8,5,.7),label("starwell.cometbonus",0,17,54,gold,.72,6)
  ]);
  // Fit the entire hit rectangle and the trailing sparks inside the planet.
  const spacer={type:"panel",size:[186,flightRange],collection_index:63,
    bindings:[raw,bind("("+clean+" - 0)","#size_binding_y_absolute")]};
  const path=group(0,0,186,110,[animate(group(0,0,42,38,[...streak(d,v),target]),fly,cometIn)]);
  sw["cross"+i]=group(0,0,380,210,[{...base("stack_panel",-94,-2,186,110+2*flightRange,1),
    orientation:"vertical",collection_name:"container_items",controls:child([spacer,path])}]);
}
const passing=swap(47,"passing",{0:null,1:"cross0",2:"cross1",3:"cross2",4:"cross3"},35);
const accent=swap(48,"accent",flashes,21);
function tab(j) {
  const x=39.5+41*j;
  return group(x,-69,39,20,[
    button([49,50,51,95][j],0,0,39,20,t=>[plate(t?"28526a":panel,0,0,39,20)]),
    when(59,j,0,0,39,20,[plate("235663",0,0,39,20),box(teal,0,9,33,2,2)],14),
    j===1?live(82,0,1,39,white,.9,18):label("starwell."+["gear","","archive","star"][j],0,1,39,white,.9,18),
    ...(j?[has(["","f1","m9","t1"][j],15,-6,5,5,[{...box(gold,0,0,4,4),anims:["@starwell.glowUp"]}],19)]:[])
  ],10);
}
function tile(i,x,y,w,h,c) {
  return button(i,x,y,w,h,t=>surface(t?white:c,t?"294367":panel,w,h));
}
function constellation() {
  const icons=["clock","ore","comet","core","drone","rocket"];
  return [
    group(100,-46,162,19,surface(edge,panel,162,19),1),
    has("t1",62,-46,86,15,[{...plate(gold,0,0,86,15),anims:["@starwell.claimUp"]}],6),
    live(112,62,-44,84,gold,.95,8),live(113,143,-44,72,blue,.88,8),
    plate(ink,100,99,162,13,1,.6),
    ...icons.flatMap((icon,k)=>{
      const [x,y]=talentAt(k);
      return [tile(100+k,x,y,80,40,edge),img(icon,x-28,y-9,16,16,16),
        label("starwell.talent."+k,x+9,y-9,58,white,.95,16),
        label("starwell.effect."+k,x,y+4,78,blue,.8,16),live(106+k,x,y+14,76,gold,.88,16)];
    }),
    label("starwell.pointhint",100,100,164,blue,.83)
  ];
}
function expedition() {
  return [
    group(100,-19,162,70,surface(edge,panel,162,70),0),
    img("radar",38,-34,28,28,4),
    live(60,113,-43,124,white,1.02),
    live(61,113,-29,136,blue,.87),
    live(81,100,-15,150,gold,.85),
    tile(52,100,4,150,22,teal),live(62,100,6,150,teal,.92,16),
    has("x1",100,4,150,22,[plate(red,0,0,150,22,1,.35)],13),
    box(ink,100,27,162,18,1,.64),
    label("starwell.expedition",53,29,75,white,.97),live(70,143,29,86,gold,.87),
    when(64,0,100,66,162,62,[
      ...[0,1].flatMap(j=>{const x=j?41:-41;return [
        tile(53+j,x,0,78,60,j?gold:teal),
        img(j?"crate":"arrow",x,-13,21,21,15),
        live(65+j,x,5,78,white,.9,16),
        live(86+j,x,19,78,j?gold:teal,.76,16)
      ];})
    ]),
    when(64,1,100,66,162,62,[
      ...surface(edge,panel,162,60),bob("rocket",-56,0,28,28),live(67,20,-14,116),
      live(68,20,1,120,gold),box(edge,20,16,102,3,4),progress(69,20,16,102,3,teal)
    ]),
    when(64,2,100,66,162,62,[
      tile(55,0,0,162,60,gold),img("crate",-57,0,28,28,15),live(84,19,-10,121,blue,.91,16),
      label("starwell.claim",19,10,118,gold,1.12,17)
    ])
  ];
}
function archive() {
  return [group(100,-31,162,47,surface(edge,panel,162,47),0),
    ...[0,1,2,3].flatMap(j=>{
      const x=slotX(j);
      return [button(120+j,x,-31,38,42,t=>t?[plate("28526a",0,0,38,42)]:[]),
        has("e"+j,x,-31,38,42,[plate(teal,0,0,38,42),plate("1c4652",0,0,36,40,2)],14),
        {...img("artifact"+j,x,-37,22,22,16),color:rgb(dim)},has("k"+j,x,-37,22,22,[art("artifact"+j,22,22)],17),
        live(71+j,x,-17,38,blue,.77,18)];
    }),
    box(ink,100,4,162,20,1,.64),plate(ink,100,98,162,13,1,.6),
    img("chip",32,4,16,16,4),live(70,75,6,75,gold,.91),label("starwell.permanent",142,6,74,white,.94),
    ...[0,1,2].flatMap(j=>{
      const y=researchY(j);
      return [tile(56+j,100,y,162,23,edge),img(["drone","lens","clock"][j],34,y,17,17,16),
        has("m"+j,157,y,42,17,[plate(gold,0,0,42,17,1,.3)],14),
        live(75+j,91,y+2,97,white,.89,17),live(78+j,157,y+2,44,gold,.92,17)];
    }),
    live(83,100,99,164,blue,.83)
  ];
}
function planetEntry(profile,i) {
  const [x,y,w,h]=planetStart[profile];
  const settle=motion(profile+"Settle","size",[w,h],[186,144],.38);
  const orbitIn=motion(profile+"Orbit","offset",[x,y],[-94,-2],.38);
  return animate(planet(i,-94,-2,186,144,1),settle,orbitIn);
}
for(let i=0;i<4;i++) {
  const drift={...group(0,0,640,360,[{...img("mist",0,0,680,382,0),color:rgb(palettes[i][3])}],0),anims:["@starwell.driftOut"]};
  sw["sector"+i]=group(0,0,380,210,[drift,desktop(planetEntry("desktop",i)),touch(planetEntry("touch",i))]);
}
const launch=[
  button(8,100,81,162,40,t=>[...surface(t?teal:edge,t?"1c4652":"132e42",162,40)]),
  affordable(3,100,81,162,40,[plate(teal,0,0,162,40,1,.3)],13),img("rocket",38,78,22,22,16),
  live(22,112,74,122,white,1.05,16),live(21,112,86,117,teal,.9,16),
  box(edge,100,94,146,3,15),{...progress(20,100,94,146,3,teal),layer:16}
];
const bulk=[
  button(96,100,48,162,20,t=>surface(t?white:edge,t?"203350":ink,162,20)),
  live(97,68,50,92,white,.9,16),label("starwell.bulkhint",145,50,66,blue,.8,16)
];
sw.gearView=group(0,0,380,210,[
  ...[0,1,2].map(i=>arrive("tool"+i,card(i),30,0,i*.045,.22)),
  arrive("bulkPlate",bulk,30,0,.135,.22),
  arrive("launchPlate",launch,0,15,.16,.23)
]);
sw.starView=arrive("constellation",constellation(),25,0,.045,.23);
sw.driftOut={anim_type:"offset",from:[-14,-6],to:[14,6],duration:17,easing:"in_out_sine",next:"@starwell.driftBack"};
sw.driftBack={anim_type:"offset",from:[14,6],to:[-14,-6],duration:17,easing:"in_out_sine",next:"@starwell.driftOut"};
sw.waveSize={anim_type:"size",from:[90,90],to:[126,126],duration:.8,easing:"out_quad",next:"@starwell.waveSize"};
sw.waveFade={anim_type:"alpha",from:.8,to:0,duration:.8,easing:"linear",next:"@starwell.waveFade"};
sw.pulseUp={anim_type:"alpha",from:.35,to:1,duration:.34,easing:"in_out_sine",next:"@starwell.pulseDown"};
sw.pulseDown={anim_type:"alpha",from:1,to:.35,duration:.34,easing:"in_out_sine",next:"@starwell.pulseUp"};
sw.claimUp={...sw.pulseUp,from:.12,to:.3,duration:.6,next:"@starwell.claimDown"};
sw.claimDown={...sw.pulseDown,from:.3,to:.12,duration:.6,next:"@starwell.claimUp"};
const surge=has("o1",-94,-2,186,144,[
  {...img("aura",0,0,150,144),color:rgb(gold),anims:["@starwell.pulseUp"]},
  {...img("wave",0,0,90,90,2),color:rgb(gold),anims:["@starwell.waveSize","@starwell.waveFade"]}
],3);
const reactor=[
  has("c1",-17,38,60,60,[{...art("halo",60,60),anims:["@starwell.pulseUp"]}],7),
  button(93,-17,38,34,34,t=>surface(t?gold:edge,t===2?"28405d":panel,34,34)),
  {...progress(94,-17,38,30,30,"c98a2b","down"),layer:13},
  img("bolt",-17,38,18,22,17),
  plate(ink,-17,14,44,9,16,.85),label("starwell.overcharge",-17,16,46,blue,.72,17),
  has("c1",-17,14,46,13,[plate(ink,0,0,44,9),label("starwell.overcharge",0,2,46,gold,.72,2)],18)
];
const mission=[
  button(91,-94,90,178,25,t=>[...surface(t?gold:edge,t?"203350":panel,178,25)]),
  has("r1",-94,90,178,25,[{...plate(gold,0,0,178,25),anims:["@starwell.pulseUp"]},plate("4a4226",0,0,174,21,2)],13),
  img("chip",-172,87,14,14,17),live(98,-172,99,22,gold,.78,18),live(18,-86,89,150,white,.95,17),
  box(edge,-86,96,144,3,15),{...progress(92,-86,96,144,3,gold),layer:16}
];
sw.missionView=arrive("mission",expedition(),0,16,.045,.23);
sw.relicView=arrive("collection",archive(),25,0,.045,.23);
sw.playView=group(0,0,380,210,[
  swap(13,"planet",{0:"sector0",1:"sector1",2:"sector2",3:"sector3"},1),
  arrive("deposits",points.flatMap((p,i)=>craft(i,p)),0,8,.08,.24,4),
  has("d1",-166,40,24,20,[bob("drone",0,0,24,20)],7),
  surge,arrive("reactor",reactor,0,14,.1,.24,3),
  arrive("heading",[
    box(ink,0,-94,376,23,1,.85),plate(ink,-94,-70,160,15,1,.9),
    live(23,-94,-68,156,white,1.12),
    ...[1,2,3,4,5].flatMap(k=>[plate(dim,-124+10*k,-58,8,4,2),has("n"+k,-124+10*k,-58,8,4,[plate(k===5?white:gold,0,0,8,4)],4)]),
    img("word",-145,-96,78,14,5),live(24,-76,-94,64,blue,.82),live(17,-14,-94,58,white,.95),
    img("ore",22,-96,14,14,6),live(15,67,-95,72,gold,1.32),live(16,117,-94,68,teal,.95),
    box(edge,0,-82,376,1,4),
    button(9,169,-94,42,22,t=>[desktop(label("Esc",-8,0,24,t?gold:blue,.8)),...[-6,-2,2].flatMap(y=>[
      desktop(box(t?gold:white,11,y,13,2)),touch(box(t?gold:white,0,y,18,2))])],keys)
  ],0,-19,0,.25),
  arrive("readout",[
    plate(ink,-94,67,178,18,3,.72),
    live(19,-94,66,178,teal,.95),box(edge,-94,74,166,2,5),progress(25,-94,74,166,2,gold),
    has("x1",-94,74,166,2,[progress(25,0,0,166,2,"ff7d5a")],8),
    ...mission
  ],0,19,.07,.26,6),
  arrive("tabs",[box(edge,5,10,1,165,4),...[0,1,2,3].map(j=>tab(j))],18,0,0,.18),
  swap(59,"tab",{0:"gearView",1:"missionView",2:"relicView",3:"starView"},6),
  ...rewards,passing,accent
]);
function menu(confirm,virtual=false) {
  const item=(i,x,text,c)=>button(i,x,69,112,25,t=>[
    plate(t?white:c,0,0,112,25),label(text,0,2,112,ink)
  ],i===9?keys:[]);
  const options=button(14,0,42,234,20,t=>[...surface(t?white:edge,t?"294367":panel,234,20),label("starwell.touchoptions",0,2,232,white)]);
  const chips=["rocket","drone","lens","core"].flatMap((icon,k)=>{
    const x=-88.5+59*k;
    return [button([114,125,126,127][k],x,18,57,28,t=>surface(t?white:edge,t?"294367":panel,57,28)),
      has("v"+k,x,18,57,28,[plate(violet,0,0,57,28),plate("3a2b66",0,0,55,26,2)],12),
      img(icon,x,12,14,14,17),label(k?"starwell.tool."+(k-1):"starwell.vow.0",x,27,55,white,.8,17),
      has("s"+k,x+22,9,4,4,[box(teal,0,0,4,4)],17)];
  });
  const vows=[has("y0",0,18,234,28,[plate("3a2b66",0,0,234,28),label("starwell.keep",0,2,230,white,1,3)]),
    has("y1",0,0,380,210,chips)];
  const stats=[[36,"shard"],[124,"prism"],[37,"ore"],[117,"comet"],[119,"bolt"],[128,"rocket"]].flatMap(([id,icon],k)=>{
    const x=-90+90*(k%3),y=-37+26*Math.floor(k/3);
    return [group(x,y,86,24,surface(edge,panel,86,24)),img(icon,x-31,y,icon==="bolt"?11:14,14,5),
      live(id,x+9,y-2,62,white,.95,5),label("starwell.log."+k,x+9,y+8,62,blue,.76,5)];
  });
  return [...surface(edge,panel,286,190),
    img("word",0,confirm?-76:-81,94,16,4),
    label(confirm?"starwell.confirm":"starwell.log",0,confirm?-50:-60,232,white,1.3),
    ...(confirm?[live(38,0,-26,264,teal),label("starwell.reset",0,-11,270,blue,.95),...vows,live(116,0,43,272,violet,.92)]:
    [...stats,live(118,0,12,260,violet,.9),label("starwell.tip",0,25,272,white,.88),
     ...(virtual?[options]:[desktop(label("starwell.quithelp",0,43,268,blue,.9)),touch(options)])]),
    item(9,-61,confirm?"starwell.cancel":"starwell.resume",teal),item(confirm?11:10,61,confirm?"starwell.create":"starwell.back",confirm?gold:blue)];
}
const mouse={type:"input_panel",ignored:"$touch",size:[1,1],always_handle_pointer:true,follows_cursor:true,
  layer:-1,controls:[{ring:img("pointer",0,0,21,21,65)}]};
function overlay(intro) {
  const stage=group(0,0,380,210,[...sky,
    swap(12,"scene",{0:"playView",1:"journal",2:"rebirth",3:null}),
    ...(intro?[when(12,3,0,0,380,210,intro)]:[]),mouse]);
  return {type:"panel",size:full,layer:1,$sw_title:"$container_title",controls:[
  {host:{type:"panel",size:full,ignored:"(not ($sw_title = '§b§w§3§a§9'))",controls:[
    {sw_hide:{type:"panel",size:[0,0],property_bag:{"#sw_visible":false}}},
    {cover:{type:"input_panel",modal:true,size:full,layer:1,controls:[
      {sync_grid:{type:"grid",size:[162,54],layer:1,grid_rescaling_type:"horizontal",maximum_grid_items:27,
        collection_name:"container_items",grid_item_template:"starwell.empty"}},
      {stage}
    ]}}
  ]}}
]};
}
sw.journal=arrive("journal",menu(false),0,19,0,.18);
sw.rebirth=arrive("rebirth",menu(true),0,19,0,.18);
sw.overlay=overlay();
const hide=mod("bindings",[{...bind("#sw_visible"),source_control_name:"sw_hide"}]);
const inject=mod("controls",[{"sw_overlay@starwell.overlay":{}}]);
// Shared small chest host. The game controls themselves are gated by the entity name.
const consoleScreen={force_render_below:true,$screen_animations:[],$background_animations:[]};
write("chest_screen",{namespace:"chest",small_chest_screen:consoleScreen,small_chest_panel:inject,"small_chest_panel/root_panel":hide});
write("pocket_containers",{namespace:"pocket_containers",panel:inject,header_area:hide,background_panel:hide,half_screen:hide});
// Controls are written with logical ids. Compile them to the shared 54-cell layout of each host.
const compile=(o,virtual)=>JSON.parse(JSON.stringify(o,(key,v)=>{
  if(key==="collection_index") {
    const slot=v===startID?startSlot:virtualIndex.get(v);
    if(slot===undefined) throw Error("Unmapped slot "+v);
    return slot;
  }
  if(!virtual) return v;
  if(key==="maximum_grid_items") return 54;
  if(v==="container_items") return "virtual_container_items";
  if(typeof v==="string" && v.startsWith("@starwell.") && templates.has(v.slice(10))) return "@starwell.v_"+v.slice(10);
  return v;
}));
for(const name of templates) {
  if(!sw[name]) throw Error("Missing view "+name);
  sw["v_"+name]=compile(name==="journal"?arrive("journal",menu(false,true),0,19,0,.18):sw[name],true);
  sw[name]=compile(sw[name],false);
}
const intro=[
  desktop(group(0,0,380,210,titleArt)),touch(group(0,0,380,210,mobileArt)),
  desktop(arrive("startButton",[box(teal,83,40,140,24,5),label("starwell.virtualstart",83,42,140,ink,1,6)],0,9)),
  touch(arrive("touchButton",[box(teal,0,46,142,24,5),label("starwell.virtualstart",0,48,142,ink,1,6)],0,9)),
  button(startID,0,0,2500,1600,()=>[]),
  desktop({...button(9,83,67,158,22,t=>[label("starwell.virtualhint",0,0,158,t?white:blue,.88)],keys),layer:12}),
  touch({...button(9,0,73,158,22,t=>[label("starwell.virtualhint",0,0,158,t?white:blue,.88)],keys),layer:12})
];
sw.virtual=compile(overlay(intro),true);
sw.overlay=compile(sw.overlay,false);
const virtualInject=mod("controls",[{"sw_overlay@starwell.virtual":{}}]);
write("virtual_container_screen",{namespace:"virtual_container",virtual_container_screen:consoleScreen,
  desktop_panel:virtualInject,"desktop_panel/root_panel":hide,pocket_panel:virtualInject,
  pocket_header_area:hide,pocket_background_panel:hide,pocket_half_screen:hide});
function nativeButton(id,text,y,c) {
  const face=t=>group(0,t===2?1:0,152,25,[
    box(t?white:c,0,0,152,25),label(text,0,2,152,ink,1)
  ]);
  return {...base("button",0,y,152,25,6),focus_enabled:true,
    default_control:"off",hover_control:"on",pressed_control:"down",
    button_mappings:[["menu_select","pressed"],["menu_ok","focused"]].map(([from,mode])=>({
      from_button_id:"button."+from,to_button_id:"button.menu_"+id,mapping_type:mode})),
    controls:[{off:face(0)},{on:face(1)},{down:face(2)}]};
}
sw.pause={...group(0,0,380,210,[
  ...sky,box(edge,0,0,230,196,3),box(panel,0,0,228,194,4),
  img("word",0,-71,117,20,6),label("starwell.paused",0,-44,205,blue,1,6),
  nativeButton("continue","starwell.continue",-12,teal),nativeButton("settings","starwell.settings",20,blue),
  nativeButton("quit","starwell.quit",52,gold),
  label("starwell.exitnote",0,80,212,blue,.83,6),mouse
],30),type:"input_panel",modal:true,
  button_mappings:["menu_cancel","controller_start"].map(k=>({
    from_button_id:"button."+k,to_button_id:"button.menu_continue",mapping_type:"global"
  }))};
write("pause_screen",{namespace:"pause",
  pause_screen:{force_render_below:true,$screen_animations:[],$background_animations:[]},
  pause_screen_content:mod("controls",[{"sw_pause@starwell.pause":{}}]),
  "pause_screen_content/top_right_panel":{ignored:true},
  pause_screen_main_panels:{ignored:true}
});
write("starwell",sw);
write("_ui_defs",{ui_defs:["ui/starwell.json"]});
