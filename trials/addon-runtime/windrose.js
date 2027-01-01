import { EquipmentSlot, ItemStack, Player, system } from '@minecraft/server';

// Diagnostic fixtures only, in a fresh, empty inventory. No player or camera override.
const ids=['windrose','windrose','rose_pin','rose_lock','rose_auto','rose_same','rose_turn','rose_free'];
const prefix='Windrose ';
let active=false;

system.afterEvents.scriptEventReceive.subscribe(({id,message,sourceEntity:p})=>{
  if (id!=='aw:windrose' || !(p instanceof Player) || p.dimension.id!=='minecraft:overworld') return;
  const [op,label='start']=message.trim().split(/\s+/);
  if (!['place','read','remove'].includes(op) || !/^[a-z0-9-]{1,22}$/.test(label)) return;
  const bag=p.getComponent('minecraft:inventory')?.container;
  const gear=p.getComponent('minecraft:equippable');
  if (!bag || !gear || bag.size!==36) return;
  const off=()=>gear.getEquipment(EquipmentSlot.Offhand);
  if (op==='place') {
    if (active || bag.emptySlotsCount!==36 || off()) return;
    ids.forEach((name,i)=>{
      const item=new ItemStack('aw:'+name,1);
      item.nameTag=prefix+i;
      bag.setItem(i,item);
    });
    active=true;
  }
  if (!active) return;
  /** @param {ItemStack | undefined} item */
  const check=item=>{
    if (!item) return -1;
    const at=ids.findIndex((name,i)=>item.typeId==='aw:'+name && item.amount===1 && item.nameTag===prefix+i);
    return at===-1 ? -2 : at;
  };
  const hotbar=Array.from({length:9},(_,i)=>check(bag.getItem(i)));
  const row={
    tick:system.currentTick,op,label,hotbar,free:bag.emptySlotsCount,selected:p.selectedSlotIndex,
    main:check(gear.getEquipment(EquipmentSlot.Mainhand)),off:check(off()),removed:false,
  };
  if (op==='remove' && !off() && bag.emptySlotsCount===28 && ids.every((_,i)=>hotbar[i]===i)) {
    ids.forEach((_,i)=>bag.setItem(i));
    active=false;
    row.removed=!off() && Number(bag.emptySlotsCount)===36;
  }
  console.warn('AW-WINDROSE '+JSON.stringify(row));
});
