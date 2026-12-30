import {system,world} from '@minecraft/server';

const property = 'aw:flight';
const active = new Map();
const owned = type => type==='aw:fuse_guided'||type==='aw:fuse_guard';

function parse(e){
 const raw=e.getDynamicProperty(property);
 if(typeof raw!=='string')return;
 let v;
 try{v=JSON.parse(raw)}catch{return}
 if(v&&typeof v.dimension==='string'&&[v.x,v.y,v.z,v.start,v.range,v.life].every(Number.isFinite)&&v.range>0&&v.life>0)return v;
}

export function decision(c,dim,pos,now){
 if(dim!==c.dimension)return 'dimension';
 if(now<c.start||now-c.start>=c.life)return 'time';
 const dx=pos.x-c.x,dy=pos.y-c.y,dz=pos.z-c.z;
 if(dx*dx+dy*dy+dz*dz>=c.range*c.range)return 'range';
}

export function track(e,range,life){
 if(!owned(e.typeId)||!Number.isFinite(range)||range<=0||!Number.isInteger(life)||life<1)throw Error('Invalid flight parameters');
 const {x,y,z}=e.location;
 const rule={x,y,z,start:system.currentTick,dimension:e.dimension.id,range,life};
 e.setDynamicProperty(property,JSON.stringify(rule));
 active.set(e.id,{e,rule});
}

export function countFlights(){return active.size}

export function watch(report){
 function check(id,v,source,now){
   const {e,rule}=v;
   if(!e.isValid){active.delete(id);return}
   const at=e.location;
   const why=decision(rule,e.dimension.id,at,now);
   if(!why)return;
   const data={why,source,id,age:now-rule.start,distance:Math.hypot(at.x-rule.x,at.y-rule.y,at.z-rule.z)};
   e.remove();
   active.delete(id);
   report(data);
 }
 world.afterEvents.entityLoad.subscribe(({entity:e})=>{
   if(!e.isValid||!owned(e.typeId))return;
   const rule=parse(e);
   if(!rule)return;
   active.set(e.id,{e,rule});
   check(e.id,{e,rule},'reload',system.currentTick);
 });
 system.runInterval(()=>{
  if(!active.size)return;
  const now=system.currentTick;
  for(const [id,v] of active){
    try{check(id,v,'tick',now)}
    catch(err){if(!v.e.isValid)active.delete(id);else console.warn(String(err))}
  }
 },1);
}
