export const item = 'finial:owl';

export function cell({ x, y, z }) {
  return { x: x + 0.5, y: y + 1, z: z + 0.5 };
}

// Snap the player's signed yaw first, then turn the owl toward them.
export function facing(yaw) {
  // Treat tiny differences below the reporting precision consistently at ties.
  const magnitude = Math.round(Math.abs(yaw) * 10000) / 10000;
  const quarter = Math.sign(yaw) * Math.floor(magnitude / 90 + 0.5);
  return (quarter * 90 + 360) % 360 - 180;
}

export function room(block) {
  if (block.isAir || block.isLiquid || block.typeId === 'minecraft:mob_spawner') return false;
  const location = cell(block);
  try {
    return !!block.dimension.getBlock(location)?.isAir &&
      block.dimension.getEntities({ type: item, location, maxDistance: 0.95 }).length === 0;
  } catch { return false; }
}
