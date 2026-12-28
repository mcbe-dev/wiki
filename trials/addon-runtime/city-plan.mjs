// All sizes count blocks. 'at' is the minimum corner of the *rotated* city.
export function planCity({ namespace, size }, at, turn = 0) {
  if (!/^[a-z][a-z0-9_]*$/.test(namespace) || typeof namespace !== 'string') throw Error('Invalid namespace');
  if (![0, 1, 2, 3].includes(turn)) throw Error('Use a clockwise quarter turn from 0 through 3');
  if (![at.x, at.y, at.z].every(Number.isSafeInteger)
    || ![size.x, size.y, size.z].every(n => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid box');
  const tiles = [];
  for (let x = 0; x < size.x; x += 64) for (let z = 0; z < size.z; z += 64) {
    const w = Math.min(64, size.x - x), d = Math.min(64, size.z - z);
    const backX = size.x - x - w, backZ = size.z - z - d;
    const [dx, dz] = [[x, z], [backZ, x], [backX, backZ], [z, backX]][turn];
    const from = { x: at.x + dx, y: at.y, z: at.z + dz };
    const to = { x: from.x + (turn % 2 ? d : w) - 1, y: from.y + size.y - 1,
      z: from.z + (turn % 2 ? w : d) - 1 };
    tiles.push({ id: namespace + ':p' + x / 64 + '_' + z / 64, x, z,
      size: { x: w, y: size.y, z: d }, from, to });
  }
  return tiles;
}
