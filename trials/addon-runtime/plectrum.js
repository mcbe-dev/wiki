/** @param {import('@minecraft/server').PlayerHotbarSelectedSlotChangeAfterEvent} event */
export function playMaceCue({ player, itemStack }) {
  if (itemStack?.typeId !== 'minecraft:mace') return;
  return player.playSound('note.pling', { volume: 0.25, pitch: 1.3 });
}
