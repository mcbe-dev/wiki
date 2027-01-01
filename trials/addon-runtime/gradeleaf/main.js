import { ItemStack, Player, system } from '@minecraft/server';
import { tokens } from './tokens.js';

export function create(i) {
  const item=new ItemStack('leaf:stone_'+i);
  item.setLore([tokens[i]]);
  return item;
}

system.afterEvents.scriptEventReceive.subscribe(e=>{
  const p=e.sourceEntity;
  if(e.id!=='leaf:sample'||!(p instanceof Player))return;
  const bag=p.getComponent('minecraft:inventory').container;
  if(bag.emptySlotsCount<3){p.sendMessage('Free three inventory slots');return;}
  for(const i of [0,1,2]) bag.addItem(create(i));
});
