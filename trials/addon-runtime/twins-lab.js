import { BlockPermutation, ItemStack, system, world } from '@minecraft/server';
import { sample, tracePair } from './twins.js';

const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const log = (...data) => console.warn('[twins] ' + JSON.stringify([system.currentTick, ...data]));
const p = (x, z, y = 64) => ({ x, y, z });
const xyz = v => [v.x, v.y, v.z];
const normal = 'minecraft:chest', trap = 'minecraft:trapped_chest';
const state = 'minecraft:cardinal_direction';
let dim, busy = false;

const row = (x, z, count, opts = {}) => Array.from({ length: count }, (_, i) => ({
  pos: p(x + (opts.z ? 0 : i), z + (opts.z ? i : 0), opts.y),
  face: opts.face?.[i] ?? opts.facing ?? 'north', type: opts.type?.[i] ?? normal
}));
const rows = {
  empty: row(1, 2, 6),
  full: row(1, 4, 4, { facing: 'south' }),
  reverse: row(1, 6, 6, { facing: 'south' }),
  inward: row(1, 8, 4),
  trapped: row(1, 10, 4, { type: Array(4).fill(trap) }),
  kinds: row(1, 12, 6, { type: [normal, normal, trap, trap, normal, normal] }),
  mixed: row(1, 14, 4, { face: ['north', 'north', 'south', 'south'] }),
  east: row(9, 1, 6, { z: true, facing: 'east' }),
  west: row(11, 1, 6, { z: true, facing: 'west' }),
  ends: row(13, 1, 4, { z: true }),
  square: [...row(16, 1, 4), ...row(16, 2, 4), ...row(16, 1, 4, { y: 65 })],
  seam: row(13, 8, 6),
  broken: row(13, 10, 6),
  turn: row(13, 12, 4),
  long: row(1, 16, 18),
  limit: row(1, -4, 16),
  bend: [...row(21, 2, 2), ...row(22, 3, 2, { z: true, facing: 'east' })],
  gridX: [...row(21, 8, 2), ...row(21, 9, 2)],
  gridZ: [...row(21, 12, 2, { facing: 'west' }), ...row(21, 13, 2, { facing: 'west' })]
};
const orders = { reverse: [5, 4, 3, 2, 1, 0], inward: [1, 2, 0, 3], gridZ: [0, 2, 1, 3] };
const sampleAt = pos => sample(dim, pos);
const bag = pos => dim.getBlock(pos)?.getComponent('minecraft:inventory')?.container;
function place({ pos, type, face }) {
  dim.getBlock(pos).setPermutation(BlockPermutation.resolve(type, { [state]: face }));
}
function read(cells) {
  return cells.map(c => {
    const s = sampleAt(c.pos);
    if (!s) return null;
    if (!s.size) return [s.type.replace('minecraft:', '')];
    const result = tracePair(c.pos, sampleAt);
    const i = result.partner && cells.findIndex(b => xyz(b.pos).join() === xyz(result.partner).join());
    return [s.type === trap ? 't' : 'c', s.face, s.size, i ?? result.reason ?? result.status];
  });
}
function snapshot(name, stage, cells = rows[name]) {
  log(name, stage, read(cells));
}

// Only the disposable, newly placed lab fixtures receive this probe.
// Read every candidate first. Restore both test slots in the same tick.
function verify(name, stage, cells = rows[name]) {
  const before = read(cells);
  const bags = cells.map(c => bag(c.pos));
  const filled = bags.map(b => b?.emptySlotsCount ?? null);
  const matches = bags.map((b, i) => {
    if (!b) return null;
    const slots = [0, b.size - 1], saved = slots.map(slot => b.getItem(slot));
    const probe = new ItemStack('minecraft:emerald', 7);
    probe.nameTag = 'Twins ' + i;
    const hits = [];
    try {
      for (const slot of slots) b.setItem(slot, probe);
      for (const [j, other] of bags.entries()) {
        if (j === i || other?.size !== b.size) continue;
        if (slots.every(slot => other.getItem(slot)?.nameTag === probe.nameTag)) hits.push(j);
      }
    } finally {
      for (const [j, slot] of slots.entries()) b.setItem(slot, saved[j]);
    }
    return hits;
  });
  const restored = bags.every((b, i) => {
    if (!b) return true;
    if (b.emptySlotsCount !== filled[i]) return false;
    if (filled[i] === b.size) return true;
    for (let j = 0; j < b.size; j++) {
      const item = b.getItem(j);
      if (item?.typeId !== 'minecraft:stone' || item.amount !== 1 || item.nameTag) return false;
    }
    return true;
  });
  log(name, stage, before, filled, matches, restored);
  if (!restored) throw Error('probe restore failed');
}

function focus(player, x = 2) {
  player.teleport({ x: x + 0.5, y: 64, z: -0.5 }, { rotation: { x: 21, y: 0 } });
}
async function setup(player) {
  player.runCommand('gamemode creative @s');
  player.runCommand('gamerule sendcommandfeedback false');
  player.runCommand('gamerule domobspawning false');
  player.runCommand('gamerule dodaylightcycle false');
  player.runCommand('time set noon');
  player.runCommand('weather clear');
  focus(player);
  await wait(15);
  for (const cell of Object.values(rows).flat()) {
    if (!dim.getBlock(cell.pos)?.isAir) throw Error('Use a fresh flat Creative test world');
  }
  dim.runCommand('fill -5 63 -7 24 63 20 smooth_stone');
  for (const [name, cells] of Object.entries(rows)) {
    const order = orders[name] ?? cells.map((_, i) => i);
    log(name, 'layout', cells.map(c => xyz(c.pos)), order);
    for (const index of order) {
      place(cells[index]);
      if (name === 'empty' || name === 'inward') snapshot(name, 'placed' + index);
    }
  }
  await wait(20);
  const b = dim.getBlock(rows.empty[0].pos);
  log('empty', 'api', b.permutation.getAllStates(), b.getComponents().map(c => c.typeId),
    bag(b.location) === bag(b.location), bag(b.location) === bag(rows.empty[1].pos));
  for (const c of rows.full) {
    const storage = bag(c.pos);
    for (let j = 0; j < storage.size; j++) storage.setItem(j, new ItemStack('minecraft:stone'));
  }
  for (const name of Object.keys(rows)) {
    verify(name, 'steady');
    await wait(2);
  }
  for (const i of [2, 5]) {
    dim.getBlock(rows.broken[i].pos).setType('minecraft:air');
    snapshot('broken', 'remove' + i);
    await wait(1);
    snapshot('broken', 'next' + i);
    await wait(19);
    verify('broken', 'later' + i);
  }
  place({ ...rows.turn[1], face: 'west' });
  snapshot('turn', 'change');
  await wait(20);
  verify('turn', 'later');
  for (const cell of rows.gridZ) place({ ...cell, face: 'north' });
  await wait(20);
  world.setDynamicProperty('aw:twinsLab', true);
  compareGrids('rotated');
  player.runCommand('give @s aw:twin_key');
  focus(player);
  log('suite', 'done');
}

function compareGrids(stage) {
  if (world.getDynamicProperty('aw:twinsLab') !== true || dim.id !== 'minecraft:overworld') return;
  for (const name of ['gridX', 'gridZ']) {
    const cells = rows[name];
    if (!cells.every(c => bag(c.pos)?.emptySlotsCount === 54)) {
      snapshot(name, stage + '-skip');
      continue;
    }
    log(name, stage + '-states', cells.map(c => dim.getBlock(c.pos).permutation.getAllStates()));
    verify(name, stage);
  }
}

const loaded = x => dim.isChunkLoaded(p(x, 8));
function edge(name, label) {
  const left = loaded(15), right = loaded(16);
  log(name, label, left, right, read(rows.seam));
  return left !== right;
}

async function travel(player, sign) {
  // Restrict the trip to one axis. Only the observer moves, with no ticking area.
  const name = sign > 0 ? 'eastbound' : 'westbound';
  focus(player);
  await wait(20);
  let range = 0;
  while (range < 42 && loaded(8 - sign * (range + 1) * 16)) range++;
  log(name, 'radius', range);
  for (let step = Math.max(1, range - 2); step <= Math.min(44, range + 8); step++) {
    const x = (sign < 0 ? 8 : 24) + sign * 16 * step;
    player.runCommand('tp @s ' + x + ' 76 8');
    await wait(35);
    if (edge(name, x)) {
      await wait(50);
      edge(name, 'hold');
      break;
    }
    if (!loaded(15) && !loaded(16)) break;
  }
  player.runCommand('tp @s 2.5 64 -0.5 0 21');
  for (const n of [0, 1, 3, 20, 80]) {
    if (n) await wait(n === 1 ? 1 : n === 3 ? 2 : n === 20 ? 17 : 60);
    edge(name, 'home' + n);
  }
  log(name, 'done');
}

function observe(block, event) {
  if (block.y !== 64 || block.z !== 2 || block.x < 1 || block.x > 6) return;
  dim = block.dimension;
  snapshot('empty', event + block.x);
  if (event === 'pre') return;
  for (const n of [1, 3, 20]) system.runTimeout(() => snapshot('empty', event + block.x + '+' + n), n);
}

world.beforeEvents.playerBreakBlock.subscribe(e => observe(e.block, 'pre'));
world.afterEvents.playerBreakBlock.subscribe(e => observe(e.block, 'broke'));
world.afterEvents.playerPlaceBlock.subscribe(e => observe(e.block, 'placedAt'));
world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (e.isFirstEvent && e.block.typeId.endsWith('chest')) {
    dim = e.block.dimension;
    const result = tracePair(e.block.location, sampleAt);
    log('use', e.itemStack?.typeId ?? 'hand', xyz(e.block.location), result);
  }
});

system.afterEvents.scriptEventReceive.subscribe(async ({ id, message, sourceEntity: player }) => {
  if (busy || id !== 'aw:twins' || player?.typeId !== 'minecraft:player') return;
  busy = true;
  dim = player.dimension;
  const [op, arg] = message.split(' ');
  try {
    if (op === 'run') await setup(player);
    if (op === 'grids') compareGrids('loaded');
    if (op === 'view') player.runCommand('camera @s set minecraft:free pos 7.8 68 -4 facing 3.7 64.5 2.5');
    if (op === 'clear') player.runCommand('camera @s clear');
    if (op === 'aim' && /^[1-6]$/.test(arg)) focus(player, +arg);
    if (op === 'west' || op === 'east') await travel(player, op === 'west' ? -1 : 1);
    if (op === 'read') for (const name of Object.keys(rows)) snapshot(name, 'check');
  } finally {
    busy = false;
  }
});
