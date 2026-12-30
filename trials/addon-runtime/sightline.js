import { system, world } from '@minecraft/server';

function setIfChanged(entity, name, value) {
  if (entity.getProperty(name) !== value) entity.setProperty(name, value);
}

// This example handles loaded Overworld posts. Never change the player's camera or rotation.
system.runInterval(() => {
  const d = world.getDimension('overworld');
  for (const base of d.getEntities({ families: ['aw_post'] })) {
    if (!['aw:sight_cart', 'aw:sight_single', 'aw:sight_open', 'aw:sight_raw'].includes(base.typeId)) continue;
    const { x, z } = base.getVelocity();
    const moving = x * x + z * z > 0.0001;
    setIfChanged(base, 'aw:moving', moving);
    const riders = base.getComponent('minecraft:rideable')?.getRiders() ?? [];
    for (const rider of riders) {
      if (!['aw:sight_pilot', 'aw:sight_loose', 'aw:sight_reader'].includes(rider.typeId)) continue;
      setIfChanged(rider, 'aw:moving', moving);
      for (const name of ['aw:tracking', 'aw:scan']) setIfChanged(rider, name, base.getProperty(name));
    }
  }
}, 1);
