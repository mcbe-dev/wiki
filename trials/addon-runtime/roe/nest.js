import { world } from '@minecraft/server';

// Run once from a confirmed breeding event, in a writable tick. The mob owns the site choice.
export function layInSource(mob, pos) {
  if (!world.gameRules.mobGriefing) return 'disabled';
  if (!mob.isValid || mob.typeId !== 'roe:skipper' || !mob.getProperty('roe:ready')) return 'not_ready';
  const { x, y, z } = mob.location;
  if (Math.hypot(x - pos.x - 0.5, y - pos.y, z - pos.z - 0.5) > 1.7) return 'too_far';
  const block = mob.dimension.getBlock(pos);
  if (block?.typeId !== 'minecraft:water' || block.permutation.getState('liquid_depth') !== 0) return 'not_source';
  if (block.below()?.typeId !== 'minecraft:sand') return 'not_sand';
  if (!mob.isInWater) return 'dry_mob';
  const original = block.permutation;
  try {
    block.setType('minecraft:turtle_egg');
    if (!block.isWaterlogged) block.setWaterlogged(true);
    if (block.typeId !== 'minecraft:turtle_egg' || !block.isWaterlogged) throw Error('Cannot retain water');
    mob.triggerEvent('roe:laid');
    return 'placed';
  } catch (error) {
    if (block.typeId === 'minecraft:turtle_egg') block.setPermutation(original);
    throw error;
  }
}
