import { GameMode, Player, system, world } from '@minecraft/server';

const id = kind => 'aw:quietmark_' + kind;
const tag = 'aw_quietmark';
const pt = (x, y, z = 0.5) => ({ x, y, z });
const number = v => +v.toFixed(5);
const xyz = p => [p.x, p.y, p.z].map(number);
const hp = p => number(p.getComponent('minecraft:health').currentValue);
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const log = (...a) => console.warn('[quietmark] ' + JSON.stringify([system.currentTick, ...a]));
const kinds = ['zero', 'gone', 'plain', 'ping', 'cut', 'force', 'many', 'pass', 'scale', 'early',
  'legacy', 'stopped', 'later', 'snow', 'arrow', 'positive', 'burst', 'drift', 'tagged', 'stay', 'warm', 'old'];
const train = ['zero', 'gone', 'plain', 'ping', 'scale', 'legacy', 'stopped', 'later', 'positive'];
const scores = new Map(), actors = [];
let ready = false, busy = false, next = 0, live;

function clear() {
  live = undefined;
  for (const e of actors) if (e.isValid) e.remove();
  actors.length = 0;
}
function spawn(p, key, at) {
  const e = p.dimension.spawnEntity(id(key), at);
  actors.push(e);
  return e;
}
function prepare(p) {
  clear();
  p.setGameMode(GameMode.Creative);
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  world.gameRules.naturalRegeneration = false;
  for (const c of ['difficulty normal', 'time set noon', 'gamerule dodaylightcycle false', 'weather clear',
    'gamerule doweathercycle false', 'hud @s hide all', 'fill -14 63 -14 14 63 16 smooth_stone',
    'fill -3 63 0 4 63 0 gray_concrete', 'fill 0 63 -1 0 63 1 light_blue_concrete'])
    p.runCommand(c);
  p.teleport(pt(0.5, 64), { rotation: { x: 0, y: 0 } });
  p.runCommand('camera @s set minecraft:free pos 0.5 65.8 5.8 facing 0.5 64.9 0.5');
  ready = true;
  log('ready');
}

world.beforeEvents.entityHurt.subscribe(e => {
  if (!live || e.hurtEntity.id !== live.p.id) return;
  const record = live.shots.get(e.damageSource.damagingProjectile?.id);
  const stop = hp(live.p) < 15 || e.damage > 2.5 || !record;
  if (stop || (live.action === 'cancel' && live.p.hasTag(tag))) e.cancel = true;
  if (record) record.before.push([system.currentTick - record.tick, number(e.damage), e.damageSource.cause, e.cancel]);
  if (stop) log('guard', live.n, number(e.damage));
});
world.afterEvents.entityHurt.subscribe(e => {
  if (!live || e.hurtEntity.id !== live.p.id) return;
  const record = live.shots.get(e.damageSource.damagingProjectile?.id);
  if (record) record.after.push([system.currentTick - record.tick, number(e.damage), e.damageSource.cause, hp(live.p)]);
  else log('other', live.n, e.damageSource.cause, number(e.damage));
});
world.afterEvents.entityHealthChanged.subscribe(e => {
  if (live?.changes && e.entity.id === live.p.id)
    live.changes.push([system.currentTick - live.start, number(e.oldValue), number(e.newValue)]);
});
function contact(e, kind) {
  const r = live?.shots.get(e.projectile.id);
  if (!r) return;
  const actual = kind === 'block' ? e.getBlockHit().block?.typeId : e.getEntityHit().entity;
  const player = actual instanceof Player;
  const skip = player && actual.hasTag(tag);
  const eligible = kind === 'block' || (player && !skip);
  const t = system.currentTick - r.tick;
  const pulse = eligible && r.pulse === null;
  if (pulse) r.pulse = t;
  if (pulse && live.action === 'retire' && r.shot.isValid) r.shot.remove();
  r.contacts.push([t, player ? 'player' : actual?.typeId ?? actual ?? null, xyz(e.location),
    e.projectile.isValid, skip, pulse]);
}
world.afterEvents.projectileHitEntity.subscribe(e => contact(e, 'entity'));
world.afterEvents.projectileHitBlock.subscribe(e => contact(e, 'block'));

function shoot(p, kind, speed, mode, index) {
  const ground = mode === 'ground';
  const shot = spawn(p, kind, pt(-0.66, 65));
  const c = shot.getComponent('minecraft:projectile');
  if (live.source) c.owner = live.source;
  live.shots.set(shot.id, { shot, index, tick: system.currentTick, trail: [], contacts: [],
    before: [], after: [], pulse: null });
  c.shoot(ground ? pt(0.15, -0.3, 0) : pt(speed, live.slope, 0));
}

async function trial(p, op, kind, mode = 'shield', speed = 0.06, count = 1, gap = 0, action = 'watch', owner = true) {
  clear();
  p.setGameMode(GameMode.Survival);
  p.teleport(pt(0.5, 64), { rotation: { x: 0, y: 0 } });
  if (mode === 'open') p.removeTag(tag); else p.addTag(tag);
  p.getComponent('minecraft:health').resetToMaxValue();
  await wait(15);
  if (world.getAllPlayers().length !== 1 || hp(p) !== 20) throw Error('not ready');
  const source = owner ? spawn(p, 'mark', pt(-2.5, 64)) : undefined;
  const n = ++next;
  const trace = ['boundary', 'flags', 'trace', 'cross', 'finish', 'long'].includes(op);
  live = { p, n, source, shots: new Map(), action, start: system.currentTick,
    changes: trace ? [] : undefined, health: [], slope: ['cross', 'finish'].includes(op) ? -0.15 : 0 };
  log('group', n, op, kind, mode, speed, count, gap, action, owner, xyz(p.location), hp(p), p.hasTag(tag));
  const life = op === 'long' || speed < 0.1 ? 44 : 17;
  const duration = (count - 1) * gap + life;
  for (let t = 0; t < duration; t++) {
    if (t === 0 || (gap && t % gap === 0 && t / gap < count)) shoot(p, kind, speed, mode, live.shots.size);
    await wait(1);
    if (trace && (live.health.at(-1)?.[1] ?? 20) !== hp(p)) live.health.push([system.currentTick - live.start, hp(p)]);
    for (const r of live.shots.values()) {
      const dt = system.currentTick - r.tick;
      if (r.shot.isValid && (dt <= 4 || dt % 4 === 0)) r.trail.push([dt, ...xyz(r.shot.location)]);
    }
  }
  if (trace) log('health', n, world.gameRules.naturalRegeneration, live.changes, live.health);
  const result = { n, hits: 0, before: 0, after: 0, pulse: 0, loss: number(20 - hp(p)) };
  for (const r of live.shots.values()) {
    result.hits += r.contacts.length;
    result.before += r.before.length;
    result.after += r.after.length;
    result.pulse += +(r.pulse !== null);
    log('shot', n, r.index, r.tick, r.contacts, r.before, r.after, r.pulse, r.shot.isValid, r.trail);
  }
  scores.set(op + '/' + kind + '/' + mode, result);
  log('end', n, result.hits, result.before, result.after, result.pulse, result.loss, xyz(p.location), hp(p));
  clear();
}

function reset(p) {
  clear();
  p.removeTag(tag);
  p.setGameMode(GameMode.Creative);
  p.getComponent('minecraft:health')?.resetToMaxValue();
}
function display(p, op) {
  reset(p);
  p.teleport(pt(0.5, 64, 13.5));
  const scene = op;
  const items = op === 'gate' ? [['ping', 'shield', 'TAG ON'], ['ping', 'open', 'TAG OFF'], ['ping', 'ground', 'GROUND']]
    : op === 'train' ? [['legacy', 'shield', 'OLD FALSE'], ['zero', 'shield', 'ZERO'], ['ping', 'shield', 'NO DAMAGE']]
    : op === 'hold' ? [['legacymany', 'shield', 'OLD FALSE'], ['scalemany', 'shield', 'SCALE 1'], ['many', 'shield', 'ZERO']]
    : op === 'boundary' ? [['v49auto', 'shield', '1.26.49'], ['v50auto', 'shield', '1.26.50'], ['v50on', 'shield', '1.26.50 ON']]
    : op === 'flags' ? [['v39flag', 'shield', '1.26.39 FALSE'], ['v39auto', 'shield', '1.26.39 OMIT'], ['v40flag', 'shield', '1.26.40 FALSE']]
    : op === 'finish' ? [['ping', 'shield', 'REMOVE'], ['pass', 'shield', 'TAG ON'], ['pass', 'open', 'TAG OFF']]
    : [['legacy', 'shield', 'OLD FALSE'], ['zero', 'shield', 'ZERO'], ['plain', 'shield', 'OMITTED']];
  p.runCommand('camera @s set minecraft:free pos 0.5 67.8 11.2 facing 0.5 65.6 0.5');
  for (const [i, [key, mode, title]] of items.entries()) {
    const s = scores.get(scene + '/' + key + '/' + mode);
    if (!s) throw Error('run ' + scene + ' first');
    const x = (i - 1) * 5;
    const body = spawn(p, 'mark', pt(x + 0.5, 64));
    body.setRotation({ x: 0, y: 0 });
    const color = s.loss > 0 ? 'orange' : s.pulse ? 'lime' : 'cyan';
    p.runCommand('fill ' + (x - 1) + ' 63 0 ' + (x + 1) + ' 63 1 ' + color + '_concrete');
    body.nameTag = '§f' + title + '\n§bHit ' + s.hits + '   §eHurt ' + s.after +
      '\n§aPulse ' + s.pulse + '   §6HP -' + s.loss.toFixed(2);
    log('board', op, i, s.n);
  }
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:quietmark' || busy || !(e.sourceEntity instanceof Player) || world.getAllPlayers().length !== 1) return;
  const p = e.sourceEntity, [op, kind] = e.message.split(' ');
  busy = true;
  try {
    if (op === 'start') { prepare(p); return; }
    if (op === 'flush') {
      for (let i = 0; i < 45; i++) log('padding', '-'.repeat(140));
      return;
    }
    if (op === 'clear') {
      reset(p);
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
      ready = false;
      return;
    }
    if (!ready) return;
    if (op === 'run') {
      for (const k of kinds) await trial(p, op, k);
    } else if (op === 'boundary') {
      for (const v of [120, 39, 40, 49, 50, 70]) {
        for (const mode of ['auto', 'off', 'on']) await trial(p, op, 'v' + v + mode);
      }
    } else if (op === 'flags') {
      for (const v of [120, 39, 40]) {
        for (const suffix of ['flag', 'auto', 'fix', 'once', 'bare']) await trial(p, op, 'v' + v + suffix);
      }
    } else if (op === 'long') {
      for (const speed of [0.04, 0.06, 0.1, 0.36]) {
        for (const k of ['scalemany', 'many']) await trial(p, op, k, 'shield', speed);
      }
    } else if (op === 'trace') {
      for (let i = 0; i < 4; i++) {
        for (const k of ['v39flag', 'v39fix', 'scalemany', 'v39auto']) await trial(p, op, k);
      }
    } else if (op === 'cross' || op === 'finish') {
      for (const k of ['pass', 'ping', 'plain', 'many', 'zero']) {
        for (const mode of ['shield', 'open']) await trial(p, op, k, mode, 0.36, 1, 0,
          op === 'finish' ? 'retire' : 'watch', false);
      }
    } else if (op === 'hold') {
      for (const k of ['legacymany', 'stoppedmany', 'scalemany', 'positivemany', 'latermany',
        'earlymany', 'pingmany', 'gonemany', 'retired', 'oneoff', 'soft', 'many', 'pass'])
        await trial(p, op, k);
    } else if (op === 'slower') {
      for (const speed of [0.04, 0.06, 0.1, 0.36]) {
        for (const k of ['scalemany', 'legacymany', 'many', 'pingmany']) await trial(p, op, k, 'shield', speed);
      }
    } else if (op === 'train') {
      for (const k of train) await trial(p, op, k, 'shield', 0.36, 5, 4);
    } else if (op === 'gate') {
      for (const k of ['ping', 'plain', 'zero', 'legacy']) {
        for (const mode of ['shield', 'open', 'ground']) await trial(p, op, k, mode, 0.36, 1, 0, 'watch', false);
      }
    } else if (op === 'stop') {
      for (const k of ['legacymany', 'scalemany', 'legacy', 'zero', 'scale', 'positive']) {
        for (const mode of ['shield', 'open']) await trial(p, op, k, mode, 0.06, 1, 0, 'cancel');
      }
    } else if (op === 'board' && ['run', 'train', 'gate', 'hold', 'boundary', 'flags', 'finish'].includes(kind)) {
      display(p, kind);
      return;
    } else return;
    reset(p);
    log('done', op, next);
  } catch (err) {
    log('failed', op, String(err).split('\n')[0]);
    reset(p);
  } finally { busy = false; }
});
