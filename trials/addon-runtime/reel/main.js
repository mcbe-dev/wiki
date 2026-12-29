import { system } from '@minecraft/server';

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('reel:choose', {
    beforeOnPlayerPlace(event) {
      const color = Math.floor(Math.random() * 3);
      event.permutationToPlace = event.permutationToPlace.withState('reel:color', color);
    },
  });
});

// Optional readout. Look at a placed signal and ask for its stored color.
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: player }) => {
  if (id !== 'reel:inspect' || player?.typeId !== 'minecraft:player') return;
  const block = player.getBlockFromViewDirection({ maxDistance: 6 })?.block;
  if (block?.typeId !== 'reel:signal') return;
  const color = block.permutation.getState('reel:color');
  player.sendMessage('reel:color = ' + color);
  console.warn('AW reel ' + JSON.stringify({ x: block.x, y: block.y, z: block.z, color }));
});
