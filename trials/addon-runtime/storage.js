import { ItemStack, system, world } from '@minecraft/server';

const { name } = /*CONFIG*/{};
const key = 'aw:shared';
const tool = 'minecraft:iron_pickaxe';
function report(row) {
  const line = 'AW ' + JSON.stringify({ pack: name, tick: system.currentTick, ...row });
  console.warn(line);
  world.sendMessage(line);
}
function describe(owner) {
  const ids = owner.getDynamicPropertyIds().filter(k => k.startsWith('aw:')).sort();
  return [owner.getDynamicProperty(key) ?? null, ...ids.map(id => id + '=' + owner.getDynamicProperty(id))];
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:store' || player?.typeId !== 'minecraft:player') return;
  const [to, op] = message.split(' ');
  if (to !== name && !(to === 'all' && op === 'read')) return;
  const bag = player.getComponent('minecraft:inventory').container;
  let item = bag.getItem(0);
  if (op === 'seed' && name === 'seed' && !item) {
    item = new ItemStack(tool, 1);
    item.nameTag = 'AW probe';
  }
  if (item?.typeId !== tool || item.nameTag !== 'AW probe') {
    report({ op, error: 'missing probe or occupied slot' });
    return;
  }
  if ((op === 'seed' && name === 'seed') || (op === 'write' && name === 'b')) {
    const prefix = name === 'seed' ? 'a' : 'b';
    for (const [index, owner] of [world, player, item].entries()) {
      owner.setDynamicProperty(key, prefix + (index + 1));
      owner.setDynamicProperty('aw:' + prefix, index + 1);
    }
    bag.setItem(0, item);
  } else if (op === 'stamp') {
    for (const owner of [world, player, item]) owner.setDynamicProperty('aw:stamp', name);
    bag.setItem(0, item);
  } else if (op === 'clearWorld' && name === 'a') {
    world.clearDynamicProperties();
  } else if (op === 'clearPlayer' && name === 'a') {
    player.clearDynamicProperties();
  } else if (op === 'clearItem' && name === 'a') {
    item.clearDynamicProperties();
    bag.setItem(0, item);
  } else if (op !== 'read') return;
  report({ op, world: describe(world), player: describe(player), item: describe(bag.getItem(0)) });
});
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) report({ op: 'ready' });
});
