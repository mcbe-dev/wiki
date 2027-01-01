// Disposable flat test worlds only. Replaces a 23 x 20 x 4 region above the floor.
import { EntityTypes, Player, system, world } from '@minecraft/server';
import { guides, colors, limits } from './guide.js';

const note = (...data) => world.sendMessage('TB ' + JSON.stringify([system.currentTick, ...data]));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const point = (x, z) => ({ x: x + 0.5, y: -60, z: z + 0.5 });
const round = x => Math.round(x * 1000) / 1000;
const coord = ({ x, y, z }) => [round(x), round(y), round(z)];
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
let busy = false;
async function prepare(p) {
  guides.leave(p.id);
  for (const c of ['gamerule sendcommandfeedback false', 'difficulty peaceful', 'time set noon',
    'weather clear', 'gamerule dodaylightcycle false', 'tp @s 8.5 -60 0.5 0 12']) p.runCommand(c);
  await wait(14);
  p.runCommand('fill 1 -60 1 23 -57 20 air');
  await wait(4);
}
async function brake(p) {
  const lanes = [];
  const d = p.dimension;
  const start = system.currentTick;
  try {
    for (let i = 0; i < 3; i++) {
      const z = 3 + 5 * i;
      const id = 'trailbell:brake' + i;
      const present = !!EntityTypes.get(id);
      note('brake', 'registered', i, present);
      if (!present) continue;
      const pin = d.spawnEntity('trailbell:goal' + i, point(19, z));
      try {
        const guide = d.spawnEntity(id, point(3, z));
        lanes.push({ index: i, pin, guide, tick: -1, x: 0 });
      } catch (err) {
        pin.remove();
        note('brake', 'failed', i, String(err).slice(0, 100));
      }
    }
    for (let n = 0; n <= 270; n++) {
      const t = system.currentTick - start;
      for (let i = 0; i < lanes.length; i++) {
        const lane = lanes[i];
        const x = round(lane.guide.location.x);
        if (lane.tick < 0 && x >= 6) {
          lane.tick = t;
          lane.x = x;
          lane.pin.remove();
          note('brake', 'removed', lane.index, t, x);
        }
        if (lane.tick >= 0 && [10, 40, 80].includes(t - lane.tick)) {
          note('brake', 'coast', lane.index, t - lane.tick, x, round(x - lane.x));
        }
      }
      if (lanes.every(l => l.tick >= 0 && t - l.tick >= 80)) break;
      await wait(1);
    }
  } finally {
    for (const { guide, pin } of lanes) {
      if (guide.isValid) guide.remove();
      if (pin.isValid) pin.remove();
    }
  }
}
async function measure(p, key) {
  const d = p.dimension;
  const wall = key === 'wall' || key === 'deny';
  if (wall) p.runCommand('fill 8 -60 6 8 -58 10 stone');
  if (key === 'ring') {
    for (const c of ['12 -60 7 12 -58 9', '14 -60 7 14 -58 9', '13 -60 7 13 -58 7', '13 -60 9 13 -58 9']) {
      p.runCommand('fill ' + c + ' stone');
    }
  }
  const used = colors.slice(0, key === 'cross' ? 2 : 1);
  const send = (i, x, z) => {
    const v = point(x, z);
    note(key, 'input', i, coord(v), guides.point(p, used[i], v, system.currentTick));
  };
  send(0, 3, used.length === 2 ? 6 : 8);
  if (used.length === 2) send(1, 14, 11);
  await wait(10);
  const agents = used.map(c => {
    const job = guides.find(d, c);
    return { job, id: job.guide.id, prev: job.guide.location, maxStep: 0, broken: false, hit: false };
  });
  const start = system.currentTick;
  const ticks = () => system.currentTick - start;
  send(0, key === 'ring' ? 13 : 14, used.length === 2 ? 11 : 8);
  if (used.length === 2) send(1, 3, 6);
  if (key === 'deny') {
    send(0, 8, 8);
    note(key, 'kept', coord(agents[0].job.goal));
  }
  const path = [];
  let changed = -1, resumed = false;
  let stopped, end = -1;
  for (let n = 0; n < limits.timeout + 230; n++) {
    const t = ticks();
    /** @type {(number | number[])[]} */
    const row = [t];
    for (const a of agents) {
      const { guide } = a.job;
      const v = guide.location;
      a.maxStep = Math.max(a.maxStep, distance(a.prev, v));
      a.broken ||= guide.id !== a.id;
      a.hit ||= wall && v.x >= 8 && v.x < 9 && v.z >= 6 && v.z < 11 && v.y < -57;
      a.prev = v;
      row.push(coord(v));
    }
    const a = agents[0];
    if (changed < 0 && a.prev.x >= 5.5 && ['turn', 'cancel'].includes(key)) {
      changed = t;
      if (key === 'turn') send(0, 5, 15);
      else {
        stopped = a.prev;
        note(key, 'stop', t, coord(stopped), guides.cancel(p, used[0], system.currentTick));
      }
    }
    if (key === 'cancel' && stopped && !resumed && t - changed >= 60) {
      note(key, 'held', t, coord(a.prev), round(distance(stopped, a.prev)));
      resumed = true;
      send(0, 3, 3);
    }
    if (t % 5 === 0 || t === changed) path.push(row);
    if (agents.every(a => !a.job.pin) && (key !== 'cancel' || resumed)) {
      if (end < 0) end = t;
      if (t >= end + 16) break;
    }
    await wait(1);
  }
  for (let i = 0; i < path.length; i += 6) note(key, 'path', ...path.slice(i, i + 6));
  agents.forEach((a, i) => note(key, 'result', i, end, a.job.status, coord(a.prev),
    round(a.maxStep), a.broken, a.hit, d.getEntities({ type: 'trailbell:' + used[i] + '_pin' }).length));
}
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) system.runTimeout(() => player.sendMessage('TB_LAB'), 16);
});
system.afterEvents.scriptEventReceive.subscribe(async e => {
  const p = e.sourceEntity;
  if (e.id !== 'trailbell:lab' || !(p instanceof Player) || busy || world.getAllPlayers().length !== 1) return;
  if (!['line', 'wall', 'cross', 'ring', 'deny', 'turn', 'cancel', 'brake'].includes(e.message)) return;
  busy = true;
  try {
    await prepare(p);
    if (e.message === 'brake') await brake(p);
    else await measure(p, e.message);
    note('done', e.message);
  } catch (err) { note('error', e.message, String(err).slice(0, 120)); }
  finally {
    guides.leave(p.id);
    busy = false;
  }
});
