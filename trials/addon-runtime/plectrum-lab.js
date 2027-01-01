// Single-player diagnostic only. Never writes to the hotbar.
import { Player, system, world } from '@minecraft/server';
import { playMaceCue } from './plectrum.js';

let changes = 0;
let cues = 0;
function log(kind, data) {
  console.warn('AW-PLECTRUM ' + JSON.stringify({ tick: system.currentTick, kind, ...data }));
}
function snapshot(player) {
  const selected = player.selectedSlotIndex;
  const inv = player.getComponent('minecraft:inventory')?.container;
  return { selected, held: inv?.getItem(selected)?.typeId ?? null, changes, cues };
}
function returned(handle, player) {
  if (!handle) return null;
  return { sound: handle.soundEventId, recipient: handle.recipient?.id === player.id };
}

world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  log('spawn', { initialSpawn, ...snapshot(player) });
  system.runTimeout(() => {
    if (player.isValid) log('settled', snapshot(player));
  }, 20);
});
world.afterEvents.playerInventoryItemChange.subscribe(e => {
  if (e.slot > 8) return;
  log('contents', { inventory: e.inventoryType, slot: e.slot, before: e.beforeItemStack?.typeId ?? null,
    after: e.itemStack?.typeId ?? null, ...snapshot(e.player) });
});
world.afterEvents.playerHotbarSelectedSlotChange.subscribe(e => {
  changes++;
  const handle = playMaceCue(e);
  if (handle) cues++;
  const old = e.previousSlotSelected;
  const next = e.newSlotSelected;
  const item = e.itemStack?.typeId ?? null;
  log('slot', { old, next, item, received: returned(handle, e.player), ...snapshot(e.player) });
  const label = item?.split(':')[1] ?? 'empty';
  e.player.onScreenDisplay.setActionBar(
    'Slot ' + (old + 1) + ' > ' + (next + 1) + '  |  ' + label + '  |  ' + (handle ? 'note.pling' : 'no cue'));
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:plectrum' || !(player instanceof Player)) return;
  if (message === 'read') {
    log('read', snapshot(player));
    return;
  }
  if (!['reference','muted','missing'].includes(message)) return;
  const name = message === 'missing' ? 'aw.plectrum.absent' : 'note.pling';
  const volume = message === 'muted' ? 0 : 0.25;
  try {
    const handle = player.playSound(name, { volume, pitch: 1.3 });
    log('control', { message, name, volume, received: returned(handle, player) });
  } catch (error) {
    log('control', { message, name, volume, error: String(error) });
  }
});
