import { EquipmentSlot, system, world } from '@minecraft/server';
import { scan } from './ohmprint-probe.js';

export function aimed(player) {
  const gear = player.getComponent('minecraft:equippable');
  if (gear?.getEquipment(EquipmentSlot.Mainhand)?.typeId !== 'aw:ohmprint') return [];
  const hit = player.getBlockFromViewDirection({ includePassableBlocks: true, maxDistance: 8 });
  if (!hit) return [];
  const { x, z } = player.getViewDirection();
  return scan(hit.block, Math.abs(x) > Math.abs(z) ? 'z' : 'x');
}

export function draw(player, cells) {
  for (const { block, n } of cells) {
    const { x, y, z } = block.location;
    player.spawnParticle('aw:ohmprint_' + n, { x: x + 0.5, y: y + 0.44, z: z + 0.5 });
  }
}

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    try { draw(player, aimed(player)); }
    catch { /* Retry next sample if the player or a chunk unloaded. */ }
  }
}, 5);
