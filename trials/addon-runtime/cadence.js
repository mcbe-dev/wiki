import { Player, system, world } from '@minecraft/server';
import { nextTickBatch } from './cadence-queue.js';

const watching = new Map();
const add = nextTickBatch(system, (_, row, count, tick) => {
  const { player, dimension, at, token } = row;
  if (!player.isValid || player.dimension.id !== dimension || watching.get(player.id) !== token) return;
  let b;
  try { b = player.dimension.getBlock(at); } catch { return; }
  if (b?.typeId !== 'minecraft:lever') return;
  const status = b.permutation.getState('open_bit') ? 'on' : 'off';
  const elapsed = system.currentTick - tick;
  player.onScreenDisplay.setActionBar('§fCadence   §b' + count + ' signals   §61 pulse   §f+' + elapsed + 't');
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    player.spawnParticle('aw:cadence_' + status,
      { x: at.x + 0.5 + 0.5 * Math.cos(a), y: at.y + 0.56, z: at.z + 0.5 + 0.5 * Math.sin(a) });
  }
});
function record({ player, block }) {
  if (!player?.isValid || !watching.has(player.id) || block.typeId !== 'minecraft:lever') return;
  const at = block.location, dimension = block.dimension.id;
  const key = JSON.stringify([player.id, dimension, at.x, at.y, at.z]);
  add(key, { player, dimension, at, token: watching.get(player.id) });
}
world.afterEvents.playerInteractWithBlock.subscribe(record);
world.afterEvents.leverAction.subscribe(record);
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:cadence' || !(e.sourceEntity instanceof Player)) return;
  const player = e.sourceEntity, id = player.id;
  if (e.message === 'clear') { watching.delete(id); return; }
  if (e.message !== 'start') return;
  const token = {};
  watching.set(id, token);
  system.runTimeout(() => { if (watching.get(id) === token) watching.delete(id); }, 1200);
  player.onScreenDisplay.setActionBar('§bCadence   §fUse a lever   60 s');
});
