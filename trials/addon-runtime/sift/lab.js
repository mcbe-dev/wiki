// Disposable flat world only. The lab resets the player's inventory and nearby item entities.
import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';

const diamond = 'minecraft:diamond', emerald = 'minecraft:emerald';
const prop = 'sift:blocked';
const pack = p => p.getComponent('minecraft:inventory').container;
const drops = p => p.dimension.getEntities({ type: 'minecraft:item', location: p.location, maxDistance: 6 });
const stack = e => e.getComponent('minecraft:item').itemStack;
const log = (p, value) => p.sendMessage('SIFT ' + JSON.stringify(value));
const active = p => JSON.parse(String(p.getDynamicProperty(prop) ?? '[]'));
const wait = ticks => system.waitTicks(ticks);
let run;
let busy = false;

function reset(p) {
  pack(p).clearAll();
  for (const e of drops(p)) e.remove();
}

function count(p, type) {
  const bag = pack(p);
  let total = 0;
  for (let i = 0; i < bag.size; i++) {
    const s = bag.getItem(i);
    if (s?.typeId === type) total += s.amount;
  }
  return total;
}

function status(p, tag) {
  log(p, [tag, active(p), count(p, diamond), count(p, emerald),
    drops(p).map(e => [stack(e).typeId, stack(e).amount])]);
}

function start(p, tag, type) {
  run = { player: p, tag, type, tick: system.currentTick, base: count(p, type),
    before: [], after: [], specific: 0, raw: '', same: true, method: '', id: undefined };
}

world.beforeEvents.entityItemPickup.subscribe(e => {
  if (!run || e.entity.id !== run.player.id) return;
  const value = stack(e.item);
  if (value.typeId !== run.type) return;
  if (run.tag === 'cancelOnce' && !run.before.length) e.cancel = true;
  run.raw = e.item.typeId;
  if (run.id === undefined) run.id = e.item.id;
  if (run.id !== e.item.id) run.same = false;
  run.before.push([system.currentTick - run.tick, value.amount]);
});

world.beforeEvents.entityItemPickup.subscribe(e => {
  if (run && e.entity.id === run.player.id) run.specific++;
}, { itemFilter: { includeTypes: [diamond] } });

world.afterEvents.entityItemPickup.subscribe(e => {
  if (!run || e.entity.id !== run.player.id) return;
  run.method = typeof e.items[Symbol.iterator];
  for (const value of Array.from(e.items)) {
    if (value.typeId === run.type) run.after.push([system.currentTick - run.tick, value.amount]);
  }
});

function finish() {
  const { player: p, tag, type, base, before, after, specific, raw, same, method, id } = run;
  run = undefined;
  const remain = drops(p).filter(e => stack(e).typeId === type);
  const ground = remain.reduce((n, e) => n + stack(e).amount, 0);
  const retry = before.filter((v, i) => i < 3 || i === before.length - 1 || v[1] !== before[i - 1][1]);
  log(p, [tag, type.slice(10), base, count(p, type), ground, raw, before.length, retry, specific, after, method,
    same && remain.every(e => e.id === id)]);
}

async function sample(p, tag, type, room) {
  reset(p);
  const bag = pack(p);
  if (room >= 0) {
    for (let i = 0; i < bag.size; i++) bag.setItem(i, new ItemStack('minecraft:stone', 64));
    bag.setItem(0, new ItemStack(type, 64 - room));
    if (tag === 'twoSlots') bag.setItem(1, new ItemStack(type, 61));
  }
  await wait(4);
  start(p, tag, type);
  const input = new ItemStack(type, 7);
  if (tag === 'named') input.nameTag = 'Cut stone';
  const entity = p.dimension.spawnItem(input, p.location);
  entity.clearVelocity();
  if (tag === 'lateSpace') {
    await wait(24);
    bag.setItem(1);
    await wait(40);
  } else await wait(64);
  finish();
}

async function step(p, name) {
  if (name === 'kit') {
    p.setGameMode(GameMode.Survival);
    p.teleport({ x: 4.5, y: -60, z: 4.5 }, { rotation: { x: 20, y: 0 } });
    await wait(8);
    reset(p);
    pack(p).setItem(0, new ItemStack(diamond, 3));
    pack(p).setItem(1, new ItemStack(emerald, 2));
    pack(p).setItem(2, new ItemStack('minecraft:stone', 9));
    p.selectedSlotIndex = 0;
    status(p, name);
  } else if (name === 'state') {
    status(p, name);
  } else if (name === 'watch') {
    start(p, 'watch', diamond);
    await wait(180);
    finish();
  } else if (name === 'batch') {
    if (JSON.stringify(active(p)) !== JSON.stringify([diamond])) return p.sendMessage('Block only diamonds first');
    for (const [tag, type, room] of [
      ['open', emerald, -1], ['blocked', diamond, -1], ['named', diamond, -1],
      ['partial', emerald, 2], ['partialBlock', diamond, 2], ['full', emerald, 0],
      ['fullBlock', diamond, 0], ['twoSlots', emerald, 2], ['lateSpace', emerald, 0],
      ['cancelOnce', emerald, -1], ['last', diamond, -1],
    ]) await sample(p, tag, type, room);
    status(p, 'done');
  }
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'siftlab:step' || !(p instanceof Player) || world.getAllPlayers().length !== 1 || busy) return;
  busy = true;
  step(p, e.message).catch(error => p.sendMessage('SIFT error ' + error)).finally(() => {
    run = undefined;
    busy = false;
  });
});
