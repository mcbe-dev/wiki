import { Player, system, world } from '@minecraft/server';
import { doorPair } from './jamb-pair.js';

// Per-player, opt-in. Only a display, no block changes or forced game settings.
const watching = new Map();
function describe(hit) {
  const info = doorPair(hit);
  if (!info) return 'No paired door on this ray';
  const name = info.type.slice(10).replaceAll('_', ' '),
    where = info.top ? 'upper' : 'lower';
  const word = (v) => (v ? 'OPEN' : 'CLOSED');
  const value = info.match
    ? info.open
      ? '§aOPEN'
      : '§6CLOSED'
    : '§clower ' + word(info.open) + ' / upper ' + word(info.above);
  return name + ' | ' + where + ' | ' + value + '§r | y=' + info.base.y;
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:jamb' || !(p instanceof Player)) return;
  if (message.trim() === 'off') {
    watching.delete(p.id);
    p.onScreenDisplay.setActionBar('Door reader off');
  } else if (message.trim() === 'on') {
    watching.set(p.id, 0);
    p.onScreenDisplay.setActionBar('Door reader on');
  }
});
world.afterEvents.playerLeave.subscribe((e) => watching.delete(e.playerId));
world.afterEvents.playerInteractWithBlock.subscribe((e) => {
  const p = e.player;
  if (!e.isFirstEvent || !watching.has(p.id) || !doorPair(e.block)) return;
  p.onScreenDisplay.setActionBar('Use | ' + describe(e.block));
  // The center of an open doorway can immediately stop hitting the door.
  watching.set(p.id, system.currentTick + 32);
});
system.runInterval(() => {
  if (!watching.size) return;
  for (const p of world.getAllPlayers()) {
    if (!watching.has(p.id) || system.currentTick < watching.get(p.id)) continue;
    const hit = p.getBlockFromViewDirection({ maxDistance: 6, includePassableBlocks: false });
    p.onScreenDisplay.setActionBar(describe(hit?.block));
  }
}, 5);
