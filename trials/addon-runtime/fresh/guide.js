import { ItemStack, Player, system, world } from '@minecraft/server';

const id='fresh:key64';
const data=i=>i.getComponent('minecraft:block_dynamic_properties');
const bag=p=>p.getComponent('minecraft:inventory').container;
function inspect(p){
  const c=bag(p), rows=[];
  for(let n=0;n<c.size;n++){
    const i=c.getItem(n);
    if(i?.typeId===id)rows.push([n,i.amount,data(i)?.get('seconds')]);
    if(i?.typeId==='fresh:key1'){
      const key=i.getDynamicProperty('target');
      rows.push([n,1,typeof key==='string'?(world.getEntity(key)?.typeId??'unavailable'):'unbound']);
    }
  }
  p.sendMessage('Fresh '+JSON.stringify(rows));
}
system.afterEvents.scriptEventReceive.subscribe(({id:event,message,sourceEntity:p})=>{
  if(event!=='aw:fresh'||!(p instanceof Player))return;
  if(message==='sample'){
    const c=bag(p);
    if(c.emptySlotsCount<4)return p.sendMessage('Free four inventory slots.');
    for(const [count,value] of [[3,731],[2,731],[2,732]]){
      const i=new ItemStack(id,count),b=data(i);
      if(!b)return p.sendMessage('Missing block_dynamic_properties');
      b.set('seconds',value);
      if(b.get('seconds')!==value)return p.sendMessage('Readback failed');
      c.addItem(i);
    }
    c.addItem(new ItemStack('fresh:key1'));
  }else if(message!=='read')return;
  inspect(p);
});
world.beforeEvents.playerInteractWithEntity.subscribe(e=>{
  if(e.itemStack?.typeId!=='fresh:key1')return;
  const p=e.player,n=p.selectedSlotIndex,target=e.target.id;
  e.cancel=true;
  system.run(()=>{
    if(!p.isValid||p.selectedSlotIndex!==n)return;
    const c=bag(p),i=c.getItem(n);
    if(i?.typeId!=='fresh:key1')return;
    i.setDynamicProperty('target',target);
    c.setItem(n,i);
    inspect(p);
  });
});
