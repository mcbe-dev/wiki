import { world } from '@minecraft/server';
world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (e.isFirstEvent) console.warn(e.block.getComponent('minecraft:dynamic_properties')?.get('aw:note'));
});
