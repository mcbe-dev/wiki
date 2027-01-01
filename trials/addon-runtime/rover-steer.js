import { system, world } from '@minecraft/server';

function axis(n) {
  return Math.abs(n) < 0.08 ? 0 : Math.max(-1, Math.min(1,n));
}

export function steering(yaw, input, velocity) {
  const turn = yaw - 4 * axis(input.x);
  const heading = turn > 180 ? turn - 360 : turn < -180 ? turn + 360 : turn;
  const angle = heading * Math.PI / 180;
  const speed = 0.15 * axis(input.y);
  const x = -Math.sin(angle) * speed - velocity.x;
  const z = Math.cos(angle) * speed - velocity.z;
  const limit = Math.max(1, Math.hypot(x,z) / 0.075);
  return { heading, impulse:{ x:x/limit, y:0, z:z/limit } };
}

system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    const car = p.getComponent('minecraft:riding')?.entityRidingOn;
    if (!car?.isValid || car.typeId !== 'aw:rover_manual') continue;
    const yaw = car.getRotation().y;
    const { heading, impulse } = steering(yaw, p.inputInfo.getMovementVector(), car.getVelocity());
    if (heading !== yaw) car.setRotation({ x:0, y:heading });
    if (impulse.x || impulse.z) car.applyImpulse(impulse);
  }
}, 1);
