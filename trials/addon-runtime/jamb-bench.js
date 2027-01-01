import { system, world, ItemStack } from '@minecraft/server';
import { doorPair } from './jamb-pair.js';
const log = (op, v = {}) =>
  console.warn('[jamb] ' + JSON.stringify({ op, t: system.currentTick, ...v }));
const offsets = [
  0.03, 0.15, 0.18, 0.182, 0.1824, 0.1825, 0.1826, 0.183, 0.1874, 0.1875, 0.1876, 0.2, 0.5, 0.8,
  0.8124, 0.8125, 0.8126, 0.817, 0.8174, 0.8175, 0.8176, 0.818, 0.82, 0.85, 0.97,
];
const pos = (x, y, z) => ({ x, y, z });
const block = (p, i) => p.dimension.getBlock(pos(0, -60 + i, 0));
const state = (b) => {
  let s = b.permutation;
  return [
    b.typeId.slice(10),
    s.getState('upper_block_bit'),
    s.getState('open_bit'),
    s.getState('door_hinge_bit'),
    s.getState('minecraft:cardinal_direction'),
    s.getState('direction'),
  ];
};
const flags = (q) => (q ? [q.open, q.above, q.top, q.match, q.base.y] : null);
const read = (p) => [0, 1].map((i) => state(block(p, i)));
let owner,
  busy = false,
  pass = 0;
function collect(p, name, dt = 0) {
  const d = p.dimension;
  const S = read(p);
  const pair = [0, 1].map((i) => flags(doorPair(block(p, i))));
  const ray = [0, 1].map((i) =>
    [false, true].flatMap((inc) =>
      ['z', 'x'].map((axis) => {
        const y = -59.5 + i,
          ns = axis === 'z';
        return offsets
          .map((o) => {
            let r = d.getBlockFromRay(
              ns ? pos(o, y, 3.5) : pos(3.5, y, o),
              ns ? pos(0, 0, -1) : pos(-1, 0, 0),
              { maxDistance: 6, includePassableBlocks: inc },
            );
            return !r ? '-' : r.block.x === 0 && r.block.z === 0 ? 'D' : '?';
          })
          .join('');
      }),
    ),
  );
  log('probe', { pass, name, dt, S, pair, ray });
}
function check(p) {
  const a = block(p, 0),
    b = block(p, 1);
  if (a.typeId !== 'minecraft:wooden_door' || !doorPair(b))
    throw Error('Place a wooden door over the test cell');
}
function write(p, cardinal, hinge, open) {
  check(p);
  for (const i of [0, 1]) {
    const b = block(p, i);
    b.setPermutation(
      b.permutation
        .withState('minecraft:cardinal_direction', cardinal)
        .withState('door_hinge_bit', hinge)
        .withState('open_bit', open),
    );
  }
}
function fail(error) {
  busy = false;
  log('error', { pass, error: String(error) });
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
function monitor(p, name) {
  const start = system.currentTick;
  collect(p, name);
  for (const dt of [1, 2, 6, 20, 60])
    queue(() => {
      collect(p, name, system.currentTick - start);
      if (dt === 60) {
        busy = false;
        log('end', { pass, name });
      }
    }, dt);
}
function matrix(p, reverse) {
  let combos = ['east', 'north', 'west', 'south'].flatMap((c) =>
    [false, true].flatMap((h) => [false, true].map((o) => [c, h, o])),
  );
  if (reverse) combos.reverse();
  const next = () => {
    const xyz = combos.shift();
    if (!xyz) {
      busy = false;
      log('end', { pass, name: 'matrix' });
      return;
    }
    const [c, h, o] = xyz,
      name = c + '-' + Number(h) + '-' + Number(o);
    write(p, c, h, o);
    const start = system.currentTick;
    collect(p, name);
    queue(() => {
      collect(p, name, system.currentTick - start);
      queue(next, 2);
    }, 6);
  };
  next();
}
function handle(p, s) {
  if (p.dimension.id !== 'minecraft:overworld') return;
  if (s === 'pad') {
    for (let i = 0; i < 22; i++) log('pad', { x: '-'.repeat(220) });
    return;
  }
  if (busy) return;
  if (s === 'setup') {
    if (owner) throw Error('Already running');
    const c = p.getComponent('minecraft:inventory').container;
    if (c.emptySlotsCount !== c.size) throw Error('Expected empty inventory');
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
    p.teleport(pos(0.5, -60, 3.5), { rotation: { x: 27.3, y: 180 } });
    p.selectedSlotIndex = 0;
    const item = new ItemStack('minecraft:wooden_door', 1);
    item.nameTag = 'Jamb bench';
    c.setItem(0, item);
    log('setup', { offsets });
    return;
  }
  if (s === 'resume' && !owner) {
    check(p);
    owner = p;
    collect(p, 'resume');
    return;
  }
  if (owner?.id !== p.id) return;
  if (s === 'empty') {
    const c = p.getComponent('minecraft:inventory').container;
    if (c.getItem(0)?.nameTag !== 'Jamb bench') throw Error('Unexpected item');
    c.setItem(0);
    collect(p, s);
    return;
  }
  if (s === 'done') {
    log('done', { pass });
    owner = undefined;
    return;
  }
  if (s === 'read') {
    collect(p, s);
    return;
  }
  check(p);
  if (s === 'matrix' || s === 'reverse') {
    pass++;
    busy = true;
    matrix(p, s === 'reverse');
    return;
  }
  if (s === 'reset' || s === 'open') {
    pass++;
    write(p, 'east', false, s === 'open');
    collect(p, s);
    return;
  }
  if (['lower', 'upper', 'lower_off', 'upper_off'].includes(s)) {
    const i = Number(s.startsWith('upper')),
      b = block(p, i);
    log('write', { name: s, pass: ++pass, S: read(p) });
    busy = true;
    b.setPermutation(b.permutation.withState('open_bit', !s.endsWith('_off')));
    monitor(p, s);
    return;
  }
  throw Error('Unexpected mode');
}
function click(e, when) {
  if (e.player.id !== owner?.id || !e.isFirstEvent) return;
  log(when, { pass, y: e.block.y, S: read(e.player), pair: flags(doorPair(e.block)) });
}
world.beforeEvents.playerInteractWithBlock.subscribe((e) => click(e, 'before'));
world.afterEvents.playerInteractWithBlock.subscribe((e) => click(e, 'after'));
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:jamb' || p?.typeId !== 'minecraft:player') return;
  try {
    handle(p, message.trim());
  } catch (e) {
    fail(e);
  }
});
system.run(() => log('boot'));
