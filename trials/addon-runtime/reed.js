import { ItemStack, Player, system } from '@minecraft/server';

// Diagnostic only. Use a new, empty flat world. All slot numbers here are zero-based.
const mode=String('LAB_MODE');
const position={x:0,y:-60,z:4};
const tag='Reed / ';
const types=['diamond','emerald','apple','gold_ingot'];
function make(type) {
  const item=new ItemStack('minecraft:'+type,1);
  item.nameTag=tag+type;
  return item;
}
function marked(item) {
  if (!item) return '-';
  const type=item.typeId.slice('minecraft:'.length);
  return types.includes(type) && item.amount===1 && item.nameTag===tag+type ? type : '?';
}
let active=false;

system.afterEvents.scriptEventReceive.subscribe(({id,message,sourceEntity:p})=>{
  if (id!=='aw:reed' || !(p instanceof Player) || p.dimension.id!=='minecraft:overworld') return;
  if (Math.hypot(p.location.x-0.5,p.location.y+60,p.location.z-4.5)>8) return;
  const [command,label='start']=message.trim().split(/\s+/);
  if (!['place','read','remove'].includes(command) || !/^[a-z0-9-]{1,15}$/.test(label)) return;
  const d=p.dimension;
  const block=d.getBlock(position);
  const bag=p.getComponent('minecraft:inventory')?.container;
  if (!block || !bag || bag.size!==36) return;
  if (command==='place') {
    if (active || !block.isAir || !block.above()?.isAir || block.below()?.isAir!==false ||
        !block.east()?.isAir || !block.west()?.isAir || !block.north()?.isAir || !block.south()?.isAir ||
        bag.emptySlotsCount!==36) return;
    block.setType('minecraft:chest');
    const box=block.getComponent('minecraft:inventory')?.container;
    if (!box || box.size!==27 || box.emptySlotsCount!==27) return;
    [3,4,22].forEach((n,i)=>bag.setItem(n,make(types[i])));
    box.setItem(13,make(types[3]));
    active=true;
  }
  if (!active || block.typeId!=='minecraft:chest') return;
  const box=block.getComponent('minecraft:inventory')?.container;
  if (!box || box.size!==27) return;
  const items=[3,4,22].map(n=>marked(bag.getItem(n))).concat(marked(box.getItem(13)));
  const row={
    mode,tick:system.currentTick,command,label,items,
    selected:p.selectedSlotIndex,free:[bag.emptySlotsCount,box.emptySlotsCount],removed:false,
  };
  if (command==='remove' && items.join()===types.join() && bag.emptySlotsCount===33 && box.emptySlotsCount===26) {
    for (const n of [3,4,22]) bag.setItem(n);
    box.setItem(13);
    block.setType('minecraft:air');
    active=false;
    row.removed=block.isAir && Number(bag.emptySlotsCount)===36;
  }
  console.warn('AW-REED '+JSON.stringify(row));
});
