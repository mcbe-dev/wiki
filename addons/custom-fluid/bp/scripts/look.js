// Turns a cell and its surroundings into the block state that shows it, and back.
// Heights count ninths of a block, like the levels of water: a source is 8 high, a full cell 9.
import { BlockPermutation } from "@minecraft/server";
import { SHAPES } from "./shapes.js";
import { FLUIDS } from "./fluids.js";

export const SOLID = -1;
const base = 10, toIndex = (a, b, c, d) => ((a * base + b) * base + c) * base + d;
export const toSteps = (depth) => (depth >= 8 ? 8 : 8 - depth);

/** The game's rule: the average of the four cells around a corner, where high cells weigh ten times as much. */
export function corner(own, a, b, diagonal) {
  if (a >= 9 || b >= 9) return 9;
  if (!(a > 0 || b > 0)) diagonal = SOLID;
  if (diagonal >= 9) return 9;
  let sum = 0, weights = 0;
  for (const h of [own, a, b, diagonal]) {
    const weight = h < 0 ? 0 : h >= 7.2 ? 10 : 1;
    sum += h * weight; weights += weight;
  }
  return Math.floor(sum / weights + 0.5);
}

/** For each fluid: placements (look * 4 + turn) by depth and corners, all placements of a depth, and the depth of each look. */
const tables = FLUIDS.map(({ looks }) => {
  const known = Array.from({ length: 9 }, () => new Int32Array(base ** 4).fill(-1));
  const choices = Array.from({ length: 9 }, () => []), depths = [];
  for (const [look, shape, depth] of looks) {
    depths[look] = depth;
    const c = SHAPES[shape];
    for (let turn = 3; turn >= 0; turn--) {
      const corners = c.map((_, i) => c[(i - turn + 4) % 4]);
      known[depth][toIndex(...corners)] = look * 4 + turn;
      choices[depth].push([look * 4 + turn, corners]);
    }
  }
  return { known, choices, depths };
});

/** Covered cells look the same for every depth and turn, so 16 depths fit into 4 looks of 4 turns. */
export function findPlacement(fluid, depth, isCovered, nw, ne, se, sw) {
  if (isCovered) return FLUIDS[fluid].covered * 4 + depth;
  const known = tables[fluid].known[Math.min(depth, 8)], index = toIndex(nw, ne, se, sw);
  if (known[index] < 0) known[index] = findNearest(fluid, depth, [nw, ne, se, sw]);
  return known[index];
}
/** Shapes that show up only for a moment have no model. A flowing cell never takes the look of a source, or the other way round. */
function findNearest(fluid, depth, corners) {
  const { choices } = tables[fluid];
  let best = -1, least = Infinity;
  for (const other of depth === 0 ? [0] : depth >= 8 ? [8] : [1, 2, 3, 4, 5, 6, 7]) {
    for (const [placement, c] of choices[other]) {
      const far = c.reduce((sum, height, i) => sum + (height - corners[i]) ** 2, 0) + Math.abs(other - Math.min(depth, 8)) / 100;
      if (far < least) { least = far; best = placement; }
    }
  }
  return best;
}

/** The depth that a state stands for. The scripts remember it where a cell shows the shape of another depth. */
export function readDepth(fluid, placement) {
  const rest = placement - FLUIDS[fluid].covered * 4;
  return rest >= 0 && rest < 16 ? rest : tables[fluid].depths[placement >> 2] ?? 0;
}

const cache = FLUIDS.map(() => []);
export function toPermutation(fluid, placement) {
  const look = placement >> 2;
  return (cache[fluid][placement] ??= BlockPermutation.resolve(FLUIDS[fluid].id, {
    "fluid:high": look >> 8, "fluid:middle": (look >> 4) & 15, "fluid:low": look & 15, "fluid:turn": placement & 3,
  }));
}
export function readPlacement(permutation) {
  const states = permutation.getAllStates();
  return ((states["fluid:high"] * 16 + states["fluid:middle"]) * 16 + states["fluid:low"]) * 4 + states["fluid:turn"];
}
