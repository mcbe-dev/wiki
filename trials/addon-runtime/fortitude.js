import { EntityDamageCause, Player, system, world } from '@minecraft/server';
import { sampleHit } from './fortitude-hit.js';

const active = new Map();

function clear(id, expected) {
  const actors = active.get(id);
  if (!actors || (expected && actors !== expected)) return;
  active.delete(id);
  for (const actor of actors) if (actor.isValid) actor.remove();
}

function stage(player) {
  const angle = player.getRotation().y * Math.PI / 180;
  const { x, y, z } = player.location;
  return [-4, 0, 4].map(side => ({
    x: x - 7 * Math.sin(angle) - side * Math.cos(angle),
    y: Math.floor(y),
    z: z + 7 * Math.cos(angle) - side * Math.sin(angle)
  }));
}

function display(player, input) {
  const id = player.id;
  clear(id);
  const targets = [], positions = stage(player);
  active.set(id, targets);
  try {
    for (const point of positions) for (const dy of [0, 1, 2]) {
      const at = { x: Math.floor(point.x), y: point.y + dy, z: Math.floor(point.z) };
      if (!player.dimension.getBlock(at)?.isAir) throw Error('Need space');
    }
    for (const [i, point] of positions.entries()) {
      const type = i === 2 ? 'aw:fortitude_cut' : 'aw:fortitude_target';
      const t = player.dimension.spawnEntity(type, point);
      targets.push(t);
      t.setRotation({ x: 0, y: player.getRotation().y + 180 });
      if (i === 1) t.addEffect('absorption', 1050, { amplifier: 0, showParticles: false });
    }
  } catch {
    clear(id);
    player.onScreenDisplay.setActionBar('Fortitude   Face an open area and try again');
    return;
  }
  system.runTimeout(() => {
    if (active.get(id) !== targets) return;
    for (const [i, t] of targets.entries()) {
      if (!t.isValid) continue;
      const result = sampleHit(t, input, EntityDamageCause.none);
      if (!result || !t.isValid) continue;
      const num = n => n === null ? '--' : String(+n.toFixed(2));
      const label = ['Base', 'Absorption I', 'Sensor -3'][i];
      t.nameTag = '§f' + label + '\n§bHP  ' + num(result.start) + ' > ' + num(result.end) +
        '\n§6Hit  ' + input + ' > ' + num(result.damage) + '\n§eEst.  ' + num(result.estimate);
    }
  }, 5);
  system.runTimeout(() => clear(id, targets), 900);
}

world.afterEvents.playerLeave.subscribe(e => clear(e.playerId));
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:fortitude' || !(e.sourceEntity instanceof Player)) return;
  if (e.message === 'clear') clear(e.sourceEntity.id);
  if (e.message === 'start') display(e.sourceEntity, 10);
  if (e.message === 'low') display(e.sourceEntity, 4);
});
