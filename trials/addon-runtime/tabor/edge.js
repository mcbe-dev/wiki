import { system, world } from '@minecraft/server';

const routes = [
  ['direct', 9],
  ['prepare', 9],
  ['dry', 9],
  ['direct', 4.875],
  ['direct', 5],
  ['direct', 5.125],
  ['prepare', 4.875],
  ['prepare', 5],
  ['prepare', 5.125],
  ['prepare', 9, 30],
  ['prepare', 9, 55],
  ['prepare', 9, 60],
];
const lamps = [['still'], ['light'], ['dark'], ['both']];
const suites = {
  sun: lamps,
  roof: lamps,
  route: routes,
  repeat: routes,
  photo: [['prepare', 9]],
  cancel: [['prepare', 9, 43]],
  idle: [['dry', 9]],
};
let wave = 0,
  run = null;
const log = (type, info = {}) =>
  console.warn(
    'AW tabor ' + JSON.stringify({ stage: 'edge', wave, type, tick: system.currentTick, ...info }),
  );
const position = (e) => {
  const { x, y, z } = e.location;
  return [x, y, z].map((n) => Math.round(n * 1000) / 1000);
};
function release() {
  if (run?.actor?.isValid) run.actor.remove();
  if (run?.target?.isValid) run.target.remove();
  run = null;
}
world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
  if (!run?.actor?.isValid || !entity.isValid || entity.id !== run.actor.id || !eventId.startsWith('tabor:'))
    return;
  const event = eventId.slice(6);
  log('event', { event });
  if (event === 'acquired') run.acquired = system.currentTick;
});
function advance(group, index, dim) {
  const next = suites[group][index];
  if (!next) {
    release();
    log('complete', { group });
    return;
  }
  const [id, distance = 0, cut = 0] = next;
  release();
  wave++;
  const actor = dim.spawnEntity('tabor:' + id, { x: -4.5, y: 90, z: 0.5 });
  run = { actor, group, index, dim, distance, cut, start: system.currentTick, last: '', moved: false };
  log('case', { group, index, id, distance, cut, point: position(actor) });
}
system.runInterval(() => {
  if (!run) return;
  try {
    const { actor, group, index, dim, distance, cut, acquired, start } = run;
    const elapsed = system.currentTick - start;
    if (distance && elapsed === 25) {
      run.target = dim.spawnEntity('tabor:dummy', { x: -4.5 + distance, y: 90, z: 0.5 });
      log('target', { point: position(run.target) });
    }
    if (cut && acquired && system.currentTick - acquired === cut && run.target?.isValid) {
      run.target.remove();
      log('escape');
    }
    const point = position(actor);
    const flags = ['ready', 'window'].map((k) => actor.getProperty('tabor:' + k));
    const token = JSON.stringify([point, flags]);
    if (run.last !== token) {
      log('sample', { point, flags });
      run.last = token;
    }
    if (point[0] !== -4.5 || point[1] !== 90 || point[2] !== 0.5) run.moved = true;
    if (elapsed >= (distance ? 154 : 46) || (!distance && run.moved)) {
      log('end', { point, flags, elapsed });
      advance(group, index + 1, dim);
    }
  } catch (e) {
    log('error', { detail: String(e).split('\n')[0] });
    release();
  }
}, 1);
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'tabor:study' || p?.typeId !== 'minecraft:player') return;
  if (message === 'stop') {
    release();
    log('stop');
    return;
  }
  if (!run && Object.keys(suites).includes(message)) advance(message, 0, p.dimension);
});
