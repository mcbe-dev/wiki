import { system, world } from '@minecraft/server';

const type = 'aw:two_dials';
const log = row => console.warn('[twodials] ' + JSON.stringify(row));
const phase = tick => Math.floor(tick / 20) % 60;
function write(board, tick) {
  const next = phase(tick);
  if (board.getProperty('aw:step') !== next) board.setProperty('aw:step', next);
}

// One shared step every 20 server ticks, with a fresh value at spawn or resume.
system.runInterval(() => {
  const tick = system.currentTick;
  if (tick % 20 !== 0) return;
  for (const b of world.getDimension('overworld').getEntities({ type })) {
    if (!b.getProperty('aw:hold')) write(b, tick);
  }
}, 1);

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity, mode = e.message;
  if (e.id !== 'aw:dial' || p?.typeId !== 'minecraft:player' ||
      !['start', 'hold', 'resume', 'smooth', 'step', 'stop'].includes(mode)) return;
  if (p.dimension.id !== 'minecraft:overworld') {
    p.sendMessage('Use the Overworld for this comparison.');
    return;
  }
  try {
    const d = p.dimension;
    let boards = d.getEntities({ type, location: p.location, maxDistance: 20 });
    const tick = system.currentTick;
    if (mode === 'start' || mode === 'stop') {
      for (const b of boards) b.remove();
      boards = [];
    }
    if (mode === 'start') {
      const { x, y, z } = p.location;
      const b = d.spawnEntity(type, { x, y: y + 1.5, z: z + 7 });
      b.setRotation({ x: 0, y: 180 });
      boards = [b];
    }
    for (const b of boards) {
      if (mode === 'hold' && b.getProperty('aw:hold')) continue;
      write(b, tick);
      b.setProperty('aw:hold', mode === 'hold');
      if (mode === 'smooth' || mode === 'step') b.setProperty('aw:sweep', mode === 'smooth');
    }
    system.runTimeout(() => {
      const settled = boards.filter(b => b.isValid).map(b => [b.getProperty('aw:step'), b.getProperty('aw:hold'), b.getProperty('aw:sweep')]);
      log({ mode, tick, phase: phase(tick), settled, done: true });
    }, 3);
  } catch (err) { log({ failure: String(err) }); }
});
