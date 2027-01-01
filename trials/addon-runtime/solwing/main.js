import { EnchantmentTypes, EquipmentSlot, system } from '@minecraft/server';

const palette = [[20,203,172],[255,95,40],[72,148,255],[231,80,212],[255,200,55]];
const flag = 'aw:solwing_control';
export function nextColor(color) {
  const old = color ? [color.red,color.green,color.blue].map(v=>Math.round(v*255)) : palette[0];
  const index = palette.findIndex(row => row.every((v,i)=>Math.abs(old[i]-v)<=1));
  const [red,green,blue] = palette[(index+1)%palette.length].map(v=>v/255);
  return {red,green,blue};
}

/** @param {import('@minecraft/server').Player} player */
export function toggle(player) {
  const gear = player.getComponent('minecraft:equippable');
  const stack = gear?.getEquipment(EquipmentSlot.Mainhand);
  if (stack?.typeId !== 'aw:solwing') return;
  if (!player.isSneaking) {
    const dye = stack.getComponent('minecraft:dyeable');
    dye.color = nextColor(dye.color);
  } else {
    const enchant = stack.getComponent('minecraft:enchantable');
    const active = enchant.getEnchantments();
    const type = EnchantmentTypes.get('minecraft:unbreaking');
    if (!type) return;
    if (!active.length) {
      enchant.addEnchantment({type, level:1});
      stack.setDynamicProperty(flag,true);
    } else if (active.length===1 && active[0].type.id===type.id && active[0].level===1 &&
        stack.getDynamicProperty(flag)===true) {
      enchant.removeEnchantment(type);
      stack.setDynamicProperty(flag,undefined);
    } else {
      player.onScreenDisplay.setActionBar({translate:'aw.solwing.keep'});
      return;
    }
  }
  gear.setEquipment(EquipmentSlot.Mainhand, stack);
}
system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
  itemComponentRegistry.registerCustomComponent('aw:solwing', {
    onUse({ source }) { toggle(source); }
  });
});
