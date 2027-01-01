import {columns} from "./swipe.js";

export const windowSize=[330,200];
export const boardAt=[89,24];
export const boardSize=152;
// Largest cell that keeps a 1:1 pixel grid inside the 148-unit well.
export const cellOf={3:49,4:37,5:29};
export const sizes=Object.keys(cellOf).map(Number);
export const themes=["ore","blocks","retro"];
export const blockTextures=["dirt","planks_oak","cobblestone","coal_ore","iron_ore","copper_block","iron_block","lapis_block","redstone_block",
  "gold_block","diamond_block","emerald_block","amethyst_block","netherite_block","prismarine_dark","beacon","crying_obsidian"].map(name=>"textures/blocks/"+name);

const ids=["size","score","best","gain","label","goal","bar","undos","note","view","cursor",
  "title","lineA","lineB","actA","actB","tile",
  "name0","name1","name2","name3","info0","info1","info2","info3","active","sound","theme",
  "stat0","stat1","stat2","stat3","stat4","stat5",
  "who0","who1","who2","who3","who4","rank0","rank1","rank2","rank3","rank4","tab","gainSide","block","hint","pulse"];
export const movers=0;
export const finals=25;
export const slots=Object.fromEntries(ids.map((id,i)=>[id,50+i]));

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
export const actions=["U","D","L","R","undo","new","menu","ok",...Object.values(items).flatMap(v=>Object.keys(v))];
export const buttonBase=50+ids.length;
export const buttonSlot=id=>buttonBase+actions.indexOf(id);
export const dragBase=buttonBase+actions.length;
export const dragCells=columns*columns;
export const slotCount=dragBase+dragCells;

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
