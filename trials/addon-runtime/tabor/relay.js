import { system, world } from '@minecraft/server';
const log = (type, info = {}) =>
  console.warn('AW tabor ' + JSON.stringify({ stage: 'trace', type, tick: system.currentTick, ...info }));
let active = null,
  last = '',
  wave = 0;
world.afterEvents.entitySpawn.subscribe(({ entity: e }) => {
  if (!e.typeId.startsWith('tabor:')) return;
  const id = e.typeId.slice(6);
  if (id === 'relay') {
    wave++;
    active = e;
    last = '';
  }
  const { x, y, z } = e.location;
  log('spawn', { wave, id, point: [x, y, z].map((n) => Math.round(n * 1000) / 1000) });
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity: e, eventId }) => {
  if (active && e.isValid && e.id === active.id && eventId.startsWith('tabor:'))
    log('event', { wave, event: eventId.slice(6) });
});
system.runInterval(() => {
  if (!active) return;
  if (!active.isValid) {
    log('gone', { wave });
    active = null;
    return;
  }
  const { x, y, z } = active.location;
  const point = [x, y, z].map((n) => Math.round(n * 1000) / 1000);
  const flags = ['ready', 'window', 'blue'].map((k) => active.getProperty('tabor:' + k));
  const token = JSON.stringify([point, flags]);
  if (token !== last) {
    log('sample', { wave, point, flags });
    last = token;
  }
}, 1);
