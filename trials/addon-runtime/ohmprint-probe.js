// The meter reads the existing vanilla state. It never rewrites a wire.
export function signal(block) {
  if (block?.typeId !== 'minecraft:redstone_wire') return undefined;
  const n = block.permutation.getState('redstone_signal');
  return Number.isInteger(n) && n >= 0 && n <= 15 ? n : undefined;
}

export function scan(center, axis) {
  const n = signal(center);
  if (n === undefined || !['x', 'z'].includes(axis)) return [];
  const result = [{ block: center, n }];
  for (const sign of [-1, 1]) {
    for (let i = 1; i <= 8; i++) {
      try {
        const d = sign * i;
        const block = center.offset({ x: axis === 'x' ? d : 0, y: 0, z: axis === 'z' ? d : 0 });
        const level = signal(block);
        if (level === undefined) break;
        result.push({ block, n: level });
      } catch { break; } // The next chunk can be unloaded.
    }
  }
  return result;
}
