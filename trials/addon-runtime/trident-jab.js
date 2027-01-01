import { EntitySwingSource } from '@minecraft/server';

export function jab(e) {
  if (e.heldItemStack?.typeId !== 'minecraft:trident' || e.swingSource !== EntitySwingSource.Attack) return false;
  e.player.playAnimation('animation.aw_jab.thrust', {
    controller: 'aw_jab', blendOutTime: 0.08,
    stopExpression: "!q.is_item_name_any('slot.weapon.mainhand','minecraft:trident') || q.main_hand_item_use_duration > 0 || q.any_animation_finished"
  });
  return true;
}
