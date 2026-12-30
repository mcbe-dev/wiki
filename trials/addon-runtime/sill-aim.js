import { world, system, BlockPermutation } from '@minecraft/server';
const out = (op, more = {}) =>
  console.warn('[sill] ' + JSON.stringify({ op, t: system.currentTick, ...more }));
const x = -5.5,
  y = -60,
  z = 0.5;
const round = (v) => Math.round(v * 1e5) / 1e5;
const xyz = (v) => [v.x, v.y, v.z].map(round);
const pad = () => {
  for (let i = 0; i < 25; i++) out('pad', { i, s: '-'.repeat(170) });
};
let task,
  seq = 0;
function clear() {
  if (task?.e.isValid) task.e.remove();
  task = undefined;
}
function setup(p) {
  clear();
  const d = p.dimension;
  p.teleport({ x: 1, y, z: 4 });
  for (const c of [
    'gamerule domobspawning false',
    'gamerule sendcommandfeedback false',
    'gamerule dodaylightcycle false',
    'time set noon',
    'weather clear',
    'fill -10 -61 -8 2 -61 8 smooth_stone',
    'fill -10 -60 -8 2 -55 8 air',
    'fill -7 -61 3 -5 -61 5 air',
    'gamemode survival @a',
    'hud @a hide all',
    'hud @a reset crosshair',
  ])
    d.runCommand(c);
  for (let a = -7; a < 3; a++)
    d.getBlock({ x, y, z: a }).setPermutation(
      BlockPermutation.resolve('minecraft:golden_rail', { rail_direction: 0 }),
    );
  p.teleport({ x, y: y - 1, z: z + 3 }, { rotation: { x: 0, y: 180 } });
  out('setup', { rail: d.getBlock({ x, y, z }).permutation.getAllStates() });
}
function read(p, stage) {
  if (!task) return;
  let { n, e, kind, offset, hurts } = task;
  let eye = p.getHeadLocation(),
    dir = p.getViewDirection(),
    ray = p.getEntitiesFromViewDirection({ maxDistance: 4 }).filter((h) => h.entity.id === e.id);
  out(stage, {
    n,
    kind,
    offset,
    eye: xyz(eye),
    dir: xyz(dir),
    ray: ray.map((h) => round(h.distance)),
    hp: e.isValid ? e.getComponent('minecraft:health')?.currentValue : null,
    position: e.isValid ? xyz(e.location) : null,
    hurts,
  });
}
function aim(p, kind, offset) {
  if (!['paint', 'runner', 'regular'].includes(kind) || ![0.25, 0.65, 1.04].includes(offset))
    return;
  clear();
  const d = p.dimension;
  p.teleport({ x, y: y - 1, z: z + 3 }, { rotation: { x: 0, y: 180 } });
  const e = d.spawnEntity('aw:sill_' + kind, { x, y: y + 0.28, z });
  const n = ++seq;
  task = { n, kind, offset, e, hurts: [] };
  system.runTimeout(() => {
    if (task?.n !== n || !p.isValid) return;
    const h = p.getHeadLocation();
    p.setRotation({ x: (Math.atan((h.y - y - offset) / (h.z - z)) * 180) / Math.PI, y: 180 });
    system.runTimeout(() => {
      if (task?.n === n) read(p, 'before');
    }, 5);
  }, 5);
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity: e, damage, damageSource: s }) => {
  if (task?.e.id === e.id) task.hurts.push([damage, s.cause, s.damagingEntity?.typeId]);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (
    id !== 'aw:sill' ||
    p?.typeId !== 'minecraft:player' ||
    p.dimension.id !== 'minecraft:overworld'
  )
    return;
  let [op, kind, h] = message.trim().split(' ');
  try {
    if (op === 'setup') setup(p);
    if (op === 'aim') aim(p, kind, Number(h));
    if (op === 'check') {
      read(p, 'after');
      pad();
    }
    if (op === 'pad') pad();
    if (op === 'stop') {
      clear();
      p.dimension.runCommand('gamemode creative @a');
      p.dimension.runCommand('hud @a reset');
    }
  } catch (err) {
    out('error', { msg: String(err), stack: err.stack });
  }
});
system.run(() => out('ready'));
