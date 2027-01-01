import { BlockPermutation, StructureRotation } from '@minecraft/server';
import { faces, pipe } from './elbow-repair.js';

export const span = { x: 3, y: 2, z: 2 };
export const rotations = [StructureRotation.None, StructureRotation.Rotate90,
  StructureRotation.Rotate180, StructureRotation.Rotate270];
export const shape = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 0, 1], [2, 1, 1]];
export const point = coords => ({ x: coords[0], y: coords[1], z: coords[2] });
export const add = (a, b) => ({ x: a.x + b[0], y: a.y + b[1], z: a.z + b[2] });
export const extent = turn => turn % 2 ? { x: span.z, y: span.y, z: span.x } : span;

export function segment(cell) {
  const [x, y, z] = cell;
  /** @type {Record<string, boolean>} */
  const states = {};
  for (const [key, dx, dy, dz] of faces) {
    states['aw:' + key] = shape.some(([i, j, k]) => i === x + dx && j === y + dy && k === z + dz);
  }
  return BlockPermutation.resolve(pipe, states);
}
