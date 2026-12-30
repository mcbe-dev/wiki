import { system } from '@minecraft/server';

/** @typedef {import('@minecraft/server').BlockPermutation & {
 * getState(key: 'aw:phase'): number,
 * withState(key: 'aw:phase', value: number): import('@minecraft/server').BlockPermutation
 * }} Oriel */
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('aw:oriel_switch', {
    onPlayerInteract({ block }) {
      if (block.typeId !== 'aw:oriel') return;
      const before = /** @type {Oriel} */ (block.permutation);
      const phase = before.getState('aw:phase');
      if (phase === 0 || phase === 1 || phase === 2 || phase === 3) {
        block.setPermutation(before.withState('aw:phase', (phase + 1) % 4));
      }
    },
  });
});
