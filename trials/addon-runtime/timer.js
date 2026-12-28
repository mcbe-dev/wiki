import { BlockPermutation, system, world } from '@minecraft/server';

const names = ['fast', 'slow', 'switch', 'reverse', 'sleep', 'wake', 'pulse', 'steady'];
const point = i => ({ x: i - 4, y: 65, z: 4 });
let trial;

function log(op, data) {
  const line = 'AW ' + JSON.stringify({ pack: 'timer', tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('aw:timer', {
    onTick({ block }) {
      if (!trial || block.y !== 65 || block.z !== 4) return;
      const cell = trial.cells[block.x + 4];
      if (cell && block.typeId === 'aw:' + cell.id) {
        // The generated blocks declare a boolean state outside the vanilla-data key list.
        const perm = /** @type {typeof block.permutation & { getState(key: 'aw:on'): boolean }} */ (block.permutation);
        cell.calls.push([system.currentTick - trial.start, perm.getState('aw:on')]);
      }
    }
  });
});
function watch(dim, run, delay, resume) {
  const cells = names.map((id, i) => {
    const block = dim.getBlock(point(i));
    if (!resume) {
      const active = ['reverse', 'sleep', 'pulse'].includes(id);
      block.setPermutation(BlockPermutation.resolve('aw:' + id, { 'aw:on': active }));
    }
    if (block.typeId !== 'aw:' + id) throw Error('Missing ' + id);
    return { id, initial: block.permutation.getState('aw:on'), calls: [], changes: [] };
  });
  const start = system.currentTick;
  trial = { start, cells };
  log('begin', { run, delay, resume });
  const timer = system.runInterval(() => {
    const dt = system.currentTick - start;
    if (!resume) cells.forEach((cell, i) => {
      if (i < 2) return;
      if (delay <= 4) {
        if (dt < 10 || dt >= 40 || (dt - 10) % delay || !['steady', 'switch', 'reverse'].includes(cell.id)) return;
        const block = dim.getBlock(point(i));
        const state = block.permutation.getState('aw:on');
        block.setPermutation(block.permutation.withState('aw:on', cell.id === 'reverse' ? state : !state));
        cell.changes.push([dt, block.permutation.getState('aw:on')]);
        return;
      }
      if (dt !== delay && dt !== delay + (cell.id === 'pulse' ? 2 : 17)) return;
      const block = dim.getBlock(point(i));
      block.setPermutation(block.permutation.withState('aw:on', !block.permutation.getState('aw:on')));
      cell.changes.push([dt, block.permutation.getState('aw:on')]);
    });
    if (dt < 56) return;
    system.clearRun(timer);
    trial = undefined;
    for (const cell of cells) log('sample', { run, start, ...cell });
  }, 1);
}
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (!initialSpawn) return;
  log('ready', {});
  if (player.dimension.getBlock(point(0))?.typeId === 'aw:fast') watch(player.dimension, 'rejoin', 0, true);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:timer' || p?.typeId !== 'minecraft:player' || trial) return;
  const [run, delay] = message.split(' ');
  if (![1, 2, 3, 4, 10, 11, 13, 16].includes(Number(delay))) return;
  const dim = p.dimension;
  p.teleport({ x: 0.5, y: 65, z: 0.5 });
  names.forEach((_, i) => dim.getBlock(point(i)).setType('minecraft:air'));
  system.runTimeout(() => watch(dim, run, Number(delay), false), 15);
});
