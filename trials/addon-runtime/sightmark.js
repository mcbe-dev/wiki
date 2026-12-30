import { system, world } from '@minecraft/server';
import { sampleSight } from './sight-samples.js';

const marks = new Map(), type = 'aw:sightmark';
const log = row => console.warn('[sightmark] ' + JSON.stringify({ tick: system.currentTick, ...row }));
const active = ['near', 'deep', 'terrain', 'center', 'bands'];

function drop(id) {
  const item = marks.get(id);
  marks.delete(id);
  if (item?.actor?.isValid) item.actor.remove();
}

function update(id, announce = false) {
  const item = marks.get(id);
  if (!item) return;
  const { player, target, span, mode } = item;
  if (!player.isValid || player.dimension.id !== 'minecraft:overworld') return drop(id);
  const worldHere = player.dimension, eye = player.getHeadLocation();
  // Keep the physical entity away from block and entity targeting in ordinary play.
  const pivot = { x: eye.x, y: eye.y + (eye.y <= 302 ? 16 : -16), z: eye.z };
  let actor = item.actor;
  if (!actor?.isValid) {
    actor = item.actor = worldHere.spawnEntity(type, pivot);
    actor.setRotation({ x: 0, y: 0 });
    for (const axis of ['x', 'y', 'z']) actor.setProperty('aw:t' + axis, target[axis]);
    actor.setProperty('aw:span', span);
    player.setPropertyOverrideForEntity(actor, 'aw:viewer', true);
    item.depth = item.mask = null;
  } else {
    const p = actor.location;
    if (Math.hypot(p.x - pivot.x, p.y - pivot.y, p.z - pivot.z) > 6) actor.teleport(pivot, { rotation: { x: 0, y: 0 } });
  }
  const trace = (point, ray, budget, length) => {
    try {
      if (!worldHere.isChunkLoaded({ x: point.x + ray.x * length, y: point.y + ray.y * length, z: point.z + ray.z * length })) return null;
      return worldHere.getBlockFromRay(point, ray, { maxDistance: budget,
        includeLiquidBlocks: false, includePassableBlocks: false,
        excludeTypes: ['minecraft:glass', 'minecraft:glass_pane'] })?.block;
    } catch { return null; }
  };
  const result = sampleSight(eye, target, span, mode, trace);
  if (result.mask !== item.mask) actor.setProperty('aw:bands', result.mask);
  if (result.depth !== item.depth) actor.setProperty('aw:depth', result.depth);
  if (announce || item.mask !== result.mask) log({ mode, target, eye, span, ...result });
  item.depth = result.depth;
  item.mask = result.mask;
}
function refresh(id, announce) {
  try { update(id, announce); }
  catch (err) {
    const player = marks.get(id)?.player;
    drop(id);
    if (player?.isValid) player.sendMessage('Sight marker: ' + String(err));
    log({ failure: String(err) });
  }
}
system.runInterval(() => { for (const id of marks.keys()) refresh(id, false); }, 4);
world.afterEvents.playerLeave.subscribe(event => drop(event.playerId));
world.afterEvents.playerDimensionChange.subscribe(event => drop(event.player.id));

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'aw:sight' || p?.typeId !== 'minecraft:player') return;
  const k = e.message, id = p.id;
  if (k === 'off') {
    drop(id);
    log({ done: true });
    return;
  }
  if (p.dimension.id !== 'minecraft:overworld') { p.sendMessage('Use the Overworld.'); return; }
  if (['demo', 'sky', 'here'].includes(k)) {
    const { x, y, z } = p.location, far = k === 'sky';
    const target = { x, y: y + (far ? 112 : 10), z: z + (far ? 1024 : k === 'demo' ? 96 : 0) };
    if (Math.abs(z) > 29998800 || Math.abs(x) > 29998800) return;
    drop(id);
    marks.set(id, { player: p, target, mode: 'bands', span: far ? 42 : 4 });
  } else if (!marks.has(id)) { p.sendMessage('First use /scriptevent aw:sight demo'); return; }
  else if (active.includes(k)) marks.get(id).mode = k;
  else if (k !== 'report') return;
  refresh(id, true);
});
