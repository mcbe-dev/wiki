import { system, world } from '@minecraft/server';

// Read-only diagnostics. The behavior event owns the property and command.
const id='aw:bell_board';
let run='first';

/** @param {string} kind @param {import('@minecraft/server').Entity} actor */
function read(kind,actor) {
  if (actor.isValid && actor.typeId===id) {
    console.warn('AW-BELL '+JSON.stringify({run,kind,tick:system.currentTick,ring:actor.getProperty('aw:ring')}));
  }
}
system.afterEvents.scriptEventReceive.subscribe(({id:key,message,sourceEntity})=>{
  if (key!=='aw:bell' || !sourceEntity || !/^[a-z0-9-]{1,18}$/.test(message)) return;
  const hit=sourceEntity.getEntitiesFromViewDirection({maxDistance:6}).find(h=>h.entity.typeId===id);
  if (hit) {
    run=message;
    read('aim',hit.entity);
  }
});
world.afterEvents.playerInteractWithEntity.subscribe(({target})=>{
  if (target.typeId!==id) return;
  read('input',target);
  system.runTimeout(()=>read('settled',target),2);
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(({entity,eventId})=>{
  if (eventId==='aw:ring') read('event',entity);
});
