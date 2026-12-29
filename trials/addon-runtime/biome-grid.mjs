// Decode the two 64 x 64 areas. Rows and columns are sampled every four blocks.
export function decodeMeadow(rows) {
  const tables = rows.filter(r => r.biomes);
  const at = new Map();
  for (const { x, z, dz, cells } of rows.filter(r => r.cells)) {
    const table = tables.find(t => t.x === x && t.z === z);
    if (!table || cells.length !== 16 || !Number.isInteger(dz / 4) || dz < 0 || dz >= 64) throw Error('Bad row');
    for (const [i, [high, top, y, block, below]] of cells.entries()) {
      const key = [x + 4 * i, z + dz].join(',');
      const cell = { high: table.biomes[high], top: table.biomes[top], y,
        block: table.surfaces[block], below: table.surfaces[below] };
      if (at.has(key) || !Number.isInteger(y) || Object.values(cell).some(v => v === undefined)) throw Error(key);
      at.set(key, cell);
    }
  }
  if (tables.length !== 2 || at.size !== 512) throw Error('Incomplete survey');
  return at;
}

export function compareMeadow(baseRows, otherRows) {
  const base = decodeMeadow(baseRows), other = decodeMeadow(otherRows);
  const count = { plains: 0, converted: 0, unchangedOther: 0, changedOther: 0, customTop: 0, orange: 0, yellow: 0,
    changedY: 0, changedBlock: 0 };
  for (const [key, a] of base) {
    const b = other.get(key);
    if (!b) throw Error('Missing coordinate ' + key);
    if (a.high === 'minecraft:plains') {
      count.plains++;
      if (b.high === 'aw:ochre_meadow') count.converted++;
    } else if (a.high === b.high) count.unchangedOther++;
    else count.changedOther++;
    if (b.top === 'aw:ochre_meadow') count.customTop++;
    if (b.block === 'minecraft:orange_terracotta') count.orange++;
    if (b.below === 'minecraft:yellow_terracotta') count.yellow++;
    if (a.y !== b.y) count.changedY++;
    if (a.block !== b.block) count.changedBlock++;
  }
  return count;
}
