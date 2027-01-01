import { system, world, ItemStack } from '@minecraft/server';
import { doorPair } from './jamb-pair.js';
const log = (op, v = {}) =>
  console.warn('[jamb] ' + JSON.stringify({ op, t: system.currentTick, ...v }));
const ids = [
  'wooden_door',
  'iron_door',
  'copper_door',
  'cherry_door',
  'warped_door',
  'dark_oak_door',
  'oxidized_copper_door',
  'bamboo_door',
];
const at = (y = 0, x = 0) => ({ x, y: -60 + y, z: 0 });
let owner,
  pass = 0,
  busy = false,
  mode = '';
function tile(p, i) {
  return p.dimension.getBlock(at(i));
}
function state(perm) {
  return [
    perm.getState('upper_block_bit'),
    perm.getState('open_bit'),
    perm.getState('door_hinge_bit'),
    perm.getState('minecraft:cardinal_direction'),
  ];
}
function sample(p) {
  const a = tile(p, 0),
    b = tile(p, 1);
  if (!doorPair(b) || a.typeId !== 'minecraft:' + mode) throw Error('Door pair missing');
  return [state(a.permutation), state(b.permutation)];
}
const keys = ['open_bit', 'door_hinge_bit', 'minecraft:cardinal_direction'];
function set(p, i, k, value) {
  const b = tile(p, i),
    perm = b.permutation.withState(keys[k], value);
  const candidate = state(perm);
  b.setPermutation(perm);
  return candidate;
}
function fail(error) {
  busy = false;
  log('error', { pass, mode, error: String(error) });
}
function queue(fn, t) {
  system.runTimeout(() => {
    try {
      fn();
    } catch (e) {
      fail(e);
    }
  }, t);
}
function run(p, reverse) {
  const cases = [];
  for (let k = 0; k < 3; k++)
    for (const from of [false, true]) for (const i of [0, 1]) cases.push([k, from, i]);
  if (reverse) cases.reverse();
  const choose = (k, v) => (k === 2 ? (v ? 'west' : 'east') : v);
  const next = () => {
    const entry = cases.shift();
    if (!entry) {
      power(p, true);
      return;
    }
    const [k, from, i] = entry,
      base = choose(k, from),
      wanted = choose(k, !from);
    for (let n = 0; n < 3; n++)
      for (const j of [0, 1]) set(p, j, n, k === n ? base : choose(n, false));
    queue(() => {
      const initial = sample(p);
      if (initial.some((a) => a[k + 1] !== base)) throw Error('Initial state mismatch');
      const t0 = system.currentTick;
      const candidate = set(p, i, k, wanted),
        immediate = sample(p);
      queue(() => {
        log('change', {
          pass,
          mode,
          i,
          key: keys[k],
          wanted,
          candidate,
          initial,
          immediate,
          after: sample(p),
          dt: system.currentTick - t0,
        });
        queue(next, 1);
      }, 6);
    }, 2);
  };
  next();
}
function power(p, on) {
  if (on) for (const i of [0, 1]) set(p, i, 0, false);
  const t0 = system.currentTick;
  p.dimension.getBlock(at(0, 1)).setType(on ? 'minecraft:redstone_block' : 'minecraft:air');
  const take = () => log('power', { pass, mode, on, dt: system.currentTick - t0, S: sample(p) });
  take();
  for (let dt = 1; dt <= 7; dt++) queue(take, dt);
  queue(() => {
    if (on) {
      power(p, false);
      return;
    }
    busy = false;
    log('end', { pass, mode });
  }, 10);
}
function handle(p, s) {
  if (p.dimension.id !== 'minecraft:overworld') return;
  if (s === 'pad') {
    for (let i = 0; i < 22; i++) log('pad', { x: '-'.repeat(220) });
    return;
  }
  if (busy) return;
  const c = p.getComponent('minecraft:inventory').container;
  if (s === 'setup') {
    if (owner || c.emptySlotsCount !== c.size) throw Error('Use a fresh test world');
    owner = p;
    for (const cmd of [
      'gamerule sendcommandfeedback false',
      'gamerule domobspawning false',
      'gamerule dodaylightcycle false',
      'gamerule dotiledrops false',
      'time set noon',
      'weather clear',
      'gamemode creative @s',
      'fill -8 -61 -8 8 -61 8 smooth_stone',
      'fill -2 -60 -2 2 -57 2 air',
    ])
      p.runCommand(cmd);
    log('setup');
    return;
  }
  if (owner?.id !== p.id) return;
  if (ids.includes(s)) {
    if (c.emptySlotsCount !== c.size) throw Error('Inventory not empty');
    mode = s;
    pass++;
    p.runCommand('fill -2 -60 -2 2 -57 2 air');
    p.teleport({ x: 0.5, y: -60, z: 3.5 }, { rotation: { x: 27.3, y: 180 } });
    p.selectedSlotIndex = 0;
    const item = new ItemStack('minecraft:' + s, 1);
    item.nameTag = 'Jamb writes';
    c.setItem(0, item);
    log('item', { pass, mode });
    return;
  }
  if (s === 'run' || s === 'reverse') {
    if (c.getItem(0)?.nameTag !== 'Jamb writes') throw Error('Unexpected hand');
    const initial = sample(p);
    c.setItem(0);
    log('start', { pass, mode, s, initial });
    busy = true;
    run(p, s === 'reverse');
    return;
  }
  if (s === 'done') {
    log('done', { pass });
    owner = undefined;
    return;
  }
  throw Error('Bad command');
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:jamb' || p?.typeId !== 'minecraft:player') return;
  try {
    handle(p, message.trim());
  } catch (e) {
    fail(e);
  }
});
system.run(() => log('boot'));
