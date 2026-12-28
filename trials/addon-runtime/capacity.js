import { ItemStack, system, world } from '@minecraft/server';

const width = 32000;
const key = i => 'aw:p' + String(i).padStart(2, '0');
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'capacity', tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}
function inspect(owner, count) {
  let good = 0;
  for (let i = 0; i < count; i++) {
    if (owner.getDynamicProperty(key(i)) === String(i % 10).repeat(width)) good++;
  }
  return { good, ids: owner.getDynamicPropertyIds().length, bytes: owner.getDynamicPropertyTotalByteCount() };
}
function check(target, owner, count, write) {
  const begin = owner.getDynamicPropertyTotalByteCount();
  let failure = null;
  if (write) {
    if (owner.getDynamicPropertyIds().length) return log('occupied', { target });
    try {
      for (let i = 0; i < count; i++) owner.setDynamicProperty(key(i), String(i % 10).repeat(width));
    } catch (e) {
      failure = String(e);
    }
  }
  log(write ? 'write' : 'read', { target, count, width, begin, failure, ...inspect(owner, count) });
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:capacity' || p?.typeId !== 'minecraft:player' || !['write', 'read'].includes(message)) return;
  const write = message === 'write';
  const dim = p.dimension;
  let stand = dim.getEntities({ type: 'minecraft:armor_stand', tags: ['aw_probe'] })[0];
  if (write && !stand) {
    stand = dim.spawnEntity('minecraft:armor_stand', p.location);
    stand.addTag('aw_probe');
  }
  for (const [target, owner, count] of [
    ['world', world, 33], ['player', p, 5], ['stand', stand, 5]
  ]) {
    try { check(target, owner, count, write); } catch (e) { log('error', { target, error: String(e) }); }
  }
  if (!write) return;
  // Keep the large stack off the network and out of player inventories.
  check('detached', new ItemStack('minecraft:iron_pickaxe', 1), 5, true);
  const probe = new ItemStack('minecraft:iron_pickaxe', 1);
  for (const size of [32767, 32768]) {
    let error = null;
    try { probe.setDynamicProperty('aw:test', 'Q'.repeat(size)); } catch (e) { error = String(e); }
    log('single', { size, error, read: probe.getDynamicProperty('aw:test')?.length });
  }
});
