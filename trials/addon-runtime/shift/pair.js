import { Player, ItemStack, system, world } from '@minecraft/server';
import { settle } from './ledger.mjs';

const pos = i => ({ x: i < 2 ? 8 : 40, y: -60, z: 8 + 3 * (i % 2) });
const output = i => ({ ...pos(i), y: -59 });
const area = 'shift_control';
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
let active, busy = false;
function count(d,i) {
  const c = d.getBlock(output(i))?.getComponent('minecraft:inventory')?.container;
  if (!c) throw Error('output unavailable');
  return c;
}
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('shift:clock', {
    onTick({ block }) {
      if (!active) return;
      const i = active.cells.findIndex(({ point }) => point.x === block.x && point.z === block.z && point.y === block.y);
      if (i < 0) return;
      const cell = active.cells[i];
      const now = system.currentTick;
      const next = settle(cell.ledger, now);
      const c = count(block.dimension, i);
      const delta = next.units - cell.ledger.units;
      if (delta && c.addItem(new ItemStack('minecraft:brick', delta))) throw Error('full');
      cell.ledger = next;
      cell.events.push([now - active.start, next.partial, delta, c.getItem(0)?.amount ?? 0]);
    }
  });
});
async function run(p, delay, flush) {
  const d = p.dimension, m = world.tickingAreaManager;
  const home = () => p.runCommand('tp @s 8.5 -60 4.5 0 5');
  if (m.hasTickingArea(area)) throw Error('busy');
  home();
  await wait(30);
  await m.createTickingArea(area, { dimension:d, from:pos(2), to:pos(3) });
  try {
    const points = [0,1,2,3];
    for (const i of points) {
      if (!d.getBlock(pos(i))?.isAir || !d.getBlock(output(i))?.isAir) throw Error('use a fresh flat world');
    }
    for (const i of points) {
      d.getBlock(output(i)).setType('minecraft:chest');
      d.getBlock(pos(i)).setType('shift:press');
    }
    await wait(10);
    const start = system.currentTick;
    const cells = points.map(i => ({ point:pos(i), ledger:{ at:start, partial:i%2 ? 12 : 2, units:0 }, events:[] }));
    active = { start, cells };
    await wait(31);
    const out = system.currentTick - start;
    p.runCommand('tp @s 2056.5 -60 4.5 0 0');
    const samples = [];
    for (let i=0; i<delay; i++) {
      await wait(1);
      samples.push([system.currentTick-start,+d.isChunkLoaded(pos(0)),+d.isChunkLoaded(pos(2))]);
    }
    home();
    for (let i=0; i<200 && !d.isChunkLoaded(pos(0)); i++) await wait(1);
    const back = system.currentTick - start;
    await wait(50);
    active = undefined;
    const end = system.currentTick - start;
    const log = row => p.sendMessage('Pair ' + JSON.stringify(row));
    log(['times',start,out,delay,back,end,m.chunkCount]);
    log(['samples',samples.filter((v,i) => !i || v[1]!==samples[i-1][1] || v[2]!==samples[i-1][2] || i===samples.length-1)]);
    for (const i of points) {
      const c = count(d,i);
      const item = c.getItem(0);
      log(['box',i,item?.typeId,item?.amount,c.emptySlotsCount]);
      for (let j=0; j<cells[i].events.length; j+=10) log(['ticks',i,j,cells[i].events.slice(j,j+10)]);
    }
    if (flush) {
      for (let pass = 0; pass < 2; pass++) {
        for (const i of points) {
          const cell = cells[i], c = count(d,i);
          const next = settle(cell.ledger, start + end);
          const delta = next.units - cell.ledger.units;
          if (delta && c.addItem(new ItemStack('minecraft:brick', delta))) throw Error('full');
          cell.ledger = next;
          log(['flush',pass,i,end,next.partial,delta,c.getItem(0)?.amount ?? 0]);
        }
      }
    }
    log(['done',end]);
    p.onScreenDisplay.setActionBar('Shift  |  Returned ' + points.map(i => count(d,i).getItem(0)?.amount).join('  '));
  } finally {
    active = undefined;
    m.removeTickingArea(area);
    home();
  }
}
system.afterEvents.scriptEventReceive.subscribe(({id, message, sourceEntity:p}) => {
  if (id !== 'shift:pair' || busy || !(p instanceof Player) || world.getAllPlayers().length !== 1 ||
      p.getGameMode() !== 'Creative' || p.dimension.id !== 'minecraft:overworld' || !['120','127','flush'].includes(message)) return;
  busy = true;
  run(p, message === 'flush' ? 120 : Number(message), message === 'flush').catch(e => p.sendMessage('Pair ' + JSON.stringify(['error', String(e)]))).finally(() => { busy = false; });
});
