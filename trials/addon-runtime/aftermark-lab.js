import { Player, system, world } from '@minecraft/server';

const log = (...row) => console.warn('[aftermark] ' + JSON.stringify([system.currentTick, ...row]));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const pos = (x, y, z) => ({ x, y, z });
const safe = f => { try { return f(); } catch { return null; } };
const xyz = p => p && [p.x, p.y, p.z].map(n => +n.toFixed(3));
const hp = e => e?.isValid ? e.getComponent('minecraft:health')?.currentValue : null;
const loc = e => e?.isValid ? xyz(e.location) : null;
const name = key => 'aw:aftermark_' + key;
const options = ['snow', 'shoot', 'bare', 'normal', 'short', 'clean', 'gone', 'cut', 'fixed',
  'custom', 'skip', 'off', 'target', 'both', 'once', 'slow', 'fast', 'mark',
  'rush', 'cross', 'crossonce', 'crosscut', 'crossplain', 'pass', 'tagged', 'neither'];
const boards = {
  base: [['snow', 'dummy'], ['snow', 'wall'], ['bare', 'dummy'], ['bare', 'wall']],
  test: [['snow', 'dummy'], ['target', 'dummy'], ['both', 'dummy'], ['gone', 'dummy']],
  mobs: [['snow', 'husk'], ['shoot', 'husk'], ['normal', 'husk'], ['mark', 'husk']],
  speed: [['slow', 'dummy'], ['snow', 'dummy'], ['fast', 'dummy'], ['cross', 'dummy']],
  retire: [['snow', 'dummy'], ['gone', 'dummy'], ['cut', 'dummy'], ['once', 'dummy']],
  pair: [['snow', 'dummy'], ['snow', 'wall'], ['cut', 'dummy'], ['cut', 'wall']],
  map: [['crossmap', 'dummy'], ['crossmap', 'wall'], ['crossend', 'dummy'], ['crossend', 'wall']]
};
const actors = [];
let live, busy = false, ready = false, serial = 0;
const label = e => !e ? null : safe(() => e.id === live.shotId ? 'shot' : e.id === live.targetId ? 'target' : e.typeId);
const note = (...row) => log(live.index, system.currentTick - live.tick, ...row);
function clear() {
  live = undefined;
  for (const entity of actors) if (entity.isValid) entity.remove();
  actors.length = 0;
}
function lane(d, x, z, block) {
  d.getBlock(pos(x, 63, z)).setType('minecraft:' + block);
}
function reset(p) {
  clear();
  p.runCommand('fill -6 64 0 6 66 0 air');
  p.runCommand('fill -6 63 -5 7 63 1 smooth_stone');
  for (const x of [-4, -1, 2, 5]) for (let z = 2; z <= 5; z++) lane(p.dimension, x, z, 'gray_concrete');
}
function start(p) {
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const c of ['gamemode creative', 'difficulty normal', 'time set noon', 'gamerule dodaylightcycle false',
    'weather clear', 'gamerule doweathercycle false', 'hud @s hide all',
    'fill -10 63 -8 10 63 15 smooth_stone']) p.runCommand(c);
  p.teleport(pos(0.5, 64, 11.5));
  p.runCommand('camera @s set minecraft:free pos 1 71 10 facing 1 64.5 2.5');
  reset(p);
  ready = true;
  log('ready');
}

world.afterEvents.entityHurt.subscribe(e => {
  if (!live || label(e.hurtEntity) !== 'target') return;
  note('hurt', e.damage, e.damageSource.cause, label(e.damageSource.damagingProjectile));
  lane(live.d, live.x, 5, 'red_concrete');
});
world.afterEvents.projectileHitEntity.subscribe(e => {
  if (!live) return;
  note('hit', label(safe(() => e.getEntityHit().entity)), xyz(e.location), label(e.projectile), e.projectile.isValid);
  lane(live.d, live.x, 2, 'diamond_block');
  if (live.map) lane(live.d, live.x + 1, Math.floor(e.location.z), 'diamond_block');
});
world.afterEvents.projectileHitBlock.subscribe(e => {
  if (!live) return;
  note('block', safe(() => e.getBlockHit().block.typeId), xyz(e.location), label(e.projectile), e.projectile.isValid);
  lane(live.d, live.x, 2, 'diamond_block');
  if (live.map) lane(live.d, live.x + 1, Math.floor(e.location.z), 'diamond_block');
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(e => {
  if (!live || !['aw:impact', 'aw:retire'].includes(e.eventId)) return;
  note('event', e.eventId, label(e.entity), loc(e.entity));
  if (e.eventId === 'aw:impact') lane(live.d, live.x, 3, 'gold_block');
});
world.afterEvents.entityRemove.subscribe(e => {
  if (live && e.removedEntityId === live.shotId) note('remove', e.typeId);
});
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id === 'aw:aftermark_ping' && live) note('queued', e.message, label(e.sourceEntity), loc(e.sourceEntity));
});

async function trial(p, key, kind, x, hold, group) {
  const d = p.dimension;
  let body;
  if (kind === 'wall') {
    for (let y = 64; y <= 66; y++) d.getBlock(pos(x, y, 0)).setType('minecraft:stone');
  } else {
    body = d.spawnEntity(kind === 'husk' ? 'minecraft:husk' : name('dummy'), pos(x + 0.5, 64, 0.5));
    body.setRotation({ x: 0, y: 0 });
    actors.push(body);
    if (kind === 'husk') body.addEffect('slowness', 1800, { amplifier: 100, showParticles: false });
  }
  await wait(3);
  const speed = key === 'slow' ? 0.45 : key === 'fast' ? 1.6 : key === 'rush' ? 3.6 : key.startsWith('cross') ? 8 : 0.8;
  const s = d.spawnEntity(name(key), pos(x + 0.5, kind === 'husk' ? 64.65 : 65.1, 5.5));
  actors.push(s);
  live = { index: ++serial, d, tick: system.currentTick, shotId: s.id, targetId: body?.id, x, map: group === 'map' };
  note('begin', key, kind, x, group, speed, hp(body), loc(s));
  if (key === 'shoot') {
    const comp = s.getComponent('minecraft:projectile');
    comp.owner = p;
    comp.shoot(pos(0, 0, -speed));
  } else s.applyImpulse(pos(0, 0, -speed));
  const end = key === 'slow' ? 19 : speed > 2 ? 5 : 13;
  for (let i = 1; i <= end; i++) {
    await wait(1);
    if (i === 1 || i === end || (s.isValid && Math.abs(s.location.z) < 1.8)) note('state', loc(s), hp(body));
  }
  const cells = [2, 3, 4, 5].map(z => d.getBlock(pos(x, 63, z)).typeId.slice(10));
  if (live.map) note('map', [-3, 1].map(z => [x, x + 1].map(u => d.getBlock(pos(u, 63, z)).typeId.slice(10))));
  note('end', hp(body), loc(body), loc(s), cells);
  live = undefined;
  if (s.isValid) s.remove();
  if (!hold) reset(p);
}
async function matrix(p) {
  reset(p);
  for (const key of options) for (const target of ['dummy', 'wall']) await trial(p, key, target, -1, false, 'grid');
  for (const key of ['snow', 'bare', 'shoot', 'normal', 'mark', 'off']) await trial(p, key, 'husk', -1, false, 'grid');
  log('done', serial);
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:aftermark' || busy || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity, op = e.message;
  busy = true;
  try {
    if (op === 'start') { start(p); return; }
    if (!ready) return;
    if (op === 'run') await matrix(p);
    else if (Object.hasOwn(boards, op)) {
      reset(p);
      p.runCommand('camera @s set minecraft:free pos ' + (op === 'map'
        ? '1 74 5.5 facing 1 64 0.5' : '1 71 10 facing 1 64.5 2.5'));
      for (const [i, [key, kind]] of boards[op].entries()) await trial(p, key, kind, -4 + i * 3, true, op);
      log('board', op, serial);
    } else if (op === 'flush') {
      for (let i = 0; i < 48; i++) log('padding', '-'.repeat(138));
    } else if (op === 'clear') {
      reset(p);
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
      ready = false;
    }
  } catch (error) {
    log('failed', op, String(error).split('\n')[0]);
    clear();
  } finally { busy = false; }
});
