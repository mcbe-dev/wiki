import { system, world } from '@minecraft/server';
import { settle } from './ledger.mjs';

// A single clock for this BP, independent of daylight. Checkpoint on use and every 20 ticks.
let origin;
function workTime() {
  if (origin === undefined) {
    const saved = world.getDynamicProperty('shift:clock');
    origin = (typeof saved === 'number' ? saved : 0) - system.currentTick;
    system.runInterval(workTime, 20);
  }
  const time = origin + system.currentTick;
  world.setDynamicProperty('shift:clock', time);
  return time;
}
world.afterEvents.worldLoad.subscribe(() => { workTime(); });

const key = b => 'shift:' + b.dimension.id.split(':').pop() + '_' + [b.x,b.y,b.z].join('_');
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('shift:clock', {
    onPlace({ block }) {
      world.setDynamicProperty(key(block), JSON.stringify({ at: workTime(), partial: 0, units: 0 }));
    },
    onBreak({ block }) { world.setDynamicProperty(key(block), undefined); },
    onPlayerInteract({ block, player }) {
      if (!player) return;
      const id = key(block), raw = world.getDynamicProperty(id);
      if (typeof raw !== 'string') return;
      const last = JSON.parse(raw), now = workTime();
      const next = settle(last, now);
      const take = player.isSneaking;
      const count = next.units;
      if (take) next.units = 0;
      world.setDynamicProperty(id, JSON.stringify(next));
      const label = 'Shift  |  ' + (take ? 'Spent ' : 'Stored ') + count +
        '/64  |  +' + (count - last.units) + '  |  ' + next.partial + '/20 ticks';
      player.onScreenDisplay.setActionBar(label);
      player.sendMessage(label + '  |  clock ' + now);
    }
  });
});
