import { system } from '@minecraft/server';

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('signalbox:route', {
    onRedstoneUpdate({ block, powerLevel }) {
      const state = block.getComponent('minecraft:dynamic_properties');
      if (!state) return;
      const high = powerLevel > 0;
      const previous = state.get('signalbox:powered');
      if (previous === high) return;
      state.set('signalbox:powered', high);
      if (!high || previous !== false) return;
      const box = block.getComponent('minecraft:inventory')?.container;
      if (box?.isValid && box.size === 9) box.swapItems(0, 8, box);
    },
  });
});
