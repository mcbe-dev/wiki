import { system, world } from '@minecraft/server';

const log = row => console.warn('[clockface] ' + JSON.stringify(row));
const id = 'aw:clock_board';
const stamp = () => ({ tick: system.currentTick, world: world.getAbsoluteTime(), day: world.getTimeOfDay() });
let busy = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity, mode = e.message;
  if (busy || e.id !== 'aw:clock' || p?.typeId !== 'minecraft:player' || !['add', 'read', 'clear'].includes(mode)) return;
  try {
    const d = p.dimension;
    const boards = d.getEntities({ type: id }).sort((a, b) => b.location.x - a.location.x);
    if (mode === 'add' && boards.length < 2) {
      const x = p.location.x + (boards.length ? -2.6 : 2.6);
      const a = d.spawnEntity(id, { x, y: p.location.y + 1.5, z: p.location.z + 7 });
      log({ mode, ...stamp(), x: a.location.x, count: boards.length + 1, done: true });
    }
    if (mode === 'clear') {
      for (const entity of boards) entity.remove();
      log({ mode, count: d.getEntities({ type: id }).length, done: true });
    }
    if (mode === 'read' && boards.length) {
      busy = true;
      const send = stamp();
      const value = send.tick % 100000;
      const latch = (Number(boards[0].getProperty('aw:latch')) + 1) % 256;
      for (const a of boards) {
        a.setProperty('aw:value', value);
        a.setProperty('aw:latch', latch);
      }
      system.runTimeout(() => {
        try {
          log({ mode, send, latch, value, settled: stamp(),
            values: boards.map(a => [a.location.x, a.getProperty('aw:latch'), a.getProperty('aw:value')]), done: true });
        } catch (err) { log({ failure: String(err) }); }
        finally { busy = false; }
      }, 4);
    }
  } catch (err) { busy = false; log({ failure: String(err), stack: err.stack }); }
});
