import { GameMode, Player, system, world } from '@minecraft/server';

// Columns: projectile, first panel, shooter, layout, speed. Defaults below.
/** @type {Array<[string, string?, string?, string?, number?]>} */
export const cases = [
  ['plain', 'none'], ['plain'], ['pass'], ['bare'], ['peerName'], ['family'], ['wrong'], ['pair'],
  ['plain', 'peer'], ['pass', 'peer'], ['peerName', 'peer'],
  ['plain', 'spare'], ['pass', 'spare'], ['wrong', 'spare'], ['pair', 'spare'],
  ['plain', 'pig'], ['pigPass', 'pig'], ['pass', 'pig'],
  ['plain', 'proxy'], ['proxyName', 'proxy'], ['pigPass', 'proxy'], ['pass', 'proxy'],
  ['plainClassic'], ['classic'], ['fire'], ['firePass'], ['snow'], ['snowPass'],
  ['firePig', 'pig'], ['fireProxy', 'proxy'], ['firePig', 'proxy'], ['fireClassic'],
  ['f40'], ['f26'], ['gate16Pass', 'gate16'], ['gate40Pass', 'gate40'], ['gate26Pass', 'gate26'],
  ['both40', 'gate40'], ['both26', 'gate26'],
  ['plain', 'mute'], ['strict', 'mute'], ['drop', 'mute'], ['snow', 'mute'], ['fire', 'mute'],
  ['plain', 'team'], ['plain', 'team', 'pink'], ['snow', 'team'], ['snow', 'team', 'pink'],
  ['filter'], ['drop'], ['dropPass'], ['all'],
  ['pass', 'shutter', 'pink'], ['pass', 'shutter', 'none'], ['plain', 'shutter', 'none'],
  ['plain', 'shutter', 'blue', 'orbit'], ['pass', 'shutter', 'blue', 'orbit'],
  ['pass', 'shutter', 'blue', 'twin'], ['pass', 'shutter', 'blue', 'spare'],
  ['pair', 'shutter', 'blue', 'spare'], ['pass', 'shutter', 'blue', 'wall'],
  ['skip', 'proxy', 'blue', 'twin', 0.35], ['skip', 'proxy', 'blue', 'twin', 0.7],
  ['skip', 'proxy', 'blue', 'twin', 1.4],
  ['plain', 'shutter', 'closed'], ['pass', 'shutter', 'open'], ['pass', 'shutter', 'red'],
  ['firePass', 'shutter', 'flame'], ['snowPass', 'shutter', 'light'],
  ['dropPass', 'shutter', 'gate'], ['skip', 'proxy', 'check', 'twin'],
  ['f40plain'], ['f40n'], ['f26plain'], ['f26n'], ['oldpig', 'pig'],
  ['plain', 'alias'], ['aliasPass', 'alias'], ['pigPass', 'alias'], ['aliasPass', 'pig'], ['aliasPass', 'proxy'],
  ['proxyStrict', 'proxy'], ['pigPass', 'proxy', 'blue', 'wall'], ['pigPass', 'proxy', 'blue', 'twin'],
  ['pigPass', 'proxy', 'pink'], ['pigPass', 'proxy', 'none'], ['pigPass', 'proxy', 'blue', 'orbit'],
  ['pigPass', 'proxy', 'proxyGun'], ['firePig', 'proxy', 'proxyFire'],
  ['many'], ['many', 'mute'], ['many', 'token'], ['signal', 'token'], ['signalOnce', 'token'],
  ['signalSnow', 'token'], ['signalBall', 'token'], ['signalDrop', 'token'],
  ['many', 'badge'], ['signal', 'badge'], ['signalOnce', 'badge'],
  ['signalSnow', 'badge'], ['signalBall', 'badge'], ['signalDrop', 'badge'],
  ['signal', 'token', 'allow'], ['many', 'token', 'deny'],
  ['signal', 'badge', 'allow'], ['many', 'badge', 'deny'],
  ['signal', 'token', 'blue', 'orbit'], ['signal', 'badge', 'blue', 'orbit'],
  // A second pass holds the projectile constant and changes only who fired it.
  ['signalBall', 'team'], ['signalBall', 'team', 'pink'], ['signalBall', 'team', 'none'],
  ['signalArrow', 'team'], ['signalArrow', 'team', 'pink'], ['signalArrow', 'team', 'none'],
  ['signal', 'team'], ['signal', 'team', 'pink'],
  ['signalBall', 'team', 'allyBall'], ['signalBall', 'team', 'foeBall'],
  ['signalArrow', 'team', 'allyArrow'], ['signalArrow', 'team', 'foeArrow'],
  ['signalSnow', 'team', 'allySnow'], ['signalSnow', 'team', 'foeSnow'],
  ['signal', 'token', 'pink'], ['signal', 'token', 'none'], ['signal', 'token', 'blue', 'twin'],
  ['signal', 'token', 'blue', 'wall'], ['signalArrow', 'token'],
  // The optional, non-terrain-breaking effect is confined to the disposable range.
  ['flare', 'token'], ['arm2', 'token'], ['arm6', 'token'], ['arm9', 'token'], ['arm12', 'token'],
  ['arm9', 'token', 'blue', 'line', 0.35], ['arm9', 'token', 'blue', 'line', 1.4],
  ['arm9', 'token', 'blue', 'orbit'], ['arm9', 'token', 'blue', 'wall'],
  ['arm9', 'token', 'blue', 'twin'], ['arm9', 'token', 'blue', 'near'],
  ['flare', 'token', 'spark'], ['arm6', 'token', 'shortFuse'], ['arm9', 'token', 'lateFuse'],
  ['passFlare', 'proxy'], ['passFlare', 'proxy', 'blue', 'orbit'], ['passFlare', 'proxy', 'blue', 'wall'],
  ['passFlare', 'shutter'], ['passFlare', 'proxy', 'lightGate'],
  ['signalBall', 'team', 'blue', 'orbit'], ['signalArrow', 'team', 'blue', 'orbit'],
  ['signal', 'token', 'blue', 'line', 1.4], ['signal', 'token', 'blue', 'line', 0.35],
  ['barePig', 'pig'], ['barePig', 'proxy'], ['aliasPass', 'proxy', 'aliasGun'],
  // Walls can register even when the projectile continues through them.
  ['stick', 'token'], ['stick', 'token', 'blue', 'wall'], ['stick', 'token', 'blue', 'near'],
  ['stick', 'token', 'marked'], ['unmarked', 'token', 'blank'],
  ['signalArrow', 'team', 'blue', 'wall'], ['stickArrow', 'team', 'blue', 'wall'],
  ['stickArrow', 'team', 'blue', 'near'], ['stickArrow', 'team'], ['stickArrow', 'team', 'pink'],
  ['stickArrow', 'team', 'none'], ['stickArrow', 'team', 'allyStick'], ['stickArrow', 'team', 'foeStick'],
  ['stickArrow', 'team', 'blue', 'twin'], ['stickArrow', 'team', 'blue', 'orbit'],
  ['stickArrow', 'team', 'blue', 'wall', 0.35], ['stickArrow', 'team', 'blue', 'wall', 1.4],
  ['stopEarly', 'team'], ['stickArrow', 'team', 'blue', 'line', 0.35],
  ['stickArrow', 'team', 'blue', 'line', 1.4], ['stickSnow', 'team', 'allyStickSnow'],
  ['stickSnow', 'team', 'foeStickSnow'], ['stickSnow', 'token', 'blue', 'wall'],
  ['stickBall', 'team'], ['stickBall', 'team', 'blue', 'wall'],
  ['filterOther', 'token'], ['filterOther', 'token', 'blue', 'wall'],
  ['filterTarget', 'token'], ['filterTarget', 'token', 'blue', 'wall']
];

const identifier = k => k === 'shutter' ? 'aw:shutter' : k === 'peer' ? 'peer:shutter'
  : k === 'pig' ? 'minecraft:pig' : k === 'alias' ? 'aw:pig' : 'aw:sg_' + k.toLowerCase();
const point = (x, y = 64, z = 0.5) => ({ x, y, z });
const round = n => Number(n.toFixed(3));
const xyz = p => p && [p.x, p.y, p.z].map(round);
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const log = (...row) => console.warn('[shutter] ' + JSON.stringify([system.currentTick, ...row]));
const safe = fn => { try { return fn(); } catch { return undefined; } };
const hp = e => e?.isValid ? e.getComponent('minecraft:health')?.currentValue : null;
const loc = e => e?.isValid ? xyz(e.location) : null;
/** @typedef {import('@minecraft/server').Entity} Actor */
let live, busy = false;
const label = e => !e ? 'none' : live?.names.get(safe(() => e.id)) ?? safe(() => e.typeId) ?? 'expired';
const owner = e => label(safe(() => e.getComponent('minecraft:projectile').owner));
const report = (...detail) => log(live.index, system.currentTick - live.tick, ...detail);

function cleanup() {
  const prev = live;
  live = undefined;
  if (!prev) return;
  for (const entity of prev.actors) if (entity?.isValid) entity.remove();
  if (prev.wall !== undefined) for (const y of [64, 65, 66])
    prev.d.getBlock(point(prev.wall, y, 0)).setType('minecraft:air');
}

function register(e, name) {
  live.names.set(e.id, name);
  live.actors.push(e);
  return e;
}

function read(stage) {
  const { front, second, target, shooter, shot } = live;
  const bodies = [front, second, target, shooter];
  report(stage, bodies.map(hp), bodies.map(loc), loc(shot), owner(shot));
}
function track(stage) {
  const { shot, front, ammo } = live;
  const sealed = (ammo === 'skip' || ammo.startsWith('arm')) && shot?.isValid
    ? safe(() => shot.getProperty('aw:sealed')) : null;
  report(stage, loc(shot), shot?.isValid ? xyz(shot.getVelocity()) : null, owner(shot), loc(front), sealed);
}

world.afterEvents.entitySpawn.subscribe(({ entity }) => {
  if (!live?.auto || entity.typeId !== identifier(live.ammo)) return;
  const shot = register(entity, 'shot');
  live.shot = shot;
  live.firedAt = system.currentTick;
  track('automatic');
});
world.afterEvents.entityHurt.subscribe(({ hurtEntity, damage, damageSource }) => {
  if (!live || !live.names.has(hurtEntity.id)) return;
  report('hurt', label(hurtEntity), round(damage), damageSource.cause,
    label(damageSource.damagingEntity), label(damageSource.damagingProjectile));
});
world.afterEvents.projectileHitEntity.subscribe(e => {
  if (!live) return;
  report('hit', label(safe(() => e.getEntityHit().entity)), xyz(e.location),
    label(e.projectile), label(e.source), owner(e.projectile));
});
world.afterEvents.projectileHitBlock.subscribe(e => {
  if (!live) return;
  report('block', safe(() => e.getBlockHit().block.typeId), xyz(e.location), label(e.projectile), label(e.source));
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
  if (live && ['aw:seal', 'aw:flare'].includes(eventId)) report('event', eventId, label(entity), loc(entity));
});
world.afterEvents.explosion.subscribe(e => {
  if (live) report('burst', label(e.source), e.getImpactedBlocks().length);
});

async function run(d, index) {
  cleanup();
  await wait(2);
  const [ammo, panel = 'shutter', sender = 'blue', layout = 'line', speed = 0.7] = cases[index - 1];
  const auto = !['blue', 'pink', 'none'].includes(sender);
  live = { d, index, ammo, panel, auto, layout, tick: system.currentTick, actors: [], names: new Map(),
    wall: layout === 'wall' ? 2 : layout === 'near' ? -3 : undefined,
    front: /** @type {Actor | undefined} */ (undefined), second: /** @type {Actor | undefined} */ (undefined),
    target: /** @type {Actor | undefined} */ (undefined), shooter: /** @type {Actor | undefined} */ (undefined),
    shot: /** @type {Actor | undefined} */ (undefined), firedAt: -1 };
  report('begin', ammo, panel, sender, layout, speed);
  const spawn = (kind, x, name) => {
    const e = register(d.spawnEntity(identifier(kind), point(x)), name);
    e.setRotation({ x: 0, y: name === 'shooter' ? -90 : 90 });
    return e;
  };
  if (live.wall !== undefined) for (const y of [64, 65, 66])
    d.getBlock(point(live.wall, y, 0)).setType('minecraft:stone');
  if (panel !== 'none') live.front = spawn(panel, -0.5, 'front');
  if (layout === 'spare' || layout === 'twin')
    live.second = spawn(layout === 'twin' ? panel : 'spare', 3.5, 'second');
  live.target = spawn('target', 6.5, 'target');
  live.shooter = spawn(sender === 'none' ? 'blue' : sender, -5.5, 'shooter');
  read('start');
  const until = auto ? 55 : speed < 0.5 ? 43 : 26;
  for (let i = 1; i <= until; i++) {
    await wait(1);
    if (panel === 'pig' && live.front?.isValid) live.front.teleport(point(-0.5));
    if (layout === 'orbit') {
      const a = (i - 9) * 0.067;
      live.front?.teleport(point(-5.5 + 5 * Math.cos(a), 64, 0.5 + 5 * Math.sin(a)));
    }
    if (!auto && i === 4) {
      const height = panel === 'pig' ? 64.5 : 65;
      const shot = register(d.spawnEntity(identifier(ammo), point(-4.5, height)), 'shot');
      const c = shot.getComponent('minecraft:projectile');
      if (sender !== 'none') c.owner = live.shooter;
      c.shoot(point(speed, 0, 0));
      live.shot = shot;
      live.firedAt = system.currentTick;
      track('script');
    }
    if (live.shot?.isValid && system.currentTick > live.firedAt) track('flight');
  }
  read('end');
}

function view(player, wide = false) {
  player.runCommand('camera @s set minecraft:free pos ' + (wide ? '0 73 14' : '-2 69 10') + ' facing 0.5 65 0.5');
}
function prepare(player) {
  cleanup();
  player.setGameMode(GameMode.Creative);
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const cmd of [
    'gamerule mobgriefing false', 'gamerule dofiretick false', 'time set noon',
    'gamerule dodaylightcycle false', 'weather clear', 'gamerule doweathercycle false',
    'hud @s hide all', 'fill -13 63 -12 14 63 16 smooth_stone',
    'fill -5 63 0 6 63 0 gray_concrete', 'fill -6 63 -1 -6 63 1 cyan_concrete',
    'fill -1 63 -1 -1 63 1 light_blue_concrete', 'fill 6 63 -1 6 63 1 lime_concrete',
    'fill 9 64 -3 9 68 3 stone'
  ]) player.runCommand(cmd);
  player.teleport(point(0.5, 64, 13.5), { rotation: { x: 0, y: 180 } });
  view(player);
  log('ready', cases.length);
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:shutter' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  const [op, from, to] = e.message.split(' ');
  if (op === 'start') { prepare(p); return; }
  if (op === 'flush') {
    for (let i = 0; i < 40; i++) log('padding', '-'.repeat(140));
    return;
  }
  if (op === 'view' || op === 'wide') { view(p, op === 'wide'); return; }
  if (op === 'clear') {
    cleanup();
    p.runCommand('camera @s clear');
    p.runCommand('hud @s reset');
    return;
  }
  if (!['run', 'one'].includes(op)) return;
  busy = true;
  try {
    const first = Number(from ?? 1);
    const last = op === 'one' ? first : Number(to ?? cases.length);
    if (!Number.isInteger(first) || !Number.isInteger(last) || first < 1 || first > last || last > cases.length) return;
    for (let i = first; i <= last; i++) {
      try {
        await run(p.dimension, i);
      } catch (error) {
        log(i, 'failed', String(error).split('\n')[0]);
        cleanup();
      }
    }
    log('done', first, last);
  } finally {
    busy = false;
  }
});
