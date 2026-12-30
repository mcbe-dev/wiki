import { ButtonState, InputButton, InputPermissionCategory as Input, system, world } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';

/** @typedef {import('@minecraft/server').Player} Player */
/** @typedef {{ player: Player, id: string, stage: string, timers: number[] }} Visit */
/** @typedef {(p: Player | undefined, phase: string, detail?: string) => void} Trace */

export const marker = 'ferry:restore';
const fields = [Input.Camera, Input.MoveForward, Input.MoveBackward, Input.MoveLeft, Input.MoveRight, Input.Jump];

/** @param {Player} p */
function lock(p) {
  const input = p.inputPermissions;
  const mask = fields.reduce((bits, c, i) => input.isPermissionCategoryEnabled(c) ? bits | (1 << i) : bits, 0);
  p.setDynamicProperty(marker, mask);
  fields.forEach((c, i) => {
    if (mask & (1 << i)) input.setPermissionCategory(c, false);
  });
}

/** @param {Player} p */
function restore(p) {
  const mask = p.getDynamicProperty(marker);
  if (typeof mask !== 'number') return false;
  const input = p.inputPermissions;
  fields.forEach((c, i) => {
    if ((mask & (1 << i)) && !input.isPermissionCategoryEnabled(c)) input.setPermissionCategory(c, true);
  });
  p.setDynamicProperty(marker, undefined);
  return true;
}

/** @param {Trace} [trace] */
export function install(trace = () => {}) {
  /** @type {Map<string, Visit>} */
  const visits = new Map();

  /** @param {Player} p */
  function recover(p) {
    if (!p.isValid || visits.has(p.id)) return;
    try {
      if (restore(p)) trace(p, 'recovered');
    } catch {
      trace(p, 'retry');
    }
  }

  /** @param {Visit} visit @param {string} reason @param {string} [message] */
  function end(visit, reason, message) {
    if (visits.get(visit.id) !== visit) return;
    visits.delete(visit.id);
    for (const timer of visit.timers) system.clearRun(timer);
    const p = visit.player;
    if (!p.isValid) return;
    try {
      restore(p);
      trace(p, 'end', reason);
      if (visit.stage === 'arrival' || reason === 'UserBusy' || reason === 'form-error') p.onScreenDisplay.setTitle(' ', {
        fadeInDuration: 0, stayDuration: 1, fadeOutDuration: 0, subtitle: ' ',
      });
      p.runCommand('title @s reset');
      if (message) p.onScreenDisplay.setActionBar(message);
    } catch {
      trace(p, 'cleanup-error', reason);
    }
  }

  /** @param {Visit} visit */
  async function choose(visit) {
    if (visits.get(visit.id) !== visit) return;
    const p = visit.player;
    visit.stage = 'choice';
    try {
      trace(p, 'choice');
      const answer = await new ActionFormData().title('Night Ferry')
        .body('The fog is lifting. Which light should we follow?')
        .button('The harbor lanterns').button('The lighthouse').button('Stay ashore').show(p);
      if (visits.get(visit.id) !== visit) {
        trace(undefined, 'late');
        return;
      }
      if (answer.canceled || answer.selection === 2) {
        end(visit, answer.cancelationReason ?? 'stay', 'You stay ashore.');
      } else if (answer.selection === 0) {
        end(visit, 'harbor', 'Next stop  |  Lantern Harbor');
      } else if (answer.selection === 1) {
        end(visit, 'lighthouse', 'Next stop  |  North Light');
      } else {
        end(visit, 'invalid');
      }
    } catch {
      end(visit, 'form-error');
    }
  }

  /** @param {Player} p */
  function cancel(p) {
    const visit = visits.get(p.id);
    if (visit) end(visit, 'cancel', 'You stay ashore.');
    else recover(p);
  }

  /** @param {Player} p */
  function open(p, arrival = 80, limit = 1200) {
    if (visits.has(p.id)) {
      trace(p, 'duplicate');
      return;
    }
    recover(p);
    if (p.getDynamicProperty(marker) !== undefined) return;
    /** @type {Visit} */
    const visit = { id: p.id, player: p, stage: 'arrival', timers: [] };
    visits.set(p.id, visit);
    try {
      lock(p);
      trace(p, 'locked');
      p.onScreenDisplay.setTitle('Night Ferry', {
        fadeInDuration: 0, stayDuration: 67, fadeOutDuration: 5,
        subtitle: 'Two lights ahead. Sneak to cancel.',
      });
      visit.timers.push(system.runTimeout(() => { void choose(visit); }, arrival));
      visit.timers.push(system.runTimeout(() => end(visit, 'timeout'), limit));
    } catch {
      end(visit, 'start-error');
    }
  }

  world.afterEvents.playerButtonInput.subscribe(({ player, button, newButtonState }) => {
    if (button === InputButton.Sneak && newButtonState === ButtonState.Pressed &&
        visits.get(player.id)?.stage === 'arrival') cancel(player);
  });
  world.afterEvents.playerLeave.subscribe(({ playerId }) => {
    const visit = visits.get(playerId);
    if (!visit) return;
    visits.delete(playerId);
    for (const timer of visit.timers) system.clearRun(timer);
    trace(undefined, 'leave');
  });
  world.afterEvents.playerSpawn.subscribe(({ player }) => cancel(player));
  system.runInterval(() => {
    for (const p of world.getAllPlayers()) recover(p);
  }, 20);

  system.afterEvents.scriptEventReceive.subscribe(({ sourceEntity: p, id, message }) => {
    if (id !== 'aw:ferry' || p?.typeId !== 'minecraft:player') return;
    const player = /** @type {Player} */ (p);
    if (message === 'open') open(player);
    if (message === 'cancel') cancel(player);
  });
  return { open, cancel };
}
