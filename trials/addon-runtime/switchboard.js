import { BlockPermutation, system, world } from '@minecraft/server';

const target = { x: 0, y: 65, z: 3 };
const here = b => b.x === 0 && b.y === 65 && b.z === 3 && b.typeId === 'aw:switchboard';
const bits = p => Number(p.getState('aw:on')) + 2 * Number(p.getState('aw:pulse'));
/** @typedef {BlockPermutation & {
 * getState(key: 'aw:on' | 'aw:pulse'): boolean,
 * withState(key: 'aw:on' | 'aw:pulse', value: boolean): BlockPermutation
 * }} Machine */
let run;
let cached;
function emit(op, data) {
  console.warn('AW ' + JSON.stringify({ pack: 'switchboard', tick: system.currentTick, op, ...data }));
}
function record(kind, b, extra) {
  emit(kind, { mode: run.mode, state: bits(b.permutation), extra });
}
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('aw:switchboard', {
    onTick({ block }) {
      if (!run || !here(block)) return;
      const t = system.currentTick;
      const dt = t - run.start;
      run.calls++;
      if (run.calls > 1 && t !== run.last + 1) run.gaps++;
      run.last = t;
      if (!run.period || dt % run.period) return;
      if (run.mode === 'guard' && t === run.input) {
        record('skip', block);
        return;
      }
      const p = /** @type {Machine} */ (block.permutation);
      const base = run.mode === 'stale' ? cached : p;
      const next = run.mode === 'same' ? p : base.withState('aw:pulse', !p.getState('aw:pulse'));
      cached = next;
      block.setPermutation(next);
      run.writes++;
      if (bits(block.permutation) !== bits(next)) run.errors++;
      if (run.input === t) record('write', block, bits(p));
    },
    onPlayerInteract({ block }) {
      if (!run || !here(block)) return;
      const p = /** @type {Machine} */ (block.permutation);
      block.setPermutation(p.withState('aw:on', !p.getState('aw:on')));
      record('use', block, bits(p));
      const ref = run;
      system.runTimeout(() => {
        if (ref === run) record('later', block);
      }, 2);
    }
  });
});
world.beforeEvents.playerInteractWithBlock.subscribe(({ block, isFirstEvent }) => {
  if (!run || !here(block)) return;
  run.input = system.currentTick;
  record('before', block, isFirstEvent);
});
world.afterEvents.playerInteractWithBlock.subscribe(({ block, isFirstEvent }) => {
  if (run && here(block)) record('after', block, isFirstEvent);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:switch' || player?.typeId !== 'minecraft:player') return;
  const dim = player.dimension;
  const block = dim.getBlock(target);
  if (run) {
    emit('end', { ...run, state: bits(block.permutation) });
    run = undefined;
  }
  if (!['0', '1', '2', '4', 'same', 'guard', 'stale'].includes(message)) return;
  dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
  player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
  player.getComponent('minecraft:inventory').container.setItem(/** @type {import('@minecraft/server').Player} */ (player).selectedSlotIndex);
  block.setType('minecraft:air');
  block.setPermutation(BlockPermutation.resolve('aw:switchboard'));
  cached = block.permutation;
  run = { mode: message, period: Number.isNaN(+message) ? 1 : +message, start: system.currentTick,
    calls: 0, writes: 0, errors: 0, gaps: 0, input: -1 };
  record('begin', block);
});
