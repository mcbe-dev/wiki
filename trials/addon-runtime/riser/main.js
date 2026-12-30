import { BlockPermutation, Direction, LiquidType, system, world } from '@minecraft/server';
import { sets } from './sets.js';

const wait = n => new Promise(resolve => system.runTimeout(resolve, n));
const log = (kind, data) => console.warn('AW riser ' + JSON.stringify({ kind, ...data }));
const directions = ['north', 'south', 'west', 'east', 'down', 'up'];
const steps = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const water = LiquidType.Water;
let site, busy = false;
const pos = (x, y, z) => ({ x: site.x + x, y: site.y + y, z: site.z + z });
const block = (x, z, y = 1) => site.d.getBlock(pos(x, y, z));
const xyz = p => [p.x, p.y, p.z].join(' ');
function fill(p, a, b, id) {
  p.runCommand('fill ' + xyz(pos(...a)) + ' ' + xyz(pos(...b)) + ' minecraft:' + id);
}
const views = {
  north: [0.5, 1.52, -7.5, 0, 0],
  south: [0.5, 1.52, 8.5, 0, 180],
  top: [0.5, 9.5, 0.5, 90, 0],
  angle: [0.5, 6, -6.5, 33, 0],
  reverse: [0.5, 6, 7.5, 33, 180],
  side: [-7.5, 1.52, 0.5, 0, -90],
  lanes: [0.5, 19, 0.5, 90, 0],
};
function camera(p, name, slot = 0) {
  const [x, y, z, rx, ry] = views[name];
  if (!Number.isInteger(slot) || slot < 0 || slot > 5 || (slot && name !== 'side')) throw Error('Use side 0 through 5.');
  p.runCommand('camera @s set minecraft:free pos ' + xyz(pos(x, y, z + 2 * slot)) + ' rot ' + rx + ' ' + ry);
}
function build(p) {
  if (site || p.getGameMode() !== 'Creative' || world.getAllPlayers().length !== 1) throw Error('Use an empty single-player Creative world.');
  const at = p.location;
  const box = { d: p.dimension, x: Math.floor(at.x), y: Math.floor(at.y) + 12, z: Math.floor(at.z), id: p.id };
  for (let x = -11; x <= 11; x++) for (let z = -11; z <= 10; z++) for (let y = 0; y <= 4; y++) {
    if (!box.d.getBlock({ x: x + box.x, y: y + box.y, z: z + box.z })?.isAir) throw Error('Clear space required above the player.');
  }
  site = box;
  fill(p, [-11, 0, -11], [11, 0, 10], 'light_gray_concrete');
  p.teleport(pos(-10.5, 1, -10.5), { rotation: { x: 0, y: 0 } });
}
async function clear(p) {
  // Removing waterlogged blocks directly can leave water in the next panel.
  fill(p, [-11, 1, -9], [11, 1, 9], 'stone');
  await wait(4);
  fill(p, [-11, 1, -9], [11, 1, 9], 'air');
  await wait(6);
  for (let x = -11; x <= 11; x++) for (let z = -9; z <= 9; z++) {
    if (!block(x, z)?.isAir) throw Error('Uncleared panel.');
  }
}
function flags(b) {
  return {
    can: b.permutation.canContainLiquid(water),
    blocking: b.isLiquidBlocking(water),
    allows: directions.map(d => +b.liquidCanFlowFromDirection(water, Direction[d[0].toUpperCase() + d.slice(1)])).join(''),
  };
}
function read(x, z) {
  const b = block(x, z);
  return [b.isLiquid ? b.permutation.getState('liquid_depth') ?? 'L' : b.isWaterlogged, ...steps.map(([dx, dz]) => {
    const n = block(x + dx, z + dz);
    if (n.isAir) return '-';
    if (n.isLiquid) return n.permutation.getState('liquid_depth') ?? 'L';
    return '#';
  })];
}
async function show(p, group, view, wet) {
  if (!sets[group] || group === 'flow' || !views[view]) throw Error('Unknown panel.');
  await clear(p);
  const points = sets[group].map((id, i) => {
    const k = 5 - 2 * i;
    const [x, z] = view === 'side' ? [0, -k] : [k, 0];
    const b = block(x, z);
    b.setType('riser:' + id);
    if (wet) b.setWaterlogged(true);
    return [x, z];
  });
  camera(p, view);
  await wait(40);
  log('panel', { group, view, wet, samples: points.map(([x, z]) => read(x, z)) });
}
async function test(p, from) {
  const choices = { out: [], north: [0], south: [1], west: [2], east: [3], pair: [0, 1], across: [2, 3], still: [1] };
  const arms = choices[from];
  if (!Array.isArray(arms)) throw Error('Unknown water source.');
  await clear(p);
  fill(p, [-11, 1, -8], [11, 1, 8], 'gray_concrete');
  const list = sets.flow.map((id, i) => {
    const x = 8 - 4 * (i % 5), z = -6 + 4 * Math.floor(i / 5);
    const b = block(x, z);
    for (const [dx, dz] of steps) block(x + dx, z + dz).setType('minecraft:air');
    if (id === 'air') b.setType('minecraft:air');
    else if (id.startsWith('oak_')) {
      b.setPermutation(BlockPermutation.resolve('minecraft:oak_stairs', { weirdo_direction: Number(id.slice(4)) }));
    } else if (id.startsWith('step_')) {
      b.setPermutation(BlockPermutation.resolve('riser:step', { 'minecraft:cardinal_direction': id.slice(5) }));
    } else b.setType('riser:' + id);
    return { id, x, z, ...flags(b) };
  });
  await wait(8);
  for (const { x, z, id } of list) {
    if (from === 'out') {
      if (id === 'air') block(x, z).setType('minecraft:flowing_water');
      else block(x, z).setWaterlogged(true);
    }
    for (const dir of arms) {
      const n = block(x + steps[dir][0], z + steps[dir][1]);
      n.setType(from === 'still' ? 'minecraft:water' : 'minecraft:flowing_water');
    }
  }
  const start = system.currentTick;
  for (const row of list) row.samples = [read(row.x, row.z)];
  camera(p, 'lanes');
  const ticks = [0];
  for (const delay of [8, 16, 36]) {
    await wait(delay);
    ticks.push(system.currentTick - start);
    for (const row of list) row.samples.push(read(row.x, row.z));
  }
  for (const { x, z, ...row } of list) log('flow', { from, ticks, ...row });
}

system.afterEvents.scriptEventReceive.subscribe(async ({ id, message, sourceEntity: p }) => {
  if (!id.startsWith('riser:') || p?.typeId !== 'minecraft:player' || busy) return;
  busy = true;
  try {
    const [first, second, third = 'wet'] = message.trim().split(/\s+/);
    if (id === 'riser:build') build(p);
    if (!site || p.id !== site.id || site.d.id !== p.dimension.id) throw Error('Build first in the same session.');
    switch (id) {
      case 'riser:build': await show(p, 'off', 'north', false); break;
      case 'riser:show': await show(p, first, second ?? 'north', third !== 'dry'); break;
      case 'riser:look': camera(p, first, Number(second ?? 0)); break;
      case 'riser:flow': await test(p, first); break;
      case 'riser:end': p.runCommand('camera @s clear'); break;
      default: throw Error('Unknown event.');
    }
  } catch (error) {
    log('error', { error: String(error) });
    p.sendMessage(String(error));
  } finally {
    busy = false;
  }
});
