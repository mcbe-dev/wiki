import { EntityInitializationCause, system, world } from '@minecraft/server';

world.afterEvents.entitySpawn.subscribe(({ entity: tower, cause }) => {
  if (cause === EntityInitializationCause.Loaded) return;
  if (['aw:loft_fixed', 'aw:loft_raised', 'aw:loft_pod'].includes(tower.typeId)) {
    if (!tower.nameTag) tower.nameTag = 'Loft';
    return;
  }
  if (tower.typeId !== 'aw:loft_lift') return;
  system.run(() => {
    if (!tower.isValid) return;
    const rail = tower.getComponent('minecraft:rideable');
    if (rail.getRiders().length) return;
    const locker = tower.dimension.spawnEntity('aw:loft_pod', tower.location);
    if (!rail.addRider(locker)) locker.remove();
  });
});
