import { system, world } from '@minecraft/server';
const samples = [
  [9, 60],
  [9, 55],
  [9, 30],
  [5, 0],
  [4.875, 0],
  [5.125, 0],
  [9, 0],
  [9, 60],
  [9, 0],
];
const log = (type, info = {}) =>
  console.warn(
    'AW tabor ' +
      JSON.stringify({ stage: 'guard', wave: index + 1, type, tick: system.currentTick, ...info }),
  );
let run = null,
  index = 0;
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
world.afterEvents.entitySpawn.subscribe(({ entity }) => {
  if (run && entity.typeId.startsWith('tabor:relay_')) log('summon', { child: entity.typeId.slice(6) });
});
function begin(dim) {
  const [distance, cut] = samples[index];
  const actor = dim.spawnEntity('tabor:relay', { x: -4.5, y: 90, z: 0.5 });
  run = { actor, dim, distance, cut, start: system.currentTick, last: '' };
  log('case', { distance, cut, point: position(actor) });
}
system.runInterval(() => {
  if (!run) return;
  try {
    const { actor, dim, distance, cut, acquired, start } = run;
    const elapsed = system.currentTick - start;
    if (elapsed === 25) {
      run.target = dim.spawnEntity('tabor:dummy', { x: -4.5 + distance, y: 90, z: 0.5 });
      log('target', { point: position(run.target) });
    }
    if (cut && acquired && system.currentTick - acquired === cut && run.target?.isValid) {
      run.target.remove();
      log('escape');
    }
    const point = position(actor);
    const flags = ['ready', 'window', 'blue'].map((k) => actor.getProperty('tabor:' + k));
    const token = JSON.stringify([point, flags]);
    if (run.last !== token) {
      log('sample', { point, flags });
      run.last = token;
    }
    if (elapsed >= (cut ? 155 : 230)) {
      log('end', { point, flags, elapsed });
      release();
      if (index + 1 === samples.length) log('complete');
      else {
        index++;
        begin(dim);
      }
    }
  } catch (e) {
    log('error', { detail: String(e).split('\n')[0] });
    release();
  }
}, 1);
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'tabor:guard' || p?.typeId !== 'minecraft:player') return;
  if (message === 'stop') {
    release();
    log('stop');
    return;
  }
  if (!run && message === 'start') {
    index = 0;
    begin(p.dimension);
  }
});
