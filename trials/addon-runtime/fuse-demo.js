import { system, world, Player } from '@minecraft/server';
import { track, watch } from './travel.js';

// The map below is only for feedback. Travel limits are enforced by travel.js.
const shots = new Map();
const label = '§6✦ §fSignal Comet §8· §r';
const life = 80;
const range = 24;

function display(shot, state, age, distance) {
  if (shot.player.isValid) {
    const info = state + '  §f' + distance.toFixed(1) + ' m  §7' + age + ' t';
    shot.player.onScreenDisplay.setActionBar(label + info);
  }
}

watch(({ id, why, age, distance }) => {
  const shot = shots.get(id);
  if (!shot) return;
  shots.delete(id);
  display(shot, '§a' + why, age, distance);
});

function hit({ projectile, location }) {
  const shot = shots.get(projectile.id);
  if (!shot) return;
  shots.delete(projectile.id);
  const a = shot.origin;
  display(shot, '§eimpact', system.currentTick - shot.start,
    Math.hypot(location.x - a.x, location.y - a.y, location.z - a.z));
}
world.afterEvents.projectileHitBlock.subscribe(hit);
world.afterEvents.projectileHitEntity.subscribe(hit);
world.afterEvents.entityRemove.subscribe(({ removedEntityId }) => shots.delete(removedEntityId));

system.runInterval(() => {
  for (const [id, shot] of shots) {
    if (!shot.entity.isValid || !shot.player.isValid) {
      shots.delete(id);
      continue;
    }
    const a = shot.origin, b = shot.entity.location;
    display(shot, '§bflight', system.currentTick - shot.start,
      Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
  }
}, 2);

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:comet' || !(p instanceof Player) || !p.isValid) return;
  const mode = message.trim();
  if (mode !== 'fast' && mode !== 'slow') {
    p.sendMessage('/scriptevent aw:comet fast | slow');
    return;
  }
  if ([...shots.values()].some(shot => shot.player.id === p.id)) return;
  const speed = mode === 'fast' ? 1.5 : 0.05;
  const v = p.getViewDirection();
  const h = p.getHeadLocation();
  const origin = { x: h.x + v.x, y: h.y + v.y, z: h.z + v.z };
  let entity;
  try {
    entity = p.dimension.spawnEntity('aw:fuse_guided', origin);
    const component = entity.getComponent('minecraft:projectile');
    if (!component) throw Error('Missing projectile component');
    component.owner = p;
    track(entity, range, life);
    shots.set(entity.id, { player: p, entity, origin, start: system.currentTick });
    component.shoot({ x: speed * v.x, y: speed * v.y, z: speed * v.z });
  } catch (err) {
    if (entity?.isValid) {
      shots.delete(entity.id);
      entity.remove();
    }
    p.sendMessage('Signal Comet could not launch here.');
    console.warn(String(err));
  }
});
