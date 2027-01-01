import { GameMode, Player, system, world } from '@minecraft/server';
import { protects } from './passlight-filter.js';

// [shot, tag state, action, speed, layout, owner]. Each row fires one new shot.
/** @type {[string, string, string?, number?, string?, string?][]} */
export const cases = [
  ['bolt', 'off'], ['bolt', 'on'], ['other', 'on'], ['bolt', 'on', 'observe'],
  ['bolt', 'on', 'zero'], ['single', 'on'], ['strict', 'on'], ['remove', 'on'],
  ['bolt', 'on', 'cancel', 0.35], ['bolt', 'on', 'cancel', 1.4],
  ['bolt', 'on', 'cancel', 0.7, 'wall'], ['raw', 'on', 'cancel', 0.7, 'wall'],
  ['bolt', 'on', 'cancel', 0.7, 'near'], ['bolt', 'on', 'cancel', 0.7, 'line', 'none'],
  ['ignore', 'off'], ['ignore', 'on'], ['bolt', 'add'], ['bolt', 'drop'],
  ['arrow', 'off'], ['arrow', 'on'], ['arrow', 'on', 'observe'], ['arrow', 'on', 'zero'],
  ['singlearrow', 'on'], ['arrowstrict', 'on'], ['arrowremove', 'on'],
  ['arrow', 'on', 'cancel', 0.35], ['arrow', 'on', 'cancel', 1.4],
  ['arrow', 'on', 'cancel', 0.7, 'wall'], ['arrowraw', 'on', 'cancel', 0.7, 'wall'],
  ['arrow', 'on', 'cancel', 0.7, 'near'], ['arrow', 'on', 'cancel', 0.7, 'line', 'none'],
  ['arrowignore', 'off'], ['arrowignore', 'on'], ['arrow', 'add'], ['arrow', 'drop'],
  ['bolt', 'on', 'cancel', 0.7, 'taggedmark'], ['arrow', 'on', 'cancel', 0.7, 'taggedmark'],
  ['bolt', 'off', 'cancel', 0.7, 'creative'], ['arrow', 'off', 'cancel', 0.7, 'creative'],
  ['bolt', 'on', 'cancel', 0.7, 'creative'], ['arrow', 'on', 'cancel', 0.7, 'creative']
];
const tag = 'aw_passlight';
const type = kind => 'aw:passlight_' + kind;
const at = (x, y = 64, z = 0.5) => ({ x, y, z });
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const log = (...args) => console.warn('[passlight] ' + JSON.stringify([system.currentTick, ...args]));
const report = (...args) => log(live.n, system.currentTick - live.tick, ...args);
const safe = fn => { try { return fn(); } catch { return undefined; } };
const hp = e => e?.isValid ? e.getComponent('minecraft:health')?.currentValue : null;
const xyz = point => point ? [point.x, point.y, point.z].map(v => Number(v.toFixed(3))) : null;
const loc = e => e?.isValid ? xyz(e.location) : null;
let live, busy = false, ready = false;
const label = e => !e ? 'none' : live?.names.get(safe(() => e.id)) ?? safe(() => e.typeId) ?? 'expired';
function state(op) {
  const { p, mark, shot } = live;
  report(op, p.getGameMode(), p.hasTag(tag), hp(p), hp(mark), loc(p), loc(mark), loc(shot));
}
function cleanup() {
  const old = live;
  live = undefined;
  if (!old) return;
  for (const e of [old.gun, old.mark, old.shot]) if (e?.isValid) e.remove();
  if (old.wall !== undefined) for (const y of [64, 65, 66])
    old.p.dimension.getBlock(at(old.wall, y, 0)).setType('minecraft:air');
}
world.beforeEvents.entityHurt.subscribe(e => {
  if (!live || !live.names.has(e.hurtEntity.id)) return;
  const { damageSource: source, hurtEntity: target, damage } = e;
  const selected = protects(e, live.kind === 'other' ? type('bolt') : type(live.kind));
  if (selected && live.action === 'cancel') e.cancel = true;
  if (selected && live.action === 'zero') e.damage = 0;
  report('before', label(target), target.hasTag(tag), damage, source.cause, label(source.damagingEntity),
    source.damagingProjectile?.typeId, selected, e.cancel, e.damage);
});
world.afterEvents.entityHurt.subscribe(({ hurtEntity, damage, damageSource }) => {
  if (!live || !live.names.has(hurtEntity.id)) return;
  report('hurt', label(hurtEntity), damage, damageSource.cause,
    label(damageSource.damagingEntity), label(damageSource.damagingProjectile));
});
world.afterEvents.projectileHitEntity.subscribe(e => {
  if (!live) return;
  report('hit', label(safe(() => e.getEntityHit().entity)), xyz(e.location), label(e.projectile), label(e.source));
});
world.afterEvents.projectileHitBlock.subscribe(e => {
  if (!live) return;
  report('block', safe(() => e.getBlockHit().block.typeId), xyz(e.location), label(e.projectile), label(e.source));
});

async function run(p, n) {
  cleanup();
  const [kind, mode, action = 'cancel', speed = 0.7, layout = 'line', owner = 'gun'] = cases[n - 1];
  p.setGameMode(layout === 'creative' ? GameMode.Creative : GameMode.Survival);
  p.teleport(at(-0.5), { rotation: { x: 0, y: 0 } });
  if (mode === 'on' || mode === 'drop') p.addTag(tag);
  else p.removeTag(tag);
  p.getComponent('minecraft:health').resetToMaxValue();
  await wait(14);
  if (world.getAllPlayers().length !== 1 || hp(p) < 18) throw Error('unsafe');
  const gun = p.dimension.spawnEntity(type('gun'), at(-5.5));
  const mark = p.dimension.spawnEntity(type('mark'), at(6.5));
  gun.setRotation({ x: 0, y: -90 });
  mark.setRotation({ x: 0, y: 90 });
  if (layout === 'taggedmark') mark.addTag(tag);
  const wall = layout === 'wall' ? 2 : layout === 'near' ? -3 : undefined;
  live = { p, n, kind, action, gun, mark, wall, tick: system.currentTick,
    shot: /** @type {import('@minecraft/server').Entity | undefined} */ (undefined),
    names: new Map([[gun.id, 'gun'], [p.id, 'player'], [mark.id, 'mark']]) };
  if (wall !== undefined) for (const y of [64, 65, 66])
    p.dimension.getBlock(at(wall, y, 0)).setType('minecraft:stone');
  report('begin', kind, mode, action, speed, layout, owner);
  state('start');
  await wait(3);
  const shot = p.dimension.spawnEntity(type(kind), at(-4.5, 65));
  live.shot = shot;
  live.names.set(shot.id, 'shot');
  const component = shot.getComponent('minecraft:projectile');
  if (owner === 'gun') component.owner = gun;
  component.shoot(at(speed, 0, 0));
  report('fire', loc(shot), xyz(shot.getVelocity()), label(component.owner));
  for (let i = 1; i <= (speed < 0.5 ? 40 : 24); i++) {
    await wait(1);
    if (i === 2 && (mode === 'add' || mode === 'drop')) {
      if (mode === 'add') p.addTag(tag);
      else p.removeTag(tag);
      state('switch');
    }
    if (shot.isValid) report('flight', loc(shot), xyz(shot.getVelocity()));
  }
  state('end');
  gun.nameTag = '§b#' + n + '  ' + kind + '  /  ' + action + '\n§fTag ' +
    (p.hasTag(tag) ? '§aON' : '§cOFF') + '§f   Player ' + hp(p) + ' / 20';
  mark.nameTag = '§fTarget ' + hp(mark) + ' / 40';
}

function prepare(p) {
  cleanup();
  p.setGameMode(GameMode.Creative);
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  world.gameRules.naturalRegeneration = false;
  for (const cmd of [
    'time set noon', 'gamerule dodaylightcycle false', 'weather clear', 'gamerule doweathercycle false',
    'hud @s hide all', 'fill -13 63 -12 14 63 16 smooth_stone',
    'fill -5 63 0 6 63 0 gray_concrete', 'fill -6 63 -1 -6 63 1 cyan_concrete',
    'fill -1 63 -1 -1 63 1 light_blue_concrete', 'fill 6 63 -1 6 63 1 lime_concrete',
    'fill 9 64 -3 9 68 3 stone'
  ]) p.runCommand(cmd);
  p.teleport(at(-0.5), { rotation: { x: 0, y: 0 } });
  p.runCommand('camera @s set minecraft:free pos -2 68 10 facing 0.5 65 0.5');
  ready = true;
  log('ready', cases.length);
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:passlight' || busy || !(e.sourceEntity instanceof Player) || world.getAllPlayers().length !== 1) return;
  const p = e.sourceEntity;
  const [op, from, to] = e.message.split(' ');
  if (op === 'start') { prepare(p); return; }
  if (!ready) return;
  if (op === 'flush') {
    for (let i = 0; i < 40; i++) log('padding', '-'.repeat(140));
    return;
  }
  if (op === 'clear') {
    cleanup();
    p.removeTag(tag);
    p.setGameMode(GameMode.Creative);
    p.getComponent('minecraft:health')?.resetToMaxValue();
    p.runCommand('camera @s clear');
    p.runCommand('hud @s reset');
    ready = false;
    return;
  }
  if (!['run', 'one'].includes(op)) return;
  const first = Number(from ?? 1), last = op === 'one' ? first : Number(to ?? cases.length);
  if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || first > last || last > cases.length) return;
  busy = true;
  try {
    for (let n = first; n <= last; n++) await run(p, n);
    log('done', first, last);
  } catch (err) {
    log('failed', String(err).split('\n')[0]);
    cleanup();
  } finally { busy = false; }
});
