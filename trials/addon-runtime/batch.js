import { ItemStack, system, world } from '@minecraft/server';

function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'batch', tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}

const keys = ['left', 'mid', 'right'];
function snap(target) {
  return keys.map(k => {
    const value = target.getDynamicProperty('aw:' + k);
    return typeof value === 'string' ? [value.length, value === 'x'.repeat(value.length)] : value ?? null;
  });
}
function targets(p) {
  const bag = p.getComponent('minecraft:inventory').container;
  return { world, player: p, item: bag.getItem(0), slot: bag.getSlot(1) };
}
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) log('ready');
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:batch' || p?.typeId !== 'minecraft:player') return;
  const bag = p.getComponent('minecraft:inventory').container;
  if (message === 'read') {
    for (const [name, target] of Object.entries(targets(p))) log('saved', { name, values: snap(target) });
    return;
  }
  if (!['1', '2'].includes(message)) return;
  bag.setItem(0, new ItemStack('minecraft:iron_pickaxe'));
  bag.setItem(1, new ItemStack('minecraft:iron_pickaxe'));
  const order = message === '1' ? keys : [...keys].reverse();
  for (const [name, target] of Object.entries(targets(p))) {
    for (const mode of ['ok', 'first', 'middle', 'last', 'split', 'limit', 'delete', 'mixed']) {
      for (const k of keys) target.setDynamicProperty('aw:' + k, 1);
      const before = snap(target);
      const changes = {};
      order.forEach((k, i) => {
        /** @type {number | string | undefined} */
        let value = i + 2;
        if (i === ['first', 'middle', 'last'].indexOf(mode) || (mode === 'mixed' && i === 1)) value = 'x'.repeat(32768);
        if (mode === 'limit' && i === 1) value = 'x'.repeat(32767);
        if (mode === 'split') value = 'x'.repeat(12000);
        if ((mode === 'delete' || mode === 'mixed') && i === 0) value = undefined;
        changes['aw:' + k] = value;
      });
      let error = null;
      try { target.setDynamicProperties(changes); }
      catch (e) { error = String(e).slice(0, 110); }
      log('result', { run: message, name, mode, before, error, values: snap(target) });
    }
    if (name === 'item') bag.setItem(0, target);
  }
});
