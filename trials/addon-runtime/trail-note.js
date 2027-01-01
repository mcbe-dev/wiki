import { ButtonState, EntityComponentTypes, InputButton, system, world } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';

/** @typedef {import('@minecraft/server').Player} Player */
/** @typedef {(p: Player, phase: string, detail?: string) => void} Trace */

/** @param {Player} p */
function held(p) {
  return p.getComponent(EntityComponentTypes.Inventory)?.container?.getItem(p.selectedSlotIndex)?.typeId;
}

/** @param {Player} p */
function coordinates(p) {
  const { x, y, z } = p.location;
  return 'Trail  |  ' + [x, y, z].map(Math.floor).join('  /  ');
}

/** @param {Trace} [trace] */
export function install(trace = () => {}) {
  /** @type {Map<string, string>} */
  const armed = new Map();
  /** @type {Map<string, object>} */
  const pending = new Map();

  /** @param {Player} p @param {boolean} [single] */
  async function show(p, single = false) {
    const id = p.id;
    if (pending.has(id)) return;
    const ticket = {};
    pending.set(id, ticket);
    try {
      const form = new ActionFormData().title('Trail Note');
      if (single) form.button('Mark position');
      else form.body('What would you like to check?').button('Position').button('View angle').button('Back');
      trace(p, 'request', single ? 'one' : 'menu');
      const r = await form.show(p);
      if (!p.isValid || pending.get(id) !== ticket) return;
      if (r.canceled) {
        trace(p, 'canceled', r.cancelationReason);
        return;
      }
      trace(p, 'answer', String(r.selection));
      if (r.selection === 0) p.onScreenDisplay.setActionBar(coordinates(p));
      if (!single && r.selection === 1) {
        p.onScreenDisplay.setActionBar('View  |  ' + Math.round(p.getRotation().y) + ' deg');
      }
    } catch {
      if (p.isValid) trace(p, 'unavailable');
    } finally {
      if (pending.get(id) === ticket) pending.delete(id);
    }
  }

  world.afterEvents.playerButtonInput.subscribe(({ player: p, button, newButtonState }) => {
    if (button !== InputButton.Sneak) return;
    const id = p.id;
    if (newButtonState === ButtonState.Pressed) {
      armed.delete(id);
      if (pending.has(id)) return;
      const item = held(p);
      if (item === 'minecraft:clock' || item === 'minecraft:compass') armed.set(id, item);
      return;
    }
    const item = armed.get(id);
    armed.delete(id);
    if (!item || held(p) !== item) return;
    system.run(() => {
      if (!p.isValid || pending.has(id) || held(p) !== item) return;
      if (item === 'minecraft:clock') {
        trace(p, 'instant', 'position');
        p.onScreenDisplay.setActionBar(coordinates(p));
      } else {
        void show(p);
      }
    });
  });
  world.afterEvents.playerHotbarSelectedSlotChange.subscribe(({ player }) => armed.delete(player.id));
  world.afterEvents.playerLeave.subscribe(({ playerId }) => {
    armed.delete(playerId);
    pending.delete(playerId);
  });
  world.afterEvents.playerSpawn.subscribe(({ player }) => {
    armed.delete(player.id);
    pending.delete(player.id);
  });
  return { show };
}
