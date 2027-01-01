import { EntityInitializationCause, world } from '@minecraft/server';

export function spendArrow(box) {
  if (!box?.isValid) return false;
  for (let i = 0; i < box.size; i++) {
    const slot = box.getSlot(i);
    if (!slot.hasItem() || slot.typeId !== 'minecraft:arrow') continue;
    if (slot.amount === 1) slot.setItem();
    else slot.amount -= 1;
    return true;
  }
  return false;
}

world.afterEvents.entitySpawn.subscribe(({ entity, cause }) => {
  if (cause === EntityInitializationCause.Loaded || !entity.isValid) return;
  if (entity.typeId !== 'minecraft:arrow') return;
  const turret = entity.getComponent('minecraft:projectile')?.owner;
  if (turret?.typeId !== 'aw:q_meter') return;
  try {
    if (spendArrow(turret.getComponent('minecraft:inventory')?.container)) return;
  } catch (error) {
    console.warn('[quiver] Could not debit the turret. ' + error);
  }
  if (entity.isValid) entity.remove();
});
