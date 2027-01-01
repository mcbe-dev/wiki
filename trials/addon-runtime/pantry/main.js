import { system, world } from '@minecraft/server';

// Read in the interaction tick. Only the display is deferred.
/** @param {import('@minecraft/server').Block} block */
export function preview(block) {
  const grid = block.getComponent('minecraft:recipe_processing');
  if (!grid) return;
  let used = 0;
  for (let i = 0; i < grid.inputSlotCount; i++) {
    if (grid.getInputItem(i)) used++;
  }
  const output = grid.getOutputItem();
  const prefix = { text: '§e' + used + '/' + grid.inputSlotCount + ' §7→ §f' };
  const name = output?.localizationKey;
  return {
    rawtext: output
      ? [prefix, name ? { translate: name } : { text: output.typeId }, { text: ' §a×' + output.amount }]
      : [prefix, { text: '§c–' }],
  };
}

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (e.itemStack?.typeId !== 'minecraft:book' || e.block.typeId !== 'minecraft:crafter') return;
  e.cancel = true;
  if (!e.isFirstEvent) return;
  const player = e.player;
  let message;
  try {
    message = preview(e.block);
  } catch {
    // The block can become unavailable. Keep this distinct from a recipe miss.
  }
  system.run(() => {
    if (player.isValid) player.onScreenDisplay.setActionBar(message ?? '§c?');
  });
});
