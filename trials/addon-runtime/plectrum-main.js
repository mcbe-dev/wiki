import { world } from '@minecraft/server';
import { playMaceCue } from './plectrum.js';

// A restored selection can arrive before the first spawn.
const ready = new Set();
world.afterEvents.playerSpawn.subscribe(({ player }) => {
  ready.add(player.id);
});
world.afterEvents.playerLeave.subscribe(({ playerId }) => {
  ready.delete(playerId);
});
world.afterEvents.playerHotbarSelectedSlotChange.subscribe(event => {
  if (ready.has(event.player.id)) playMaceCue(event);
});
