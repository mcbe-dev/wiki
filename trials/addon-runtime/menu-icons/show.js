import { BlockTypes, ItemTypes, system, world } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { rows } from './rows.js';

function log(op, fields) {
  const line = 'AW menu-icons ' + JSON.stringify({ tick: system.currentTick, op, ...fields });
  console.warn(line);
  world.sendMessage(line);
}

function has(type, id) {
  try { return type.get(id)?.id === id; }
  catch { return null; }
}

async function show(player, mode) {
  const list = mode === 'reverse' ? rows.slice().reverse() : rows;
  const form = new ActionFormData().title(mode === 'plain' ? 'Quarry / Paths' : mode === 'checks' ? 'quarry_checks' : 'quarry_icons');
  for (const row of list) {
    const path = mode === 'checks' ? row.alt : row.path;
    form.button(row.id, path ?? 'textures/ui/quarry/question');
  }
  const r = await form.show(player);
  if (r.canceled) log('cancel', { mode, reason: r.cancelationReason });
  else log('pick', { mode, index: r.selection, id: list[r.selection]?.id });
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:icons' || player?.typeId !== 'minecraft:player') return;
  if (message === 'list') {
    log('list', { ids: rows.map(r => [r.id, has(ItemTypes, r.id), has(BlockTypes, r.id)]) });
    return;
  }
  if (['plain', 'table', 'reverse', 'checks'].includes(message)) {
    system.runTimeout(() => show(player, message).catch(e => log('error', { error: String(e) })), 6);
  }
});
