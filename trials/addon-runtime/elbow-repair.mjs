export const pipe = 'aw:elbow_pipe';
export const faces = [
  ['north', 0, 0, -1], ['east', 1, 0, 0], ['south', 0, 0, 1],
  ['west', -1, 0, 0], ['up', 0, 1, 0], ['down', 0, -1, 0]
];

export function offset({ x, y, z }, direction) {
  const [, dx, dy, dz] = direction;
  return { x: x + dx, y: y + dy, z: z + dz };
}

// Include even the air cells that removed old pipe segments.
export function repair(dimension, min, size, includeBorder = true) {
  const axes = ['x', 'y', 'z'];
  if (!axes.every(k => Number.isInteger(min[k]) && Number.isInteger(size[k]) && size[k] > 0) ||
      size.x * size.y * size.z > 512) throw Error('Expected a small integer box');
  const cells = new Map(), changes = [];
  const visit = p => cells.set([p.x, p.y, p.z].join(','), p);
  for (let x = 0; x < size.x; x++) for (let y = 0; y < size.y; y++) for (let z = 0; z < size.z; z++) {
    const p = { x: min.x + x, y: min.y + y, z: min.z + z };
    visit(p);
    if (includeBorder) for (const f of faces) visit(offset(p, f));
  }
  const read = p => {
    const block = dimension.getBlock(p);
    if (!block) throw Error('Load the whole area before repairing pipes');
    return block;
  };
  // Read every required neighbor before committing any change.
  for (const p of cells.values()) {
    const block = read(p);
    if (block.typeId !== pipe) continue;
    let next = block.permutation, changed = false;
    const old = next.getAllStates();
    for (const f of faces) {
      const key = 'aw:' + f[0];
      const connected = read(offset(p, f)).typeId === pipe;
      if (old[key] !== connected) {
        next = next.withState(key, connected);
        changed = true;
      }
    }
    if (changed) changes.push([block, next]);
  }
  for (const [block, next] of changes) block.setPermutation(next);
  return changes.length;
}
