export function newSteps(entity, previous, accepts, atFeet) {
  const current = new Map();
  if (entity.isOnGround) {
    for (const block of entity.getAllBlocksStandingOn({ ignoreThinBlocks: false })) {
      if (!accepts(block)) continue;
      const key = [block.dimension.id, block.x, block.y, block.z].join('/');
      current.set(key, block);
    }
    if (atFeet) {
      const { x, y, z } = entity.location;
      const block = entity.dimension.getBlock({ x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) });
      if (block && atFeet(block)) current.set([block.dimension.id, block.x, block.y, block.z].join('/'), block);
    }
  }
  const entered = [];
  for (const [key, block] of current) if (!previous.has(key)) entered.push(block);
  return { entered, keys: new Set(current.keys()) };
}
