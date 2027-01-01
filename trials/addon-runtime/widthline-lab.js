import { Player, system, world } from '@minecraft/server';

const log = (...a) => console.warn('[widthline] ' + JSON.stringify([system.currentTick, ...a]));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const point = (x, y, z) => ({ x, y, z });
const round = value => +value.toFixed(4);
const xyz = p => [p.x, p.y, p.z].map(round);
const type = key => 'aw:widthline_' + key;
const offsets = [0, 0.49, 0.51, 0.54, 0.56, 0.59, 0.61, 0.64, 0.66, 0.69, 0.71, 0.74, 0.76, 0.79,
  0.81, 0.9, 1, 1.2, 1.45, 1.8, 2.45];
const options = ['absent', 'zero', 'small', 'one', 'two', 'large', 'scaled', 'contact',
  'classic', 'arrow', 'source', 'pushed', 'modern', 'thin'];
const boards = {
  small: ['small', 10], scaled: ['scaled', 10], near: ['scaled', 2], contact: ['contact', 10],
  source: ['source', 10], pushed: ['pushed', 10], modern: ['modern', 10], open: ['open', 10], family: ['family', 10]
};
const pellet = new Map(), bodies = new Map();
let busy = false, ready = false, group = 0;
const actors = [];

function box(e) {
  if (!e?.isValid) return null;
  const { center, extent } = e.getAABB();
  return [round(center.y - e.location.y), round(2 * extent.x), round(2 * extent.y), round(2 * extent.z)];
}
function clear() {
  bodies.clear();
  pellet.clear();
  for (const e of actors) if (e.isValid) e.remove();
  actors.length = 0;
}
function prepare(p) {
  clear();
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const c of ['gamemode creative', 'difficulty normal', 'time set noon', 'gamerule dodaylightcycle false',
    'weather clear', 'gamerule doweathercycle false', 'hud @s hide all', 'fill -24 63 -10 24 63 15 smooth_stone'])
    p.runCommand(c);
  p.teleport(point(0.5, 64, 13.5));
  p.runCommand('camera @s set minecraft:free pos 0.5 72 11 facing 0.5 64 1');
  ready = true;
  log('ready');
}

world.afterEvents.projectileHitEntity.subscribe(e => {
  const shot = pellet.get(e.projectile.id);
  if (!shot) return;
  const target = e.getEntityHit().entity;
  const other = target && bodies.get(target.id);
  shot.hits.push([system.currentTick - shot.tick, other?.i ?? -1, xyz(e.location)]);
});
world.afterEvents.projectileHitBlock.subscribe(e => {
  const shot = pellet.get(e.projectile.id);
  if (shot) shot.blocks.push([system.currentTick - shot.tick, xyz(e.location)]);
});
world.afterEvents.entityHurt.subscribe(e => {
  const row = bodies.get(e.hurtEntity.id);
  if (row) row.hurt.push([system.currentTick - row.tick, round(e.damage), e.damageSource.cause,
    pellet.get(e.damageSource.damagingProjectile?.id)?.i ?? -1]);
});

async function run(p, key, distance, values, mode, target = 'dummy', speed = 1) {
  clear();
  await wait(2);
  const d = p.dimension;
  const board = mode === 'board', vertical = mode === 'height';
  const rows = values.map((gap, i) => {
    const x = 0.5 + (i - 3) * (board ? 3 : 6);
    const body = d.spawnEntity(target.startsWith('minecraft:') ? target : type(target), point(x, 64, 0.5));
    body.setRotation({ x: 0, y: 0 });
    actors.push(body);
    const state = { i, x, gap, body, hits: [], blocks: [], hurt: [], tick: 0, shot: undefined,
      born: null, moved: null, drift: 0, shift: 0 };
    bodies.set(body.id, state);
    return state;
  });
  await wait(3);
  log('group', ++group, mode, key, distance, target, speed, box(rows[0].body));
  if (mode === 'known') log('health', group, rows.map(r => r.body.getComponent('minecraft:health').currentValue));
  for (const r of rows) {
    if (mode === 'known') r.body.teleport(point(r.x, 64, 0.5));
    const y = vertical ? 66 + r.gap : mode === 'known' ? 64.45 : 65;
    const source = point(r.x + (vertical ? 0 : r.gap), y, 0.5 + distance);
    const shot = d.spawnEntity(type(key), source);
    r.shot = shot;
    actors.push(shot);
    r.tick = system.currentTick;
    r.born = box(shot);
    pellet.set(shot.id, r);
    shot.getComponent('minecraft:projectile').shoot(point(0, 0, -speed));
  }
  const until = Math.ceil((distance + 2) / speed) + 2;
  for (let tick = 1; tick <= until; tick++) {
    await wait(1);
    for (const r of rows) {
      if (tick === 1) r.moved = box(r.shot);
      const at = r.body.location;
      r.shift = Math.max(r.shift, Math.hypot(at.x - r.x, at.z - 0.5));
      if (mode === 'known') r.body.teleport(point(r.x, 64, 0.5));
      if (r.shot.isValid) r.drift = Math.max(r.drift, Math.abs(r.shot.location.x - r.x - (vertical ? 0 : r.gap)));
    }
  }
  for (const r of rows) {
    const hp = round(r.body.getComponent('minecraft:health').currentValue);
    const xyzEnd = r.shot.isValid ? xyz(r.shot.location) : null;
    log('lane', group, r.i, r.gap, r.born, r.moved, r.hits, r.hurt, hp,
      round(r.shift), round(r.drift), r.blocks, xyzEnd);
    if (board) {
      const hit = hp < 40 ? 'lime_concrete' : r.hits.length ? 'yellow_concrete' : 'gray_concrete';
      d.getBlock(point(r.x, 63, 2)).setType('minecraft:' + hit);
      d.getBlock(point(r.x, 63, 3)).setType(r.shift > 0.02 ? 'minecraft:purple_concrete' : 'minecraft:white_concrete');
    }
    if (r.shot.isValid) r.shot.remove();
  }
  if (!board) clear();
}
async function sweep(p, key, distance, axis = 'width', target = 'dummy', speed = 1, values = offsets) {
  for (let i = 0; i < values.length; i += 7)
    await run(p, key, distance, values.slice(i, i + 7), axis, target, speed);
}
async function grid(p) {
  for (const key of options) await sweep(p, key, 10);
  for (let d = 2; d <= 9; d++) await sweep(p, 'scaled', d, 'range');
  for (const speed of [0.5, 2]) await sweep(p, 'scaled', 6, 'speed', 'dummy', speed);
  for (const key of ['small', 'scaled', 'modern']) {
    await sweep(p, key, 10, 'mirror', 'dummy', 1, offsets.map(x => -x));
    await sweep(p, key, 10, 'height', 'dummy', 1, [0, 0.1, 0.25, 0.29, 0.31, 0.6, 1.2]);
  }
  for (const [target, edge] of Object.entries({ slim: 0.6, wide: 1.3 }))
    await sweep(p, 'scaled', 10, 'body', target, 1, [0, edge - 0.25, edge - 0.1, edge - 0.01, edge + 0.01, edge + 0.1, edge + 0.5]);
  log('done', group);
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:widthline' || busy || !(e.sourceEntity instanceof Player)) return;
  const op = e.message, p = e.sourceEntity;
  busy = true;
  try {
    if (op === 'start') { prepare(p); return; }
    if (!ready) return;
    if (op === 'run') await grid(p);
    else if (op === 'edge') {
      for (const key of ['small', 'scaled', 'classic', 'modern']) for (const distance of [2, 6, 10]) {
        const center = distance === 2 ? 0.5 : distance === 6 ? 0.7 : 0.8;
        for (const sign of [1, -1]) {
          const gaps = [-0.011, -0.005, -0.001, 0, 0.001, 0.005, 0.011];
          await sweep(p, key, distance, 'edge', 'dummy', 1,
            gaps.map(delta => round(sign * (center + delta))));
        }
      }
      log('done', group);
    }
    else if (op === 'known') {
      for (const key of ['source', 'named', 'pig', 'family', 'full', 'ghost', 'open'])
        for (const target of ['dummy', 'flame', 'blazelike', 'piglike', 'minecraft:blaze', 'minecraft:pig'])
          await run(p, key, 10, [0, 0, 0, 0, 0, 0, 0], 'known', target);
      log('done', group);
    }
    else if (op === 'compare') {
      for (const key of ['source', 'pushed', 'open', 'family', 'full', 'short', 'still'])
        for (const target of ['dummy', 'flame']) await sweep(p, key, 10, 'filter', target);
      log('done', group);
    }
    else if (Object.hasOwn(boards, op)) {
      const [key, distance] = boards[op];
      await run(p, key, distance, [0, 0.49, 0.6, 0.75, 0.79, 0.81, 1.2], 'board');
    } else if (op === 'flush') {
      for (let i = 0; i < 48; i++) log('padding', '-'.repeat(138));
    } else if (op === 'clear') {
      clear();
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
      ready = false;
    }
  } catch (err) {
    log('failed', op, String(err).split('\n')[0]);
    clear();
  } finally { busy = false; }
});
