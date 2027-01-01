import { system } from '@minecraft/server';

const log = row => console.warn('[vapour] ' + JSON.stringify(row));
const modes = ['control', 'finite', 'loop', 'single', 'long', 'steady', 'direct'];
if ((/*CONFIG*/{}).includeInvalid) modes.push('omitted');
let active = false;

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:trail' || e.sourceEntity?.typeId !== 'minecraft:player' || active) return;
  const [mode, length] = e.message.split(' ');
  const duration = Number(length);
  if (!modes.includes(mode) || ![160, 1200].includes(duration)) return;
  const player = e.sourceEntity, d = player.dimension;
  const origin = player.location, start = system.currentTick, begin = Date.now();
  const actors = [];
  function at(i, tick) {
    const phase = (tick % 152) / 152;
    return { x: origin.x + 4.7 * (1 - 4 * Math.abs(phase - 0.5)),
      y: origin.y + 4.3 - i * 0.8, z: origin.z + 7 };
  }
  let task;
  function finish(error) {
    if (task !== undefined) system.clearRun(task);
    for (const a of actors) if (a.isValid) a.remove();
    active = false;
    if (error) log({ failure: String(error) });
    log({ mode, duration, ticks: system.currentTick - start, elapsedMs: Date.now() - begin,
      removed: actors.length, remaining: d.getEntities({ type: 'aw:vapour_' + mode }).length, done: true });
  }
  active = true;
  try {
    for (let i = 0; i < 8; i++) actors.push(d.spawnEntity('aw:vapour_' + mode, at(i, 0)));
    log({ mode, duration, start, origin, count: actors.length });
    task = system.runInterval(() => {
      try {
        const dt = system.currentTick - start;
        if (dt >= duration) { finish(); return; }
        for (let i = 0; i < actors.length; i++) actors[i].teleport(at(i, dt));
      } catch (err) { finish(err); }
    }, 1);
  } catch (err) { finish(err); }
});
