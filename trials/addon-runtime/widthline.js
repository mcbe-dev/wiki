import { Player, system } from '@minecraft/server';

// Direction must have unit length. The moving box is axis-aligned, even on a diagonal.
function entry(start, direction, box, halfWidth, reach) {
  let near = 0, far = reach;
  for (const axis of ['x', 'y', 'z']) {
    const d = direction[axis];
    const delta = box.center[axis] - start[axis];
    const r = box.extent[axis] + halfWidth;
    if (Math.abs(d) < 1e-8) {
      if (Math.abs(delta) > r) return;
    } else {
      const a = (delta - r) / d, b = (delta + r) / d;
      near = Math.max(near, Math.min(a, b));
      far = Math.min(far, Math.max(a, b));
      if (near > far) return;
    }
  }
  return near;
}

const project = (s, d, length) => ({ x: s.x + d.x * length, y: s.y + d.y * length, z: s.z + d.z * length });
const reach = 12;
function wallDistance(dimension, start, direction, maxDistance) {
  const hit = dimension.getBlockFromRay(start, direction, {
    maxDistance, includeLiquidBlocks: false, includePassableBlocks: false
  });
  if (!hit) return Infinity;
  const { x, y, z } = hit.block.location, face = hit.faceLocation;
  return Math.hypot(x + face.x - start.x, y + face.y - start.y, z + face.z - start.z);
}

function scan(player, start, direction, radius) {
  const world = player.dimension;
  const wall = wallDistance(world, start, direction, reach);
  let best = Math.min(wall, reach), selected, mark;
  const actors = world.getEntities({ location: start, maxDistance: reach + 3,
    excludeTypes: ['minecraft:player', 'minecraft:item', 'minecraft:xp_orb'] });
  for (const body of actors) {
    if (!body.isValid || !body.getComponent('minecraft:health')) continue;
    const box = body.getAABB();
    const t = entry(start, direction, box, radius, best);
    if (t === undefined || t >= wall) continue;
    const point = project(start, direction, t);
    // Check the nearest point on the actual target as well as the central ray.
    for (const k of ['x', 'y', 'z']) point[k] = Math.max(box.center[k] - box.extent[k],
      Math.min(point[k], box.center[k] + box.extent[k]));
    const delta = { x: point.x - start.x, y: point.y - start.y, z: point.z - start.z };
    const length = Math.hypot(delta.x, delta.y, delta.z);
    if (length < 0.05) continue;
    const ray = { x: delta.x / length, y: delta.y / length, z: delta.z / length };
    if (wallDistance(world, start, ray, length) < length - 0.001) continue;
    best = t;
    selected = body.typeId;
    mark = point;
  }
  return { distance: best, selected, mark, blocked: wall <= reach };
}

const cooling = new Set();
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:widthline' || !(e.sourceEntity instanceof Player)) return;
  if (!['narrow', 'wide'].includes(e.message)) return;
  const player = e.sourceEntity, id = player.id;
  if (cooling.has(id)) return;
  cooling.add(id);
  system.runTimeout(() => cooling.delete(id), 20);
  const radius = e.message === 'wide' ? 1 : 0.1;
  const start = player.getHeadLocation(), direction = player.getViewDirection();
  const result = scan(player, start, direction, radius);
  const a = Math.atan2(direction.x, direction.z);
  const side = { x: Math.cos(a), y: 0, z: -Math.sin(a) };
  const draw = p => player.spawnParticle(result.mark ? 'aw:widthline_actor' : 'aw:widthline_block', p);
  for (let d = 1.2; d < result.distance; d += 0.35) {
    const point = project(start, direction, d);
    draw(project(point, side, -radius));
    draw(project(point, side, radius));
  }
  if (result.mark) {
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const p = project(result.mark, side, 0.23 * Math.cos(angle));
      p.y += 0.23 * Math.sin(angle);
      draw(p);
    }
  }
  const text = result.selected ?? (result.blocked ? 'Block' : 'Clear');
  player.onScreenDisplay.setActionBar((result.mark ? '§b' : '§6') + 'Width ' + (radius * 2).toFixed(1) + '   •   ' + text);
});
