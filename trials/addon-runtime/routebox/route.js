// A pulse moves one complete stack. Only marked single chests participate.
const key = p => [p.x, p.y, p.z].join(',');
const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
function chest(block, base) {
  if (block.typeId !== 'minecraft:chest' || block.below()?.typeId !== base) return;
  const c = block.getComponent('minecraft:inventory')?.container;
  if (c?.isValid && c.size === 27) return c;
}

function findSlot(c, occupied) {
  for (let i = 0; i < c.size; i++) if (!!c.getItem(i) === occupied) return i;
  return -1;
}

export function pulse(source, last = '') {
  const input = chest(source, 'minecraft:iron_block');
  if (!input) return { status: 'source', last };
  const from = findSlot(input, true);
  if (from < 0) return { status: 'empty', last };
  const seen = new Set([key(source.location)]);
  const queue = [source], outlets = [];
  for (let i = 0; i < queue.length; i++) {
    const { x, y, z } = queue[i].location;
    for (const [dx, dz] of directions) {
      const p = { x: x + dx, y, z: z + dz };
      const id = key(p);
      if (seen.has(id)) continue;
      seen.add(id);
      const b = source.dimension.getBlock(p);
      if (!b) return { status: 'unloaded', last };
      if (b.typeId === 'minecraft:gold_block') {
        if (queue.length > 64) return { status: 'limit', last };
        queue.push(b);
      } else if (i > 0) {
        const c = chest(b, 'minecraft:emerald_block');
        if (c) outlets.push({ id, c });
      }
    }
  }
  const start = outlets.findIndex(o => o.id === last) + 1;
  for (let i = 0; i < outlets.length; i++) {
    const { id, c } = outlets[(i + start) % outlets.length];
    const to = findSlot(c, false);
    if (to < 0) continue;
    input.moveItem(from, to, c);
    return { status: 'sent', last: id, from, to };
  }
  return { status: outlets.length ? 'full' : 'cut', last };
}
