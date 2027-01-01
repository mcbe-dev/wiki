export const screenTitle="§b§p§2§0§4§8",screenBox=2;
export const windowSize=[330,200];
export const boardAt=[89,24];
export const boardSize=152;
// Largest cell that keeps a 1:1 pixel grid inside the 148-unit well.
export const cellOf={3:49,4:37,5:29};
export const sizes=Object.keys(cellOf).map(Number);
export const themes=["ore","blocks","retro"];
export const blockTextures=["dirt","planks_oak","cobblestone","coal_ore","iron_ore","copper_block","iron_block","lapis_block","redstone_block",
  "gold_block","diamond_block","emerald_block","amethyst_block","netherite_block","prismarine_dark","beacon","crying_obsidian"].map(name=>"textures/blocks/"+name);

const column=(list,x,y,w,h,step)=>list.map((id,i)=>[id,[x,y+i*step,w,h]]);
export const items={
  menu:Object.fromEntries([
    ...column(["classic","mini","big","daily"],10,40,150,35,38),
    ...themes.map((id,i)=>[id,[170+52*i,40,46,45]]),
    ...column(["sound","records","resume"],170,91,150,26,31)
  ]),
  records:Object.fromEntries([
    ...["tab0","tab1","tab2","tab3"].map((id,i)=>[id,[10+78*i,28,76,20]]),
    ["back",[115,171,100,22]]
  ]),
  dialog:{first:[97,145,66,24],second:[167,145,66,24]}
};
export const panelOf=view=>["over","win","restart"].includes(view) ? "dialog" : view;

// A virtual container holds at most 54 slots: panels share button slots, and one slot name carries several texts.
export const cellCount=25,moverWidth=5;
const common=["U","D","L","R","undo","new","menu","ok"];
const panels=Object.values(items).map(panel=>Object.keys(panel));
export const buttonBase=cellCount,buttonCount=common.length+Math.max(...panels.map(ids=>ids.length));
const swipes=["swipeU","swipeD","swipeL","swipeR"],swipeBase=buttonCount-swipes.length;
export function buttonSlot(id) {
  if(swipes.includes(id)) return buttonBase+swipeBase+swipes.indexOf(id);
  const index=common.includes(id) ? common.indexOf(id) : common.length+Math.max(...panels.map(ids=>ids.indexOf(id)));
  if(index<common.length && !common.includes(id)) throw Error("Unknown button "+id);
  return buttonBase+index;
}
export const actionAt=(index,view)=>common[index] ?? (view==="play" ? swipes[index-swipeBase] : Object.keys(items[panelOf(view)])[index-common.length]);

const numbered=(widths,i)=>Object.fromEntries(Object.entries(widths).map(([id,width])=>[id+i,width]));
const info={name:32,info:90},row={who:64,rank:12,stat:12};
const layouts=[
  {any:{size:8}},
  {any:{view:8}},
  {any:{gainSide:1,gain:12}},
  {any:{score:12,best:12,goal:8,bar:3,undos:1}},
  {any:{label:40,note:130}},
  {any:{cursor:8,active:8,theme:8,tab:8,pulse:3}},
  {menu:numbered(info,0),records:numbered(row,0),dialog:{title:60,tile:12,block:40}},
  {menu:numbered(info,1),records:numbered(row,1),dialog:{lineA:60,lineB:90}},
  {menu:numbered(info,2),records:numbered(row,2),dialog:{actA:40,actB:40}},
  {menu:numbered(info,3),records:numbered(row,3)},
  {menu:{sound:40},records:{...numbered(row,4),stat5:12}}
];
const textBase=buttonBase+buttonCount;
export const slotCount=textBase+layouts.length;
export const lead="`",filler="~";
export const fields={};
layouts.forEach((byPanel,i)=>{
  for(const widths of Object.values(byPanel)) {
    let start=lead.length;
    for(const [id,width] of Object.entries(widths)) {
      fields[id]={slot:textBase+i,start,end:start+width};
      start+=width;
    }
  }
});

const bytesOf=char=>{
  const code=char.codePointAt(0);
  return code<0x80 ? 1 : code<0x800 ? 2 : code<0x10000 ? 3 : 4;
};
export function fit(text,width) {
  let used=0,out="";
  for(const char of text) {
    const bytes=bytesOf(char);
    if(used+bytes>width) break;
    used+=bytes;
    out+=char;
  }
  return out+filler.repeat(width-used);
}
export function pack({panel,texts,movers,finals}) {
  const entries=[];
  for(let i=0;i<cellCount;i++) entries.push([i,movers[i] || finals[i] ? (movers[i] ?? "").padEnd(moverWidth,filler)+(finals[i] ?? "") : null]);
  layouts.forEach((byPanel,i)=>{
    const widths=Object.entries(byPanel.any ?? byPanel[panel] ?? {});
    entries.push([textBase+i,widths.some(([id])=>texts[id]!==undefined) ? lead+widths.map(([id,width])=>fit(texts[id] ?? "",width)).join("") : null]);
  });
  return entries;
}

export function neighbour(view,from,dir) {
  const all=items[view],[x,y,w,h]=all[from];
  const centre=([a,b,c,d])=>[a+c/2,b+d/2];
  const [cx,cy]=centre([x,y,w,h]),sideways=dir==="L" || dir==="R",sign=dir==="R" || dir==="D" ? 1 : -1;
  let best=from,least=Infinity;
  for(const [id,rect] of Object.entries(all)) {
    const [px,py]=centre(rect),along=sign*(sideways ? px-cx : py-cy),across=Math.abs(sideways ? py-cy : px-cx);
    if(along<=1) continue;
    const cost=along+across*(sideways ? 2 : .5);
    if(cost<least) [best,least]=[id,cost];
  }
  return best;
}
