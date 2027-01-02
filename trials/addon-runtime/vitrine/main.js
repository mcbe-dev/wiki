import { GameMode, ItemStack, system, world } from '@minecraft/server';

const glass = 'vitrine:case';
const owner = 'vitrine:placed_by';
const gallery = 'vitrine:gallery';
const armed = 'vitrine:armed';
const inGallery = (b, c) => Math.abs(b.x - c.x) <= 4 && Math.abs(b.y - c.y) <= 4 && Math.abs(b.z - c.z) <= 4;
const marker = () => {
  const value = world.getDynamicProperty(gallery);
  return value && typeof value === 'object' ? value : undefined;
};
const marked = block => {
  const c = marker();
  return c && block.dimension.id === 'minecraft:overworld' && block.x === c.x && block.y === c.y && block.z === c.z;
};

world.afterEvents.playerPlaceBlock.subscribe(({ block, player }) => {
  if (block.typeId === glass) block.getComponent('minecraft:dynamic_properties')?.set(owner, player.id);
});
world.afterEvents.playerBreakBlock.subscribe(({ block }) => {
  if (marked(block)) world.setDynamicProperty(gallery, undefined);
});

world.beforeEvents.explosion.subscribe(e => {
  if (e.dimension.id !== 'minecraft:overworld') return;
  const c = marker();
  if (!c || !e.dimension.isChunkLoaded(c) || !e.getImpactedBlocks().some(b => inGallery(b, c))) return;
  const anchor = e.dimension.getBlock(c);
  if (anchor?.typeId === glass && anchor.getComponent('minecraft:dynamic_properties')?.get(armed) === true) {
    e.cancel = true;
  }
});

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('vitrine:unlock', {
    onPlayerInteract({ block, player }) {
      if (!player || block.typeId !== glass || player.getGameMode() !== GameMode.Survival) return;
      const state = block.getComponent('minecraft:dynamic_properties');
      if (!state || state.get(owner) !== player.id) return;
      const bag = player.getComponent('minecraft:inventory')?.container;
      const tool = bag?.getItem(player.selectedSlotIndex)?.typeId;
      if (tool === 'minecraft:amethyst_shard' && block.dimension.id === 'minecraft:overworld') {
        if (marker() && !marked(block)) {
          player.sendMessage('Unmark the other display first.');
          return;
        }
        const enable = !marked(block);
        state.set(armed, enable);
        world.setDynamicProperty(gallery, enable ? block.location : undefined);
        player.sendMessage(enable ? 'Display marked. Blasts touching the 9 x 9 x 9 area will be cancelled.' : 'Display unmarked.');
        return;
      }
      if (tool !== 'minecraft:iron_nugget') return;
      if (marked(block)) world.setDynamicProperty(gallery, undefined);
      const location = block.center();
      const dimension = block.dimension;
      block.setType('minecraft:air');
      if (world.gameRules.doTileDrops) dimension.spawnItem(new ItemStack(glass), location);
    },
  });
});
