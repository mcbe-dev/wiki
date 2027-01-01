import { world } from '@minecraft/server';

// Keep a name provided with /summon or a named spawn egg.
world.afterEvents.entitySpawn.subscribe(({entity}) => {
  if (entity.typeId === 'aw:giltwing' && !entity.nameTag) entity.nameTag = 'Giltwing';
});
