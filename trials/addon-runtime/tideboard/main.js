import { Player, system, world } from '@minecraft/server';
import { pick, blocked, keys } from './surface.js';

const type = 'tide:board';
const touched = new Map();
const cooldown = 10;
const duration = 600;

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p, message }) => {
  if (id !== 'tide:board' || !(p instanceof Player)) return;
  const { x, y, z } = p.location;
  const d = p.dimension;
  if (message === 'remove') {
    const board = d.getEntities({ type, location: p.location, maxDistance: 5, closest: 1 })[0];
    if (board) board.remove();
  } else if (message === 'place') {
    const yaw = p.getRotation().y;
    const a = yaw * Math.PI / 180;
    const pos = { x: x - 3 * Math.sin(a), y, z: z + 3 * Math.cos(a) };
    if (d.getEntities({ type, location: pos, maxDistance: 3 }).length) {
      p.sendMessage({ translate: 'tide.space' });
      return;
    }
    const board = d.spawnEntity(type, pos);
    board.setRotation({ x: 0, y: yaw >= 0 ? yaw - 180 : yaw + 180 });
  }
});

world.afterEvents.playerLeave.subscribe(e => touched.delete(e.playerId));

function inspect(player, board) {
  // Calibrated only for a standing first-person view on the ground.
  if (!player.isOnGround || player.isSneaking || player.isSwimming || player.isGliding
      || player.getComponent('minecraft:riding')?.entityRidingOn) return;
  const feet = player.location;
  const eye = {...feet, y: feet.y + 1.62}, dir = player.getViewDirection();
  const point = pick(eye, dir, board.location, board.getRotation().y);
  if (!point || point.index < 0) return;
  // A fixed search budget covers the short diagonal rays in the trial.
  const hit = player.dimension.getBlockFromRay(eye, dir, { maxDistance: 10 });
  if (blocked(eye, hit, point.t)) return;
  return point;
}

world.beforeEvents.playerInteractWithEntity.subscribe(e => {
  const { target, player } = e;
  if (target.typeId !== type) return;
  e.cancel = true;
  const tick = system.currentTick, id = player.id;
  const previous = touched.get(id);
  touched.set(id, tick);
  if (e.itemStack || (previous !== undefined && tick - previous < cooldown)) return;
  const point = inspect(player, target);
  if (!point) return;
  const { index } = point;
  const { label, effect } = keys[index];
  system.run(() => {
    if (!player.isValid || !target.isValid || player.dimension.id !== target.dimension.id) return;
    if (player.getEffect(effect)) {
      player.onScreenDisplay.setActionBar({ translate: 'tide.active', with: [label] });
      return;
    }
    const result = player.addEffect(effect, duration, { amplifier: 0, showParticles: false });
    if (!result) return;
    target.setProperty('tide:last', index + 1);
    player.playSound('random.orb', { pitch: 0.9 + index * 0.25, volume: 0.35 });
    player.onScreenDisplay.setActionBar({ translate: 'tide.ok.' + label });
  });
});
