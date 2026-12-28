import { world } from '@minecraft/server';
world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (e.isFirstEvent && e.player.isValid()) console.warn(e.faceLocation.x);
});
