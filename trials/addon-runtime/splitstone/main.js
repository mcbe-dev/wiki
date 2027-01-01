import { GameMode, ItemStack, system, world } from '@minecraft/server';

const inlay = 'splitstone:inlay';
const durability = item => item?.getComponent('minecraft:durability');
const enchantments = item => item?.getComponent('minecraft:enchantable');
const silk = item => enchantments(item)?.hasEnchantment('silk_touch');
const pick = item => item?.typeId.startsWith('minecraft:') && item.hasTag('minecraft:is_pickaxe');
const pending = new Set();

function wear(item) {
  const d = durability(item);
  const unbreaking = enchantments(item)?.getEnchantment('unbreaking')?.level ?? 0;
  if (Math.random() * 100 >= d.getDamageChance(unbreaking)) return item;
  if (d.damage >= d.maxDurability) return undefined;
  d.damage++;
  return item;
}

world.beforeEvents.playerBreakBlock.subscribe(event => {
  const { player, block, itemStack } = event;
  if (event.cancel || block.typeId !== inlay || player.getGameMode() !== GameMode.Survival) return;
  if (!silk(itemStack)) return; // Normal mining uses the pickaxe loot pool.
  event.cancel = true;
  if (!pick(itemStack) || !durability(itemStack)) return; // Refuse other Silk Touch tools.
  const { dimension, location } = block;
  const slot = player.selectedSlotIndex;
  const key = [dimension.id, location.x, location.y, location.z].join('/');
  if (pending.has(key)) return;
  pending.add(key);
  system.run(() => {
    try {
      if (!player.isValid || player.dimension.id !== dimension.id || player.selectedSlotIndex !== slot ||
          player.getGameMode() !== GameMode.Survival) return;
      const target = dimension.getBlock(location);
      if (target?.typeId !== inlay) return;
      const inventory = player.getComponent('minecraft:inventory').container;
      const held = inventory.getItem(slot);
      if (held?.typeId !== itemStack.typeId || !silk(held) ||
          durability(held)?.damage !== durability(itemStack).damage) return;
      const result = wear(held);
      const point = target.center();
      target.setType('minecraft:air');
      inventory.setItem(slot, result);
      if (world.gameRules.doTileDrops) dimension.spawnItem(new ItemStack('splitstone:jewel'), point);
      dimension.playSound('dig.stone', point);
      if (!result) player.playSound('random.break');
    } finally {
      pending.delete(key);
    }
  });
});
