import { system, world } from '@minecraft/server';

const dp = block => block.getComponent('minecraft:dynamic_properties');
const key = (block, player) => [player.id, block.dimension.id, block.x, block.y, block.z].join('|');
const pending = new Map();
world.beforeEvents.playerBreakBlock.subscribe(({ block, player }) => {
  if (block.typeId !== 'parcel:seal') return;
  const id = key(block, player);
  const record = { tick: system.currentTick, value: dp(block)?.get('code') };
  pending.set(id, record);
  system.runTimeout(() => { if (pending.get(id) === record) pending.delete(id); }, 2);
});
world.afterEvents.playerBreakBlock.subscribe(({ block, player, brokenBlockPermutation }) => {
  if (brokenBlockPermutation.type.id !== 'parcel:seal') return;
  const id = key(block, player);
  const record = pending.get(id);
  pending.delete(id);
  if (record?.tick === system.currentTick) player.sendMessage('Seal broken | captured code ' + (record.value ?? 0));
});
system.beforeEvents.startup.subscribe(({ blockComponentRegistry:r }) => {
  r.registerCustomComponent('parcel:watch', {
    onPlayerInteract({ block, player }) {
      if (!player || block.typeId === 'parcel:depot') return;
      if (block.typeId === 'parcel:seal') {
        const data = dp(block);
        if (!data) return;
        data.set('code', Number(data.get('code') ?? 0) + 1);
        player.onScreenDisplay.setActionBar('Seal | code ' + data.get('code'));
        return;
      }
      const parts = block.getParts();
      if (parts?.length !== 2) return;
      const next = !block.permutation.getAllStates()['parcel:on'];
      const plans = parts.map(p => p.permutation.withState('parcel:on', next));
      for (const [i,p] of parts.entries()) {
        const data = dp(p);
        if (data && data.get('code') === undefined) data.set('code', 100+i);
      }
      parts.forEach((p,i) => p.setPermutation(plans[i]));
      player.onScreenDisplay.setActionBar('Mast | ' + next + ' | ' + parts.map(p => dp(p)?.get('code')).join(' / '));
    },
  });
});
