import { system, world } from '@minecraft/server';
import { distance, firstObstacle, logs, mix, plan, shape } from './route.js';

const item = 'shaft:reel';
const jobs = new Map(), ready = new Map();
let trace = (player, stage, ...values) => {};
export function observe(callback) { trace = callback; }

function held(p) {
  return p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId === item;
}

function equipped(p) {
  return !p.isFlying && !p.isGliding && !p.isSwimming && !p.isInWater &&
    !p.isClimbing && !p.isSleeping && !p.hasComponent('minecraft:riding');
}

function report(p,code) {
  p.onScreenDisplay.setActionBar({translate:'shaft.'+code});
}

function overAir(p) {
  // isOnGround stayed true during a sequence of air teleports in the lab.
  const feet=p.location;
  if (!p.isOnGround) return true;
  const y=Math.floor(feet.y-0.02);
  const below=p.dimension.getBlock({x:Math.floor(feet.x),y,z:Math.floor(feet.z)});
  if (!below || below.isLiquid) return true;
  const span=shape(below);
  return !span || Math.abs(feet.y-y-span[1])>0.01;
}

function finish(p,code,detail) {
  const j=jobs.get(p.id);
  jobs.delete(p.id);
  ready.set(p.id,system.currentTick+12);
  let brake=false;
  if (j?.i && j.dimension===p.dimension.id && !p.hasComponent('minecraft:riding')) {
    p.clearVelocity();
    if (code!=='landed' && overAir(p) && !p.getEffect('slow_falling')) {
      brake=!!p.addEffect('slow_falling',160,{amplifier:0,showParticles:false});
    }
  }
  trace(p,'stop',code,j?.i??0,brake,detail);
  report(p,code);
  p.playSound(code==='landed' ? 'random.orb' : 'random.click',{volume:0.35,pitch:code==='landed'?1.4:0.7});
}

function launch(p) {
  if (jobs.has(p.id) || (ready.get(p.id)??0)>system.currentTick) return;
  try {
    if (!held(p) || overAir(p) || p.isSneaking || !equipped(p)) return finish(p,'stand');
    const start=p.location, d=p.dimension;
    const hit=d.getBlockFromRay({...start,y:start.y+1.62},p.getViewDirection(),
      {maxDistance:30,includePassableBlocks:true,includeLiquidBlocks:true});
    if (!hit || !logs.has(hit.block.typeId)) return finish(p,'timber',hit?.block.typeId);
    const anchor=hit.block.location, id=hit.block.typeId;
    const path=plan(pos=>d.getBlock(pos),start,anchor);
    if (path.reason) return finish(p,path.reason,path.obstacle);
    const job={dimension:d.id,anchor,id,points:path.points,end:path.end,prev:start,i:0};
    jobs.set(p.id,job);
    trace(p,'start',anchor,id,path.points.length);
    p.playSound('random.bow',{pitch:0.8,volume:0.5});
    report(p,'pull');
  } catch { finish(p,'unavailable'); }
}

function cable(p,j) {
  if (j.i%2) return;
  const a=p.location, b=j.end;
  a.y+=0.96;
  const n=Math.min(28,Math.floor(distance(a,b)*2.8));
  for (let k=1;k<=n;k++) p.spawnParticle('shaft:link',mix(a,b,k/n));
}

function advance(p,j) {
  if (p.dimension.id!==j.dimension || !equipped(p)) return finish(p,'exit');
  if (p.isSneaking || !held(p)) return finish(p,'cancel');
  const cur=p.location;
  if (distance(cur,j.prev)>0.45) return finish(p,'drift');
  const read=pos=>p.dimension.getBlock(pos);
  if (read(j.anchor)?.typeId!==j.id) return finish(p,'lost');
  if (j.i===j.points.length) {
    if (firstObstacle(read,cur,j.end)) return finish(p,'obstacle');
    // A matching log and clear body were just verified. The ground flag can lag on arrival.
    if (distance(cur,j.end)>0.15 || Math.abs(cur.y-j.end.y)>0.01) return finish(p,'drift');
    return finish(p,'landed');
  }
  const next=j.points[j.i];
  const changed=firstObstacle(read,cur,next) ?? firstObstacle(read,j.end,j.end);
  if (changed) return finish(p,'obstacle',changed);
  if (!p.tryTeleport(next,{checkForBlocks:true,keepVelocity:false})) return finish(p,'move');
  p.clearVelocity();
  j.i++;
  j.prev=next;
  trace(p,'step',j.i);
  cable(p,j);
}

system.beforeEvents.startup.subscribe(({itemComponentRegistry})=>{
  itemComponentRegistry.registerCustomComponent('shaft:cast',{
    onUse({source}) { launch(source); },
    onUseOn({source}) { launch(source); }
  });
});
system.runInterval(()=>{
  if (!jobs.size) return;
  for (const p of world.getAllPlayers()) {
    const j=jobs.get(p.id);
    if (!j) continue;
    try { advance(p,j); }
    catch { if(p.isValid) finish(p,'unavailable'); }
  }
},1);
world.afterEvents.playerLeave.subscribe(({playerId})=>{ jobs.delete(playerId); ready.delete(playerId); });
world.afterEvents.entityDie.subscribe(({deadEntity:e})=>{ if(e.typeId==='minecraft:player') jobs.delete(e.id); });
