import { system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const log = x => console.warn('[rideyaw] ' + JSON.stringify(x));
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const pos = (x, y, z) => ({ x, y, z });
const deg = n => +n.toFixed(4);
const orientation = e => [deg(e.getRotation().x), deg(e.getRotation().y)];
const aim = e => {
  const v = e.getViewDirection();
  return deg(Math.atan2(-v.x, v.z) * 180 / Math.PI);
};
const vehicle = (i, series = 'seat') => 'aw:yaw_' + series + '_' + i;
let kind = 'guest';
const variants = ['guest', 'locked', 'visual', 'head', 'match'];
const formats = ['fmt', 'edge', 'old'];
const matrix = ['pass', 'ride', ...formats, 'edgefix', 'oldfix'];
const entries = [];
const views = {
  base: [0, 137, 0], east: [-90, 137, 0], west: [90, -125, 0],
  wrap: [170, 0, 0], tilt: [30, -80, 45], zero: [0, 0, 0]
};
let busy = false;
function info(e) {
  const ride = e.getComponent('minecraft:rideable');
  const s = ride.getSeats()[0];
  const out = { lock: s.lockRiderRotation };
  try { out.turn = deg(s.seatRotation); } catch (err) { out.error = err.name; }
  return out;
}
function sample({ i, cart, rider }) {
  const a = cart.location, b = rider.location;
  return { i, cart: orientation(cart), rider: orientation(rider), aim: aim(rider),
    delta: [deg(b.x - a.x), deg(b.y - a.y), deg(b.z - a.z)],
    aboard: cart.getComponent('minecraft:rideable').getRiders()[0]?.id === rider.id,
    ...info(cart) };
}

async function setup(d, p, mode) {
  kind = mode;
  world.gameRules.sendCommandFeedback = false;
  d.runCommand('fill -17 63 -15 17 63 15 black_concrete');
  d.runCommand('time set noon');
  d.runCommand('gamerule dodaylightcycle false');
  if (p) {
    p.teleport(pos(0.5, 64, -12.5));
    p.runCommand('camera @s set minecraft:free pos 0.5 79 0.5 rot 90 0');
    p.runCommand('hud @s hide all');
  }
  await wait(8);
  clean(d);
  for (let i = 0; i < cfg.seats.length; i++) {
    const x = 0.5 + 5.5 * (i % 5 - 2), z = 0.5 + 5.5 * (Math.floor(i / 5) - 1);
    try {
      const series = formats.find(s => kind.startsWith(s)) ?? 'seat';
      const passenger = kind.endsWith('fix') ? 'locked' : matrix.includes(kind) ? 'guest' : kind;
      const cart = d.spawnEntity(vehicle(i, series), pos(x, 64, z));
      const rider = d.spawnEntity('aw:yaw_' + passenger, pos(x, 65, z));
      const ride = cart.getComponent('minecraft:rideable');
      cart.setRotation({ x: 0, y: 0 });
      rider.setRotation({ x: 0, y: 137 });
      const add = kind === 'ride'
        ? !!rider.runCommand('ride @s start_riding @e[type=' + vehicle(i) + ',c=1] teleport_rider').successCount
        : ride.addRider(rider);
      entries.push({ i, cart, rider });
      log({ kind, i, add, seat: info(cart) });
    } catch (err) { log({ kind, i, failure: String(err) }); }
  }
  await wait(10);
}
function clean(d) {
  entries.length = 0;
  for (const family of ['aw_guest', 'aw_seat']) {
    for (const e of d.getEntities({ location: pos(0, 64, 0), maxDistance: 24, families: [family] })) e.remove();
  }
}
async function pose(step) {
  const [yaw, look, pitch] = views[step];
  for (const { cart, rider } of entries) {
    cart.setRotation({ x: pitch, y: yaw });
    if (!matrix.includes(kind)) rider.setRotation({ x: 0, y: look });
  }
  await wait(26);
  for (const row of entries) log({ kind, step, ...sample(row) });
}

async function sweep(d, p) {
  await setup(d, p, 'locked');
  const start = system.currentTick;
  for (let n = 0; n < 72; n++) {
    const { i, cart, rider } = entries[n % entries.length];
    const yaw = ((n * 35 + 175) % 360) - 180;
    for (const e of entries) e.cart.setRotation({ x: 35, y: yaw });
    const prev = orientation(rider);
    const stamp = system.currentTick;
    const before = orientation(cart);
    await wait(1);
    const after = sample({ i, cart, rider });
    log({ sweep: n, before, prev, dt: system.currentTick - stamp, ...after,
      same: entries.filter(e => e.rider.getRotation().y === yaw).length });
  }
  log({ ticks: system.currentTick - start });
}

async function players(d, p) {
  clean(d);
  p.runCommand('camera @s clear');
  const point = pos(0.5, 64, 0.5);
  for (let i = 0; i < cfg.seats.length; i++) {
    p.teleport(pos(0.5, 64, -2.5), { rotation: { x: 0, y: 0 } });
    const cart = d.spawnEntity(vehicle(i), point);
    const ride = cart.getComponent('minecraft:rideable');
    const entry = { i, cart, rider: p };
    try {
      cart.setRotation({ x: 0, y: 0 });
      await wait(5);
      if (!ride.addRider(p)) throw Error('player mount ' + i);
      await wait(7);
      log({ player: 'mount', ...sample(entry) });
      for (const [phase, yaw, look] of [['right', 0, 137], ['left', 0, -125], ['turn', 90, null]]) {
        cart.setRotation({ x: 0, y: Number(yaw) });
        if (look !== null) p.setRotation({ x: 0, y: Number(look) });
        const immediate = orientation(p);
        await wait(10);
        log({ player: phase, immediate, ...sample(entry) });
      }
    } finally {
      ride.ejectRiders();
      cart.remove();
      await wait(4);
    }
  }
}

async function names(d) {
  clean(d);
  for (const group of ['body_rotation_locked_to_vehicle', 'rotation_locked_to_vehicle', 'baseline']) {
    for (let i = 0; i < cfg.revisions.length; i++) {
      const revision = cfg.revisions[i];
      const cart = d.spawnEntity(vehicle(0), pos(0.5, 64, 0.5));
      let rider;
      try {
        rider = d.spawnEntity('aw:yaw_' + group + '_' + i, pos(0.5, 65, 0.5));
        if (!cart.getComponent('minecraft:rideable').addRider(rider)) throw Error('add');
        await wait(3);
        cart.setRotation({ x: 0, y: -90 });
        rider.setRotation({ x: 0, y: 137 });
        await wait(5);
        log({ revision, group, ...sample({ i, cart, rider }) });
      } catch (err) {
        log({ revision, group, i, failure: err.name });
      } finally {
        if (rider?.isValid) rider.remove();
        cart.remove();
      }
    }
  }
}

let active, via;
async function control(d, p, step) {
  if (/^[prfeo]\d+$/.test(step) || step === 'off') {
    if (active?.cart.isValid) {
      active.cart.getComponent('minecraft:rideable').ejectRiders();
      active.cart.remove();
      active = undefined;
      await wait(4);
    }
    if (step === 'off') return;
    clean(d);
    const i = Number(step.slice(1));
    if (i >= cfg.seats.length) throw Error('unknown seat');
    p.teleport(pos(0.5, 64, -2.5), { rotation: { x: 0, y: 0 } });
    const series = formats.find(s => s.startsWith(step[0])) ?? 'seat';
    const cart = d.spawnEntity(vehicle(i, series), pos(0.5, 64, 0.5));
    cart.setRotation({ x: 0, y: 0 });
    await wait(6);
    active = { i, cart, rider: p };
    via = step[0];
    if (step[0] === 'r') {
      p.runCommand('ride @s start_riding @e[type=' + vehicle(i) + ',c=1] teleport_rider');
    } else if (!cart.getComponent('minecraft:rideable').addRider(p)) throw Error('mount ' + i);
    await wait(9);
    log({ control: 'mount', via, ...sample(active) });
    return;
  }
  if (!active || active.rider.id !== p.id) throw Error('mount first');
  if (step === 'spin') {
    active.cart.setRotation({ x: 0, y: 90 });
    await wait(10);
  }
  log({ control: step, via, ...sample(active) });
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:rideyaw' || busy) return;
  const server = e.sourceType === 'Server';
  const p = server ? undefined : e.sourceEntity;
  if (!server && p?.typeId !== 'minecraft:player') return;
  const d = world.getDimension('overworld');
  const step = e.message;
  let area = false;
  busy = true;
  try {
    if (server) {
      if (!['all', 'sweep', 'bounds', 'names'].includes(step)) return;
      area = !!d.runCommand('tickingarea add circle 0 64 0 2 aw_yaw true').successCount;
      if (!area) throw Error('no test area');
      await wait(40);
    }
    if (step === 'all') {
      for (const mode of variants) {
        await setup(d, p, mode);
        for (const s of Object.keys(views)) await pose(s);
      }
    } else if (step === 'bounds') {
      for (const mode of matrix) {
        await setup(d, p, mode);
        await pose('base');
        await pose('east');
      }
    } else if (variants.includes(step) || matrix.includes(step)) {
      await setup(d, p, step);
      await pose('base');
    } else if (step === 'sweep') await sweep(d, p);
    else if (step === 'names') await names(d);
    else if (step === 'players' && p) await players(d, p);
    else if (p && (/^[prfeo]\d+$/.test(step) || ['plus', 'minus', 'spin', 'off'].includes(step))) await control(d, p, step);
    else if (Object.hasOwn(views, step) && entries.length) await pose(step);
    else if (step === 'clean') clean(d);
    else return;
    log({ yawDone: step });
  } catch (err) {
    log({ failure: String(err), stack: err.stack });
  } finally {
    if (area) {
      clean(d);
      d.runCommand('tickingarea remove aw_yaw');
    }
    busy = false;
  }
});
