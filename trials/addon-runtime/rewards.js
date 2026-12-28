import { system, world } from '@minecraft/server';

const { pack, names } = /*CONFIG*/{};
function log(data) {
  console.warn('AW ' + JSON.stringify({ pack, tick: system.currentTick, ...data }));
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message: run }) => {
  if (id !== 'aw:' + pack || !['1', '2'].includes(run)) return;
  const manager = world.getLootTableManager();
  for (const name of run === '1' ? names : [...names].reverse()) {
    const table = manager.getLootTable('aw/' + name);
    if (!table) throw Error('Missing table ' + name);
    const draws = [];
    for (let i = 0; i < 4; i++) {
      const items = manager.generateLootFromTable(table);
      if (!items) throw Error('Missing result ' + name);
      draws.push(items.map(item => {
        if (pack === 'labels') return [item.typeId, item.amount, item.nameTag, item.getLore()];
        const d = item.getComponent('minecraft:durability');
        return [item.typeId, item.amount, item.maxAmount, d?.damage, d?.maxDurability];
      }));
    }
    log({ run, name, draws });
  }
  log({ run, done: true });
  world.sendMessage('AW ' + pack + ' done ' + run);
});
