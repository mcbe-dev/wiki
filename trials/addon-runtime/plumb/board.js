// Disposable flat world only. Four temporary air plots, y=90.
import {
  world,
  system,
  Player,
  BlockPermutation,
  StructureSaveMode,
  StructureRotation,
} from '@minecraft/server';
import { size, local, pixels, degrees } from './tile.js';
import { center, pin, fits, rotate } from './placement.js';

const id = 'plumb:tile';
const types = { t: 'cyan_concrete', r: 'red_concrete', b: 'blue_concrete', g: 'yellow_concrete' };
const turns = [
  StructureRotation.None,
  StructureRotation.Rotate90,
  StructureRotation.Rotate180,
  StructureRotation.Rotate270,
];
const held = new Map();
const report = (type, data) =>
  console.warn('AW plumb ' + JSON.stringify({ stage: 'board', type, tick: system.currentTick, ...data }));
function plan(mode, index) {
  const x = -10 + 7 * index;
  const target = { x, y: 90, z: 0 };
  const plot = { min: { x: x - 3, y: 90, z: -3 }, max: { x: x + 3, y: 90, z: 3 } };
  const angle = degrees[index];
  let box;
  if (mode === 'min') {
    // Keep the same minimum corner for this view, regardless of the local block there.
    const min = { x: x - 2, y: 90, z: -2 };
    const span = rotate(size, local, angle).size;
    box = { min, size: span, max: { x: min.x + span.x - 1, y: 90, z: min.z + span.z - 1 } };
  } else
    box =
      mode === 'center'
        ? center(size, plot, angle)
        : pin(size, local, mode === 'blocked' ? plot.max : target, angle);
  return { angle, target, plot, box, ok: fits(box, plot) };
}
function survey(dim) {
  const cells = [];
  for (let z = -3; z <= 3; z++)
    for (let x = -13; x <= 14; x++) {
      const b = dim.getBlock({ x, y: 90, z });
      if (!b) throw Error('Plot unloaded');
      if (!b.isAir) cells.push([x, z, b.typeId]);
    }
  return cells;
}
function run(p, mode) {
  const dim = p.dimension;
  if (dim.id !== 'minecraft:overworld') return;
  const plans = degrees.map((_, index) => plan(mode, index));
  const before = survey(dim);
  if (!plans.every((v) => v.ok)) {
    report('blocked', { mode, plans, before, after: survey(dim) });
    return;
  }
  if (before.some(([x, z, type]) => held.get(x + ':' + z) !== type)) throw Error('Plot occupied');
  const m = world.structureManager;
  if (m.get(id)) throw Error('Occupied id');
  const s = m.createEmpty(id, size, StructureSaveMode.Memory);
  try {
    for (let z = 0; z < size.z; z++)
      for (let x = 0; x < size.x; x++) {
        s.setBlockPermutation({ x, y: 0, z }, BlockPermutation.resolve('minecraft:' + types[pixels[z][x]]));
      }
    for (const [x, z] of before) dim.setBlockType({ x, y: 90, z }, 'minecraft:air');
    held.clear();
    for (const [i, { angle, box, target }] of plans.entries()) {
      m.place(s, dim, box.min, { rotation: turns[i], includeEntities: false });
      p.spawnParticle('plumb:turn' + angle, { x: target.x + 0.5, y: 91.06, z: -3.7 });
      p.spawnParticle('plumb:target', { x: target.x + 0.5, y: 91.06, z: 0.5 });
    }
  } finally {
    m.delete(s);
  }
  const cells = survey(dim);
  for (const [x, z, type] of cells) held.set(x + ':' + z, type);
  report('board', { mode, plans, cells, left: Boolean(m.get(id)) });
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (
    id !== 'plumb:board' ||
    !(p instanceof Player) ||
    !['min', 'pin', 'center', 'blocked'].includes(message)
  )
    return;
  try {
    run(p, message);
  } catch (e) {
    report('error', { detail: String(e) });
  }
});
