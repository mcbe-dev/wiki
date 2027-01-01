import { BlockPermutation, BlockTypes, system, world } from '@minecraft/server';

const tag = 'keyring:trail';
const materials = new Map([
  ['minecraft:brick', 'post'],
  ['minecraft:gold_nugget', 'amber'],
  ['minecraft:lapis_lazuli', 'blue'],
]);

/** @param {import('@minecraft/server').ItemStack[]} stacks */
export function recipesFor(stacks) {
  const names = new Set();
  for (const stack of stacks) {
    const recipe = materials.get(stack.typeId);
    if (recipe) names.add(recipe);
    if (stack.hasTag(tag)) {
      names.add('label');
      names.add('journal');
    } else if (BlockTypes.get(stack.typeId) && BlockPermutation.resolve(stack.typeId).hasTag(tag)) {
      names.add('label');
    }
  }
  return names;
}

function grant(player, stacks) {
  if (!world.gameRules.recipesUnlock || !world.gameRules.doLimitedCrafting) return;
  for (const name of recipesFor(stacks)) player.runCommand('recipe give @s keyring:' + name);
}

world.afterEvents.playerInventoryItemChange.subscribe(({ player, itemStack }) => {
  if (itemStack) grant(player, [itemStack]);
});
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (!initialSpawn) return;
  system.run(() => {
    if (!player.isValid) return;
    const inventory = player.getComponent('minecraft:inventory')?.container;
    if (!inventory) return;
    const items = [];
    for (let i = 0; i < inventory.size; i++) {
      const stack = inventory.getItem(i);
      if (stack) items.push(stack);
    }
    grant(player, items);
  });
});
