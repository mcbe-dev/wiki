// For disposable worlds only. Fills the first seven slots and changes the player to Survival.
import { GameMode, ItemStack, ItemTypes, system, world } from '@minecraft/server';
import { stage } from './stage.js';

const targets = ['lava_chicken', '13', 'cat'].map(k => 'minecraft:music_disc_' + k);
const controls = ['common', 'rare', 'epic', 'uncommon'].map(k => 'press:' + k);

function report(op, fields) {
  const line = 'AW disc-label ' + JSON.stringify({ stage, tick: system.currentTick, op, ...fields });
  console.warn(line);
  world.sendMessage(line);
}

function identity(id) {
  const row = { id };
  try { row.type = ItemTypes.get(id)?.id ?? null; }
  catch { row.type = 'threw'; }
  let item;
  try { item = new ItemStack(id); }
  catch (e) {
    row.stack = 'threw';
    row.error = e.name;
    try { row.normalized = new ItemStack(ItemTypes.get(id)).typeId; }
    catch { row.normalized = 'threw'; }
    return row;
  }
  row.stack = item.typeId;
  row.key = item.localizationKey;
  row.components = item.getComponents().map(c => c.typeId).sort();
  return row;
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:disc' || p?.typeId !== 'minecraft:player') return;
  const bag = p.getComponent('minecraft:inventory').container;
  if (message === 'fill') {
    p.dimension.runCommand('gamerule domobspawning false');
    p.dimension.runCommand('time set noon');
    p.setGameMode(GameMode.Survival);
    p.selectedSlotIndex = 0;
    for (const [index, itemId] of [...targets, ...controls].entries()) {
      try { bag.setItem(index, new ItemStack(itemId)); }
      catch { report('error', { itemId }); }
    }
    for (const itemId of [...targets, 'minecraft:record_lava_chicken', 'minecraft:record_13', ...controls]) {
      report('id', identity(itemId));
    }
    report('slots', { ids: Array.from({ length: 7 }, (_, i) => bag.getItem(i)?.typeId ?? null) });
  } else if (message === 'read') {
    const itemId = bag.getItem(p.selectedSlotIndex)?.typeId ?? null;
    report('hand', { slot: p.selectedSlotIndex, itemId, match: itemId === 'minecraft:music_disc_lava_chicken' });
  }
});
