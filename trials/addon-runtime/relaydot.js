import { MolangVariableMap, system } from '@minecraft/server';

const log = row => console.warn('[relaydot] ' + JSON.stringify(row));
let actors = [];
let busy = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity, mode = e.message;
  if (e.id !== 'aw:signal' || p?.typeId !== 'minecraft:player' || busy) return;
  if (!['start', 'swap', 'restore', 'clear'].includes(mode)) return;
  if ((mode === 'start') !== (actors.length === 0)) return;
  const d = p.dimension;
  busy = true;
  try {
    if (mode === 'clear') {
      for (const a of actors) if (a.isValid) a.remove();
      actors = [];
      busy = false;
      log({ mode, count: d.getEntities({ type: 'aw:relay_marker' }).length, done: true });
      return;
    }
    if (mode === 'start') {
      const origin = p.location;
      for (let i = 0; i < 2; i++) {
        const pos = { x: origin.x + (i ? -2.5 : 2.5), y: origin.y + 1.5, z: origin.z + 7 };
        actors.push(d.spawnEntity('aw:relay_marker', pos));
        const vars = new MolangVariableMap();
        vars.setFloat('variable.relay_mark', i);
        d.spawnParticle('aw:relay_map', pos, vars);
        vars.setFloat('variable.relay_mark', 1 - i);
      }
    }
    actors.forEach((a, i) => a.setProperty('aw:power', mode === 'swap' ? 1 - i : i));
    system.runTimeout(() => {
      try {
        log({ mode, tick: system.currentTick, props: actors.map(a => a.getProperty('aw:power')),
          locations: actors.map(a => a.location), count: d.getEntities({ type: 'aw:relay_marker' }).length, done: true });
      } finally { busy = false; }
    }, 5);
  } catch (err) { busy = false; log({ failure: String(err), stack: err.stack }); }
});
