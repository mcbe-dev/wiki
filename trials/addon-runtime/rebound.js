import { Direction, system, world } from '@minecraft/server';

const flights = new Map();
const normals = {
  [Direction.East]: [1, 0, 0], [Direction.West]: [-1, 0, 0],
  [Direction.Up]: [0, 1, 0], [Direction.Down]: [0, -1, 0],
  [Direction.South]: [0, 0, 1], [Direction.North]: [0, 0, -1]
};

/**
 * @param {import('@minecraft/server').Entity} shooter
 * @param {import('@minecraft/server').Vector3} origin
 * @param {import('@minecraft/server').Vector3} v
 */
export function fireDart(shooter, origin, v) {
  const speed = Math.hypot(v.x, v.y, v.z);
  if (!Number.isFinite(speed) || speed <= 0) return;
  const shot = shooter.dimension.spawnEntity('aw:ric_dart', origin);
  const id = shot.id;
  const c = shot.getComponent('minecraft:projectile');
  if (!c) { shot.remove(); return; }
  c.owner = shooter;
  c.shoot(v, { uncertainty: 0 });
  flights.set(id, { speed, turns: 0 });
  system.runTimeout(() => {
    if (flights.delete(id) && shot.isValid) shot.remove();
  }, 100);
  return shot;
}

world.afterEvents.entityRemove.subscribe(e => flights.delete(e.removedEntityId));

world.afterEvents.projectileHitBlock.subscribe(e => {
  const shot = e.projectile;
  const flight = flights.get(shot.id);
  if (!flight || !shot.isValid) return;
  const c = shot.getComponent('minecraft:projectile');
  if (!c || flight.turns >= 3) {
    flights.delete(shot.id);
    shot.remove();
    return;
  }
  const [x, y, z] = normals[e.getBlockHit().face];
  const p = e.location, u = e.hitVector;
  const dot = x * u.x + y * u.y + z * u.z;
  flight.turns++;
  flight.speed *= 0.8;
  const speed = flight.speed;
  shot.teleport({ x: p.x + 0.16 * x, y: p.y + 0.16 * y, z: p.z + 0.16 * z });
  c.shoot({
    x: (u.x - 2 * dot * x) * speed,
    y: (u.y - 2 * dot * y) * speed,
    z: (u.z - 2 * dot * z) * speed
  }, { uncertainty: 0 });
});
