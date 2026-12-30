import { Player, system, world } from '@minecraft/server';

const pending = new Map(), cooling = new Set();
const point = (x, y, z) => ({ x, y, z });

function finish(e, block) {
  const key = e.projectile.id;
  const record = pending.get(key);
  if (!record) return;
  const { player, right, across } = record;
  if (!player.isValid || player.dimension.id !== e.dimension.id) return;
  const target = block ? undefined : e.getEntityHit().entity;
  if (!block && (!(target instanceof Player) || target.id !== player.id)) return;
  const pulse = block || !target.hasTag('aw_quietmark');
  if (pulse || !across) {
    pending.delete(key);
    if (e.projectile.isValid) e.projectile.remove();
  } else if (record.skipped) return;
  else record.skipped = true;
  const kind = pulse ? 'pulse' : 'skip';
  const caption = block ? '§6Block   /   Pulse' : pulse ? '§6Player   /   Pulse' : '§bTagged   /   Skip';
  player.onScreenDisplay.setActionBar('§fQuietmark   ' + caption);
  const pos = e.location;
  for (let i = 0; i < 32; i++) {
    const a = Math.PI * i / 16;
    const r = pulse ? (i % 4 ? 0.56 : 0.8) : 0.67;
    const u = r * Math.cos(a), v = r * Math.sin(a);
    const at = block ? point(pos.x + u, pos.y + 0.08, pos.z + v)
      : point(pos.x + right.x * u, pos.y + v, pos.z + right.z * u);
    player.spawnParticle('aw:quietmark_' + kind, at);
  }
}

world.afterEvents.projectileHitEntity.subscribe(e => finish(e, false));
world.afterEvents.projectileHitBlock.subscribe(e => finish(e, true));
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:quietmark' || !(e.sourceEntity instanceof Player) || !['test', 'ground', 'line'].includes(e.message)) return;
  const player = e.sourceEntity, owner = player.id;
  if (cooling.has(owner)) return;
  cooling.add(owner);
  system.runTimeout(() => cooling.delete(owner), 20);
  const yaw = player.getRotation().y * Math.PI / 180;
  const right = point(Math.cos(yaw), 0, Math.sin(yaw));
  const f = point(-right.z, 0, right.x);
  const loc = player.location;
  const across = e.message === 'line';
  const at = point(loc.x + f.x * 2.4, loc.y + (across ? 1.25 : 1), loc.z + f.z * 2.4);
  const shot = player.dimension.spawnEntity(across ? 'aw:quietmark_pass' : 'aw:quietmark_ping', at);
  const key = shot.id;
  pending.set(key, { player, right, across, skipped: false });
  system.runTimeout(() => pending.delete(key), 62);
  const velocity = e.message === 'ground' ? point(0, -0.36, 0) : point(-f.x * 0.36, across ? -0.13 : 0, -f.z * 0.36);
  shot.getComponent('minecraft:projectile').shoot(velocity);
});
