import { EntityInitializationCause, system, world } from '@minecraft/server';

const lamps = {
  'aw:sc_patch': ['aw:sc_pin', 'aw:sc_cap'],
  'aw:sc_renew': ['aw:sc_pulse', 'aw:sc_flare']
};

export function restore(cart, first = false) {
  if (!cart.isValid) return;
  const types = lamps[cart.typeId];
  const seats = cart.getComponent('minecraft:rideable');
  if (!types || !seats) return;
  for (let i = 0; i < types.length; i++) {
    const key = 'aw:lamp' + i;
    const id = cart.getDynamicProperty(key);
    if (typeof id !== 'string' && !first) continue;
    const current = seats.getRiders();
    if (current.some(e => e.id === id || e.typeId === types[i]) || current.length >= 2) continue;
    const lamp = typeof id === 'string' ? world.getEntity(id) : undefined;
    if (lamp?.isValid) {
      if (lamp.typeId !== types[i] || lamp.getDynamicProperty('aw:cart') !== cart.id) continue;
      if (lamp.getComponent('minecraft:riding') || lamp.dimension.id !== cart.dimension.id) continue;
      const a = lamp.location, b = cart.location;
      if (Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z) <= 4) seats.addRider(lamp);
      continue;
    }
    if (typeof id === 'string' && cart.typeId !== 'aw:sc_renew') continue;
    const fresh = cart.dimension.spawnEntity(types[i], cart.location);
    try {
      fresh.setDynamicProperty('aw:cart',cart.id);
      if (!seats.addRider(fresh)) { fresh.remove(); continue; }
      cart.setDynamicProperty(key,fresh.id);
    } catch (error) {
      if (fresh.isValid) fresh.remove();
      throw error;
    }
  }
}

function defer(cart, first) {
  if (!cart.isValid || !lamps[cart.typeId]) return;
  system.runTimeout(() => restore(cart, first), first ? 5 : 40);
}
world.afterEvents.entitySpawn.subscribe(({entity, cause}) => {
  defer(entity, cause !== EntityInitializationCause.Loaded);
});
world.afterEvents.entityLoad.subscribe(({entity}) => defer(entity, false));
