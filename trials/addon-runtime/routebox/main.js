import { Player, system, world } from '@minecraft/server';
import { pulse } from './route.js';

const jobs = new Map();
function end(id) {
  const job = jobs.get(id);
  if (job) system.clearRun(job);
  jobs.delete(id);
}
world.afterEvents.playerLeave.subscribe(e => end(e.playerId));
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p, message }) => {
  if (id !== 'routebox:send' || !(p instanceof Player) || world.getAllPlayers().length !== 1) return;
  const owner = p.id;
  end(owner);
  if (message === 'stop') return p.sendMessage('Routebox | stopped');
  if (message !== 'run') return;
  const hit = p.getBlockFromViewDirection({ maxDistance: 6 });
  if (!hit || hit.block.typeId !== 'minecraft:chest') return p.sendMessage('Routebox | aim at input chest');
  const pos = hit.block.location, d = p.dimension;
  let last = '', count = 0;
  jobs.set(owner, system.runInterval(() => {
    try {
      if (!p.isValid || world.getAllPlayers().length !== 1 || p.dimension.id !== d.id ||
          Math.hypot(pos.x - p.location.x, pos.y - p.location.y, pos.z - p.location.z) > 8) return end(owner);
      const source = d.getBlock(pos);
      if (!source) return end(owner);
      const result = pulse(source, last);
      last = result.last;
      if (result.status === 'sent') count++;
      p.onScreenDisplay.setActionBar('Routebox | ' + result.status + ' | stacks ' + count + ' | ' + last);
      if (result.status !== 'sent' || count >= 27) end(owner);
    } catch {
      end(owner);
      if (p.isValid) p.sendMessage('Routebox | stopped on error. Check both inventories.');
    }
  }, 20));
});
