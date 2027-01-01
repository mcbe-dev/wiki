import { ItemStack, Player, world, system } from '@minecraft/server';

// Disposable empty lab only. Uses the first hotbar slot and two test chests.
const block = i => i?.getComponent('minecraft:block_dynamic_properties');
const read = i => block(i)?.get('seconds');
const bag = p => p.getComponent('minecraft:inventory').container;
const emit = (p,...row) => p.sendMessage('Fresh '+JSON.stringify(row));
const wait = t => new Promise(resolve=>system.runTimeout(()=>resolve(undefined),t));
const item = (id,n,seconds) => {
  const i = new ItemStack(id,n);
  if(seconds!==undefined)block(i)?.set('seconds',seconds);
  return i;
};
function list(c) {
  const rows=[];
  for(let j=0;j<c.size;j++){
    const i=c.getItem(j);
    if(i) rows.push([j,i.typeId,i.amount,read(i),i.getDynamicProperty('target')!==undefined]);
  }
  return rows;
}
world.beforeEvents.playerInteractWithEntity.subscribe(e=>{
  const p=e.player, target=e.target.id;
  if(e.itemStack?.typeId!=='fresh:key1')return;
  e.cancel=true;
  system.run(()=>{
    const c=bag(p),i=c.getItem(0);
    if(i?.typeId!=='fresh:key1'||p.selectedSlotIndex!==0)return;
    i.setDynamicProperty('target',target);
    const before=c.getItem(0).getDynamicProperty('target')===target;
    c.setItem(0,i);
    emit(p,'bind',before,c.getItem(0).getDynamicProperty('target')===target,world.getEntity(target)?.typeId);
  });
});
async function run(p,m){
  const d=p.dimension,c=bag(p);
  const chest=(x)=>d.getBlock({x,y:64,z:1}).getComponent('minecraft:inventory').container;
  if(m==='init'){
    d.runCommand('fill -4 63 -4 5 63 5 stone');
    p.teleport({x:0.5,y:64,z:0.5},{rotation:{x:12,y:0}});
    d.runCommand('setblock 3 64 1 chest');
    d.runCommand('setblock -3 64 1 chest');
    await wait(5);
    for(const id of ['minecraft:apple','minecraft:stone','minecraft:chest','fresh:key64','fresh:key1','fresh:plain','fresh:box']){
      try {
        const i=new ItemStack(id);
        let direct;
        try {i.setDynamicProperty('seconds',731);direct=i.getDynamicProperty('seconds');}catch(e){direct=e.name;}
        const b=block(i);
        b?.set('seconds',731);
        emit(p,'probe',id,i.maxAmount,direct,!!b,read(i));
      }catch(e){emit(p,'failed',id,String(e));}
    }
    for(const id of ['fresh:box','fresh:plain','minecraft:apple','minecraft:stone','fresh:key64','minecraft:chest']){
      if(!block(new ItemStack(id)))continue;
      for(const value of [731,732,undefined]){
        try {
          const a=item(id,3,731),b=item(id,2,value),q=chest(3);
          q.clearAll();q.setItem(0,a);const left=q.addItem(b);
          emit(p,'merge',id,value,a.isStackableWith(b),left?.amount??0,list(q));
        }catch(e){emit(p,'err',id,String(e));break;}
      }
    }
    const q=chest(3);
    q.clearAll();
    const sample=item('fresh:key64',63,731);
    q.setItem(0,sample);q.addItem(item('fresh:key64',3,731));
    emit(p,'overflow',list(q));
    const erased=item('fresh:key64',2,731);
    block(erased).set('seconds');
    const blank=new ItemStack('fresh:key64',3);
    q.clearAll();q.setItem(0,blank);q.addItem(erased);
    emit(p,'erased',blank.isStackableWith(erased),list(q));
    try {block(blank).set('seconds');}catch(e){emit(p,'missing',String(e));}
    q.clearAll();
    if(c.getItem(0))return;
    c.setItem(0,new ItemStack('fresh:key1'));
    p.selectedSlotIndex=0;
    const cow=d.spawnEntity('minecraft:cow',{x:0.5,y:64,z:2.5});
    cow.addEffect('slowness',1200,{amplifier:10,showParticles:false});
    emit(p,'ready');
  }
  if(m==='drop'){
    const a=c.getItem(0);
    if(!a?.getDynamicProperty('target'))return emit(p,'unbound');
    c.setItem(0);
    for(const i of [a,item('fresh:key64',3,731),item('fresh:key64',2,732),item('fresh:box',2,732)]){
      const entity=d.spawnItem(i,p.location);
      const v=entity.getComponent('minecraft:item').itemStack;
      emit(p,'ground',v.typeId,v.amount,read(v),!!v.getDynamicProperty('target'));
      await wait(45);
    }
    emit(p,'pickup',list(c));
    for(let j=0;j<c.size;j++)if(c.getItem(j)?.typeId.startsWith('fresh:'))c.moveItem(j,j+3,chest(-3));
    emit(p,'stored',list(chest(-3)));
  }
  if(m==='read'){
    const q=chest(-3);
    emit(p,'reload',list(q));
    for(let j=0;j<q.size;j++){
      const i=q.getItem(j);
      if(!i)continue;
      const target=i.getDynamicProperty('target');
      if(typeof target==='string')emit(p,'resolved',world.getEntity(target)?.typeId);
      else emit(p,'display',i.typeId,i.amount,read(i),i.nameTag,i.getLore());
    }
  }
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id==='aw:fresh'&&e.sourceEntity instanceof Player)run(e.sourceEntity,e.message).catch(err=>emit(e.sourceEntity,'error',String(err)));
});
