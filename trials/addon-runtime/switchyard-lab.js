import { world, system, EntityDamageCause } from '@minecraft/server';

let g,l,r,cmd='-',phase='-',round=0,arm=0,prev='',records=[];
const note=(op,data={})=>console.warn('[switchyard] '+JSON.stringify({t:system.currentTick,round,cmd,phase,op,...data}));
function side(entity){return entity?.id===l?.id?'A':entity?.id===r?.id?'B':entity?.typeId==='minecraft:player'?'P':'?'}
function safeRemove(e){if(e?.isValid)e.remove()}
function stop(){arm++;for(const e of [g,l,r])safeRemove(e);g=l=r=undefined}
function flags(hit){
 return [hit.getProperty('aw:a'),hit.getProperty('aw:b'),hit.getProperty('aw:p'),hit.getProperty('aw:has'),hit.getProperty('aw:lock')].map(Number).join('');
}
function stage(who){
 if(!g?.isValid)return;
 if(['mark','near','search','fixed'].includes(cmd)){
   for(const e of [l,r,...world.getAllPlayers()])if(e?.isValid)e.removeTag('aw_current');
   who.addTag('aw_current');
 }
 if(cmd==='pulse'){
   g.triggerEvent('aw:leave');
   const self=g;
   system.runTimeout(()=>{if(self.isValid)self.triggerEvent('aw:join')},2);
 }
}
world.afterEvents.entityHurt.subscribe(e=>{
 const src=e.damageSource.damagingEntity;
 if(e.hurtEntity.id===g?.id){
  note('hurt',{from:side(src),damage:e.damage,cause:e.damageSource.cause});
  if(src?.isValid)stage(src);
 }else if(src?.id===g?.id)note('contact',{to:side(e.hurtEntity),damage:e.damage,cause:e.damageSource.cause});
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(e=>{
 if(e.entity.id===g?.id&&['aw:found','aw:lost','aw:join','aw:leave','minecraft:entity_spawned'].includes(e.eventId))note('target',{signal:e.eventId.slice(3)});
});
system.runInterval(()=>{
 try{
  if(!g?.isValid)return;
  const f=flags(g),age=system.currentTick-start;
  if(f!==prev||[0,3,8,15,23,30,45,60,80,120].includes(age)){
   note('sample',{age,f,rot:+g.getRotation().y.toFixed(2),x:+g.location.x.toFixed(2),z:+g.location.z.toFixed(2)});
   prev=f;
  }
  g.triggerEvent('aw:sense');
 }catch(err){note('error',{reason:String(err)});stop()}
},1);
let start=0;
function action(s){
 phase=s;start=system.currentTick;
 if(s==='a'||s==='b'||s==='p'){
  const source=s==='a'?l:s==='b'?r:world.getAllPlayers()[0];
  const ok=g.applyDamage(1,{cause:EntityDamageCause.entityAttack,damagingEntity:source});
  note('hit',{ok,from:side(source),f:flags(g)});
 }else if(s==='dropa')safeRemove(l);
 else if(s==='dropb')safeRemove(r);
 else if(s==='clear'){for(const ent of [l,r])if(ent?.isValid)ent.removeTag('aw_current')}
 else if(s==='go')g.triggerEvent('aw:go');
 else if(s==='read')note('read',{f:flags(g)});
 else if(s==='off'){note('off');stop()}
}
function place(p,variant,gap){
 stop();round++;phase='start';start=system.currentTick;cmd=variant;prev='';
 const d=p.dimension;
 const spawn=(id,x,z)=>d.spawnEntity('aw:'+id,{x,y:-60,z});
 g=spawn('sentry_'+variant,0.5,0.5);g.setRotation({x:0,y:0});
 l=spawn('lamp_a',0.5-gap,0.5+gap*.6);l.addTag('aw_a');
 r=spawn('lamp_b',0.5+gap,0.5+gap*.6);r.addTag('aw_b');
 if(cmd==='pulse')g.triggerEvent('aw:join');
 note('place',{gap});
}
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:switchyard'||e.sourceEntity?.typeId!=='minecraft:player')return;
 note('command',{s:e.message});
 const [op,value,n]=e.message.trim().split(/ +/);
 try{
  if(op==='set')place(e.sourceEntity,value,Number(n||4));
  else if(op==='series'){
   const todo=value.split(','),p=e.sourceEntity;
   stop();let serial=arm;
   function schedule(){
    if(serial!==arm||!p.isValid)return;
    const trial=todo.shift();
    if(!trial)return action('off');
    const [name,order='ab',spacing='34',pursuit='wait']=trial.split(':');
    place(p,name,Number(n||4));serial=arm;
    note('sequence',{order,spacing:Number(spacing),pursuit});
    const hit=Array.from(order,(evt,i)=>[20+i*Number(spacing),evt]);
    const move=pursuit==='early'?5:hit.at(-1)[0]+Number(pursuit==='wait'?28:pursuit);
    for(const [offset,evt] of [...hit,[move,'go']]){
     const t=serial;
     system.runTimeout(()=>{if(t===arm)action(evt)},offset);
    }
    system.runTimeout(schedule,Math.max(hit.at(-1)[0],move)+99);
   }
   schedule();
  }else action(op)
 }catch(err){note('error',{reason:String(err)})}
});
note('load');
