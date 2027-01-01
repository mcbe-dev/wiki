import { Direction, system, world } from '@minecraft/server';
import { guides, colors } from './guide.js';

const announce = (player, status) => {
  if (player.isValid) player.onScreenDisplay.setActionBar({ translate: 'trailbell.' + status });
};

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  const color = colors.find(c => e.itemStack?.typeId === 'trailbell:' + c);
  if (!color) return;
  e.cancel = true;
  if (!e.isFirstEvent) return;
  const { player, block, blockFace } = e;
  const cancel = player.isSneaking;
  const dimension = block.dimension.id;
  const point = { x: block.x + 0.5, y: block.y + 1, z: block.z + 0.5 };
  system.run(() => {
    if (!player.isValid || player.dimension.id !== dimension) return;
    const now = system.currentTick;
    if (cancel) announce(player, guides.cancel(player, color, now));
    else if (blockFace === Direction.Up) announce(player, guides.point(player, color, point, now));
    else announce(player, 'top');
  });
});
world.afterEvents.playerLeave.subscribe(e => guides.leave(e.playerId));
system.runInterval(() => guides.update(system.currentTick, announce), 2);
