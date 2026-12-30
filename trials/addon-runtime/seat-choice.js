import { EntityInitializationCause, system, world } from '@minecraft/server';

const chairs = ['aw:seat_aqua', 'aw:seat_gold', 'aw:seat_rose'];

function assemble(car) {
  if (!car.isValid) return;
  const deck = car.getComponent('minecraft:rideable');
  if (deck.getRiders().length) return;
  const created = [];
  try {
    for (const id of chairs) {
      const seat = car.dimension.spawnEntity(id, car.location);
      created.push(seat);
      if (!deck.addRider(seat)) throw Error('Seat did not attach');
    }
  } catch (e) {
    for (const seat of created) if (seat.isValid) seat.remove();
    console.warn('Shuttle assembly failed. ' + e.message);
  }
}
world.afterEvents.entitySpawn.subscribe(({ entity, cause }) => {
  if (entity.typeId !== 'aw:shuttle' || cause === EntityInitializationCause.Loaded) return;
  system.run(() => assemble(entity));
});
world.beforeEvents.entityRemove.subscribe(({ removedEntity: car }) => {
  if (car.typeId !== 'aw:shuttle') return;
  const seats = car.getComponent('minecraft:rideable').getRiders().filter(s => chairs.includes(s.typeId));
  system.run(() => {
    if (car.isValid) return;
    for (const seat of seats) {
      if (!seat.isValid) continue;
      seat.getComponent('minecraft:rideable').ejectRiders();
      seat.remove();
    }
  });
});
