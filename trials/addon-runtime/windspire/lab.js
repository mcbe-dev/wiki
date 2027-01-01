import { Player,system } from '@minecraft/server';

// The offsets are from the actor root along +Y and -Z. Units are blocks.
const visits=new Map();
system.afterEvents.scriptEventReceive.subscribe(({sourceEntity:p,id,message})=>{
  if(id!=='windspire:camera'||!(p instanceof Player))return;
  if(message==='clear'){
    p.camera.clear();
    return;
  }
  if(message==='log'){
    for(const row of visits.get(p.id)??[])p.sendMessage('[spire] '+JSON.stringify(row));
    visits.delete(p.id);
    return;
  }
  const actor=p.dimension.getEntities({type:'aw:windspire',location:p.location,closest:1})[0];
  if(!actor)return;
  const [back,up=0]=message.trim().split(/ +/).map(Number);
  if(!Number.isFinite(back)||!Number.isFinite(up)||back<1||back>96||Math.abs(up)>30)return;
  const {x,y,z}=actor.location;
  const camera={x,y:y+up,z:z-back};
  const pitch=Math.atan2(up,back)*180/Math.PI;
  p.camera.setCamera('minecraft:free',{location:camera,rotation:{x:pitch,y:0}});
  const rows=visits.get(p.id)??[];
  const point=v=>[v.x,v.y,v.z];
  rows.push([back,up,point(p.location),point(actor.location),point(camera),pitch]);
  visits.set(p.id,rows.slice(-40));
});
