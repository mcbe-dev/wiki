import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';

// Dormant until a player explicitly selects start or resume in a fresh, dedicated flat world.
let owner, box, sealed, deny=false, camera=false, baseline;
const rows=[];
const rounding=v=>Math.round(v*100)/100;
const coord=p=>[p.x,p.y,p.z].map(rounding);
function stacks(target) {
  const c=target.getComponent('minecraft:inventory')?.container;
  if(!c)return [];
  const items=[];
  for(let i=0;i<c.size;i++){
    const it=c.getItem(i);
    if(it)items.push([i,it.typeId.slice(10),it.amount]);
  }
  return items;
}
function log(tag,b=box,p=owner) {
  if(!owner?.isValid||!b?.isValid)return;
  const item=[system.currentTick,tag,b.id===box.id?'public':'private',p?.typeId||'none',
    !!b.getProperty('aw:lid_open'),b.hasComponent('minecraft:is_chested'),
    stacks(b),stacks(owner)];
  rows.push(item);
  console.warn('[giltwing] '+JSON.stringify(item));
}
function observe(player) {
  if(!player?.isValid)return;
  player.camera.setCamera('minecraft:free',{
    location:{x:-1.48,y:-58.64,z:1.68},rotation:{x:10,y:-8}
  });
}
const tracked=b=>owner?.isValid&&b?.isValid&&(b.id===box?.id||b.id===sealed?.id);
world.beforeEvents.playerInteractWithEntity.subscribe(e=>{
  if(!tracked(e.target)||e.player.id!==owner.id)return;
  if(deny)e.cancel=true;
  const b=e.target,action=e.cancel?'denied':'before';
  system.run(()=>log(action,b));
});
world.afterEvents.playerInteractWithEntity.subscribe(e=>{
  if(tracked(e.target))log('after',e.target,e.player);
});
function eventSample(tag,b,p){
  if(!tracked(b))return;
  log(tag,b,p);
  if(camera&&tag==='open')system.run(()=>observe(owner));
  for(const delay of [1,2,12])system.runTimeout(()=>log(tag+'+'+delay,b,p),delay);
}
world.afterEvents.entityContainerOpened.subscribe(e=>eventSample('open',e.entity,e.openSource.entity));
world.afterEvents.entityContainerClosed.subscribe(e=>eventSample('close',e.entity,e.closeSource.entity));
function start(p) {
  const near=p.dimension.getEntities({type:'aw:giltwing'});
  if(near.length)return;
  owner=p;
  p.setGameMode(GameMode.Survival);
  p.teleport({x:.5,y:-60,z:.5},{rotation:{x:18,y:0}});
  for(const command of [
    'time set noon','weather clear','gamerule doweathercycle false','gamerule dodaylightcycle false',
    'gamerule sendcommandfeedback false','fill -8 -61 -5 9 -61 12 stone_bricks',
    'fill -3 -61 -2 7 -61 8 spruce_planks','fill -2 -61 -1 6 -61 7 oak_planks',
    'fill -1 -61 2 1 -61 4 stripped_dark_oak_log','fill 5 -61 2 7 -61 4 stripped_dark_oak_log',
    'fill -7 -60 10 9 -60 10 polished_andesite','fill 9 -60 -3 9 -60 9 polished_andesite'
  ])p.runCommand(command);
  const c=p.getComponent('minecraft:inventory').container;
  c.setItem(4,new ItemStack('minecraft:emerald',3));
  p.selectedSlotIndex=0;
  box=p.dimension.spawnEntity('aw:giltwing',{x:.5,y:-60,z:3.5});
  sealed=p.dimension.spawnEntity('aw:giltwing_lock',{x:6.5,y:-60,z:3.5});
  box.setRotation({x:0,y:0});
  sealed.setRotation({x:0,y:0});
  baseline=coord(box.location);
  console.warn('[giltwing] '+JSON.stringify([system.currentTick,'xyz',...baseline]));
  system.runTimeout(()=>log('ready'),4);
}
system.afterEvents.scriptEventReceive.subscribe(({sourceEntity:p,id,message})=>{
  if(id!=='aw:trunk'||!(p instanceof Player))return;
  const [action,arg]=message.trim().split(/ +/);
  if(action==='start'){start(p);return;}
  if(action==='resume'){
    owner=p;
    box=p.dimension.getEntities({type:'aw:giltwing'})[0];
    sealed=p.dimension.getEntities({type:'aw:giltwing_lock'})[0];
    log('resume');
    return;
  }
  if(owner?.id!==p.id||!box?.isValid)return;
  const on=arg==='on';
  if(action==='camera'){
    camera=on;
    if(!on)p.camera.clear();
  }
  if(action==='show')observe(p);
  if(action==='clear')p.camera.clear();
  if(action==='cancel')deny=on;
  if(action==='mark')box.triggerEvent(on?'aw:pin':'aw:unpin');
  if(action==='reverse')box.setProperty('aw:reverse',on);
  if(action==='slow')box.setProperty('aw:slow',on);
  if(action==='front'||action==='lock'||action==='edge'){
    p.camera.clear();
    const x=action==='front'?.5:action==='lock'?6.5:.5;
    const z=action==='edge'?1.88:.5;
    p.teleport({x,y:-60,z},{rotation:{x:action==='edge'?29:18,y:0}});
  }
  if(action==='log'){
    for(let i=0;i<rows.length;i+=3)p.sendMessage('[giltwing] '+JSON.stringify(rows.slice(i,i+3)));
    rows.length=0;
    return;
  }
  system.runTimeout(()=>log(action+(arg?'_'+arg:''),action==='lock'?sealed:box),4);
});
