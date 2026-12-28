import { system, world } from '@minecraft/server';

const { name, role } = /*CONFIG*/{};
const where = { x: 0, y: 65, z: 3 };
const primary = 'aw:locker';
const alternate = 'aw:other_locker';
const component = b => b.getComponent('minecraft:dynamic_properties');
const atTarget = b => b.x === where.x && b.y === where.y && b.z === where.z;
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: name, role, tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}

function status(b) {
  const c = component(b);
  return { type: b.typeId, on: b.permutation.getState('aw:on'), bytes: c?.totalByteCount(),
    value: c?.get('a') ?? null, serial: c?.get('serial') ?? null };
}

function bounds(c) {
  if (c.totalByteCount() !== 0) throw Error('Use a fresh block for bounds');
  function write(label, key, value) {
    let error = null;
    const before = c.totalByteCount();
    try { c.set(key, value); } catch (e) { error = String(e); }
    const got = c.get(key);
    const summarize = x => typeof x === 'string' ? x.length : x ?? null;
    log('set', { label, keyLength: key.length, requested: summarize(value), read: summarize(got),
      match: JSON.stringify(got) === JSON.stringify(value), before, bytes: c.totalByteCount(), error });
  }
  for (const [label, value] of [
    ['bool', true], ['integer', 16777217], ['fraction', 0.1], ['vector', { x: 16777217, y: -3, z: 0.1 }],
    ['empty', ''], ['one', 'x'], ['max', 'X'.repeat(987)], ['over', 'Y'.repeat(988)],
    ['ko', '가'.repeat(329)], ['ko-plus', '가'.repeat(329) + 'A'], ['remove', undefined]
  ]) write(label, 'a', value);
  const long = 'aw:' + 'x'.repeat(93);
  write('long', long, 'L'.repeat(987));
  write('long-remove', long, undefined);
  write('left', 'a', 'L'.repeat(475));
  write('right', 'b', 'R'.repeat(475));
  write('one-over', 'b', 'S'.repeat(476));
  write('release', 'a', undefined);
  write('grow', 'b', 'T'.repeat(987));
  write('release-all', 'b', undefined);
  let saved = 0;
  let error = null;
  try {
    for (; saved < 37; saved++) c.set('n' + saved, saved);
  } catch (e) { error = String(e); }
  log('numbers', { saved, bytes: c.totalByteCount(), last: c.get('n35'), extra: c.get('n36') ?? null, error });
  for (let i = 0; i < saved; i++) c.set('n' + i, undefined);
  log('clean', { bytes: c.totalByteCount() });
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
world.beforeEvents.playerBreakBlock.subscribe(({ block }) => {
  if (atTarget(block) && block.typeId === primary) log('breaking', status(block));
});
world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation }) => {
  if (atTarget(block) && brokenBlockPermutation.type.id === primary) log('broken', status(block));
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:locker' || player?.typeId !== 'minecraft:player') return;
  const [op, who, run] = message.split(' ');
  if (who !== role && who !== 'both') return;
  try {
    const dim = player.dimension;
    const b = dim.getBlock(where);
    if (op === 'reset') {
      dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
      player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
      b.setType('minecraft:air');
      b.setType(primary);
    } else if (op === 'bounds') {
      bounds(component(b));
    } else if (op === 'fill') {
      component(b).set('a', role.repeat(987));
    } else if (op === 'drop') {
      component(b).set('a', undefined);
    } else if (op === 'store') {
      const c = component(b);
      c.set('a', role + '-' + run);
      c.set('serial', 16777217);
    } else if (op === 'switch') {
      b.setPermutation(b.permutation.withState('aw:on', !b.permutation.getState('aw:on')));
    } else if (op === 'replace') {
      b.setType(alternate);
    } else if (op === 'restore') {
      b.setType(primary);
    } else if (op !== 'read') return;
    const snapshot = status(b);
    if (snapshot.value?.length > 24) {
      snapshot.full = snapshot.value === role.repeat(987);
      snapshot.value = snapshot.value.length;
    }
    log(op, { run, ...snapshot });
  } catch (e) { log('error', { command: message, error: String(e) }); }
});
