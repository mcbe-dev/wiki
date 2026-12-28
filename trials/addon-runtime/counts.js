import { system, world } from '@minecraft/server';

const { cases } = /*CONFIG*/{};
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'counts', tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => { if (initialSpawn) log('ready'); });
function* measure(run) {
  const manager = world.getLootTableManager();
  const names = Object.keys(cases);
  if (run === '2') names.reverse();
  for (const name of names) {
    const table = manager.getLootTable('aw/' + name);
    if (!table) throw Error('Missing table ' + name);
    let draws = '';
    for (let i = 0; i < 512; i++) {
      const items = manager.generateLootFromTable(table);
      if (!items || items.length > 1 || items.some(s => s.typeId !== 'minecraft:stone' || s.amount > 9)) {
        throw Error('Unexpected loot ' + name);
      }
      draws += items.length ? String(items[0].amount) : '-';
      if (i % 32 === 31) yield;
    }
    log('draws', { run, name, draws });
  }
  log('done', { run });
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  if (id === 'aw:counts' && ['1', '2'].includes(message)) system.runJob(measure(message));
});
