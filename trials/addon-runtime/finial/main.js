import { Direction, world } from '@minecraft/server';
import { cell, facing, room, item } from './snap.js';

// Keep vanilla item use, consumption and loot. Limit hand placement to clear floor cells.
world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (e.itemStack?.typeId !== item) return;
  if (!e.isFirstEvent || e.blockFace !== Direction.Up || !room(e.block)) e.cancel = true;
});
world.afterEvents.playerInteractWithBlock.subscribe(e => {
  if (e.beforeItemStack?.typeId !== item || e.blockFace !== Direction.Up) return;
  const at = cell(e.block);
  const matches = e.block.dimension.getEntities({ type: item, location: at, maxDistance: 0.1 });
  if (matches.length === 1) matches[0].setRotation({ x: 0, y: facing(e.player.getRotation().y) });
});
