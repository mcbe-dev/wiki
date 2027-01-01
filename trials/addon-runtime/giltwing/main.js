import { world } from '@minecraft/server';

const kind = 'aw:giltwing';
const lid = 'aw:lid_open';
const active = new Map();

// A close can arrive before getProperty reflects the preceding write.
// Track the openers, then write the desired state without reading it back.
function signal(box, player, opening) {
  if (!box?.isValid || box.typeId !== kind || player?.typeId !== 'minecraft:player') return;
  const key = box.id;
  let session = active.get(key);
  if (opening) {
    if (!session) {
      session = { box, viewers: new Set() };
      active.set(key, session);
    }
    if (!session.viewers.size) box.setProperty(lid, true);
    session.viewers.add(player.id);
  } else {
    if (!session || !session.viewers.delete(player.id)) return;
    if (!session.viewers.size) {
      active.delete(key);
      box.setProperty(lid, false);
    }
  }
}

world.afterEvents.entityContainerOpened.subscribe(e => signal(e.entity, e.openSource.entity, true));
world.afterEvents.entityContainerClosed.subscribe(e => signal(e.entity, e.closeSource.entity, false));
world.afterEvents.entityRemove.subscribe(e => active.delete(e.removedEntityId));
world.afterEvents.playerLeave.subscribe(({playerId}) => {
  for (const [key, {box, viewers}] of active) {
    if (viewers.delete(playerId) && !viewers.size) {
      active.delete(key);
      if (box.isValid) box.setProperty(lid, false);
    }
  }
});
