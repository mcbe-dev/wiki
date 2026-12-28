import { fireDart } from './rebound.js';
import { Direction, system, world } from '@minecraft/server';

const log = x => console.warn('[ricochet] ' + JSON.stringify(x));
const now = () => system.currentTick;
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const xyz = (x, y, z) => ({ x, y, z });
const array = v => v ? [v.x, v.y, v.z].map(n => +n.toFixed(5)) : null;
const before = xyz(0.5, 69.5, 0.5);
const normals = {
  [Direction.East]: xyz(1, 0, 0), [Direction.West]: xyz(-1, 0, 0),
  [Direction.Up]: xyz(0, 1, 0), [Direction.Down]: xyz(0, -1, 0),
  [Direction.South]: xyz(0, 0, 1), [Direction.North]: xyz(0, 0, -1)
};
function offset(p, n, k) {
  return xyz(p.x + k * n.x, p.y + k * n.y, p.z + k * n.z);
}
function reflect(v, n, gain) {
  const r = offset(v, n, -2 * (v.x * n.x + v.y * n.y + v.z * n.z));
  return xyz(gain * r.x, gain * r.y, gain * r.z);
}
function safe(f) {
  try { return f() ?? null; } catch (err) { return err.name; }
}
let active, running = false;
function spawn(a, p, v) {
  const e = a.d.spawnEntity('aw:ric_' + a.out.kind, p);
  a.shots.push(e);
  a.shot = e;
  const c = e.getComponent('minecraft:projectile');
  c.owner = a.owner;
  if (a.out.curved) {
    c.gravity = 0.05;
    c.airInertia = 0.96;
  }
  if (a.out.mode === 'flag') c.shouldBounceOnHit = true;
  c.shoot(v, { uncertainty: 0 });
  a.out.launched.push([now() - a.start, array(p), array(v), array(e.getVelocity()), c.shouldBounceOnHit, c.owner?.id === a.owner.id]);
}
function keep(a) {
  if (!a.shot.isValid) return;
  const v = a.shot.getVelocity();
  a.out.path.push([now() - a.start, a.shots.length, ...array(a.shot.location), ...array(v)]);
  a.last = v;
}
world.afterEvents.projectileHitBlock.subscribe(e => {
  const a = active;
  if (!a) return;
  const id = safe(() => e.projectile.id);
  const index = a.shots.findIndex(s => s.id === id);
  if (index < 0) return;
  const b = e.getBlockHit();
  const o = a.out;
  const hit = {
    tick: now() - a.start, index: index + 1, face: b.face, block: array(b.block.location),
    at: array(e.location), faceLocation: array(b.faceLocation), vector: array(e.hitVector),
    last: array(a.last), valid: safe(() => e.projectile.isValid),
    position: safe(() => array(e.projectile.location)), velocity: safe(() => array(e.projectile.getVelocity())),
    source: safe(() => e.source?.id === a.owner.id),
    owner: safe(() => e.projectile.getComponent('minecraft:projectile')?.owner?.id === a.owner.id)
  };
  o.hits.push(hit);
  if (index !== a.shots.length - 1 || o.mode === 'none' || o.mode === 'flag') return;
  try {
    const n = normals[b.face];
    const p = offset(e.location, n, o.mode === 'flush' ? 0 : 0.16);
    const incoming = o.mode === 'vector' ? e.hitVector : a.last;
    const controlled = ['speed', 'replace', 'flush'].includes(o.mode);
    const same = ['speed', 'reuse', 'flush'].includes(o.mode);
    const v = controlled ? reflect(e.hitVector, n, a.speed * o.gain) : reflect(incoming, n, o.gain);
    if (controlled) a.speed *= o.gain;
    if (a.shot.isValid && same && o.turns < o.cap) {
      o.turns++;
      a.shot.teleport(p);
      a.shot.getComponent('minecraft:projectile').shoot(v, { uncertainty: 0 });
      hit.reuse = [array(v), array(a.shot.getVelocity())];
      return;
    }
    if (a.shot.isValid) a.shot.remove();
    if (o.turns >= o.cap) return;
    o.turns++;
    spawn(a, p, v);
  } catch (err) {
    hit.error = String(err);
  }
});
world.afterEvents.projectileHitEntity.subscribe(e => {
  const a = active;
  if (!a) return;
  const t = safe(() => e.getEntityHit().entity);
  a.out.entity.push([now() - a.start, t?.typeId, t?.id === a.target?.id, e.source?.id === a.owner.id, array(e.location), array(e.hitVector)]);
});
world.afterEvents.entityHurt.subscribe(e => {
  const a = active;
  if (a && e.hurtEntity.id === a.target?.id) a.out.damage.push([now() - a.start,
    e.damage, e.damageSource.cause, e.damageSource.damagingEntity?.id === a.owner.id,
    e.damageSource.damagingProjectile?.id === a.shot?.id, e.damageSource.damagingEntity?.typeId ?? null]);
});

const tracked = new Map();
world.afterEvents.projectileHitBlock.subscribe(e => {
  const t = tracked.get(e.projectile.id);
  if (!t) return;
  t.hits.push([now() - t.start, e.getBlockHit().face, e.source?.id === t.owner.id]);
});
async function salvo(d, owner) {
  const target = d.spawnEntity('aw:ric_target', xyz(1, 68.8, 3));
  const start = now();
  try {
    const volley = [
      [before, xyz(0.8, 0, 0.3)],
      [xyz(0.5, 67, -1.5), xyz(-0.53, 0, 0)],
      [xyz(0.5, 71, -0.5), xyz(1.62, 0, 0)],
      [xyz(-1.5, 69.5, 0.5), xyz(0, 0.84, 0)],
      [xyz(1.5, 69.5, 0.5), xyz(0, -1.13, 0)],
      [xyz(-0.5, 68, 0.5), xyz(0, 0, 0.74)],
      [xyz(2.5, 71, 0.5), xyz(0, 0, -0.96)],
      [xyz(-1, 71, 0.5), xyz(0.01, 0, 0)]
    ];
    for (const [i, [p, v]] of volley.entries()) {
      const shot = fireDart(owner, p, v);
      tracked.set(shot.id, { id: 'salvo' + (i + 1), start, owner, shot, v: array(v), hits: [], after: [], end: null });
    }
    for (let i = 0; i < 102; i++) {
      await wait(1);
      for (const t of tracked.values()) {
        if (!t.shot.isValid) {
          t.end ??= now() - start;
          continue;
        }
        if (t.hits.at(-1)?.[0] === now() - start - 1) t.after.push([now() - start, ...array(t.shot.getVelocity())]);
      }
    }
    for (const { id, v, hits, after, end } of tracked.values()) log({ id, v, hits, after, end });
    log({ id: 'salvoTarget', health: target.getComponent('minecraft:health').currentValue });
  } finally {
    for (const t of tracked.values()) if (t.shot.isValid) t.shot.remove();
    tracked.clear();
    if (target.isValid) target.remove();
  }
}

async function trial(d, owner, id, spec) {
  const [kind, mode, v, life = 13, cap = 1, gain = 1, target = false, curved = false] = spec;
  const out = { id, kind, mode, cap, gain, curved, shooter: owner.typeId, hits: [], entity: [], damage: [], turns: 0, launched: [], path: [] };
  const a = { d, owner, out, speed: Math.hypot(v.x, v.y, v.z), shots: [], start: now(), target: undefined, shot: undefined };
  if (target) a.target = d.spawnEntity('aw:ric_target', xyz(1, 68.8, 3));
  active = a;
  try {
    spawn(a, before, v);
    keep(a);
    for (let i = 0; i < life; i++) {
      await wait(1);
      keep(a);
      // Removal can be visible to a scheduled job before the after event fires.
      if (!a.shot.isValid) {
        await wait(1);
        if (!a.shot.isValid) break;
        keep(a);
      }
    }
    await wait(1);
    out.health = a.target?.getComponent('minecraft:health')?.currentValue;
    log(out);
  } finally {
    active = undefined;
    for (const s of a.shots) if (s.isValid) s.remove();
    if (a.target?.isValid) a.target.remove();
  }
}

function plan(name) {
  const v = xyz(0.8, 0, 0.3);
  if (name === 'probe') return [
    ['dart', 'none', v], ['bounce', 'none', v], ['dart', 'flag', v],
    ['stick', 'none', v], ['vanish', 'none', v],
    ['dart', 'reuse', v], ['stick', 'reuse', v], ['dart', 'vector', v, 18, 1, 1, true],
    ['dart', 'copy', v, 18, 1, 1, true], ['vanish', 'copy', v, 18, 1, 1, true],
    ['dart', 'copy', xyz(0, -0.9, 0.3)], ['dart', 'copy', v, 16, 1, 1, false, true]
  ];
  if (name === 'speed') return [
    ...[xyz(0.8, 0.1, 0.3), xyz(-0.8, 0.1, 0.3), xyz(0.3, 0.8, 0.1),
      xyz(0.3, -0.8, 0.1), xyz(0.1, 0.3, 0.8), xyz(0.1, 0.3, -0.8)].map(dir => ['dart', 'speed', dir, 11, 1, 0.8]),
    ['dart', 'speed', v, 15, 1, 1, true], ['stick', 'speed', v, 15, 1, 1, true],
    ['dart', 'replace', v, 15, 1, 1, true], ['vanish', 'replace', v, 15, 1, 1, true],
    ['dart', 'flush', v, 15, 1, 1, true],
    ['dart', 'speed', xyz(1.45, 0, 0.2), 32, 3, 0.85],
    ['dart', 'speed', xyz(0, -0.33, 0), 24, 1, 1],
    ['dart', 'speed', xyz(4.8, 0, 0), 7, 2, 1]
  ];
  if (name === 'owner' || name === 'player') return [
    ...['dart', 'arrow', 'snow', 'legacy'].map(k => [k, 'speed', v, 16, 1, 1, true]),
    ...['dart', 'arrow', 'snow', 'legacy'].map(k => [k, 'none', xyz(0.16, 0, 0.8), 8, 1, 1, true])
  ];
  if (name === 'demo') return [['dart', 'speed', xyz(0.13, 0, 0.04875), 62, 1, 1, true]];
  return [];
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:ric' || running) return;
  const specs = plan(e.message);
  if (!specs.length && e.message !== 'salvo') return;
  running = true;
  const d = world.getDimension('overworld');
  let owner, area = false;
  try {
    if (e.sourceType === 'Server') {
      area = !!d.runCommand('tickingarea add circle 0 69 0 1 aw_ric true').successCount;
      if (!area) throw Error('no test area');
      await wait(40);
    } else {
      if (e.sourceEntity?.typeId !== 'minecraft:player') return;
      const p = e.sourceEntity;
      p.runCommand('fill -2 64 -8 2 64 -6 stone');
      p.teleport(xyz(0.5, 65, -6.5));
      p.runCommand('camera @s set minecraft:free pos 0.5 69.5 -2.75 rot 0 0');
      p.runCommand('hud @s hide all');
      p.runCommand('time set noon');
      world.gameRules.sendCommandFeedback = false;
    }
    d.runCommand('fill -4 65 -4 4 73 4 stone hollow');
    d.runCommand('fill -3 66 -3 3 72 3 air');
    if (e.message === 'demo') d.runCommand('fill -3 73 -3 3 73 3 sea_lantern');
    const animal = ['owner', 'demo', 'salvo'].includes(e.message);
    if (e.message === 'player' && e.sourceEntity?.typeId !== 'minecraft:player') return;
    owner = e.message === 'player' ? e.sourceEntity :
      d.spawnEntity(animal ? 'minecraft:cow' : 'minecraft:armor_stand', xyz(-2.5, 66, -2.5));
    if (animal) owner.addEffect('slowness', 600, { amplifier: 8, showParticles: false });
    if (e.message === 'salvo') await salvo(d, owner);
    for (const [index, spec] of specs.entries()) {
      await trial(d, owner, e.message + (index + 1), spec);
      await wait(2);
    }
    log({ ricDone: e.message, count: e.message === 'salvo' ? 8 : specs.length });
  } catch (err) {
    log({ failure: String(err), stack: err.stack });
  } finally {
    if (owner?.isValid && owner.typeId !== 'minecraft:player') owner.remove();
    if (area) d.runCommand('tickingarea remove aw_ric');
    running = false;
  }
});
