import {world,system} from '@minecraft/server';
let actor, trial='-', seq=0;
const note=(op,more={})=>console.warn('[chime] '+JSON.stringify({tick:system.currentTick,seq,trial,op,...more}));
function sample(op){
 if(!actor?.isValid)return note(op,{valid:false});
 const p=world.getAllPlayers()[0], hit=p.getEntitiesFromViewDirection({maxDistance:7})[0];
 note(op,{pressed:actor.getProperty('aw:pressed'),eye:p.getHeadLocation(),loc:actor.location,
  invisible:!!actor.getEffect('invisibility'),selected:hit?.entity?.typeId,distance:hit?.distance});
}
world.beforeEvents.playerInteractWithEntity.subscribe(e=>note('before',{type:e.target.typeId,slot:e.itemStack?.typeId}));
world.afterEvents.playerInteractWithEntity.subscribe(e=>note('after',{type:e.target.typeId,slot:e.beforeItemStack?.typeId}));
world.afterEvents.dataDrivenEntityTrigger.subscribe(e=>{
 if(!e.entity.typeId.startsWith('aw:chime_'))return;
 note('event',{id:e.eventId,type:e.entity.typeId});
// begin b
 if(e.eventId==='aw:press'&&['aw:chime_script','aw:chime_pair'].includes(e.entity.typeId)){
  note('script',{type:e.entity.typeId});
  e.entity.dimension.playSound('aw.chime',e.entity.location);
 }
// end b
 if(e.eventId==='aw:press')system.runTimeout(()=>sample('settled'),3);
});
system.afterEvents.scriptEventReceive.subscribe(e=>{
 if(e.id!=='aw:bell')return;
 const p=e.sourceEntity, [cmd,name,z]=e.message.trim().split(/ +/);
 if(p?.typeId!=='minecraft:player')return;
 try{
  if(cmd==='check')return sample('read');
  if(cmd==='force')return actor.triggerEvent('aw:press');
  if(cmd==='ref'){
   note(cmd,{sound:name});
   p.dimension.playSound(name,p.location);
   return;
  }
  if(actor?.isValid)actor.remove();
  if(cmd==='off')return note('off',{done:true});
  if(cmd!=='set'||!name||!/^[a-z]+$/.test(name))return;
  trial=name;seq++;
  actor=p.dimension.spawnEntity('aw:chime_'+trial,{x:.5,y:-60,z:Number(z||4)});
  actor.setRotation({x:0,y:0});
  system.runTimeout(()=>sample('ready'),7);
 }catch(err){note('failure',{failure:String(err)})}
});
note('loaded');
