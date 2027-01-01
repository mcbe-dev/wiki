// LAB ONLY. Use a dedicated loaded, unpowered and isolated test block.
// A real inventory must never be used to test an arbitrary pattern.
/**
 * @param {import('@minecraft/server').Block} block
 * @param {(import('@minecraft/server').ItemStack | undefined)[]} slots
 */
export function sample(block, slots) {
  if (block.typeId !== 'minecraft:crafter') throw Error('not a crafter');
  if (block.getRedstonePower() !== 0 || block.permutation.getState('triggered_bit') ||
      block.permutation.getState('crafting')) throw Error('active');
  const grid = block.getComponent('minecraft:recipe_processing');
  if (!grid || grid.inputSlotCount !== 9 || slots.length !== 9) throw Error('grid');
  for (let i = 0; i < 9; i++) {
    if (grid.getInputItem(i)) throw Error('occupied');
    if (!grid.getInputSlotEnabled(i)) throw Error('disabled');
  }
  const touched = [];
  try {
    for (let i = 0; i < 9; i++) {
      if (!slots[i]) continue;
      touched.push(i);
      grid.setInputItem(i, slots[i]);
    }
    return grid.getOutputItem();
  } finally {
    for (const i of touched) grid.setInputItem(i);
  }
}
