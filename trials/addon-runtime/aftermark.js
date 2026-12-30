import { Player, system, world } from '@minecraft/server';

const pending = new Map(), cooling = new Set();
const point = (p, d, offset) => ({ x: p.x + d.x * offset, y: p.y + d.y * offset, z: p.z + d.z * offset });

function mark(event, kind) {
  const id = event.projectile.id;
  const record = pending.get(id);
  if (!record) return;
  pending.delete(id);
  const { player, direction } = record;
  if (!player.isValid || player.dimension.id !== event.dimension.id) return;
  const center = point(event.location, direction, -0.1);
  const heading = Math.atan2(direction.x, direction.z);
  const right = { x: Math.cos(heading), y: 0, z: -Math.sin(heading) };
  const up = { x: -direction.y * Math.sin(heading), y: Math.hypot(direction.x, direction.z),
    z: -direction.y * Math.cos(heading) };
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, radius = i % 4 === 0 ? 0.38 : 0.3;
    const p = point(point(center, right, radius * Math.cos(a)), up, radius * Math.sin(a));
    player.spawnParticle('aw:aftermark_' + kind, p);
  }
  player.onScreenDisplay.setActionBar(kind === 'actor' ? '§bAftermark   •   Entity' : '§6Aftermark   •   Block');
}

world.afterEvents.projectileHitEntity.subscribe(e => mark(e, 'actor'));
world.afterEvents.projectileHitBlock.subscribe(e => mark(e, 'block'));
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:aftermark' || e.message !== 'fire' || !(e.sourceEntity instanceof Player)) return;
  const player = e.sourceEntity, owner = player.id;
  if (cooling.has(owner)) return;
  cooling.add(owner);
  system.runTimeout(() => cooling.delete(owner), 20);
  const direction = player.getViewDirection();
  const projectile = player.dimension.spawnEntity('aw:aftermark_ping', point(player.getHeadLocation(), direction, 0.65));
  const component = projectile.getComponent('minecraft:projectile');
  component.owner = player;
  const id = projectile.id;
  pending.set(id, { player, direction });
  system.runTimeout(() => pending.delete(id), 22);
  component.shoot(point({ x: 0, y: 0, z: 0 }, direction, 1.2));
});
