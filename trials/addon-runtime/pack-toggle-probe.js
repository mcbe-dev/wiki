import { system, world } from '@minecraft/server';

/** @param {string} phase @param {Record<string, unknown>} [extra] */
const line = (phase, extra = {}) => {
  const values = world.getPackSettings();
  /** @type {Record<string, unknown>} */
  const entry = { tick: system.currentTick, phase, values, ...extra };
  if (phase !== 'early') {
    const boards = world.getDimension('overworld').getEntities({ type: 'aw:toggle_board' });
    entry.boards = boards.map(b => ({
      relay: b.getProperty('aw:relay'), direct: b.getProperty('aw:direct'),
    }));
  }
  const text = 'AW-TOGGLE ' + JSON.stringify(entry);
  console.warn(text);
  if (phase !== 'early') world.sendMessage(text);
};
line('early');
world.afterEvents.playerSpawn.subscribe(e => line('spawn', { initial: e.initialSpawn }));
/** @type {string | undefined} */
let last;
system.runInterval(() => {
  const next = JSON.stringify(world.getPackSettings());
  if (next !== last) {
    last = next;
    line('changed');
  }
}, 5);
system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  if (id !== 'aw:toggle') return;
  if (message === 'copy') {
    const local = world.getPackSettings();
    local['aw:beacon'] = !local['aw:beacon'];
    line('copy', { local });
  } else if (message === 'sample') {
    const boards = world.getDimension('overworld').getEntities({ type: 'aw:toggle_board' });
    try {
      for (const board of boards) board.triggerEvent('aw:sample');
    } catch (error) {
      line('invalid', { error: error instanceof Error ? error.name : 'unknown' });
      return;
    }
    system.runTimeout(() => line('sample'), 4);
  } else if (/^[a-z-]{1,30}$/.test(message)) {
    line(message);
  }
});
