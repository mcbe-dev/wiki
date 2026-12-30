import { Player, system, world } from '@minecraft/server';

const log = (...a) => console.warn('[dosemark] ' + JSON.stringify([system.currentTick, ...a]));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const pos = (x, y, z) => ({ x, y, z });
const id = key => 'aw:dosemark_' + key;
const number = value => +value.toFixed(5);
const power = e => {
  const v = e.getVelocity();
  return number(Math.hypot(v.x, v.y, v.z));
};
const speeds = [0.5, 1, 1.5, 2, 2.5, 3];
const actors = [], pellets = new Map(), targets = new Map();
let ready = false, busy = false, group = 0, gun;
const extras = ['alias', 'aliaspower', 'override', 'steady', 'powered', 'slope', 'stair',
  'variable', 'additive', 'nofloor', 'drag'];
const boards = ['v120off', 'v120both', 'v120plain', 'steady', 'slope', 'v70two', 'stair', 'variable'];

function clear() {
  gun = undefined;
  targets.clear();
  pellets.clear();
  for (const e of actors) if (e.isValid) e.remove();
  actors.length = 0;
}
function make(p, name, at) {
  const actor = p.dimension.spawnEntity(id(name), at);
  actors.push(actor);
  return actor;
}
function prepare(p) {
  clear();
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const c of ['gamemode creative', 'difficulty normal', 'time set noon', 'gamerule dodaylightcycle false',
    'weather clear', 'gamerule doweathercycle false', 'hud @s hide all', 'fill -19 63 -12 19 63 21 smooth_stone'])
    p.runCommand(c);
  p.teleport(pos(0.5, 64, 20.5));
  p.runCommand('camera @s set minecraft:free pos 0 80 19 facing 0 63 6');
  ready = true;
  log('ready');
}
function target(p, x, i) {
  const body = make(p, 'dummy', pos(x, 64, 0.5));
  body.setRotation({ x: 0, y: 0 });
  const row = { body, x, i, tick: 0, projectile: undefined, hits: [], hurt: [], speeds: [], count: 0 };
  targets.set(body.id, row);
  return row;
}
world.afterEvents.entitySpawn.subscribe(e => {
  if (!gun || e.entity.typeId !== id(gun.ammo)) return;
  const r = gun.row;
  actors.push(e.entity);
  r.count++;
  if (r.count > 1) { e.entity.remove(); return; }
  r.projectile = e.entity;
  r.tick = system.currentTick;
  pellets.set(e.entity.id, r);
  r.speeds.push(power(e.entity));
});
world.afterEvents.projectileHitEntity.subscribe(e => {
  const r = pellets.get(e.projectile.id);
  if (r) r.hits.push([system.currentTick - r.tick, targets.get(e.getEntityHit().entity?.id)?.i ?? -1]);
});
world.afterEvents.entityHurt.subscribe(e => {
  const r = targets.get(e.hurtEntity.id);
  if (r) r.hurt.push([system.currentTick - r.tick, number(e.damage), e.damageSource.cause,
    pellets.get(e.damageSource.damagingProjectile?.id)?.i ?? -1]);
});
function record(r) {
  const hp = number(r.body.getComponent('minecraft:health').currentValue);
  log('lane', group, r.i, r.speeds, r.hits, r.hurt, hp, r.count);
  return number(40 - hp);
}

async function batch(p, key, mode) {
  clear();
  await wait(2);
  const board = mode === 'board';
  const rows = speeds.map((_, i) => target(p, (i - 2.5) * (board ? 3 : 5), i));
  await wait(2);
  log('group', ++group, mode, key, world.getDifficulty(), speeds);
  for (const r of rows) {
    const shot = make(p, key, pos(r.x, 65, 6.5));
    r.tick = system.currentTick;
    r.projectile = shot;
    r.count++;
    pellets.set(shot.id, r);
    shot.getComponent('minecraft:projectile').shoot(pos(0, 0, -speeds[r.i]));
    r.speeds.push(power(shot));
  }
  for (let i = 1; i <= 14; i++) {
    await wait(1);
    for (const r of rows) if (r.projectile.isValid) r.speeds.push(power(r.projectile));
  }
  for (const r of rows) {
    const loss = record(r);
    if (board) {
      r.body.nameTag = speeds[r.i] + '  /  ' + loss;
      for (let n = 1; n <= 13; n++) {
        const block = n > Math.round(loss) ? 'gray_concrete' : n <= 6 ? 'cyan_concrete' : 'orange_concrete';
        p.dimension.getBlock(pos(r.x, 63, n + 1)).setType('minecraft:' + block);
      }
    }
    if (r.projectile.isValid) r.projectile.remove();
  }
  if (!board) clear();
}
async function automatic(p, key, ammo) {
  clear();
  await wait(3);
  const r = target(p, 0.5, 0);
  await wait(2);
  log('group', ++group, 'automatic', key, world.getDifficulty(), ammo);
  gun = { ammo, row: r };
  const shooter = make(p, key, pos(0.5, 64, 8.5));
  shooter.setRotation({ x: 0, y: 180 });
  for (let t = 0; t < 51; t++) {
    await wait(1);
    if (r.count && shooter.isValid) shooter.remove();
    if (r.projectile?.isValid && system.currentTick > r.tick) r.speeds.push(power(r.projectile));
    if (r.count && system.currentTick - r.tick > 14) break;
  }
  record(r);
  clear();
}
async function reject(p) {
  for (const key of ['number', 'array', 'old', 'flag', 'quoted', 'object']) {
    try {
      make(p, key, pos(0.5, 72, 0.5)).remove();
      log('definition', key, 'loaded');
    } catch (err) { log('definition', key, err.name ?? 'error'); }
    await wait(1);
  }
  clear();
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:dosemark' || busy || !(e.sourceEntity instanceof Player)) return;
  const op = e.message, p = e.sourceEntity;
  busy = true;
  try {
    if (op === 'start') { prepare(p); return; }
    if (op === 'reject') await reject(p);
    else if (op === 'flush') {
      for (let i = 0; i < 48; i++) log('padding', '-'.repeat(138));
      return;
    } else if (op === 'clear') {
      clear();
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
      ready = false;
      return;
    } else if (!ready) return;
    else if (op === 'run') {
      for (const v of [120, 0, 10, 20, 29, 30, 40, 41, 49, 50, 70]) {
        const keys = ['plain', 'two', 'zero'];
        if (v === 120 || v < 50) keys.push('off', 'on', 'both');
        for (const k of keys) await batch(p, 'v' + v + k, 'format');
      }
      for (const key of extras) await batch(p, key, 'extra');
    } else if (op === 'window') {
      for (const key of ['v39plain', 'v39two', 'v39zero', 'v39off', 'v39on', 'v39both', 'v39clear',
        'v40plain', 'v40two', 'v40zero', 'v40off', 'v40on', 'v40both', 'v40clear', 'v40alias'])
        await batch(p, key, 'window');
    } else if (op === 'repeat') {
      for (const d of ['easy', 'normal', 'hard']) {
        p.runCommand('difficulty ' + d);
        await wait(4);
        for (let i = 0; i < 3; i++)
          for (const key of ['v120plain', 'v120off', 'v120both', 'steady', 'variable', 'additive'])
            await batch(p, key, 'repeat');
      }
      p.runCommand('difficulty normal');
    } else if (op === 'auto') {
      for (let i = 0; i < 3; i++)
        for (const [key, ammo] of Object.entries({ slow: 'steady', fast: 'powered', quick: 'steady',
          extra: 'v70two', twice: 'v70two' })) await automatic(p, key, ammo);
    } else if (boards.includes(op)) await batch(p, op, 'board');
    else return;
    log('done', group);
  } catch (err) {
    log('failed', op, String(err).split('\n')[0]);
    clear();
  } finally { busy = false; }
});
