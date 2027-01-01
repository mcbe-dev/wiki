import { EquipmentSlot,system } from '@minecraft/server';

const goods=['minecraft:redstone','minecraft:emerald','minecraft:lapis_lazuli'];
const gray=[0,1,3,2,6,7,5,4];
export function readMask(color) {
  if(!color)return 0;
  return (color.red>0.5?1:0)+(color.green>0.5?2:0)+(color.blue>0.5?4:0);
}
export function toColor(mask) {
  const on=254/255;
  return {red:mask&1?on:0,green:mask&2?on:0,blue:mask&4?on:0};
}
export function inventoryMask(inventory) {
  let mask=0;
  for(let i=0;i<inventory.size&&mask!==7;i++){
    const index=goods.indexOf(inventory.getItem(i)?.typeId);
    if(index>=0)mask|=1<<index;
  }
  return mask;
}

/** @param {import('@minecraft/server').Player} player */
export function record(player) {
  const gear=player.getComponent('minecraft:equippable');
  const stack=gear?.getEquipment(EquipmentSlot.Mainhand);
  if(stack?.typeId!=='aw:trilock')return;
  const inventory=player.getComponent('minecraft:inventory')?.container;
  const dye=stack.getComponent('minecraft:dyeable');
  if(!dye||!inventory)return;
  const now=readMask(dye.color);
  const mask=player.isSneaking?gray[(gray.indexOf(now)+1)%8]:inventoryMask(inventory);
  dye.color=toColor(mask);
  gear.setEquipment(EquipmentSlot.Mainhand,stack);
}
system.beforeEvents.startup.subscribe(({itemComponentRegistry})=>{
  itemComponentRegistry.registerCustomComponent('aw:trilock',{onUse:({source})=>record(source)});
});
