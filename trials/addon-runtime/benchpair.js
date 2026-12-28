import { BlockPermutation, Direction, GameMode, ItemStack, system, world } from '@minecraft/server';
import { spawnSimulatedPlayer } from '@minecraft/server-gametest';
import { labelPlayer, sample, schedule } from './bench.js';

const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const at = { x: 0, y: 64, z: 2 };
const point = { x: 0.25, y: 0.875, z: 0.25 };
const log = row => console.warn('[bench] ' + JSON.stringify({ t: system.currentTick, ...row }));
let running = false;

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (running || e.id !== 'aw:benchpair' || e.sourceType !== 'Server' || !['start', 'fast', 'pace', 'split', 'edges'].includes(e.message)) return;
  running = true;
  const dim = world.getDimension('overworld');
  const players = [];
  let area = false;
  try {
    area = !!dim.runCommand('tickingarea add circle 0 64 2 1 aw_table true').successCount;
    if (!area) throw Error('no test area');
    await wait(40);
    const b = dim.getBlock(at);
    if (!b?.isAir) throw Error('need empty test area');
    dim.runCommand('fill -4 63 -4 4 63 5 stone keep');
    for (const x of [-0.5, 1.5]) {
      const player = spawnSimulatedPlayer({ dimension: dim, x, y: 64, z: 0.5 }, 'Bench' + players.length, GameMode.Creative);
      labelPlayer(player, players.length === 0 ? 'A' : 'B');
      players.push(player);
    }
    await wait(12);
    const bags = players.map(p => p.getComponent('minecraft:inventory').container);
    const iron = 'minecraft:iron_ingot';
    const setup = async (mask, held = false) => {
      for (const bag of bags) {
        bag.clearAll();
        if (held) bag.setItem(0, new ItemStack(iron, 5));
      }
      b.setType('minecraft:air');
      b.setPermutation(BlockPermutation.resolve('aw:bench', { 'aw:grid': mask }));
      await wait(3);
    };
    if (e.message === 'edges') {
      const p = players[0];
      const neg = { x: -2, y: 64, z: -2 };
      const other = dim.getBlock(neg);
      if (!other?.isAir) throw Error('second test cell occupied');
      for (const target of [at, neg]) {
        for (const axis of ['x', 'z']) {
          for (const n of [0, 1 / 64, 0.499, 0.5, 0.501, 63 / 64, 1]) {
            await setup(0, true);
            other.setType('minecraft:air');
            other.setType('aw:bench');
            await wait(11);
            log({ axis, n, target: [target.x, target.y, target.z] });
            const ok = p.useItemInSlotOnBlock(0, target, Direction.Up, { ...point, [axis]: n });
            p.stopInteracting();
            p.stopUsingItem();
            await wait(3);
            log({ ok, remaining: bags[0].getItem(0)?.amount,
              grid: dim.getBlock(target).permutation.getAllStates()['aw:grid'] });
          }
        }
      }
      return;
    }
    if (e.message === 'split') {
      const other = { ...at, x: 2 };
      const right = dim.getBlock(other);
      if (!right?.isAir) throw Error('second test cell occupied');
      const use = (i, target) => {
        const p = players[i];
        const ok = p.useItemInSlotOnBlock(p.selectedSlotIndex, target, Direction.Up, point);
        p.stopInteracting();
        p.stopUsingItem();
        return ok;
      };
      for (const delay of [3, 7, 9, 10, 11, 9, 10]) {
        for (const p of players) p.selectedSlotIndex = 0;
        await setup(0, true);
        right.setType('minecraft:air');
        right.setType('aw:bench');
        bags[0].setItem(1, new ItemStack(iron, 5));
        await wait(14);
        const start = system.currentTick;
        const first = use(0, at);
        await wait(delay);
        players[0].selectedSlotIndex = 1;
        const next = use(0, other), control = use(1, other);
        log({ split: delay, elapsed: system.currentTick - start, first, next, control });
        await wait(3);
        log({ left: b.permutation.getAllStates()['aw:grid'], right: right.permutation.getAllStates()['aw:grid'],
          hands: bags.map(bag => [0, 1].map(i => bag.getItem(i)?.amount ?? 0)) });
      }
      return;
    }
    if (e.message === 'pace') {
      for (const delay of [1, 2, 4, 6, 7, 8, 9, 10, 11, 12, 14, 10, 9, 8, 7]) {
        await setup(0, true);
        await wait(14);
        const pair = x => players.map(p => {
          const ok = p.useItemInSlotOnBlock(0, at, Direction.Up, { ...point, x });
          p.stopInteracting();
          p.stopUsingItem();
          return ok;
        });
        const start = system.currentTick;
        const first = pair(0.25);
        await wait(delay);
        const second = pair(0.75);
        log({ delay, elapsed: system.currentTick - start, first, second });
        await wait(3);
        sample(dim, players, 'delay' + delay);
      }
      return;
    }
    await setup(15);
    for (const method of ['interact', 'empty']) {
      const ack = players.map(p => method === 'interact'
        ? p.interactWithBlock(at, Direction.Up)
        : p.useItemInSlotOnBlock(0, at, Direction.Up, point));
      for (const p of players) { p.stopInteracting(); p.stopUsingItem(); }
      log({ method, ack });
      await wait(4);
      sample(dim, players, method);
    }
    for (let round = 0; round < 8; round++) {
      const order = round % 2 ? [1, 0] : [0, 1];
      for (const action of ['put', 'take', 'craft']) {
        await setup(action === 'put' ? 0 : 15, action === 'put');
        if (action !== 'put') for (const bag of bags) bag.setItem(0, new ItemStack('minecraft:stick'));
        const face = action === 'craft' ? Direction.North : Direction.Up;
        const ack = order.map(i => players[i].useItemInSlotOnBlock(0, at, face, point));
        log({ round, action, order, ack });
        for (const p of players) { p.stopInteracting(); p.stopUsingItem(); }
        await wait(e.message === 'fast' ? 4 : 11);
        sample(dim, players, action);
      }
    }
    await setup(15);
    for (const bag of bags) for (let i = 0; i < bag.size; i++) bag.setItem(i, new ItemStack('minecraft:stone', 64));
    bags[1].setItem(8);
    for (const p of players) schedule(p, b, Direction.North, point, 'full');
    await wait(3);
    sample(dim, players, 'restored');
    schedule(players[1], b, Direction.North, point, 'retry');
    await wait(3);
    sample(dim, players, 'retried');
    await setup(15);
    schedule(players[0], b, Direction.North, point, 'remove');
    b.setType('minecraft:air');
    await wait(3);
    sample(dim, players, 'removed');
    await setup(15);
    bags[0].setItem(0, new ItemStack('minecraft:stick'));
    log({ requestedCraft: players[0].useItemInSlotOnBlock(0, at, Direction.North, point) });
    players[0].stopUsingItem();
    log({ requestedBreak: players[1].breakBlock(at) });
    await wait(5);
    players[1].stopBreakingBlock();
    sample(dim, players, 'broken');
  } catch (e) {
    log({ error: String(e) });
  } finally {
    for (const p of players) p.disconnect();
    if (area) dim.runCommand('tickingarea remove aw_table');
    log({ done: true });
  }
});
