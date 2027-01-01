import { BlockPermutation, Player, StructureSaveMode, system, world } from '@minecraft/server';
import { faces, offset, pipe, repair } from './elbow-repair.js';
import { add, extent, rotations, segment, shape } from './elbow-shape.js';

const source = { x: 11, y: 66, z: 0 };
const id = 'aw:elbow_source', stairs = 'minecraft:oak_stairs';
const now = () => system.currentTick;
const log = (...a) => console.warn('[elbow] ' + JSON.stringify([now(), ...a]));
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const pos = p => [p.x, p.y, p.z];
const local = (p, o) => [p.x - o.x, p.y - o.y, p.z - o.z];
let active, busy = false, memory;
const corners = [[-9, 66, -6], [-3, 66, -6], [3, 66, -6]];

// Reproduce the add-only approach with a fresh permutation for each changed endpoint.
function connect(block) {
  if (block.typeId !== pipe) return 0;
  const reverse = [2, 3, 0, 1, 5, 4];
  let writes = 0;
  function turnOn(b, index) {
    const key = 'aw:' + faces[index][0];
    if (b.permutation.getAllStates()[key]) return;
    b.setPermutation(b.permutation.withState(key, true));
    writes++;
  }
  for (let i = 0; i < faces.length; i++) {
    const adjacent = block.dimension.getBlock(offset(block.location, faces[i]));
    if (adjacent?.typeId !== pipe) continue;
    turnOn(adjacent, reverse[i]);
    turnOn(block, i);
  }
  return writes;
}

system.beforeEvents.startup.subscribe(e => {
  e.blockComponentRegistry.registerCustomComponent('aw:elbow_watch', {
    onPlace({ block, previousBlock }) {
      const job = active;
      if (!job) return;
      const dim = block.dimension, at = block.location;
      job.calls.push([now() - job.tick, local(at, job.base), previousBlock.type.id]);
      if (job.hook) system.run(() => {
        if (active !== job) return;
        job.runs.push([now() - job.tick, local(at, job.base), connect(dim.getBlock(at))]);
      });
    }
  });
});

function read(block) {
  if (block.typeId === pipe) {
    const states = block.permutation.getAllStates();
    return faces.map(([k]) => Number(states['aw:' + k])).join('');
  }
  if (block.typeId === stairs) return 's' + block.permutation.getAllStates().weirdo_direction;
  return block.isAir ? '.' : block.typeId;
}
function scan(dim, base, size) {
  const found = [];
  for (let x = -2; x < size.x + 2; x++) for (let y = 0; y < size.y; y++)
    for (let z = -2; z < size.z + 2; z++) {
      const value = read(dim.getBlock(add(base, [x, y, z])));
      if (value !== '.') found.push([x, y, z, value]);
    }
  return found;
}
function reset(p) {
  active = undefined;
  const manager = world.structureManager;
  if (memory) manager.delete(memory);
  memory = undefined;
  p.runCommand('hud @s reset');
  p.runCommand('camera @s clear');
}
async function prepare(p) {
  reset(p);
  world.gameRules.sendCommandFeedback = false;
  world.gameRules.doMobSpawning = false;
  for (const c of ['time set noon', 'gamerule dodaylightcycle false', 'weather clear',
    'gamerule doweathercycle false', 'gamerule dotiledrops false', 'fill -15 64 -12 16 74 12 air',
    'fill -15 65 -12 16 65 12 gray_concrete']) {
    try { p.runCommand(c); } catch (err) {
      if (!c.endsWith(' air')) throw err;
    }
  }
  p.teleport({ x: 0, y: 66, z: 6 }, { rotation: { x: 12, y: 180 } });
  const dim = p.dimension, manager = world.structureManager;
  if (manager.get(id)) throw Error('Structure identifier already exists');
  active = { base: source, tick: now(), hook: false, calls: [], runs: [] };
  for (const p of shape) dim.getBlock(add(source, p)).setPermutation(segment(p));
  dim.getBlock(add(source, [1, 0, 1])).setPermutation(
    BlockPermutation.resolve(stairs, { weirdo_direction: 0, upside_down_bit: false }));
  await wait(4);
  log('source', scan(dim, source, extent(0)), active.calls);
  active = undefined;
  memory = manager.createFromWorld(id, dim, source, add(source, [2, 1, 1]), {
    includeBlocks: true, includeEntities: false, saveMode: StructureSaveMode.Memory
  });
}

function turn(cell, n) {
  const [x, y, z] = cell;
  return [[x, y, z], [1 - z, y, x], [2 - x, y, 1 - z], [z, y, 2 - x]][n];
}
function stage(dim, at, n) {
  // A new contact with a tail, plus an old contact removed by the source air cell.
  for (const q of [[-2, 0, 0], [-1, 0, 0], [-1, 0, 1], [0, 0, 1]])
    dim.getBlock(add(at, turn(q, n))).setType(pipe);
  repair(dim, at, extent(n));
  repair(dim, add(at, turn([-2, 0, 0], n)), { x: 1, y: 1, z: 1 });
}
function load(p, route, at, n) {
  if (route === 'command') {
    const result = p.runCommand('structure load ' + id + ' ' + pos(at).join(' ') +
      ' ' + 90 * n + '_degrees none false true');
    if (result.successCount !== 1) throw Error('Command load failed');
  } else {
    world.structureManager.place(memory, p.dimension, at, {
      rotation: rotations[n], includeEntities: false, includeBlocks: true
    });
  }
}
function plus(dim, at, n) {
  let writes = 0;
  for (const q of shape) writes += connect(dim.getBlock(add(at, turn(q, n))));
  return writes;
}

async function sample(p, route, n, hook, border, trial) {
  const at = { x: -1, y: 66, z: -1 };
  const size = extent(n), dim = p.dimension;
  const snapshot = () => scan(dim, at, size);
  dim.getBlock(at).setType('minecraft:stone');
  dim.runCommand('fill -4 66 -4 5 68 5 air');
  if (border) stage(dim, at, n);
  await wait(3);
  const seed = snapshot();
  const job = { base: at, tick: now(), hook, calls: [], runs: [] };
  active = job;
  load(p, route, at, n);
  const immediate = snapshot();
  await wait(1);
  const one = snapshot();
  await wait(4);
  const five = snapshot();
  active = undefined;
  log('load', trial, route, 90 * n, hook, border, seed, immediate, one, five, job.calls, job.runs);
  const added = hook ? null : plus(dim, at, n);
  const afterAdd = snapshot();
  const inside = repair(dim, at, size, false), afterInside = snapshot();
  const full = repair(dim, at, size), afterFull = snapshot();
  const repeat = repair(dim, at, size);
  await wait(3);
  log('repair', trial, added, afterAdd, inside, afterInside, full, afterFull, repeat, snapshot());
}

async function direct(p, route, n, replace) {
  const at = { x: -1, y: 66, z: -1 }, dim = p.dimension, size = extent(n);
  const snapshot = () => scan(dim, at, size);
  dim.runCommand('fill -4 66 -4 5 68 5 air');
  stage(dim, at, n);
  if (replace) {
    for (const q of shape) dim.getBlock(add(at, turn(q, n))).setType(pipe);
    repair(dim, at, size);
  }
  await wait(3);
  const seed = snapshot();
  const job = { base: at, tick: now(), hook: false, calls: [], runs: [] };
  active = job;
  load(p, route, at, n);
  const raw = snapshot(), callsAtReturn = job.calls.length;
  const count = repair(dim, at, size), fixed = snapshot();
  await wait(5);
  active = undefined;
  const later = snapshot(), repeat = repair(dim, at, size);
  log('direct', route, 90 * n, replace, seed, raw, count, fixed, later, repeat, callsAtReturn, job.calls);
}

function borderBoard(p) {
  const dim = p.dimension;
  for (const x of [-6, 2]) {
    const outside = x === 2, color = outside ? 'lime' : 'orange';
    const at = { x, y: 66, z: 5 };
    p.runCommand('fill ' + x + ' 65 5 ' + (x + 2) + ' 65 6 ' + color + '_concrete');
    stage(dim, at, 0);
    load(p, 'script', at, 0);
    repair(dim, at, extent(0), outside);
    log('border', color, scan(dim, at, extent(0)));
  }
}

function board(p) {
  const dim = p.dimension;
  for (const [index, corner] of corners.entries()) {
    const at = add({ x: 0, y: 0, z: 0 }, corner);
    const color = ['red', 'orange', 'lime'][index];
    const floor = 'fill ' + [at.x - 1, 65, at.z - 1, at.x + 2, 65, at.z + 3].join(' ');
    p.runCommand(floor + ' ' + color + '_concrete');
    load(p, 'script', at, 1);
    if (index === 1) plus(dim, at, 1);
    if (index === 2) repair(dim, at, extent(1));
    log('board', color, scan(dim, at, extent(1)));
  }
  p.runCommand('hud @s hide all');
  p.runCommand('camera @s set minecraft:free pos -2 76 -2 facing -2 66 -4.5');
}

async function run(p) {
  await prepare(p);
  let serial = 0;
  for (const route of ['script', 'command']) for (const n of [0, 1, 2, 3])
    for (const border of [false, true]) for (const hook of [false, true]) {
      await sample(p, route, n, hook, border, ++serial);
    }
  for (const route of ['script', 'command']) for (const n of [0, 1, 2, 3])
    for (const replace of [false, true]) await direct(p, route, n, replace);
  p.runCommand('fill -4 66 -4 5 68 5 air');
  board(p);
  borderBoard(p);
  log('done', serial, 16);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:elbow' || !(e.sourceEntity instanceof Player) || world.getAllPlayers().length !== 1) return;
  const p = e.sourceEntity;
  if (e.message === 'flush') {
    for (let i = 0; i < 48; i++) log('padding', '-'.repeat(136));
    return;
  }
  if (busy) return;
  if (e.message === 'clear') { reset(p); return; }
  if (e.message !== 'start') return;
  busy = true;
  run(p).catch(err => {
    log('failed', String(err).split('\n')[0], String(err.stack ?? '').split('\n')[0]);
    reset(p);
  }).finally(() => { busy = false; });
});
