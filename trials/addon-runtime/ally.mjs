export function friendlyHit(victim, source) {
  const attacker = source.damagingEntity;
  if (victim.typeId !== 'minecraft:player' || attacker?.typeId !== 'minecraft:player') return false;
  if (victim.id === attacker.id) return false;
  if (source.cause !== 'entityAttack' && source.cause !== 'projectile') return false;
  return ['team.red', 'team.blue'].some(t => victim.hasTag(t) && attacker.hasTag(t));
}
