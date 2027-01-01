import { system } from '@minecraft/server';

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('spur:select', {
    onPlayerInteract({ block, player }) {
      if (!player) return;
      const bag = player.getComponent('minecraft:inventory')?.container;
      if (!bag || bag.getItem(player.selectedSlotIndex)) return;
      const state = block.permutation;
      const step = state.getState('spur:step');
      if (typeof step === 'number') block.setPermutation(state.withState('spur:step', (step + 1) % 5));
    },
  });
});
