import { GameMode, ItemStack, system, world } from '@minecraft/server';
import { spawnSimulatedPlayer } from '@minecraft/server-gametest';

const log = row => console.warn('[vaultpair] ' + JSON.stringify(row));
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const serial = item => item?.getDynamicProperty('aw:serial') ?? null;
const tool = id => {
  const item = new ItemStack('minecraft:diamond_pickaxe');
  item.setDynamicProperty('aw:serial', id);
  return item;
};

function deposit(src, slot, dst, index, expected) {
  const item = src.getItem(slot);
  if (!item || item.getDynamicProperty('aw:serial') !== expected) return 'stale';
  if (dst.getItem(index)) return 'occupied';
  src.moveItem(slot, index, dst);
  return 'moved';
}

let running = false;
system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (running || event.id !== 'aw:vaultpair' || event.sourceType !== 'Server' || event.message !== 'start') return;
  running = true;
  const dim = world.getDimension('overworld');
  const pos = { x: 2, y: 201, z: 2 };
  const players = [];
  let area = false;
  try {
    area = !!dim.runCommand('tickingarea add circle 2 200 2 1 aw_pair true').successCount;
    if (!area) throw Error('no test area');
    await wait(40);
    if (!dim.getBlock(pos)?.isAir) throw Error('need empty test cells');
    dim.runCommand('fill 0 200 0 4 200 4 stone keep');
    dim.getBlock(pos).setType('minecraft:chest');
    for (const x of [1.5, 3.5]) {
      const p = spawnSimulatedPlayer({ dimension: dim, x, y: 201, z: 1.5 }, 'AW' + players.length, GameMode.Creative);
      players.push(p);
    }
    await wait(10);
    const chest = dim.getBlock(pos).getComponent('minecraft:inventory').container;
    const bags = players.map(player => player.getComponent('minecraft:inventory').container);
    if (players[0].id === players[1].id || bags.some(bag => bag.getItem(0))) throw Error('need two empty player slots');
    log({ players: players.length, sizes: [chest, ...bags].map(b => b.size) });
    const slots = () => [chest, ...bags].map(b => serial(b.getItem(0)));
    const scan = () => [chest, ...bags].flatMap(b => Array.from({ length: b.size }, (_, j) =>
      serial(b.getItem(j))).filter(x => x != null));
    for (let round = 0; round < 8; round++) {
      const order = round % 2 ? [1, 0] : [0, 1];
      for (const mode of ['take', 'put', 'filled', 'replaced']) {
        chest.setItem(0, mode === 'put' ? undefined : tool('C'));
        bags.forEach((b, i) => b.setItem(0, mode === 'put' ? tool('P' + i) : undefined));
        const before = slots();
        const scheduled = system.currentTick;
        const calls = [];
        for (const i of order) {
          const [src, dst] = mode === 'put' ? [bags[i], chest] : [chest, bags[i]];
          const expected = serial(src.getItem(0));
          system.run(() => {
            const result = deposit(src, 0, dst, 0, expected);
            calls.push([i, system.currentTick - scheduled, result]);
          });
        }
        if (mode === 'filled') bags[order[0]].setItem(0, tool('D'));
        if (mode === 'replaced') chest.setItem(0, tool('R'));
        const atDispatch = slots();
        await wait(3);
        log({ round, mode, order, before, atDispatch, calls, after: slots(), all: scan(),
          drops: dim.getEntities({ type: 'minecraft:item', location: pos, maxDistance: 5 }).length });
      }
    }
  } catch (e) {
    log({ error: String(e) });
  } finally {
    for (const player of players) player.disconnect();
    if (area) dim.runCommand('tickingarea remove aw_pair');
    log({ done: true });
  }
});
