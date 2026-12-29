import { system } from '@minecraft/server';
import { ActionFormData, uiManager } from '@minecraft/server-ui';

/** @typedef {import('@minecraft/server').Player} Player */
// This lab owns the server form screen. Enable it only in its own practice world.
/** @type {Set<string>} */
const active = new Set();

/** @param {Player} p */
async function mark(p) {
  const id = p.id;
  if (active.has(id)) return;
  active.add(id);
  try {
    const result = await new ActionFormData().title('Trail marker').button('Mark position').show(p);
    if (result.canceled || result.selection !== 0 || !p.isValid) return;
    const { x, y, z } = p.location;
    p.onScreenDisplay.setActionBar('Marked  |  ' + [x, y, z].map(Math.floor).join('  /  '));
  } catch {
    // The player can leave while the request is pending.
  } finally {
    active.delete(id);
  }
}

system.afterEvents.scriptEventReceive.subscribe(({ sourceEntity, id, message }) => {
  if (id !== 'aw:pin' || sourceEntity?.typeId !== 'minecraft:player') return;
  const p = /** @type {Player} */ (sourceEntity);
  if (message === 'open') void mark(p);
  if (message === 'cancel' && active.has(p.id)) uiManager.closeAllForms(p);
});
