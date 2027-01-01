import {ItemStack} from "@minecraft/server";

export const launcher="pocket2048:console",label="pocket2048:label";
export const stock=32;

export function write(container,slot,value) {
  if(value===null) return container.setItem(slot);
  const item=new ItemStack(label);
  item.nameTag=value;
  container.setItem(slot,item);
}
// Every press moves one console out of its button slot.
export function presses(container,{base,count},key) {
  const pressed=[];
  for(let i=0;i<count;i++) {
    const item=container.getItem(base+i),left=item?.typeId===launcher ? item.amount : 0;
    if(left===stock) continue;
    for(let n=left;n<stock;n++) pressed.push(i);
    container.setItem(base+i,key);
  }
  return pressed;
}
// A player without the resource pack sees a plain chest and can put items into it.
export function giveBack(container,{base,count},player) {
  const emptied=[];
  for(let i=0;i<container.size;i++) {
    const item=container.getItem(i);
    if(!item || item.typeId===label) continue;
    const own=i>=base && i<base+count && item.typeId===launcher ? Math.min(stock,item.amount) : 0;
    if(own===item.amount) continue;
    const extra=item.clone();
    extra.amount-=own;
    if(own) {
      item.amount=own;
      container.setItem(i,item);
    } else {
      container.setItem(i);
      emptied.push(i);
    }
    const rest=player.getComponent("minecraft:inventory").container.addItem(extra);
    if(rest) player.dimension.spawnItem(rest,player.location);
  }
  return emptied;
}
