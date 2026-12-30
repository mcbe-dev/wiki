import { BlockPermutation, StructureRotation, StructureSaveMode, world, system } from '@minecraft/server';
import { stage } from './cases.js';

const colors =
  'white orange magenta light_blue yellow lime pink gray light_gray cyan purple blue brown green red black'.split(
    ' ',
  );
const palette = [...colors.map((c) => c + '_concrete'), ...colors.slice(0, 8).map((c) => c + '_wool')].map(
  (s) => 'minecraft:' + s,
);
const alphabet = '0123456789ABCDEFGHIJKLMN';
const sizes = [
  [1, 1],
  [1, 4],
  [4, 1],
  [2, 3],
  [3, 2],
  [3, 3],
  [4, 4],
  [3, 5],
  [6, 4],
  [4, 5],
];
const turns = [
  StructureRotation.None,
  StructureRotation.Rotate90,
  StructureRotation.Rotate180,
  StructureRotation.Rotate270,
];
const anchors = [
  [13, 96, 9],
  [-21, -22, -9],
  [-2, 98, -2],
];
const fractions = [
  [9.75, 89.75, 8.75],
  [-8.75, -23.75, -9.75],
];
const jobs = [
  ...sizes.flatMap((size) => anchors.flatMap((at) => turns.map((rotation) => ({ size, at, rotation })))),
  ...fractions.flatMap((at) => turns.map((rotation) => ({ size: [3, 4], at, rotation }))),
];
/** @param {number[]} point */
const vector = (point) => ({ x: point[0], y: point[1], z: point[2] });
const array = ({ x, y, z }) => [x, y, z];
const tile = (w, d, x, y, z) => (y === 0 ? z * w + x : w * d - 1 - (z * w + x));
const id = 'plumb:probe_' + stage;
const source = { x: -6, y: 120, z: 16 };
const log = (type, info = {}) =>
  console.warn('AW plumb ' + JSON.stringify({ stage, type, tick: system.currentTick, ...info }));
let run = null;
function at(dim, point) {
  const b = dim.getBlock(point);
  if (!b) throw Error('Block outside the loaded area');
  return b;
}
function capture(dim, w, d, reverse) {
  const manager = world.structureManager;
  if (manager.get(id)) throw Error('Measurement id occupied');
  const memory = StructureSaveMode.Memory;
  const empty = stage === 'matrix';
  const structure = empty ? manager.createEmpty(id, { x: w, y: 2, z: d }, memory) : undefined;
  const placed = [];
  try {
    for (let y = 0; y < 2; y++)
      for (let z = 0; z < d; z++)
        for (let x = 0; x < w; x++) {
          const type = palette[tile(w, d, x, y, z)];
          if (empty) structure.setBlockPermutation({ x, y, z }, BlockPermutation.resolve(type));
          else {
            const b = at(dim, { x: source.x + x, y: source.y + y, z: source.z + z });
            if (!b.isAir) throw Error('Source occupied');
            b.setType(type);
            placed.push([b, type]);
          }
        }
    if (empty) return structure;
    const end = { x: source.x + w - 1, y: source.y + 1, z: source.z + d - 1 };
    return manager.createFromWorld(id, dim, reverse ? end : source, reverse ? source : end, {
      includeBlocks: true,
      includeEntities: false,
      saveMode: memory,
    });
  } finally {
    for (const [b, type] of placed) if (b.typeId === type) b.setType('minecraft:air');
  }
}

function scan(dim, center) {
  const seen = [];
  for (let y = center.y - 1; y <= center.y + 3; y++)
    for (let z = center.z - 6; z <= center.z + 6; z++)
      for (let x = center.x - 6; x <= center.x + 6; x++) {
        const b = at(dim, { x, y, z });
        if (!b.isAir) seen.push({ x, y, z, type: b.typeId });
      }
  return seen;
}
function describe(seen) {
  if (!seen.length) return null;
  const min = ['x', 'y', 'z'].map((k) => Math.min(...seen.map((s) => s[k])));
  const max = ['x', 'y', 'z'].map((k) => Math.max(...seen.map((s) => s[k])));
  const size = max.map((n, i) => n - min[i] + 1);
  const [w, h, d] = size;
  const grid = Array(w * h * d).fill('.');
  for (const { x, y, z, type } of seen) {
    const n = palette.indexOf(type);
    grid[((y - min[1]) * d + z - min[2]) * w + x - min[0]] = alphabet[n] ?? '?';
  }
  return { min, size, count: seen.length, tiles: grid.join('') };
}
function step() {
  const { dim, index } = run;
  const job = jobs[index];
  const {
    at: anchor,
    rotation,
    size: [w, d],
  } = job;
  const center = vector(anchor.map(Math.floor));
  const manager = world.structureManager;
  if (!run.item) {
    if (scan(dim, center).length) throw Error('Target occupied');
    const reverse = stage === 'world' && index % 2 === 1;
    const item = capture(dim, w, d, reverse);
    run.item = item;
    run.tick = system.currentTick;
    const byId = Boolean(Math.floor(index / 4) % 2);
    let message = '';
    try {
      manager.place(byId ? id : item, dim, vector(anchor), {
        includeBlocks: true,
        includeEntities: false,
        rotation,
      });
    } catch (e) {
      message = String(e).split('\n')[0];
    }
    const now = scan(dim, center);
    run.now = describe(now);
    run.options = { reverse, byId, ...(message ? { message } : {}) };
    return;
  }
  if (system.currentTick - run.tick < 2) return;
  const seen = scan(dim, center);
  const after = describe(seen);
  const now = JSON.stringify(run.now) === JSON.stringify(after) ? 'same' : run.now;
  log('place', {
    index,
    at: anchor,
    degrees: 90 * turns.indexOf(rotation),
    source: array(run.item.size),
    ...run.options,
    delay: system.currentTick - run.tick,
    now,
    after,
  });
  if (seen.some((s) => !palette.includes(s.type))) throw Error('Unexpected material');
  for (const s of seen) {
    const b = at(dim, s);
    if (b.typeId === s.type) b.setType('minecraft:air');
  }
  if (!manager.delete(run.item)) throw Error('Cleanup failed');
  run.item = null;
  run.index++;
  if (run.index === jobs.length) {
    log('end', { count: run.index, left: Boolean(manager.get(id)) });
    run = null;
  }
}
system.afterEvents.scriptEventReceive.subscribe(({ id: event, message, sourceEntity: p }) => {
  if (event !== 'plumb:run' || message !== 'matrix' || p?.typeId !== 'minecraft:player' || run) return;
  const dim = p.dimension;
  if (dim.id !== 'minecraft:overworld') return;
  run = { dim, index: 0, item: null };
  log('start', { jobs: jobs.length, palette });
});
system.runInterval(() => {
  if (!run) return;
  try {
    step();
  } catch (e) {
    log('error', { index: run.index, detail: String(e).split('\n')[0] });
    run = null;
  }
}, 1);
