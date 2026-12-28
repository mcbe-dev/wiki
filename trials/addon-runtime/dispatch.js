import { Player, system, world } from '@minecraft/server';

const before = world.beforeEvents.playerBreakBlock;
const after = world.afterEvents.playerBreakBlock;
const target = { x: 0, y: 65, z: 3 };
const cases = ['pass', 'deny', 'early', 'late', 'reward', 'swap', 'defer', 'reload'];
let sample, trace, group;
const current = { before: [], after: [] };
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'dispatch', tick: system.currentTick, op, ...sample, ...data });
  console.warn(line);
  world.sendMessage(line);
}
function here({ block: b }) {
  return sample && b.x === target.x && b.y === target.y && b.z === target.z;
}
function mark(name, e) {
  trace.push([system.currentTick, name, e?.cancel ?? null]);
}
function observe(name) {
  return e => {
    if (here(e)) mark(name, e);
  };
}
function replace(stage) {
  const signal = stage === 'before' ? before : after;
  const callbacks = current[stage];
  signal.unsubscribe(callbacks[1]);
  callbacks[1] = signal.subscribe(observe(stage + '-new'));
  mark(stage + '-replaced');
}
// Throw on purpose once per group, only for the stone in the test world.
function fail() {
  throw new Error('AW dispatch ' + sample.mode + ' ' + sample.run);
}
function guard(e) {
  if (!here(e)) return;
  mark('guard', e);
  if (sample.step !== 1) return;
  if (sample.mode === 'early') fail();
  if (sample.mode === 'deny' || sample.mode === 'late') {
    e.cancel = true;
    mark('cancel', e);
    if (sample.mode === 'late') fail();
  }
  if (sample.mode === 'reload') system.run(() => replace('before'));
}
function reward(e) {
  if (!here(e)) return;
  mark('reward', e);
  if (sample.step !== 1) return;
  if (sample.mode === 'reward') fail();
  if (sample.mode === 'swap') replace('after');
  if (sample.mode === 'defer') system.run(() => replace('after'));
}
function reset() {
  for (const callback of current.before) before.unsubscribe(callback);
  for (const callback of current.after) after.unsubscribe(callback);
  current.before = [guard, observe('before-old'), observe('before-tail')].map(cb => before.subscribe(cb));
  current.after = [reward, observe('after-old'), observe('after-tail')].map(cb => after.subscribe(cb));
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:dispatch' || !(player instanceof Player)) return;
  const [mode, run, n] = message.split(' ');
  const block = player.dimension.getBlock(target);
  if (!block) return;
  if (mode === 'read') {
    if (sample) log('result', { trace, end: block.typeId });
    sample = undefined;
    return;
  }
  const step = Number(n);
  if (sample || !cases.includes(mode) || ![1, 2, 3].includes(step)) return;
  if (step === 1) {
    reset();
    group = { mode, run, step: 0 };
  }
  if (!group || mode !== group.mode || run !== group.run || step !== group.step + 1) return;
  group.step = step;
  sample = { mode, run, step };
  trace = [];
  player.dimension.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
  player.getComponent('minecraft:inventory').container.setItem(player.selectedSlotIndex);
  player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
  block.setType('minecraft:stone');
  log('armed', { initial: block.typeId });
});
