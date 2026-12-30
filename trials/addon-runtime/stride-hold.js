import { system, world } from '@minecraft/server';

const tracked = new Map();
function track({ entity }) {
  if (entity.typeId === 'aw:stride_saved') tracked.set(entity.id, entity);
}
world.afterEvents.entitySpawn.subscribe(track);
world.afterEvents.entityLoad.subscribe(track);
system.runInterval(() => {
  for (const [id, actor] of tracked) {
    if (!actor.isValid) {
      tracked.delete(id);
    } else if (!actor.getProperty('aw:held')) {
      actor.setProperty('aw:step', (Number(actor.getProperty('aw:step')) + 1) % 80);
    }
  }
}, 1);
