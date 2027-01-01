import { system, world } from '@minecraft/server';
import { stage, rows } from './cases.js';

let wave = 0;
const actors = new Map(),
  last = new Map();
const log = (type, info = {}) =>
  console.warn('AW tabor ' + JSON.stringify({ stage, wave, type, tick: system.currentTick, ...info }));

world.afterEvents.entitySpawn.subscribe(({ entity }) => {
  const id = entity.typeId;
  if (id.startsWith('tabor:') && /_(sun|sky)$/.test(id)) log('summon', { child: id.slice(6) });
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
  if (eventId.startsWith('tabor:') && entity.isValid && actors.has(entity.typeId.slice(6)))
    log('event', { id: entity.typeId.slice(6), event: eventId.slice(6) });
});
system.runInterval(() => {
  for (const [id, e] of actors) {
    if (!e.isValid) continue;
    const { x, y, z } = e.location;
    const point = [x, y, z].map((n) => Math.round(n * 1000) / 1000);
    const props = stage === 'cast' ? ['blue'] : ['ready', 'window'];
    const flags = props.map((k) => e.getProperty('tabor:' + k));
    const state = JSON.stringify([point, flags]);
    if (state !== last.get(id)) {
      log('sample', { id, point, flags });
      last.set(id, state);
    }
  }
}, 1);

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'tabor:run' || p?.typeId !== 'minecraft:player') return;
  const dim = p.dimension;
  const clear = () => {
    actors.clear();
    last.clear();
    for (const e of dim.getEntities({ families: ['tabor'] })) if (e.typeId.startsWith('tabor:')) e.remove();
  };
  try {
    if (message === 'clear') {
      clear();
      log('clear');
      return;
    }
    if (
      (message === 'start' && stage === 'cast') ||
      (stage === 'jump' && rows.some((r) => r.id === message))
    ) {
      clear();
      wave++;
      for (const s of rows)
        if (stage === 'cast' || s.id === message) {
          const x = stage === 'cast' ? s.x : -4.5;
          actors.set(s.id, dim.spawnEntity('tabor:' + s.id, { x, y: 90, z: 0.5 }));
        }
      log('actors', { ids: [...actors.keys()] });
      return;
    }
    if (message === 'target') {
      if (dim.getEntities({ type: 'tabor:dummy' }).length) return;
      const point = stage === 'cast' ? { x: 0.5, y: 90, z: -10.5 } : { x: 4.5, y: 90, z: 0.5 };
      dim.spawnEntity('tabor:dummy', point);
      log('target', { point });
      return;
    }
    if (message === 'escape') {
      for (const e of dim.getEntities({ type: 'tabor:dummy' })) e.remove();
      log('escape');
      return;
    }
    if (stage === 'cast' && ['sun', 'sky', 'switch', 'reset'].includes(message)) {
      for (const e of actors.values()) if (e.isValid) e.triggerEvent('tabor:' + message);
      log('request', { message });
    }
  } catch (e) {
    log('error', { message, detail: String(e).split('\n')[0] });
  }
});
