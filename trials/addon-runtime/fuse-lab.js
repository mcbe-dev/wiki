import {system,world} from '@minecraft/server';
import {countFlights,track,watch} from './travel.js';

const kinds=['bare','short','clock','both','classic','keep','guard','guided'];
const origin={x:0.5,y:-60,z:0.5};
const far={x:608.5,y:-60,z:0.5};
const prefix='aw:fuse_';
const who=e=>e.typeId.slice(prefix.length);
let batch;
let shots={};
const out=(op,info={})=>console.warn('[fuse] '+JSON.stringify({op,t:system.currentTick,at:world.getAbsoluteTime(),...info}));
const xyz=p=>[p.x,p.y,p.z].map(v=>Number(v.toFixed(4)));
function safe(fn){try{return fn()}catch{return null}}
function brief(e){
 if(!e?.isValid)return null;
 const a=e.location;
 return [xyz(a),xyz(e.getVelocity()),safe(()=>e.dimension.isChunkLoaded(a)),safe(()=>e.getDynamicProperty('aw:stamp')??null)];
}
function findKind(id){return kinds.find(k=>shots[k]?.id===id)}
world.afterEvents.entityRemove.subscribe(({removedEntityId:id})=>{
 const k=findKind(id);
 if(k)out('gone',{k,mode:batch?.mode});
});
world.afterEvents.entityLoad.subscribe(({entity:e})=>{
 if(e.isValid&&e.typeId.startsWith(prefix))out('loaded',{k:who(e),same:shots[who(e)]?.id===e.id,read:brief(e)});
});
watch(v=>out('policy',{...v,k:findKind(v.id),id:undefined,distance:Number(v.distance.toFixed(4))}));
function snap(d,key,t){
 const present=d.getEntities({families:['aw_fuse']});
 const states=Object.entries(shots).map(([k,s])=>{
 const e=safe(()=>world.getEntity(s.id))||undefined;
 return [k,s.e.isValid,!!e,present.some(a=>a.id===s.id),safe(()=>brief(e||s.e))??null];
 });
 out('sample',{mode:batch?.mode,key,dt:t,inRange:d.isChunkLoaded(origin),active:countFlights(),states});
}
function fire(p,mode){
 const d=p.dimension;
 if(!d.isChunkLoaded(origin))throw Error('Stand near the origin in the empty lab.');
 const old=d.getEntities({families:['aw_fuse']});
 if(old.length)throw Error('Clean only in the lab before firing again.');
 shots={};
 batch={start:system.currentTick,p,d,mode};
 p.teleport(origin,{rotation:{x:0,y:0}});
 for(const [i,k]of kinds.entries()){
   const pos={x:.5+2*(i-3.5),y:-56,z:5.5};
   const e=d.spawnEntity(prefix+k,pos);
   e.setDynamicProperty('aw:stamp',mode+'/'+k);
   shots[k]={e,id:e.id};
   const c=e.getComponent('minecraft:projectile');
   c.owner=p;
   if(k==='guided'||k==='guard')track(e,24,80);
   const v=({sky:{x:0,y:3,z:0},lane:{x:0,y:0,z:1.5},low:{x:0,y:0,z:0.05},away:{x:0,y:0,z:0.05},hold:{x:0,y:0,z:0.05}})[mode];
   c.shoot(v);
 }
 out('fire',{mode,types:kinds});
 snap(d,'start',0);
}
system.runInterval(()=>{
 if(!batch)return;
 const {start,p,d,mode}=batch;
 const t=system.currentTick-start;
 try{
  if(mode==='away'&&t===12){snap(d,'leaving',t);p.teleport(far,{rotation:{x:0,y:180}});out('far',{dt:t})}
  if(mode==='away'&&t===240){snap(d,'returning',t);p.teleport(origin,{rotation:{x:0,y:0}});out('home',{dt:t})}
  if([1,2,5,8,10,13,15,16,17,18,20,24,28,30,32,34,36,38,40,42,44,46,48,50,55,57,58,59,60,61,62,63,65,70,75,79,80,81,82,90,95,110,120,125,128,130,135,140,145,150,160,180,200,220,239,241,242,243,244,245,250,260,270,280,290,300,310,320,340,360,400].includes(t))snap(d,'tick',t);
  if(t===400){
    out('end',{mode});
    batch=undefined;
  }
 }catch(err){out('error',{msg:String(err),dt:t});batch=undefined}
},1);
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:fuse'||e.sourceEntity?.typeId!=='minecraft:player')return;
 const p=e.sourceEntity,d=p.dimension;
 const op=e.message.trim();
 try{
 if(op==='pad'){for(let i=0;i<26;i++)out('pad',{i,txt:'-'.repeat(156)});return}
 if(op==='scan'){snap(d,'manual',0);return}
 if(op==='show'){
  const r=d.getEntities({families:['aw_fuse']}).sort((a,b)=>who(a).localeCompare(who(b)));
  out('show',{list:r.map(a=>[who(a),brief(a)])});
  p.sendMessage('Live ('+r.length+') '+r.map(x=>who(x)+' '+Math.round(x.location.y)).join(' | '));
  return;
 }
 if(op==='clear'){
  batch=undefined;
  const old=d.getEntities({families:['aw_fuse']});
  for(const a of old)if(a.typeId.startsWith(prefix))a.remove();
  out('clear',{removed:old.length});
  return;
 }
 if(!batch&&['sky','lane','low','away','hold'].includes(op)&&d.id==='minecraft:overworld')fire(p,op);
 }catch(err){out('error',{msg:String(err),cmd:op});batch=undefined}
});
system.run(()=>out('boot'));
