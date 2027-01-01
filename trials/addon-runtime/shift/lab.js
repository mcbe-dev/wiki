import { Player, system, world } from '@minecraft/server';
import { settle } from './ledger.mjs';

const pos = { x: 8, y: -60, z: 8 };
const area = 'shift_probe', key = 'shift:checkpoint';
let calls = 0, busy = false;
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('shift:clock', {
    onTick({ block }) {
      if (block.x === pos.x && block.y === pos.y && block.z === pos.z) calls++;
    }
  });
});
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
async function run(p, op) {
  const d = p.dimension, m = world.tickingAreaManager;
  const loaded = () => d.isChunkLoaded(pos);
  const stamp = () => [system.currentTick, world.getAbsoluteTime(), world.getTimeOfDay(), calls, +loaded(), m.chunkCount];
  const log = (...row) => p.sendMessage('Shift ' + JSON.stringify(row));
  const ready = async value => {
    for (let i = 0; i < 500; i++) {
      if (loaded() === value) return;
      await wait(1);
    }
    throw Error('load timeout ' + value);
  };
  const home = () => p.runCommand('tp @s 8.5 -60 4.5 0 16');
  if (op === 'home') { home(); return; }
  if (op === 'check') {
    const raw = world.getDynamicProperty(key);
    if (typeof raw !== 'string') throw Error('no checkpoint');
    const last = JSON.parse(raw);
    const row = stamp(), next = settle(last, row[1]);
    log('check', row, last, next, Date.now(), d.getBlock(pos)?.typeId);
    world.setDynamicProperty(key, JSON.stringify(next));
    return;
  }
  if (op === 'save') {
    const row = stamp();
    world.setDynamicProperty(key, JSON.stringify({ at: row[1], units: 2, partial: 13 }));
    log('save', row, Date.now());
    return;
  }
  if (!['free','held','remote'].includes(op) || m.hasTickingArea(area)) return;
  home();
  await ready(true);
  const b = d.getBlock(pos);
  if (!b || !(b.isAir || b.typeId === 'shift:press')) throw Error('occupied');
  if (b.isAir) b.setType('shift:press');
  await wait(30);
  const start = stamp(), ledger = { at: start[1], partial: 0, units: 0 };
  log(op, 'start', start, m.maxChunkCount);
  let owned = false;
  try {
    async function hold() {
      const before = stamp();
      await m.createTickingArea(area, { dimension: d, from: pos, to: pos });
      owned = true;
      log(op, 'create', before, stamp(), d.getBlock(pos)?.typeId);
    }
    if (op === 'held') await hold();
    p.runCommand('tp @s 2056.5 -60 4.5 0 0');
    if (op === 'held') await wait(80);
    else await ready(false);
    if (op === 'remote') await hold();
    const before = stamp();
    let reads = 0;
    for (let i = 0; i < 120; i++) { await wait(1); reads += +loaded(); }
    const after = stamp();
    log(op, 'away', before, after, reads);
    p.onScreenDisplay.setActionBar('Shift  |  ' + op + '  |  Loaded ' + reads + '/120  |  Calls ' + (after[3]-before[3]));
    await wait(70);
  } finally {
    if (owned) m.removeTickingArea(area);
    home();
  }
  await ready(true);
  await wait(25);
  const end = stamp(), next = settle(ledger, end[1]);
  log(op, 'return', end, next, settle(next, end[1]), d.getBlock(pos)?.typeId);
  p.onScreenDisplay.setActionBar('Shift  |  ' + op + '  |  ' + next.units + ' units  |  ' + next.partial + '/20 ticks');
}
system.afterEvents.scriptEventReceive.subscribe(({id, message, sourceEntity: p}) => {
  if (busy || id !== 'shift:lab' || !(p instanceof Player) || world.getAllPlayers().length !== 1 ||
      p.getGameMode() !== 'Creative' || p.dimension.id !== 'minecraft:overworld') return;
  busy = true;
  run(p, message).catch(e => p.sendMessage('Shift ' + JSON.stringify(['error',String(e)]))).finally(() => { busy = false; });
});
