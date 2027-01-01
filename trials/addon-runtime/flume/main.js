import { system } from '@minecraft/server';
import { route } from './route.js';

const inventory = block => block.getComponent('minecraft:inventory')?.container;

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('flume:route', {
    onTick({ block }) {
      const box = inventory(block);
      if (!box?.isValid) return;
      route(box, (x, y, z, facing) => {
        // A neighboring chunk can be absent at a world or simulation boundary.
        let hopper;
        try { hopper = block.offset({ x, y, z }); } catch { return; }
        if (hopper?.typeId !== 'minecraft:hopper') return;
        const state = hopper.permutation;
        if (state.getState('toggle_bit') !== false) return;
        if (facing !== undefined && state.getState('facing_direction') !== facing) return;
        const target = inventory(hopper);
        return target?.isValid ? target : undefined;
      });
    },
  });
});
