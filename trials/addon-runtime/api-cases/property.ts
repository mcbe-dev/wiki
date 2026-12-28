import { world } from '@minecraft/server';
world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  const valid: boolean = e.player.isValid;
  if (e.isFirstEvent && valid) console.warn(e.faceLocation.x);
});
