import { system, world } from '@minecraft/server';

const markers=['aw:cl_lock','aw:cl_keep'];
const frames=['aw:frame','aw:window'];
let report=(...args)=>{};
export function onRepair(fn){report=fn;}

export function saveHome(e) {
  if(!e.isValid || !markers.includes(e.typeId) || e.getDynamicProperty('aw:home')!==undefined) return;
  const block=e.dimension.getBlock(e.location);
  if(!block || !frames.includes(block.typeId)) return;
  e.setDynamicProperty('aw:home',e.location);
  e.setDynamicProperty('aw:frame',block.typeId);
  e.setDynamicProperty('aw:dimension',e.dimension.id);
}

export function check(e) {
  if(!e.isValid || !markers.includes(e.typeId)) return 'absent';
  const d=e.dimension, home=e.getDynamicProperty('aw:home');
  if(typeof home!=='object' || !home || d.id!==e.getDynamicProperty('aw:dimension')) return 'unbound';
  if(!d.isChunkLoaded(home)) return 'unloaded';
  const block=d.getBlock(home);
  if(!block || !frames.includes(block.typeId) || block.typeId!==e.getDynamicProperty('aw:frame')) return 'missing';
  const at=e.location;
  const distance=Math.hypot(at.x-home.x,at.y-home.y,at.z-home.z);
  if(distance<0.0001) return 'home';
  if(distance>2) return 'far';
  e.teleport(home,{keepVelocity:false});
  return 'returned';
}

export function supports(block,piston,expanding){
  const attached=piston.getAttachedBlocksLocations();
  const dir=block.permutation.getState('facing_direction');
  const step=({2:[0,1],3:[0,-1],4:[1,0],5:[-1,0]})[Number(dir)];
  if(!step)return [];
  const [dx,dz]=step;
  const move=expanding?1:-1;
  const cells=new Map();
  const add=p=>cells.set([p.x,p.y,p.z].join(','),p);
  add({x:block.x+dx,y:block.y,z:block.z+dz});
  for(const p of attached){
    add(p);
    add({x:p.x+move*dx,y:p.y,z:p.z+move*dz});
  }
  return [...cells.values()];
}

world.afterEvents.entitySpawn.subscribe(({entity})=>saveHome(entity));
world.afterEvents.pistonActivate.subscribe(({block,piston,isExpanding})=>{
  const d=block.dimension;
  const found=new Set();
  for(const pos of supports(block,piston,isExpanding)){
    const above={x:pos.x+0.5,y:pos.y+1.5,z:pos.z+0.5};
    for(const e of d.getEntities({families:['aw_marker'],location:above,maxDistance:2})){
      if(found.has(e.id) || !markers.includes(e.typeId))continue;
      const home=e.getDynamicProperty('aw:home');
      if(typeof home!=='object'||!home || Math.floor(home.x)!==pos.x ||
          Math.floor(home.z)!==pos.z || Math.floor(home.y)!==pos.y+1)continue;
      found.add(e.id);
      const id=e.id;
      for(const delay of [1,3,6])system.runTimeout(()=>{
        const actor=world.getEntity(id);
        if(actor?.isValid) report(actor,delay,check(actor));
      },delay);
    }
  }
});
