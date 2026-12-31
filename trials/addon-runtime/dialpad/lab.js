import { system, world } from '@minecraft/server';
export function trace(p,...data) {
  p.sendMessage('Dial ' + JSON.stringify([system.currentTick,...data]));
}
world.afterEvents.playerHotbarSelectedSlotChange.subscribe(e => trace(e.player,'slot',e.player.selectedSlotIndex));
world.afterEvents.playerButtonInput.subscribe(e => trace(e.player,'input',e.button,e.newButtonState));
