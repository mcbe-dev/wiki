// Both the lab and the sample check the victim's tag at the moment of damage.
export function protects(event, type = 'aw:passlight_bolt') {
  const { hurtEntity, damageSource } = event;
  return damageSource.cause === 'projectile'
    && damageSource.damagingProjectile?.typeId === type
    && hurtEntity.typeId === 'minecraft:player'
    && hurtEntity.hasTag('aw_passlight');
}
