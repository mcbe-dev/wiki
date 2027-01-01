import { BlockPermutation, GameMode, system, world } from '@minecraft/server';
import { ids } from './species.js';

const faceKey = 'minecraft:block_face';
const peeled = new Map([[ids.log, ids.stripped_log], [ids.wood, ids.stripped_wood]]);
const axes = new Set(['wooden', 'stone', 'copper', 'iron', 'golden', 'diamond', 'netherite'].map(m => 'minecraft:' + m + '_axe'));

// Both block definitions expose the same placement trait.
function replaceLog(block, stripped) {
  const face = block.permutation.getState('minecraft:block_face');
  const next = BlockPermutation.resolve(stripped, { 'minecraft:block_face': face });
  block.setPermutation(next);
}

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  const { block, player, itemStack } = e;
  const before = block.typeId, stripped = peeled.get(before), axe = itemStack?.typeId;
  if (!stripped || !axes.has(axe)) return; // Let players build against the bark.
  const mode = player.getGameMode();
  if (mode !== GameMode.Survival && mode !== GameMode.Creative) return;
  e.cancel = true;
  if (!e.isFirstEvent) return;
  const face = block.permutation.getState(faceKey);
  const slot = player.selectedSlotIndex;
  system.run(() => {
    if (!player.isValid || !block.isValid || player.getGameMode() !== mode ||
        player.dimension.id !== block.dimension.id || player.selectedSlotIndex !== slot ||
        block.typeId !== before || block.permutation.getState(faceKey) !== face) return;
    const bag = player.getComponent('minecraft:inventory').container;
    const held = bag.getItem(slot);
    if (held?.typeId !== axe) return;
    const wear = held.getComponent('minecraft:durability');
    if (!wear) return;
    replaceLog(block, stripped);
    if (mode === GameMode.Survival && !wear.unbreakable) {
      if (wear.damage + 1 >= wear.maxDurability) bag.setItem(slot);
      else {
        wear.damage++;
        bag.setItem(slot, held);
      }
    }
    block.dimension.playSound('use.wood', block.center());
  });
});
