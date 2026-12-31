import { EquipmentSlot,ItemStack,Player,system } from '@minecraft/server';
import { readMask,toColor,inventoryMask } from './main.js';

function badge(mask,white=false){
  const item=new ItemStack('aw:trilock');
  item.getComponent('minecraft:dyeable').color=white?{red:1,green:1,blue:1}:toColor(mask);
  return item;
}
function read(stack) {
  if(stack?.typeId!=='aw:trilock')return stack?.typeId??null;
  const color=stack.getComponent('minecraft:dyeable')?.color;
  const rgb=color?[color.red,color.green,color.blue].map(v=>Math.round(255*v)):null;
  return [readMask(color),rgb];
}
system.afterEvents.scriptEventReceive.subscribe(({sourceEntity:p,id,message})=>{
  if(id!=='trilock:read'||!(p instanceof Player))return;
  const inv=p.getComponent('minecraft:inventory').container;
  const gear=p.getComponent('minecraft:equippable');
  if(message==='row'){
    for(let i=0;i<8;i++)inv.setItem(i,badge(i));
    inv.setItem(8,badge(7,true));
    gear.setEquipment(EquipmentSlot.Offhand,badge(5));
  }
  if(message==='values'){
    const nums=[0x000001,0x0000FF,0x010000,0x123456,0x7FFFFF,0x800000,0xFFFFFE,0xFFFFFF];
    for(const [i,n] of nums.entries()){
      const item=badge(0);
      item.getComponent('minecraft:dyeable').color={red:(n>>16)/255,green:((n>>8)&255)/255,blue:(n&255)/255};
      inv.setItem(i,item);
    }
    inv.setItem(8,new ItemStack('minecraft:stick'));
  }
  if(['icons','reverse','potions'].includes(message)){
    const ids=[1,3,4,20,12,323,306,523,376];
    if(message==='reverse')ids.reverse();
    // Numeric IDs were read back on this client. Recheck on the target build.
    const frames=message==='potions'?[[430,0],[430,12],[430,13],[430,21],[430,22],[430,25],
      [430,26],[571,12],[572,25]]:ids.map(n=>[n,0]);
    for(const [i,[n,aux]] of frames.entries()){
      const item=inv.getItem(i);
      if(item?.typeId==='aw:trilock'){
        item.getComponent('minecraft:dyeable').color={red:7/255,green:((n>>8)+(aux<<2))/255,blue:(n&255)/255};
        inv.setItem(i,item);
      }
    }
  }
  const list=Array.from({length:9},(_,i)=>read(inv.getItem(i)));
  p.sendMessage('[trilock] '+JSON.stringify([message,p.selectedSlotIndex,list,
    read(gear.getEquipment(EquipmentSlot.Offhand)),inventoryMask(inv)]));
});
