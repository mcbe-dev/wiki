// Only run in a fresh disposable flat world. Each letter represents a real block in this world.
import { system, world } from '@minecraft/server';
import { flowOf } from './engine.js';
import { FLUIDS } from './fluids.js';
import { readPlacement, readRole } from './look.js';

const Y = 16;
const kinds = ['water', 'acid', 'cryo'];
const type = name => name === 'water' ? 'minecraft:flowing_water' : 'fluid:' + name;
const positions = [[0, 0], [1, 0], [0, 1], [1, 1]]; // NW, NE, SW, SE
const configs = [
  ['one', [0], []], ['edge', [0, 1], []], ['diagonal', [0, 3], []],
  ['pits', [0, 3], [1, 2]], ['lowerSources', [0, 3], [1, 2]],
];
const pools = kinds.flatMap((name, i) => configs.map(([test, initial, holes], n) => ({
  name, test, initial, holes, x: -23 + 5 * n, z: -19 + i * 5,
})));
// The measuring cell has an optional inlet one block west and one directly overhead.
const inlets = [
  ['west', true, 0], ['above', false, 1], ['both', true, 1],
  ['tall', true, 2], ['pit', true, 1],
];
const wells = kinds.flatMap((name, i) => inlets.map(([test, west, height], n) => ({
  name, test, west, height, x: -23 + 4 * n, z: 4 + 5 * i,
})));
const slopes = [[0, 0], [0, 4], [0, 5], [0, 6], [3, 4], [3, 3], [5, 6], [6, 5]];
const lanes = slopes.flatMap(([west, east], i) => kinds.slice(0, 2).map((name, n) => ({
  name, west, east, z: 2 + 4 * i + n * 2,
})));
const drops = [1, 7].flatMap((distance, i) => kinds.slice(0, 2).map((name, n) => ({
  name, distance, x: 14 - distance, z: -21 + i * 8 + n * 3,
})));
const log = data => {
  const line = 'AW lanes ' + JSON.stringify({ tick: system.currentTick, ...data });
  console.warn(line);
  world.sendMessage(line);
};

let active = false;
async function run(player) {
  const dim = world.getDimension('overworld');
  const cmd = text => dim.runCommand(text);
  const fill = (...args) => cmd('fill ' + args.join(' '));
  const set = (x, y, z, id) => dim.setBlockType({ x, y, z }, id);
  const get = (x, y, z) => dim.getBlock({ x, y, z });
  const read = (name, x, y, z, role = false) => {
    const block = get(x, y, z);
    if (block.isAir) return '.';
    if (name === 'water' && (block.typeId === 'minecraft:water' || block.typeId === type(name))) {
      const d = block.permutation.getState('liquid_depth');
      return role ? (d === 0 ? 'S' : d < 8 ? '~' : 'v') : d.toString(16);
    }
    if (name === 'water' || block.typeId !== type(name)) throw Error('Unexpected ' + block.typeId + ' at ' + [x, y, z]);
    const fluid = FLUIDS.findIndex(f => f.id === block.typeId);
    const r = readRole(fluid, readPlacement(fluid, block.permutation));
    if (role) return ['S', '~', 'v'][r];
    // This template keeps exact depths in script memory. Check the placed block role independently.
    const d = flowOf(dim).depthOf(fluid, x, y, z);
    if (d < 0 || r !== (d === 0 ? 0 : d < 8 ? 1 : 2)) throw Error('Depth/role mismatch');
    return d.toString(16);
  };
  const scan = (name, x, y, z, length) => Array.from({ length }, (_, i) => read(name, x + i, y, z)).join('');
  const cell = (pool, i, level = 0) => [pool.x + positions[i][0], Y + level, pool.z + positions[i][1]];
  const poolsAt = stage => {
    for (const name of kinds) {
      const row = pools.filter(p => p.name === name);
      const top = row.map(p => positions.map((_, i) => read(name, ...cell(p, i), true)).join(''));
      const below = row.filter(p => p.holes.length).map(p => p.holes.map(i => read(name, ...cell(p, i, -1), true)).join(''));
      log({ stage, name, top, below });
    }
  };
  const rowsAt = stage => {
    for (const name of kinds.slice(0, 2)) {
      const row = lanes.filter(p => p.name === name);
      const top = row.map(({ z }) => scan(name, 0, Y, z, 15));
      const below = row.map(({ west, east, z }) => [-west, east].map(d => d ? read(name, 7 + d, Y - 1, z) : '-').join(''));
      log({ stage, name, top, below });
    }
    for (const { name, distance, x, z } of drops) {
      const top = scan(name, x, Y, z, distance + 1);
      const fall = [1, 2, 3].map(d => read(name, 14, Y - d, z)).join('');
      const tail = scan(name, 15, Y - 3, z, 8);
      log({ stage, name, distance, top, fall, tail });
    }
  };
  for (const value of ['randomtickspeed 0', 'domobspawning false', 'dodaylightcycle false', 'doweathercycle false']) cmd('gamerule ' + value);
  cmd('time set noon');
  cmd('weather clear');
  player.teleport({ x: 0, y: 24, z: 0 }, { dimension: dim });
  await system.waitTicks(50);
  fill(-27, 11, -25, 26, 11, 35, 'gray_concrete');
  player.teleport({ x: -5, y: 12, z: 0 });
  for (const p of pools) {
    fill(p.x - 1, Y - 2, p.z - 1, p.x + 2, Y, p.z + 2, 'quartz_block');
    fill(p.x, Y, p.z, p.x + 1, Y, p.z + 1, 'air');
    for (const i of p.holes) set(...cell(p, i, -1), 'minecraft:air');
  }
  for (const { x, z, west, height, test } of wells) {
    fill(x - 2, Y - 2, z - 1, x + 1, Y + 2, z + 1, 'quartz_block');
    fill(x, Y - (test === 'pit' ? 1 : 0), z, x, Y + height, z, 'air');
    if (west) set(x - 1, Y, z, 'minecraft:air');
  }
  fill(-1, Y - 2, 1, 15, Y, 33, 'quartz_block');
  for (const { west, east, z } of lanes) {
    fill(0, Y, z, 14, Y, z, 'air');
    for (const d of [-west, east]) if (d) {
      set(7 + d, Y - 1, z, 'minecraft:air');
      set(7 + d, Y - 2, z, 'minecraft:black_concrete');
      set(7 + d, Y, z - 1, 'minecraft:orange_concrete');
    }
    set(7, Y, z - 1, 'minecraft:gold_block');
  }
  for (const { x, z } of drops) {
    fill(x - 1, Y - 4, z - 1, 23, Y - 4, z + 1, 'quartz_block');
    fill(x - 1, Y - 3, z - 1, 13, Y, z + 1, 'quartz_block');
    fill(x, Y, z, 13, Y, z, 'air');
    fill(14, Y - 3, z - 1, 23, Y - 3, z + 1, 'quartz_block');
    fill(14, Y - 3, z, 22, Y - 3, z, 'air');
    set(x, Y, z - 1, 'minecraft:gold_block');
    set(14, Y - 3, z - 1, 'minecraft:orange_concrete');
    for (const end of [21, 22]) set(end, Y - 3, z - 1, end === 21 ? 'minecraft:lime_concrete' : 'minecraft:red_concrete');
  }
  await system.waitTicks(30);
  for (const p of pools) if (p.test === 'lowerSources') for (const i of p.holes) set(...cell(p, i, -1), type(p.name));
  await system.waitTicks(40);
  for (const p of pools) for (const i of p.initial) set(...cell(p, i), type(p.name));
  poolsAt('seed');
  await system.waitTicks(100);
  poolsAt('grown');
  const diagonal = pools.filter(p => p.test === 'diagonal');
  for (const p of diagonal) set(...cell(p, 0), 'minecraft:air');
  poolsAt('cutOne');
  await system.waitTicks(80);
  poolsAt('afterOne');
  for (const p of diagonal) for (const i of [0, 1]) set(...cell(p, i), 'minecraft:air');
  poolsAt('cutEdge');
  await system.waitTicks(80);
  poolsAt('afterEdge');
  for (const p of diagonal) for (const i of [2, 3]) set(...cell(p, i), 'minecraft:air');
  poolsAt('cutRest');
  await system.waitTicks(100);
  poolsAt('afterRest');

  const wellsAt = stage => {
    for (const name of kinds) {
      const row = wells.filter(p => p.name === name);
      const cells = row.map(({ x, z, height, west, test }) => [
        west ? read(name, x - 1, Y, z) : '-',
        height ? read(name, x, Y + 1, z) : '-',
        read(name, x, Y, z),
        test === 'pit' ? read(name, x, Y - 1, z) : '-',
      ].join(''));
      log({ stage, name, cells });
    }
  };
  for (const { name, x, z, height, west } of wells) {
    if (west) set(x - 1, Y, z, type(name));
    if (height) set(x, Y + height, z, type(name));
  }
  log({ stage: 'openWells' });
  await system.waitTicks(120);
  wellsAt('fed');
  for (const { x, z, height, west } of wells) {
    if (height) set(x, Y + height, z, 'minecraft:air');
    if (west) set(x - 1, Y, z, 'minecraft:air');
  }
  log({ stage: 'cutWells' });
  await system.waitTicks(160);
  wellsAt('stopped');

  for (const { name, z } of lanes) set(7, Y, z, type(name));
  for (const { name, x, z } of drops) set(x, Y, z, type(name));
  const start = system.currentTick;
  log({ stage: 'pour', count: lanes.length + drops.length });
  const first = new Map();
  for (let n = 0; n < 20; n++) {
    await system.waitTicks(1);
    for (const lane of lanes) if (!first.has(lane)) {
      const sides = [6, 8].map(x => read(lane.name, x, Y, lane.z, true)).join('');
      if (sides !== '..') first.set(lane, [system.currentTick - start, sides]);
    }
  }
  for (const name of kinds.slice(0, 2)) log({ stage: 'first', name, sides: lanes.filter(p => p.name === name).map(p => first.get(p)) });
  await system.waitTicks(140);
  rowsAt('spread');
  for (const { z } of lanes) set(7, Y, z, 'minecraft:air');
  for (const { x, z } of drops) set(x, Y, z, 'minecraft:air');
  log({ stage: 'drain' });
  await system.waitTicks(240);
  rowsAt('empty');
  for (const p of diagonal) for (const i of p.initial) set(...cell(p, i), type(p.name));
  for (const { name, z } of lanes) set(7, Y, z, type(name));
  for (const { name, x, z } of drops) set(x, Y, z, type(name));
  log({ stage: 'refill' });
  await system.waitTicks(160);
  poolsAt('repeat');
  rowsAt('repeat');
  log({ stage: 'done' });
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== 'aw:lanes' || message !== 'run' || sourceEntity?.typeId !== 'minecraft:player' || active) return;
  active = true;
  run(sourceEntity).catch(error => log({ error: String(error) }));
});
