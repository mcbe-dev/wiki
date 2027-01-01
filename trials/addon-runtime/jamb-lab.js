import { system, world, ItemStack, BlockPermutation } from '@minecraft/server';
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
  'trapdoor',
  'fence_gate',
];
const at = (x = 0, y = -60, z = 0) => ({ x, y, z });
const f = (n) => Math.round(n * 10000) / 10000;
const xyz = (v) => [f(v.x), f(v.y), f(v.z)];
let owner,
  pass = 0,
  mode = '',
  seq = 0;
const tile = (d, i = 0) => d.getBlock(at(0, -60 + i));
const summary = (b) => [b.typeId.slice(10), b.permutation.getAllStates()];
const dual = (d) => [summary(tile(d)), summary(tile(d, 1))];
const seen = (r) =>
  r ? [r.block.typeId.slice(10), ...xyz(r.block.location), r.face, ...xyz(r.faceLocation)] : null;
const sPair = (b) => {
  const q = doorPair(b);
  return q ? [q.open, q.above, q.top, q.match, q.base.y] : null;
};
function rays(d, y, axis, inc) {
  const cells = [];
  const locations = [0.03, 0.15, 0.2, 0.5, 0.8, 0.85, 0.97];
  for (const o of locations) {
    const start = axis === 'z' ? at(o, y, 3.5) : at(3.5, y, o);
    const direction = axis === 'z' ? at(0, 0, -1) : at(-1, 0, 0);
    const hit = d.getBlockFromRay(start, direction, { maxDistance: 6, includePassableBlocks: inc });
    const b = hit?.block;
    cells.push(!b ? '-' : b.x === 0 && b.z === 0 ? 'D' : '?');
  }
  return cells.join('');
}
function read(p, why) {
  const d = p.dimension,
    S = dual(d);
  log('pair', { pass, mode, why, S, lo: sPair(tile(d)), hi: sPair(tile(d, 1)) });
  for (const i of [0, 1]) {
    const y = -59.5 + i;
    const ray = [false, true].flatMap((inc) => ['z', 'x'].map((axis) => rays(d, y, axis, inc)));
    log('ray', { pass, mode, why, i, ray });
  }
}
function pose(p, part) {
  const d = p.dimension,
    place = part === 'place',
    i = part === 'high' ? 1 : 0;
  const z = rays(d, -59.5 + i, 'z', true);
  const n = z[3] === 'D' || place ? 0.5 : z.startsWith('D') ? 0.09 : z.endsWith('D') ? 0.91 : 0.5;
  const x = part === 'edge' ? 0.91 : n;
  const y = place ? -60 : -59.5 + i;
  p.teleport(at(x, -60, 3.5), { facingLocation: at(x, y, 0.5) });
  system.runTimeout(() => {
    log('view', {
      pass,
      mode,
      part,
      head: xyz(p.getHeadLocation()),
      v: xyz(p.getViewDirection()),
      hit: seen(p.getBlockFromViewDirection({ maxDistance: 6, includePassableBlocks: true })),
    });
  }, 4);
}
function reset(p, id) {
  if (!ids.includes(id)) throw Error('invalid fixture');
  const d = p.dimension,
    c = p.getComponent('minecraft:inventory').container;
  if (c.emptySlotsCount !== c.size) throw Error('Expected empty inventory');
  d.runCommand('fill -2 -60 -2 2 -57 2 air');
  mode = id;
  pass++;
  p.selectedSlotIndex = 0;
  const it = new ItemStack('minecraft:' + id, 1);
  it.nameTag = 'Jamb';
  c.setItem(0, it);
  system.runTimeout(() => pose(p, 'place'), 5);
}
function clearHand(p) {
  const c = p.getComponent('minecraft:inventory').container;
  let item = c.getItem(0);
  if (!item) return;
  if (item.nameTag !== 'Jamb' || item.amount !== 1) throw Error('Unexpected item');
  c.setItem(0);
}
function run(p, s) {
  if (p.dimension.id !== 'minecraft:overworld') return;
  const d = p.dimension;
  if (s === 'setup') {
    if (owner) throw Error('Already started');
    const b = p.getComponent('minecraft:inventory').container;
    if (b.emptySlotsCount !== b.size) throw Error('Use an empty test world');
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
    p.teleport(at(0.5, -60, 3.5), { rotation: { x: 28.4, y: 180 } });
    log('setup', { base: dual(d) });
    return;
  }
  if (p.id !== owner?.id) return;
  if (ids.includes(s)) return reset(p, s);
  if (s === 'empty') return clearHand(p);
  if (['place', 'high', 'low', 'edge'].includes(s)) return pose(p, s);
  if (s === 'read') return read(p, 'read');
  if (['on', 'off'].includes(s)) {
    const power = s === 'on';
    d.getBlock(at(1, -60, 0)).setType(power ? 'minecraft:redstone_block' : 'minecraft:air');
    log('power', { pass, mode, power, S: dual(d) });
    for (const dt of [1, 6]) system.runTimeout(() => read(p, s + dt), dt);
    return;
  }
  if (s === 'pad') {
    for (let i = 0; i < 22; i++) log('pad', { x: '-'.repeat(220) });
    return;
  }
  if (s === 'done') {
    clearHand(p);
    log('done', { pass, seq });
    owner = undefined;
    return;
  }
  throw Error('Unexpected mode');
}
function contact(ev, op) {
  if (!owner || ev.player.id !== owner.id || !ev.isFirstEvent) return;
  const b = ev.block,
    d = ev.player.dimension;
  if (op === 'before') seq++;
  let k = seq;
  log(op, {
    pass,
    mode,
    k,
    y: b.y,
    face: ev.blockFace,
    pos: xyz(ev.faceLocation),
    S: dual(d),
    pair: sPair(b),
  });
  if (op === 'before')
    system.runTimeout(() => log('later', { pass, mode, k, S: dual(d), pair: sPair(b) }), 2);
}
world.beforeEvents.playerInteractWithBlock.subscribe((e) => contact(e, 'before'));
world.afterEvents.playerInteractWithBlock.subscribe((e) => contact(e, 'after'));
world.afterEvents.playerPlaceBlock.subscribe((e) => {
  if (e.player.id === owner?.id)
    log('placed', { pass, mode, y: e.block.y, S: dual(e.player.dimension) });
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:jamb' || p?.typeId !== 'minecraft:player') return;
  try {
    run(p, message.trim());
  } catch (e) {
    log('error', { pass, mode, error: String(e) });
  }
});
system.run(() => log('boot'));
