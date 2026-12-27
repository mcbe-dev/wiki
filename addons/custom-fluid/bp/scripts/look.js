// Turns a cell and its surroundings into the block state that shows it, and back.
// Heights count ninths of a block, like the levels of water: a source is 8 high, a full cell 9.
import { BlockPermutation } from "@minecraft/server";
import { SHAPES } from "./shapes.js";
import { FLUIDS } from "./fluids.js";

export const SOLID = -1;
const base = 10, toIndex = (a, b, c, d) => ((a * base + b) * base + c) * base + d;
export const toSteps = (depth) => (depth >= 8 ? 8 : 8 - depth);
/** What the state tells of the depth. The exact depth follows from the cells around, see Flow.derive. */
export const SOURCE = 0, FLOWING = 1, FALLING = 2;
export const toRole = (depth) => (depth === 0 ? SOURCE : depth >= 8 ? FALLING : FLOWING);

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

/** For each fluid: placements (look * 4 + turn) by role and corners, all placements of a role, and the role of each look. */
const tables = FLUIDS.map(({ looks }) => {
  const known = Array.from({ length: 3 }, () => new Int32Array(base ** 4).fill(-1));
  const choices = Array.from({ length: 3 }, () => []), roles = [], shapes = [], fits = [];
  for (const [look, shape, role, flowing] of looks) {
    fits[look] = flowing;
    roles[look] = role;
    shapes[look] = shape;
    const c = SHAPES[shape];
    for (let turn = 3; turn >= 0; turn--) {
      const corners = c.map((_, i) => c[(i - turn + 4) % 4]);
      known[role][toIndex(...corners)] = look * 4 + turn;
      choices[role].push([look * 4 + turn, corners]);
    }
  }
  return { known, choices, roles, shapes, fits };
});

/** Covered cells look the same for every turn, so the turn tells the role. */
export function findPlacement(fluid, depth, isCovered, nw, ne, se, sw) {
  const role = toRole(depth);
  if (isCovered) return FLUIDS[fluid].covered * 4 + role;
  const known = tables[fluid].known[role], index = toIndex(nw, ne, se, sw);
  if (known[index] < 0) known[index] = findNearest(fluid, role, [nw, ne, se, sw]);
  return known[index];
}
/** Shapes that show up only for a moment have no model. A flowing cell never takes the look of a source, or the other way round. */
function findNearest(fluid, role, corners) {
  let best = -1, least = Infinity;
  for (const [placement, c] of tables[fluid].choices[role]) {
    const far = c.reduce((sum, height, i) => sum + (height - corners[i]) ** 2, 0);
    if (far < least) { least = far; best = placement; }
  }
  return best;
}

export function readRole(fluid, placement) {
  return placement >> 2 === FLUIDS[fluid].covered ? Math.min(placement & 3, FALLING) : tables[fluid].roles[placement >> 2] ?? SOURCE;
}
/** The depths (bits) at which a flowing cell can have the shape that it shows; 0 if any. */
export function readDepths(fluid, placement) { return tables[fluid].fits[placement >> 2] ?? 0; }
/** The corners that a state shows (nw, ne, se, sw), in ninths of a block. */
export function readCorners(fluid, placement) {
  const look = placement >> 2, turn = placement & 3;
  if (look === FLUIDS[fluid].covered) return [9, 9, 9, 9];
  const c = SHAPES[tables[fluid].shapes[look]] ?? [8, 8, 8, 8];
  return c.map((_, i) => c[(i - turn + 4) % 4]);
}

const cache = FLUIDS.map(() => []);
export function toPermutation(fluid, placement) {
  const look = placement >> 2, [, middle, low] = FLUIDS[fluid].sizes;
  return (cache[fluid][placement] ??= BlockPermutation.resolve(FLUIDS[fluid].id, {
    "fluid:high": Math.floor(look / (middle * low)), "fluid:middle": Math.floor(look / low) % middle, "fluid:low": look % low, "fluid:turn": placement & 3,
  }));
}
export function readPlacement(fluid, permutation) {
  const [, middle, low] = FLUIDS[fluid].sizes, states = permutation.getAllStates();
  return ((states["fluid:high"] * middle + states["fluid:middle"]) * low + states["fluid:low"]) * 4 + states["fluid:turn"];
}
