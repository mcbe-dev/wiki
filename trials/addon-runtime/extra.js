import { ItemStack, system } from '@minecraft/server';

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:extra' || player?.typeId !== 'minecraft:player') return;
  const dim = player.dimension;
  const chest = x => dim.getBlock({ x, y: 65, z: 3 });
  if (message === 'start') {
    if (![0, 1].every(x => chest(x).isAir)) throw Error('Use a fresh flat world');
    dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
    player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 3, y: 0 } });
    for (const x of [0, 1]) chest(x).setType('minecraft:chest');
  }
  system.runTimeout(() => {
    const bag = chest(0).getComponent('minecraft:inventory').container;
    if (message === 'start' && bag.size === 54) {
      bag.setItem(52, new ItemStack('minecraft:emerald', 4));
      bag.setItem(53, new ItemStack('minecraft:diamond', 7));
    }
    const slots = [52, 53, 54, 55].map(i => {
      try {
        const item = bag.getItem(i);
        return item ? [item.typeId, item.amount] : null;
      } catch (e) { return e.name; }
    });
    console.warn('[extra] ' + JSON.stringify({ message, size: bag.size, slots }));
  }, 12);
});
