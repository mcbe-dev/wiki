import { ItemStack, system } from '@minecraft/server';

const pos = { x: 0, y: 65, z: 3 };
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:hover' || player?.typeId !== 'minecraft:player') return;
  const dim = player.dimension;
  const block = dim.getBlock(pos);
  if (message === 'start') {
    dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
    player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 3, y: 0 } });
    if (!block.isAir) throw Error('Use a fresh flat world');
    block.setType('minecraft:chest');
  }
  const bag = block.getComponent('minecraft:inventory').container;
  for (const [slot, name, amount] of [[0, 'TRUE', 1], [1, 'NEXT', 1], [3, 'EIGHT', 8], [8, 'FIXED', 1]]) {
    const item = new ItemStack('minecraft:paper', Number(amount));
    item.nameTag = String(name);
    bag.setItem(Number(slot), item);
  }
  bag.setItem(2);
  console.warn('AW ' + JSON.stringify({ pack: 'hover', tick: system.currentTick, message,
    slots: [0, 1, 2, 3, 8].map(i => bag.getItem(i)?.nameTag ?? null) }));
});
