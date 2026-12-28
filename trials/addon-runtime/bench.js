import { Direction, ItemStack, system, world } from '@minecraft/server';

const id = 'aw:bench';
const iron = 'minecraft:iron_ingot';
const output = 'minecraft:iron_trapdoor';
const canTake = item => !item || item.typeId === 'minecraft:stick';
const at = { x: 0, y: 64, z: 2 };
const inv = player => player.getComponent('minecraft:inventory').container;
const count = (bag, type) => Array.from({ length: bag.size }, (_, i) => bag.getItem(i))
  .reduce((n, item) => n + (item?.typeId === type ? item.amount : 0), 0);
const props = b => b.getComponent('minecraft:dynamic_properties');
const grid = perm => Number(perm.getState('aw:grid'));
const rev = b => Number(props(b).get('revision') ?? 0);
const log = row => console.warn('[bench] ' + JSON.stringify({ t: system.currentTick, ...row }));
const same = b => b?.typeId === id;
const players = new Map();
export function labelPlayer(player, label) {
  players.set(player.id, label);
}
const label = p => players.get(p.id) ?? 'local';
const items = player => [count(inv(player), iron), count(inv(player), output)];
const hits = new Map();
let serial = 0;

function cell(point, pos) {
  if (point.x === 0 || point.z === 0) return undefined;
  const x = pos.x < 0 ? 1 - point.x : point.x;
  const z = pos.z < 0 ? 1 - point.z : point.z;
  return Number(x >= 0.5) + 2 * Number(z >= 0.5);
}

function apply(request) {
  const { player, dim, pos, slot, mask, revision, bit, mode } = request;
  const b = dim.getBlock(pos);
  if (!same(b) || grid(b.permutation) !== mask || rev(b) !== revision) return 'changed';
  if (!player.isValid || player.dimension.id !== dim.id || player.selectedSlotIndex !== slot) return 'player';
  const p = player.location;
  if (Math.hypot(p.x - pos.x - 0.5, p.y - pos.y, p.z - pos.z - 0.5) > 6) return 'far';
  const bag = inv(player);
  const held = bag.getItem(slot);
  let next;
  if (mode === 'put') {
    if (mask & bit) return 'occupied';
    if (!held?.isStackableWith(new ItemStack(iron))) return 'hand';
    next = mask | bit;
  } else if (mode === 'take') {
    if (!canTake(held)) return 'hand';
    if (!(mask & bit)) return 'empty';
    next = mask & ~bit;
  } else {
    if (mask !== 15) return 'incomplete';
    next = 0;
  }

  const previous = b.permutation;
  props(b).set('revision', revision + 1);
  b.setPermutation(previous.withState('aw:grid', next));
  if (mode === 'put') {
    if (held.amount === 1) bag.setItem(slot);
    else {
      held.amount--;
      bag.setItem(slot, held);
    }
  } else if (bag.addItem(new ItemStack(mode === 'take' ? iron : output))) {
    b.setPermutation(previous);
    return 'full';
  }
  return mode;
}

export function schedule(player, block, face, point, origin) {
  const mask = grid(block.permutation), revision = rev(block);
  const slot = player.selectedSlotIndex;
  const dim = block.dimension, pos = block.location;
  const index = cell(point, pos);
  if (face === Direction.Up && index === undefined) {
    log({ edge: [point.x, point.y, point.z], who: label(player), pos: [pos.x, pos.y, pos.z] });
    return;
  }
  const mode = face === Direction.Up ? (canTake(inv(player).getItem(slot)) ? 'take' : 'put') : 'craft';
  const request = { player, dim, pos, slot, mask, revision, bit: index === undefined ? 0 : 1 << index, mode };
  const req = ++serial;
  const who = label(player);
  log({ req, who, origin, face, pos: [pos.x, pos.y, pos.z], point: [point.x, point.y, point.z].map(n => +n.toFixed(4)), index, mode, mask, revision });
  system.run(() => {
    const result = apply(request);
    const now = dim.getBlock(pos);
    log({ req, who, result, mask: same(now) ? grid(now.permutation) : null,
      revision: same(now) ? rev(now) : null, items: player.isValid ? items(player) : null });
  });
}

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (!same(e.block)) return;
  e.cancel = true;
  if (!e.isFirstEvent) {
    log({ held: label(e.player), face: e.blockFace });
    return;
  }
  if (label(e.player) === 'local') {
    const view = e.player.getBlockFromViewDirection({ maxDistance: 6 });
    const head = e.player.getHeadLocation(), vec = e.player.getViewDirection();
    log({ head: +head.y.toFixed(4), feet: e.player.location.y,
      ray: view && same(view.block) ? [view.face, ...[view.faceLocation.x, view.faceLocation.y, view.faceLocation.z].map(n => +n.toFixed(4))] : null,
      vec: [vec.x, vec.y, vec.z].map(n => +n.toFixed(5)) });
  }
  const key = e.player.id;
  hits.set(key, (hits.get(key) ?? 0) + 1);
  schedule(e.player, e.block, e.blockFace, e.faceLocation, 'event');
});

world.afterEvents.playerBreakBlock.subscribe(e => {
  if (e.brokenBlockPermutation.type.id !== id) return;
  const mask = grid(e.brokenBlockPermutation);
  const refund = [1, 2, 4, 8].filter(bit => mask & bit).length;
  if (refund) e.dimension.spawnItem(new ItemStack(iron, refund), e.block.center());
  log({ broke: label(e.player), mask, refund });
});

export function sample(dim, people, stage) {
  const block = dim.getBlock(at);
  const drops = dim.getEntities({ type: 'minecraft:item', location: at, maxDistance: 6 })
    .map(e => e.getComponent('minecraft:item')?.itemStack).filter(Boolean).map(s => [s.typeId, s.amount]);
  log({ stage, mask: same(block) ? grid(block.permutation) : null, revision: same(block) ? rev(block) : null,
    bag: people.map(items), events: people.map(p => hits.get(p.id) ?? 0), drops });
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:bench' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  const p = /** @type {import('@minecraft/server').Player} */ (e.sourceEntity);
  const dim = p.dimension, bag = inv(p);
  const block = dim.getBlock(at);
  const cmd = e.message;
  if (cmd === 'start') {
    if (world.getDynamicProperty('aw:benchStarted') || !block.isAir || bag.getItem(1)) return;
    world.setDynamicProperty('aw:benchStarted', true);
    world.gameRules.sendCommandFeedback = false;
    dim.runCommand('fill -4 63 -4 4 63 5 stone');
    p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 22, y: 0 } });
    bag.setItem(1, new ItemStack(iron, 12));
    const named = new ItemStack(iron);
    named.nameTag = 'Keep';
    bag.setItem(3, named);
    block.setType(id);
  }
  if (!world.getDynamicProperty('aw:benchStarted')) return;
  if (cmd === 'full') {
    for (let i = 0; i < bag.size; i++) if (!bag.getItem(i)) bag.setItem(i, new ItemStack('minecraft:stone', 64));
    log({ empty: bag.emptySlotsCount });
  }
  const m = /^(put|take|name|break|side|edge|view|head)([0-3])$/.exec(cmd);
  if (m) {
    const index = Number(m[2]);
    const action = m[1];
    p.selectedSlotIndex = ['put', 'head', 'edge'].includes(action) ? 1 : action === 'take' ? 2 : action === 'name' ? 3 : 0;
    const side = action === 'side';
    log({ aim: cmd, height: +(p.getHeadLocation().y - p.location.y).toFixed(4) });
    const point = {
      x: action === 'edge' || side || action === 'view' ? 0.5 : (index & 1) ? 0.75 : 0.25,
      y: side ? 64.55 : 64.875, z: side ? 2 : action === 'view' ? 2.5 : (index & 2) ? 2.75 : 2.25
    };
    // This test uses the standing camera on the calibrated flat platform only.
    const from = p.getHeadLocation();
    if (action !== 'head') from.y = p.location.y + 1.62;
    const dx = point.x - from.x, dz = point.z - from.z;
    p.teleport(p.location, { rotation: {
      x: Math.atan2(from.y - point.y, Math.hypot(dx, dz)) * 180 / Math.PI,
      y: Math.atan2(-dx, dz) * 180 / Math.PI
    } });
    return;
  }
  sample(dim, [p], cmd);
});
