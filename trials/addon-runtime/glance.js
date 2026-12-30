import { system } from '@minecraft/server';

const log = row => console.warn('[glance] ' + JSON.stringify(row));
let actors = [];
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'aw:owl' || p?.typeId !== 'minecraft:player' || !['start', 'stop'].includes(e.message)) return;
  try {
    for (const a of actors) if (a.isValid) a.remove();
    actors = [];
    if (e.message === 'start') {
      const origin = p.location;
      for (const [i, mode] of ['sampled', 'looped', 'state'].entries()) {
        const a = p.dimension.spawnEntity('aw:owl_' + mode,
          { x: origin.x + (1 - i) * 3.5, y: origin.y + 1.25, z: origin.z + 7 });
        actors.push(a);
        a.setRotation({ x: 0, y: 180 });
      }
    }
    log({ mode: e.message, tick: system.currentTick,
      group: actors.map(a => [a.typeId, a.location, a.getRotation()]), done: true });
  } catch (err) { log({ failure: String(err) }); }
});
