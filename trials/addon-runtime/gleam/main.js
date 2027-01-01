import { system, world } from '@minecraft/server';
import { stage, actors } from './cases.js';

const ids = new Map();
const log = (type, info = {}) =>
  console.warn('AW gleam ' + JSON.stringify({ stage, type, tick: system.currentTick, ...info }));
let number = 0;

world.afterEvents.entitySpawn.subscribe(({ entity }) => {
  if (!entity.typeId.startsWith('gleam:echo_')) return;
  log('summon', { actor: entity.typeId.slice(11), wave: number });
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'gleam:run' || p?.typeId !== 'minecraft:player') return;
  const dim = p.dimension;
  const clear = () => {
    for (const e of dim.getEntities({ families: ['gleam'] })) if (e.typeId.startsWith('gleam:')) e.remove();
    ids.clear();
  };
  try {
    if (message === 'clear') {
      clear();
      log('clear');
      return;
    }
    if (message === 'start') {
      clear();
      number = 0;
      for (const s of actors) {
        try {
          const e = dim.spawnEntity('gleam:' + s.id, { x: s.x, y: 90, z: 0.5 });
          ids.set(s.id, e);
        } catch (e) {
          log('missing', { id: s.id, error: String(e).split('\n')[0] });
        }
      }
      log('actors', { ids: [...ids.keys()] });
      return;
    }
    if (message === 'cast') {
      if (dim.getEntities({ type: 'gleam:dummy' }).length) return;
      number++;
      dim.spawnEntity('gleam:dummy', { x: 0.5, y: 90, z: -3.5 });
      log('target', { wave: number });
      return;
    }
    if (message === 'stop') {
      for (const e of dim.getEntities({ type: 'gleam:dummy' })) e.remove();
      log('stop', { wave: number });
      return;
    }
    if (['rose', 'mint', 'reset'].includes(message)) {
      for (const e of ids.values()) if (e.isValid) e.triggerEvent('gleam:' + message);
      log('requested', { message });
      system.runTimeout(
        () =>
          log('observed', {
            message,
            values: [...ids.values()].map((e) =>
              e.isValid ? ['r', 'g', 'b'].map((k) => e.getProperty('gleam:' + k)) : null,
            ),
          }),
        3,
      );
    }
  } catch (e) {
    log('error', { message, error: String(e).split('\n')[0] });
  }
});
