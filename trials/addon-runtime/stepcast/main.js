import { system, world } from '@minecraft/server';
import { heading, legs, live, plan } from './path.js';

const active=new Map(), ready=new Map();
let observe=(p,event,...arg)=>{};
export const watch=fn=>{observe=fn;};

function status(p,key) {
  p.onScreenDisplay.setActionBar({translate:'stepcast.'+key});
}

function safe(p) {
  return !p.isFlying && !p.isGliding && !p.isSneaking && !p.isSwimming && !p.isInWater &&
    !p.isClimbing && !p.isSleeping && !p.hasComponent('minecraft:riding') &&
    p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId==='stair:stride';
}

function stop(p,why) {
  const job=active.get(p.id);
  active.delete(p.id);
  ready.set(p.id,system.currentTick+10);
  observe(p,'stop',why,job?.i??0);
  status(p,why);
  p.playSound(why==='arrived'?'random.orb':'random.click',{volume:0.35,pitch:why==='arrived'?1.6:0.7});
}

function reject(p,e) {
  const known=['blocked','gap','shape','align','side','changed','unloaded'];
  stop(p,known.includes(e.message)?e.message:'unloaded');
}

function start(p) {
  if(active.has(p.id) || (ready.get(p.id)??0)>system.currentTick) return;
  try {
    if(!safe(p) || !p.isOnGround) return stop(p,'stand');
    const n=heading(p.getViewDirection());
    const track=plan(pos=>p.dimension.getBlock(pos),p.location,n);
    active.set(p.id,{...track,i:0,dimension:p.dimension.id});
    observe(p,'start',n);
    status(p,'travel');
    p.playSound('random.click',{volume:0.3,pitch:1.4});
  } catch(e) {reject(p,e);}
}

function advance(p,job) {
  if(p.dimension.id!==job.dimension || !safe(p)) return stop(p,'cancel');
  const prev=job.i?job.points[job.i-1]:job.origin, cur=p.location;
  const tol=job.i?0.04:0.13;
  if(Math.abs(cur.x-prev.x)>tol || Math.abs(cur.z-prev.z)>tol || Math.abs(cur.y-prev.y)>0.02) {
    return stop(p,'changed');
  }
  const next=job.points[job.i];
  if(!live(pos=>p.dimension.getBlock(pos),prev,next??prev,job.axis)) return stop(p,'changed');
  if(!next) return stop(p,'arrived');
  for(const leg of legs(cur,next)) {
    if(!p.tryTeleport(leg,{checkForBlocks:true,keepVelocity:false})) return stop(p,'changed');
    p.clearVelocity();
  }
  job.i++;
  observe(p,'step',job.i);
  if(prev.y!==next.y) p.playSound('random.click',{volume:0.15,pitch:next.y>prev.y?1.4:0.8});
}

system.beforeEvents.startup.subscribe(({itemComponentRegistry})=>{
  itemComponentRegistry.registerCustomComponent('stair:cast',{
    onUse({source}){start(source);},
    onUseOn({source}){start(source);}
  });
});
system.runInterval(()=>{
  if(!active.size)return;
  for(const p of world.getAllPlayers()) {
    const job=active.get(p.id);
    if(!job)continue;
    try{advance(p,job);}catch(e){if(p.isValid)reject(p,e);}
  }
},1);
world.afterEvents.playerLeave.subscribe(({playerId})=>{active.delete(playerId);ready.delete(playerId);});
world.afterEvents.entityDie.subscribe(({deadEntity:e})=>{if(e.typeId==='minecraft:player')active.delete(e.id);});
