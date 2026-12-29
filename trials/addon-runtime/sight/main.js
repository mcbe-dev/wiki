import { system, world } from '@minecraft/server';

const wait = n => new Promise(resolve => system.runTimeout(resolve, n));
const log = (kind, data) => console.warn('AW sight ' + JSON.stringify({ kind, ...data }));
const round = value => +value.toFixed(3);
const area = 'sight:strip';
const sampleNames = ['close', 'watch', 'blind'];
let lane, active, busy = false, wallUp = false;
const cast = new Set();

function spawn(name, dz, dx = 0, dy = 0) {
  const e = lane.d.spawnEntity('sight:' + name, lane.pos(dz, dx, dy));
  cast.add(e);
  return e;
}
function purge() {
  for (const e of cast) if (e.isValid) e.remove();
  cast.clear();
  if (wallUp) wall(false);
}

async function pin() {
  const mgr = world.tickingAreaManager;
  const { d, at } = lane;
  const opts = { dimension: d, from: at(-4, -5, -1), to: at(105, 5, 4) };
  if (mgr.hasTickingArea(area) || !mgr.hasCapacity(opts)) throw Error('Need a fresh test area.');
  await mgr.createTickingArea(area, opts);
  const loaded = mgr.getTickingArea(area);
  log('pin', { count: loaded.chunkCount, ready: loaded.isFullyLoaded });
}

function unpin() {
  const mgr = world.tickingAreaManager;
  if (mgr.hasTickingArea(area)) mgr.removeTickingArea(area);
}

function reset(p) {
  p.runCommand('camera @s clear');
  p.teleport(lane.pos(0), { rotation: { x: 0, y: 0 }, keepVelocity: false });
  p.clearVelocity();
}

async function setup(p) {
  if (lane || world.getAllPlayers().length !== 1) throw Error('Use a fresh single-player test world.');
  const d = p.dimension, loc = p.location;
  const x = Math.floor(loc.x / 16) * 16 + 8, z = Math.floor(loc.z / 16) * 16 + 5, y = Math.floor(loc.y) + 6;
  const at = (dz, dx = 0, dy = 0) => ({ x: x + dx, y: y + dy, z: z + dz });
  const pos = (dz, dx = 0, dy = 0) => at(dz + 0.5, dx + 0.5, dy);
  lane = { d, at, pos, player: p.id };
  log('initial', { loaded90: d.isChunkLoaded(at(90)), mode: p.getGameMode(), difficulty: world.getDifficulty() });
  await pin();
  const floor = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 105; j++) for (let h = -1; h <= 3; h++) {
    const b = d.getBlock(at(j, i, h));
    if (!b?.isAir) throw Error('Only build above a clear flat world.');
    if (h === -1) floor.push([b, j % 10 === 0 ? 'yellow_concrete' :
      Math.abs(i) === 4 ? 'cyan_concrete' : i === 0 ? 'white_concrete' : 'light_gray_concrete']);
  }
  for (const [b, id] of floor) b.setType('minecraft:' + id);
  reset(p);
  p.sendMessage('Lookout ready. Stay still. Run /scriptevent sight:test scan');
}

function wall(up) {
  const blocks = [];
  for (let dx = -4; dx <= 4; dx++) for (let dy = 0; dy <= 3; dy++) {
    const b = lane.d.getBlock(lane.at(44, dx, dy));
    if (b.typeId !== (up ? 'minecraft:air' : 'minecraft:blue_concrete')) throw Error('Wall site changed.');
    blocks.push(b);
  }
  for (const b of blocks) b.setType(up ? 'minecraft:blue_concrete' : 'minecraft:air');
  wallUp = up;
}

function state(e, p) {
  if (!e?.isValid) return null;
  const a = e.location, b = p.location;
  return { awake: e.getProperty('sight:awake'), seen: e.getProperty('sight:seen'), lock: e.getProperty('sight:lock'),
    distance: round(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)) };
}

world.afterEvents.entityHurt.subscribe(({ hurtEntity, damageSource, damage }) => {
  if (active && damageSource.damagingEntity?.id === active.id && hurtEntity.id === lane.player && !active.hit) {
    active.hit = { tick: system.currentTick - active.start, damage: round(damage) };
  }
});

async function test(p, stage, name, distance, ticks, screen = false, dy = 0) {
  if (screen) wall(true);
  const e = spawn(name, distance, 0, dy);
  const start = system.currentTick;
  const head = round(p.getHeadLocation().y - p.location.y);
  active = { start, id: e.id };
  const before = state(e, p);
  const changes = [], path = [];
  let held = 0, previous = false, first = null, sampled = 0, sneaking = 0, maxDrift = 0;
  try {
    for (let i = 1; i <= ticks; i++) {
      await wait(1);
      const status = state(e, p);
      if (!status) throw Error('Missing test actor ' + name);
      sampled++;
      if (p.isSneaking) sneaking++;
      const origin = lane.pos(0), here = p.location;
      if (!active.hit) maxDrift = Math.max(maxDrift, Math.hypot(here.x - origin.x, here.y - origin.y, here.z - origin.z));
      if (status.lock) held++;
      if (status.seen && first === null) first = i;
      if (status.lock !== previous) changes.push(i);
      previous = status.lock;
      if (i === 1 || i % 20 === 0) path.push([i, status.distance]);
      if (active.hit) break;
    }
    log('row', { stage, name, distance, dy, head, screen, mode: p.getGameMode(), sampled, first, held, changes,
      sneaking, maxDrift: round(maxDrift), before, after: state(e, p), hit: active.hit ?? null, path });
  } finally {
    active = undefined;
    purge();
  }
}

async function scan(p) {
  for (const [name, distance = 90, screen] of [
    ['close', 8], ['watch'], ['close'], ['short'], ['base'], ['radius'], ['narrow'], ['uncapped'],
    ['exact', 89.9], ['exact'], ['exact', 90.1], ['watch', 96], ['watch', 96.1],
    ['path'], ['blind'], ['watch', 90, true], ['blind', 90, true],
  ]) await test(p, 'scan', name, distance, 60, screen);
}

async function route(p) {
  for (const name of ['watch', 'sprint', 'patrol', 'chase']) await test(p, 'route', name, 90, 100);
}

async function edges(p) {
  for (const [name, distance, dy = 0] of [
    ['close', 15.91], ['close', 15.92], ['exact', 89.98], ['exact', 89.985], ['exact', 89.986], ['exact', 89.99],
    ['hover', 90], ['hover', 90, 1.62], ['hover', 90.01, 1.62], ['hover', 89.99, 1.62],
    ['fence', 89.98], ['fence', 90],
  ]) await test(p, 'edge', name, distance, 60, false, dy);
}

async function suspend(p) {
  const e = spawn('wait', 90);
  const near = spawn('wait', 8);
  const read = () => ({ loaded90: lane.d.isChunkLoaded(lane.at(90)), far: state(e, p), near: state(near, p) });
  const before = read();
  unpin();
  await wait(120);
  const unpinned = read();
  await pin();
  await wait(120);
  const actors = lane.d.getEntities({ type: 'sight:wait', location: lane.pos(90), maxDistance: 2 });
  for (const other of actors) cast.add(other);
  log('suspend', { before, unpinned, after: read(), matches: actors.length, restored: state(actors[0], p) });
  purge();
}

async function show(p, distance, screen) {
  if (screen) wall(true);
  const actors = sampleNames.map((name, i) => spawn(name, distance, 2 - 2 * i));
  await wait(45);
  const { x, y, z } = lane.pos(distance);
  p.runCommand('camera @s set minecraft:free pos ' + [x, y + 2.2, z - 4.9].join(' ') + ' facing ' + [x, y + 0.8, z].join(' '));
  log('show', { distance, screen, mode: p.getGameMode(), states: actors.map((e, i) => [sampleNames[i], state(e, p)]) });
}

system.afterEvents.scriptEventReceive.subscribe(async ({ id, message, sourceEntity: p }) => {
  if (id !== 'sight:test' || p?.typeId !== 'minecraft:player' || busy) return;
  busy = true;
  try {
    const step = message.trim();
    if (step === 'build') return await setup(p);
    if (p.id !== lane?.player || p.dimension.id !== lane.d.id) throw Error('Run /scriptevent sight:test build first.');
    reset(p);
    purge();
    await wait(6);
    if (step === 'scan') await scan(p);
    else if (step === 'edge') await edges(p);
    else if (step === 'route') await route(p);
    else if (step === 'chase') await test(p, step, 'chase', 90, 600);
    else if (step === 'pause') await suspend(p);
    else if (step === 'mode') await test(p, step, 'watch', 90, 60);
    else if (step === 'crouch') {
      for (const name of ['watch', 'steady']) await test(p, step, name, 90, 60);
    } else if (['near', 'far', 'wall'].includes(step)) await show(p, step === 'near' ? 8 : 90, step === 'wall');
    else if (step === 'finish') unpin();
    else throw Error('Unknown stage.');
    log('done', { step, pinned: world.tickingAreaManager.hasTickingArea(area) });
    p.sendMessage('Lookout complete: ' + step);
  } catch (error) {
    purge();
    log('error', { error: String(error) });
    p.sendMessage(String(error));
  } finally {
    busy = false;
  }
});
