import './main.js';
import { EnchantmentTypes, EquipmentSlot, ItemStack, Player, system } from '@minecraft/server';

const slots = [EquipmentSlot.Mainhand, EquipmentSlot.Offhand];
const rgb = c => c ? [c.red,c.green,c.blue].map(x => Math.round(x*255)) : null;
function read(stack) {
  if (!stack) return null;
  const e = stack.getComponent('minecraft:enchantable');
  const d = stack.getComponent('minecraft:dyeable');
  return [stack.typeId,e.getEnchantments().map(x=>[x.type.id,x.level]),rgb(d.color),rgb(d.defaultColor),stack.nameTag ?? null,stack.getDynamicProperty("aw:solwing_control") ?? null];
}
function make(n) {
  const s = new ItemStack('aw:solwing',1);
  if (n % 2) s.getComponent('minecraft:enchantable').addEnchantment({type:EnchantmentTypes.get('minecraft:unbreaking'),level:1});
  if (n >= 2) s.getComponent('minecraft:dyeable').color = n<4 ?
    {red:1,green:0.1,blue:0.1} : {red:0.1,green:0.2,blue:1};
  return s;
}
system.afterEvents.scriptEventReceive.subscribe(({ sourceEntity:p,id,message }) => {
  if (id !== 'solwing:test' || !(p instanceof Player)) return;
  const gear=p.getComponent('minecraft:equippable');
  const input=message.split(' ');
  try {
    if (['bar','glint'].includes(message)) {
      const stack = new ItemStack('aw:solwing_'+message,1);
      stack.getComponent('minecraft:dyeable').color = {red:1,green:0,blue:0};
      gear.setEquipment(slots[0],stack);
    }
    if (/^[0-5] [0-5]$/.test(message)) {
      for (const [i,slot] of slots.entries()) gear.setEquipment(slot,make(Number(input[i])));
    }
    if (message==='swap') {
      const [a,b]=slots.map(x=>gear.getEquipment(x));
      gear.setEquipment(slots[0],b);
      gear.setEquipment(slots[1],a);
    }
    if (message==='name') {
      const s=gear.getEquipment(slots[0]);
      s.nameTag='Copper';
      gear.setEquipment(slots[0],s);
    }
    if (message==='row') {
      const inv=p.getComponent('minecraft:inventory').container;
      for(let i=0;i<6;i++) inv.setItem(i,make(i));
    }
    const data=[message,...slots.map(x=>read(gear.getEquipment(x)))];
    p.sendMessage('[solwing] '+JSON.stringify(data));
  } catch(e) {
    p.sendMessage('[solwing] '+String(e));
  }
});
