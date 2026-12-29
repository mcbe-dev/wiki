import { system } from '@minecraft/server';

const log = row => console.warn('[arcgate] ' + JSON.stringify(row));
system.afterEvents.scriptEventReceive.subscribe(e => {
  const player = e.sourceEntity;
  if (e.id !== 'aw:gate' || player?.typeId !== 'minecraft:player') return;
  const mode = e.message;
  if (!['flat', 'deep', 'motion', 'local', 'ornament', 'halo'].includes(mode)) return;
  const loc = player.location;
  const origin = { x: loc.x, y: loc.y + 1.5, z: loc.z + 7 };
  try {
    player.dimension.spawnParticle('aw:gate_' + mode, origin);
    log({ mode, origin, tick: system.currentTick, done: true });
  } catch (error) { log({ failure: String(error) }); }
});
