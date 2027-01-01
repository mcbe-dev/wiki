import { ItemStack, Player, system, world } from '@minecraft/server';

// Diagnostic BP only. Use fresh, empty, flat Creative worlds with grass at y=-61.
const mode = String('LAB_MODE');
const pos = x => ({ x, y:-60, z:4 });
const target = { x:0.5,y:-59.5,z:4.5 };
const stamp = 'Carrack · ';
const chestSlots = [-1,-3,-4];
const inventory = owner => owner.getComponent('minecraft:inventory')?.container;
const mark = (type,token) => {
  const item = new ItemStack(type,1);
  item.nameTag = stamp + token;
  return item;
};
const verify = (bag,slot,type,token) => {
  const it = bag?.getItem(slot);
  if (!it) return 0;
  return it.typeId===type && it.amount===1 && it.nameTag===stamp+token ? 1 : -1;
};
let lab;

system.afterEvents.scriptEventReceive.subscribe(({id,message,sourceEntity:p})=>{
  if (id !== 'aw:carrack' || !(p instanceof Player)) return;
  const [cmd,label = 'base'] = message.trim().split(/\s+/);
  if (!['place','read','remove'].includes(cmd) || !/^[a-z0-9-]{1,18}$/.test(label)) return;
  const d = p.dimension;
  if (d.id !== 'minecraft:overworld' || Math.hypot(p.location.x-0.5,p.location.y+60,p.location.z-4.5)>9) return;
  const bag = inventory(p);
  if (!bag || bag.size!==36) return;
  const type = 'minecraft:chest_minecart';
  if (cmd==='place') {
    if (lab || bag.emptySlotsCount!==36) return;
    for(let i=-5;i<=3;++i) {
      const b = d.getBlock(pos(i));
      if (!b?.isAir || b.below()?.isAir !== false || !b.above()?.isAir || !b.north()?.isAir || !b.south()?.isAir) return;
    }
    if (d.getEntities({location:target,maxDistance:5}).some(e=>e.id!==p.id)) return;
    const chests = chestSlots.map(i=>d.getBlock(pos(i)));
    for (const b of chests) b.setType('minecraft:chest');
    const ordinary = d.spawnEntity('minecraft:minecart',{...target,x:2.5});
    const structure = ['blank','fruit','crate'].includes(mode);
    const cart = structure ? undefined : d.spawnEntity(type,target);
    const unmarked = ['named','lower','upper'].includes(mode) ? d.spawnEntity(type,{...target,x:4.5}) : undefined;
    if (unmarked && cart) cart.nameTag = mode==='lower' ? 'carrack' : 'Carrack';
    bag.setItem(0,mark('minecraft:chest','block'));
    bag.setItem(2,mark('minecraft:diamond','token'));
    lab={chests,cart,ordinary,unmarked};
    if (structure) {
      world.structureManager.place('aw:carrack',d,pos(0),{includeEntities:true,includeBlocks:false});
      system.runTimeout(()=>{
        const spawned = d.getEntities({type,location:target,maxDistance:1});
        if (lab && spawned.length===1) lab.cart=spawned[0];
        console.warn('AW-CARRACK '+JSON.stringify({
          mode,tick:system.currentTick,cmd:'spawn',count:spawned.length,
          slots:spawned.length===1?inventory(spawned[0])?.size:undefined,
        }));
      },12);
      return;
    }
  }
  if (!lab || !lab.cart?.isValid || !lab.ordinary.isValid) return;
  const {chests,cart,ordinary,unmarked} = lab;
  const box = inventory(cart);
  const at = v=>[v.x,v.y,v.z].map(n=>Math.round(n*1000)/1000);
  const sizes = chests.map(b=>inventory(b)?.size);
  const empty = chests.map(b=>inventory(b)?.emptySlotsCount);
  const read = ()=>[verify(bag,0,'minecraft:chest','block'),verify(bag,2,'minecraft:diamond','token'),
    verify(box,13,'minecraft:diamond','token')];
  const values = read();
  const report = {
    mode,tick:system.currentTick,cmd,label,target:cart.typeId,xyz:at(cart.location),control:at(ordinary.location),
    aim:p.getEntitiesFromViewDirection({maxDistance:8}).map(hit=>hit.entity.typeId),
    slots:box?.size,free:box?.emptySlotsCount,chests:sizes,empty,values,playerFree:bag.emptySlotsCount,
    unmarked:unmarked?.isValid ? {xyz:at(unmarked.location),slots:inventory(unmarked)?.size} : undefined,
    removed:false,
  };
  if (cmd==='remove' && values.join()==='1,1,0' && bag.emptySlotsCount===34
    && (!unmarked || (unmarked.isValid && inventory(unmarked)?.emptySlotsCount===27))
    && box && box.size===box.emptySlotsCount && chests.every((b,i)=>b.typeId==='minecraft:chest'
      && sizes[i]>0 && sizes[i]===empty[i])) {
    cart.remove();
    ordinary.remove();
    unmarked?.remove();
    for (const b of chests) b.setType('minecraft:air');
    bag.setItem(0);
    bag.setItem(2);
    report.removed=!cart.isValid && !ordinary.isValid && !unmarked?.isValid && chests.every(b=>b.isAir) && bag.emptySlotsCount===36;
    lab=undefined;
  }
  console.warn('AW-CARRACK '+JSON.stringify(report));
});
