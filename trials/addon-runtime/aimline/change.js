import { world } from '@minecraft/server';

export function listen(report) {
  world.afterEvents.entitySpawn.subscribe(({ entity }) => {
    if (!entity.isValid) return;
    const id = entity.typeId;
    if (id !== 'aw:aimline_red' && id !== 'aw:aimline_blue') return;
    const source = entity.getComponent('minecraft:projectile')?.owner;
    if (!source?.isValid) return;
    if (source.typeId === 'aw:aimline_relay') {
      source.triggerEvent(id === 'aw:aimline_red' ? 'aw:blue' : 'aw:red');
    }
    report(source, id === 'aw:aimline_red' ? 'A' : 'B');
  });
}
