import { EntityComponentTypes, PlayerPermissionLevel, system } from '@minecraft/server';

const kind = 'aw:lamp_buoy';

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== 'aw:buoy' || sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
  if (player.playerPermissionLevel !== PlayerPermissionLevel.Operator) return;
  const { x, y, z } = player.location;
  const nearby = player.dimension.getEntities({ type: kind, location: { x, y, z }, maxDistance: 12 });
  if (message === 'clear') {
    for (const buoy of nearby) buoy.remove();
    console.warn('AW-BUOY ' + JSON.stringify({ tick: system.currentTick, phase: 'clear', count: nearby.length }));
    return;
  }
  if (!/^(100|[1-9][0-9]?)$/.test(message)) return;
  const buoy = nearby[0] ?? player.dimension.spawnEntity(kind, { x, y, z: z + 4 });
  const hp = buoy.getComponent(EntityComponentTypes.Health);
  if (!hp) return;
  hp.setCurrentValue(Number(message));
  console.warn('AW-BUOY ' + JSON.stringify({
    tick: system.currentTick, phase: message, hp: hp.currentValue, max: hp.effectiveMax,
  }));
});
